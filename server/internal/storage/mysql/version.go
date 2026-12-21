package mysql

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"strconv"
	"strings"
	"time"

	"avg-editor-html/server/internal/storage"
)

// ListVersions 返回作品下的全部版本，按时间倒序，与前端 OpenModal 的展示顺序一致。
func (s *Store) ListVersions(ctx context.Context, gameID string) ([]storage.VersionInfo, error) {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return nil, err
	}

	const query = `
SELECT ` + "`version`" + `, name, version_type, created_at
FROM editor_versions
WHERE game_external_id = ?
ORDER BY created_at DESC, id DESC
`

	rows, err := s.db.QueryContext(ctx, query, gameID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	result := make([]storage.VersionInfo, 0, storage.VersionBackupLimit) // 版本列表
	for rows.Next() {
		var version string      // 版本号
		var name string         // 版本名称
		var versionType int     // 1 手工备份、2 历史版本
		var createdAt time.Time // 备份时间
		if err := rows.Scan(&version, &name, &versionType, &createdAt); err != nil {
			return nil, err
		}

		result = append(result, storage.VersionInfo{
			Version: version,
			Name:    name,
			Type:    versionType,
			Time:    createdAt.Format(storage.VersionTimeLayout),
		})
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	return result, nil
}

// CreateVersion 把当前作品内容记录为一个版本，并返回新版本号。
// 快照读取与版本写入放在同一事务中，保证快照来自一致的数据时点。
func (s *Store) CreateVersion(ctx context.Context, gameID string, name string, versionType int) (string, error) {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return "", err
	}

	name = strings.TrimSpace(name)
	if name == "" {
		return "", fmt.Errorf("missing version name")
	}

	tx, err := s.db.BeginTx(ctx, nil) // 复用默认的 REPEATABLE READ 隔离级别
	if err != nil {
		return "", err
	}
	defer func() {
		_ = tx.Rollback() // 已提交时回滚为空操作
	}()

	if versionType == storage.VersionTypeBackup {
		const countQuery = `
SELECT COUNT(*)
FROM editor_versions
WHERE game_external_id = ? AND version_type = ?
`

		var count int // 现有手工备份数量
		if err := tx.QueryRowContext(ctx, countQuery, gameID, storage.VersionTypeBackup).Scan(&count); err != nil {
			return "", err
		}
		if count >= storage.VersionBackupLimit {
			return "", storage.ErrVersionLimitReached
		}
	}

	snapshot, err := s.buildSnapshotTx(ctx, tx, gameID) // 作品内容快照
	if err != nil {
		return "", err
	}
	payload, err := json.Marshal(snapshot)
	if err != nil {
		return "", err
	}

	version := strconv.FormatInt(time.Now().UnixNano(), 10) // 版本号只作为前端列表 rowKey
	const insertQuery = `
INSERT INTO editor_versions (game_external_id, ` + "`version`" + `, name, version_type, snapshot)
VALUES (?, ?, ?, ?, ?)
`
	if _, err := tx.ExecContext(ctx, insertQuery, gameID, version, name, versionType, string(payload)); err != nil {
		return "", err
	}

	if err := tx.Commit(); err != nil {
		return "", err
	}

	return version, nil
}

// RenameVersion 重命名一条手工备份；历史版本不可改名。
func (s *Store) RenameVersion(ctx context.Context, gameID string, version string, name string) error {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return err
	}

	version = strings.TrimSpace(version)
	name = strings.TrimSpace(name)
	if version == "" || name == "" {
		return fmt.Errorf("missing version rename fields")
	}

	const query = `
UPDATE editor_versions
SET name = ?
WHERE game_external_id = ? AND ` + "`version`" + ` = ? AND version_type = ?
`
	if _, err := s.db.ExecContext(ctx, query, name, gameID, version, storage.VersionTypeBackup); err != nil {
		return err
	}

	return nil
}

// DeleteVersion 删除一条版本记录；versionType 大于 0 时同时校验类型。
func (s *Store) DeleteVersion(ctx context.Context, gameID string, version string, versionType int) error {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return err
	}

	version = strings.TrimSpace(version)
	if version == "" {
		return fmt.Errorf("missing version")
	}

	query := "DELETE FROM editor_versions WHERE game_external_id = ? AND `version` = ?" // 基础删除条件
	args := []any{gameID, version}                                                      // 删除参数
	if versionType > 0 {
		query += " AND version_type = ?"
		args = append(args, versionType)
	}

	if _, err := s.db.ExecContext(ctx, query, args...); err != nil {
		return err
	}

	return nil
}

// RecoverVersion 按目标版本的快照恢复作品内容。
// 处理顺序：定位版本并校验快照完整性 → 恢复前把当前状态存为历史版本 → 单事务整体回写 11 张业务表。
func (s *Store) RecoverVersion(ctx context.Context, gameID string, version string) error {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return err
	}

	tx, err := s.db.BeginTx(ctx, nil) // 复用默认的 REPEATABLE READ 隔离级别
	if err != nil {
		return err
	}
	defer func() {
		_ = tx.Rollback() // 已提交时回滚为空操作
	}()

	const query = `
SELECT snapshot
FROM editor_versions
WHERE game_external_id = ? AND ` + "`version`" + ` = ?
`
	var payload string // 目标版本的快照 JSON
	err = tx.QueryRowContext(ctx, query, gameID, strings.TrimSpace(version)).Scan(&payload)
	if errors.Is(err, sql.ErrNoRows) {
		return storage.ErrVersionNotFound
	}
	if err != nil {
		return err
	}

	snapshot, err := storage.DecodeSnapshot(payload) // 先校验快照完整性，失败时事务回滚不产生副作用
	if err != nil {
		return err
	}

	if err := s.archiveCurrentStateTx(ctx, tx, gameID); err != nil { // 恢复前自动存档当前状态
		return err
	}

	if err := s.restoreSnapshotTx(ctx, tx, gameID, snapshot); err != nil { // 整体回写业务表
		return err
	}

	if err := tx.Commit(); err != nil {
		return err
	}

	// TODO（步骤 30）：提交成功后向协作者广播 load_version，通知其余编辑器刷新。
	return nil
}

// archiveCurrentStateTx 在事务内把当前作品内容存为一条历史版本（type=2）。
func (s *Store) archiveCurrentStateTx(ctx context.Context, tx *sql.Tx, gameID string) error {
	snapshot, err := s.buildSnapshotTx(ctx, tx, gameID) // 当前作品内容快照
	if err != nil {
		return err
	}
	payload, err := json.Marshal(snapshot)
	if err != nil {
		return err
	}

	version := strconv.FormatInt(time.Now().UnixNano(), 10) // 版本号只作为前端列表 rowKey
	const insertQuery = `
INSERT INTO editor_versions (game_external_id, ` + "`version`" + `, name, version_type, snapshot)
VALUES (?, ?, ?, ?, ?)
`
	_, err = tx.ExecContext(ctx, insertQuery, gameID, version, storage.VersionHistoryRecoverName, storage.VersionTypeHistory, string(payload))
	return err
}

// restoreSnapshotTx 在事务内先清空作品全部业务数据，再按快照整体回写。
func (s *Store) restoreSnapshotTx(ctx context.Context, tx *sql.Tx, gameID string, snapshot storage.GameSnapshot) error {
	// 先清空 11 张业务表中该作品的数据，避免残留旧内容
	tables := []string{
		"editor_tree_documents",
		"editor_node_contents",
		"editor_game_documents",
		"editor_resource_catalogs",
		"editor_resources",
		"editor_spines",
		"editor_variable_catalogs",
		"editor_variables",
		"editor_arrays",
		"editor_array_items",
		"editor_commodities",
	}
	for _, table := range tables {
		if _, err := tx.ExecContext(ctx, "DELETE FROM "+table+" WHERE game_external_id = ?", gameID); err != nil {
			return err
		}
	}

	// 目录树
	const treeInsert = `
INSERT INTO editor_tree_documents (game_external_id, tree_kind, data)
VALUES (?, ?, ?)
`
	for _, row := range snapshot.TreeDocuments {
		if _, err := tx.ExecContext(ctx, treeInsert, gameID, row.TreeKind, row.Data); err != nil {
			return err
		}
	}

	// 节点正文
	const contentInsert = `
INSERT INTO editor_node_contents (game_external_id, node_id, content_kind, data, word_count)
VALUES (?, ?, ?, ?, ?)
`
	for _, row := range snapshot.NodeContents {
		if _, err := tx.ExecContext(ctx, contentInsert, gameID, row.NodeID, row.ContentKind, row.Data, row.WordCount); err != nil {
			return err
		}
	}

	// 作品级文档
	const documentInsert = `
INSERT INTO editor_game_documents (game_external_id, document_kind, data)
VALUES (?, ?, ?)
`
	for _, row := range snapshot.GameDocuments {
		if _, err := tx.ExecContext(ctx, documentInsert, gameID, row.DocumentKind, row.Data); err != nil {
			return err
		}
	}

	// 素材目录
	const catalogInsert = `
INSERT INTO editor_resource_catalogs (game_external_id, resource_type, catalog_name, sort_order)
VALUES (?, ?, ?, ?)
`
	for _, row := range snapshot.ResourceCatalogs {
		if _, err := tx.ExecContext(ctx, catalogInsert, gameID, row.ResourceType, row.CatalogName, row.SortOrder); err != nil {
			return err
		}
	}

	// 素材条目
	const resourceInsert = `
INSERT INTO editor_resources (
	game_external_id, resource_id, resource_type, catalog_name, catalog_sort_order, resource_sort_order,
	name, url, size, uploaded_at, width, height, spine_id
)
VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`
	for _, row := range snapshot.Resources {
		if _, err := tx.ExecContext(
			ctx,
			resourceInsert,
			gameID,
			row.ResourceID,
			row.ResourceType,
			row.CatalogName,
			row.CatalogSortOrder,
			row.ResourceSortOrder,
			row.Name,
			row.URL,
			row.Size,
			row.UploadedAt,
			row.Width,
			row.Height,
			row.SpineID,
		); err != nil {
			return err
		}
	}

	// Spine 组装结果
	const spineInsert = `
INSERT INTO editor_spines (game_external_id, spine_id, cover_resource_id, atlas_resource_id, json_resource_id, pics_json, width, height)
VALUES (?, ?, ?, ?, ?, ?, ?, ?)
`
	for _, row := range snapshot.Spines {
		if _, err := tx.ExecContext(
			ctx,
			spineInsert,
			gameID,
			row.SpineID,
			row.CoverResourceID,
			row.AtlasResourceID,
			row.JSONResourceID,
			row.PicsJSON,
			row.Width,
			row.Height,
		); err != nil {
			return err
		}
	}

	// 变量分组
	const variableCatalogInsert = `
INSERT INTO editor_variable_catalogs (game_external_id, catalog_id, variable_type, name, sort_order)
VALUES (?, ?, ?, ?, ?)
`
	for _, row := range snapshot.VariableCatalogs {
		if _, err := tx.ExecContext(ctx, variableCatalogInsert, gameID, row.CatalogID, row.VariableType, row.Name, row.SortOrder); err != nil {
			return err
		}
	}

	// 变量
	const variableInsert = `
INSERT INTO editor_variables (
	game_external_id, variable_id, variable_type, catalog_id, var_key,
	number_value, rand_max, rand_min, string_value, comment, value_type, flag, sort_order
)
VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`
	for _, row := range snapshot.Variables {
		if _, err := tx.ExecContext(
			ctx,
			variableInsert,
			gameID,
			row.VariableID,
			row.VariableType,
			row.CatalogID,
			row.VarKey,
			row.NumberValue,
			row.RandMax,
			row.RandMin,
			row.StringValue,
			row.Comment,
			row.ValueType,
			row.Flag,
			row.SortOrder,
		); err != nil {
			return err
		}
	}

	// 数组定义
	const arrayInsert = `
INSERT INTO editor_arrays (game_external_id, array_id, array_type, name, value_type, max_count, sort_order)
VALUES (?, ?, ?, ?, ?, ?, ?)
`
	for _, row := range snapshot.Arrays {
		if _, err := tx.ExecContext(ctx, arrayInsert, gameID, row.ArrayID, row.ArrayType, row.Name, row.ValueType, row.MaxCount, row.SortOrder); err != nil {
			return err
		}
	}

	// 数组项
	const arrayItemInsert = `
INSERT INTO editor_array_items (
	game_external_id, item_id, array_type, array_id, number_value,
	rand_max, rand_min, string_value, comment, value_type, flag, sort_order
)
VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`
	for _, row := range snapshot.ArrayItems {
		if _, err := tx.ExecContext(
			ctx,
			arrayItemInsert,
			gameID,
			row.ItemID,
			row.ArrayType,
			row.ArrayID,
			row.NumberValue,
			row.RandMax,
			row.RandMin,
			row.StringValue,
			row.Comment,
			row.ValueType,
			row.Flag,
			row.SortOrder,
		); err != nil {
			return err
		}
	}

	// 商品
	const commodityInsert = `
INSERT INTO editor_commodities (
	game_external_id, product_id, product_type, ` + "`type`" + `, name,
	price_coins, price_coupons, buy_num, effect_json, sort_order
)
VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`
	for _, row := range snapshot.Commodities {
		if _, err := tx.ExecContext(
			ctx,
			commodityInsert,
			gameID,
			row.ProductID,
			row.ProductType,
			row.Type,
			row.Name,
			row.PriceCoins,
			row.PriceCoupons,
			row.BuyNum,
			row.EffectJSON,
			row.SortOrder,
		); err != nil {
			return err
		}
	}

	return nil
}

// buildSnapshotTx 在事务内读取作品的全部内容数据，拼装为版本快照。
func (s *Store) buildSnapshotTx(ctx context.Context, tx *sql.Tx, gameID string) (storage.GameSnapshot, error) {
	snapshot := storage.GameSnapshot{
		TreeDocuments:    []storage.SnapshotTreeDocument{},    // 三棵目录树
		NodeContents:     []storage.SnapshotNodeContent{},     // UI/函数/剧情详情
		GameDocuments:    []storage.SnapshotGameDocument{},    // 作品级文档
		ResourceCatalogs: []storage.SnapshotResourceCatalog{}, // 素材目录
		Resources:        []storage.SnapshotResource{},        // 素材条目
		Spines:           []storage.SnapshotSpine{},           // Spine 组装结果
		VariableCatalogs: []storage.SnapshotVariableCatalog{}, // 变量分组
		Variables:        []storage.SnapshotVariable{},        // 变量
		Arrays:           []storage.SnapshotArray{},           // 数组定义
		ArrayItems:       []storage.SnapshotArrayItem{},       // 数组项
		Commodities:      []storage.SnapshotCommodity{},       // 商品
	}

	const treeQuery = `
SELECT tree_kind, data
FROM editor_tree_documents
WHERE game_external_id = ?
ORDER BY tree_kind ASC
`
	treeRows, err := tx.QueryContext(ctx, treeQuery, gameID)
	if err != nil {
		return snapshot, err
	}
	for treeRows.Next() {
		var row storage.SnapshotTreeDocument // 当前目录树
		if err := treeRows.Scan(&row.TreeKind, &row.Data); err != nil {
			treeRows.Close()
			return snapshot, err
		}
		snapshot.TreeDocuments = append(snapshot.TreeDocuments, row)
	}
	if err := treeRows.Err(); err != nil {
		treeRows.Close()
		return snapshot, err
	}
	treeRows.Close()

	const contentQuery = `
SELECT node_id, content_kind, data, word_count
FROM editor_node_contents
WHERE game_external_id = ?
ORDER BY node_id ASC
`
	contentRows, err := tx.QueryContext(ctx, contentQuery, gameID)
	if err != nil {
		return snapshot, err
	}
	for contentRows.Next() {
		var row storage.SnapshotNodeContent // 当前节点详情
		if err := contentRows.Scan(&row.NodeID, &row.ContentKind, &row.Data, &row.WordCount); err != nil {
			contentRows.Close()
			return snapshot, err
		}
		snapshot.NodeContents = append(snapshot.NodeContents, row)
	}
	if err := contentRows.Err(); err != nil {
		contentRows.Close()
		return snapshot, err
	}
	contentRows.Close()

	const documentQuery = `
SELECT document_kind, data
FROM editor_game_documents
WHERE game_external_id = ?
ORDER BY document_kind ASC
`
	documentRows, err := tx.QueryContext(ctx, documentQuery, gameID)
	if err != nil {
		return snapshot, err
	}
	for documentRows.Next() {
		var row storage.SnapshotGameDocument // 当前作品级文档
		if err := documentRows.Scan(&row.DocumentKind, &row.Data); err != nil {
			documentRows.Close()
			return snapshot, err
		}
		snapshot.GameDocuments = append(snapshot.GameDocuments, row)
	}
	if err := documentRows.Err(); err != nil {
		documentRows.Close()
		return snapshot, err
	}
	documentRows.Close()

	const catalogQuery = `
SELECT resource_type, catalog_name, sort_order
FROM editor_resource_catalogs
WHERE game_external_id = ?
ORDER BY resource_type ASC, sort_order ASC, id ASC
`
	catalogRows, err := tx.QueryContext(ctx, catalogQuery, gameID)
	if err != nil {
		return snapshot, err
	}
	for catalogRows.Next() {
		var row storage.SnapshotResourceCatalog // 当前素材目录
		if err := catalogRows.Scan(&row.ResourceType, &row.CatalogName, &row.SortOrder); err != nil {
			catalogRows.Close()
			return snapshot, err
		}
		snapshot.ResourceCatalogs = append(snapshot.ResourceCatalogs, row)
	}
	if err := catalogRows.Err(); err != nil {
		catalogRows.Close()
		return snapshot, err
	}
	catalogRows.Close()

	const resourceQuery = `
SELECT
	resource_id,
	resource_type,
	catalog_name,
	catalog_sort_order,
	resource_sort_order,
	name,
	url,
	size,
	uploaded_at,
	width,
	height,
	spine_id
FROM editor_resources
WHERE game_external_id = ?
ORDER BY resource_type ASC, catalog_sort_order ASC, resource_sort_order ASC, id ASC
`
	resourceRows, err := tx.QueryContext(ctx, resourceQuery, gameID)
	if err != nil {
		return snapshot, err
	}
	for resourceRows.Next() {
		var row storage.SnapshotResource // 当前素材条目
		if err := resourceRows.Scan(
			&row.ResourceID,
			&row.ResourceType,
			&row.CatalogName,
			&row.CatalogSortOrder,
			&row.ResourceSortOrder,
			&row.Name,
			&row.URL,
			&row.Size,
			&row.UploadedAt,
			&row.Width,
			&row.Height,
			&row.SpineID,
		); err != nil {
			resourceRows.Close()
			return snapshot, err
		}
		snapshot.Resources = append(snapshot.Resources, row)
	}
	if err := resourceRows.Err(); err != nil {
		resourceRows.Close()
		return snapshot, err
	}
	resourceRows.Close()

	const spineQuery = `
SELECT spine_id, cover_resource_id, atlas_resource_id, json_resource_id, pics_json, width, height
FROM editor_spines
WHERE game_external_id = ?
ORDER BY spine_id ASC
`
	spineRows, err := tx.QueryContext(ctx, spineQuery, gameID)
	if err != nil {
		return snapshot, err
	}
	for spineRows.Next() {
		var row storage.SnapshotSpine // 当前 Spine 组装结果
		if err := spineRows.Scan(
			&row.SpineID,
			&row.CoverResourceID,
			&row.AtlasResourceID,
			&row.JSONResourceID,
			&row.PicsJSON,
			&row.Width,
			&row.Height,
		); err != nil {
			spineRows.Close()
			return snapshot, err
		}
		snapshot.Spines = append(snapshot.Spines, row)
	}
	if err := spineRows.Err(); err != nil {
		spineRows.Close()
		return snapshot, err
	}
	spineRows.Close()

	const variableCatalogQuery = `
SELECT catalog_id, variable_type, name, sort_order
FROM editor_variable_catalogs
WHERE game_external_id = ?
ORDER BY variable_type ASC, sort_order ASC, id ASC
`
	variableCatalogRows, err := tx.QueryContext(ctx, variableCatalogQuery, gameID)
	if err != nil {
		return snapshot, err
	}
	for variableCatalogRows.Next() {
		var row storage.SnapshotVariableCatalog // 当前变量分组
		if err := variableCatalogRows.Scan(&row.CatalogID, &row.VariableType, &row.Name, &row.SortOrder); err != nil {
			variableCatalogRows.Close()
			return snapshot, err
		}
		snapshot.VariableCatalogs = append(snapshot.VariableCatalogs, row)
	}
	if err := variableCatalogRows.Err(); err != nil {
		variableCatalogRows.Close()
		return snapshot, err
	}
	variableCatalogRows.Close()

	const variableQuery = `
SELECT
	variable_id,
	variable_type,
	catalog_id,
	var_key,
	number_value,
	rand_max,
	rand_min,
	string_value,
	comment,
	value_type,
	flag,
	sort_order
FROM editor_variables
WHERE game_external_id = ?
ORDER BY variable_type ASC, catalog_id ASC, sort_order ASC, id ASC
`
	variableRows, err := tx.QueryContext(ctx, variableQuery, gameID)
	if err != nil {
		return snapshot, err
	}
	for variableRows.Next() {
		var row storage.SnapshotVariable // 当前变量
		if err := variableRows.Scan(
			&row.VariableID,
			&row.VariableType,
			&row.CatalogID,
			&row.VarKey,
			&row.NumberValue,
			&row.RandMax,
			&row.RandMin,
			&row.StringValue,
			&row.Comment,
			&row.ValueType,
			&row.Flag,
			&row.SortOrder,
		); err != nil {
			variableRows.Close()
			return snapshot, err
		}
		snapshot.Variables = append(snapshot.Variables, row)
	}
	if err := variableRows.Err(); err != nil {
		variableRows.Close()
		return snapshot, err
	}
	variableRows.Close()

	const arrayQuery = `
SELECT array_id, array_type, name, value_type, max_count, sort_order
FROM editor_arrays
WHERE game_external_id = ?
ORDER BY array_type ASC, sort_order ASC, id ASC
`
	arrayRows, err := tx.QueryContext(ctx, arrayQuery, gameID)
	if err != nil {
		return snapshot, err
	}
	for arrayRows.Next() {
		var row storage.SnapshotArray // 当前数组定义
		if err := arrayRows.Scan(&row.ArrayID, &row.ArrayType, &row.Name, &row.ValueType, &row.MaxCount, &row.SortOrder); err != nil {
			arrayRows.Close()
			return snapshot, err
		}
		snapshot.Arrays = append(snapshot.Arrays, row)
	}
	if err := arrayRows.Err(); err != nil {
		arrayRows.Close()
		return snapshot, err
	}
	arrayRows.Close()

	const arrayItemQuery = `
SELECT
	item_id,
	array_type,
	array_id,
	number_value,
	rand_max,
	rand_min,
	string_value,
	comment,
	value_type,
	flag,
	sort_order
FROM editor_array_items
WHERE game_external_id = ?
ORDER BY array_type ASC, array_id ASC, sort_order ASC, id ASC
`
	arrayItemRows, err := tx.QueryContext(ctx, arrayItemQuery, gameID)
	if err != nil {
		return snapshot, err
	}
	for arrayItemRows.Next() {
		var row storage.SnapshotArrayItem // 当前数组项
		if err := arrayItemRows.Scan(
			&row.ItemID,
			&row.ArrayType,
			&row.ArrayID,
			&row.NumberValue,
			&row.RandMax,
			&row.RandMin,
			&row.StringValue,
			&row.Comment,
			&row.ValueType,
			&row.Flag,
			&row.SortOrder,
		); err != nil {
			arrayItemRows.Close()
			return snapshot, err
		}
		snapshot.ArrayItems = append(snapshot.ArrayItems, row)
	}
	if err := arrayItemRows.Err(); err != nil {
		arrayItemRows.Close()
		return snapshot, err
	}
	arrayItemRows.Close()

	const commodityQuery = `
SELECT
	product_id,
	product_type,
	` + "`type`" + `,
	name,
	price_coins,
	price_coupons,
	buy_num,
	effect_json,
	sort_order
FROM editor_commodities
WHERE game_external_id = ?
ORDER BY product_type ASC, sort_order ASC, id ASC
`
	commodityRows, err := tx.QueryContext(ctx, commodityQuery, gameID)
	if err != nil {
		return snapshot, err
	}
	for commodityRows.Next() {
		var row storage.SnapshotCommodity // 当前商品
		if err := commodityRows.Scan(
			&row.ProductID,
			&row.ProductType,
			&row.Type,
			&row.Name,
			&row.PriceCoins,
			&row.PriceCoupons,
			&row.BuyNum,
			&row.EffectJSON,
			&row.SortOrder,
		); err != nil {
			commodityRows.Close()
			return snapshot, err
		}
		snapshot.Commodities = append(snapshot.Commodities, row)
	}
	if err := commodityRows.Err(); err != nil {
		commodityRows.Close()
		return snapshot, err
	}
	commodityRows.Close()

	return snapshot, nil
}
