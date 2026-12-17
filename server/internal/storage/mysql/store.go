package mysql

import (
	"context"
	"crypto/rand"
	"database/sql"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"strings"

	"avg-editor-html/server/internal/storage"
)

// Store 负责把首批接口映射到 MySQL 查询。
type Store struct {
	db *sql.DB // 共享连接池
}

// NewStore 创建 MySQL 仓储实现。
func NewStore(db *sql.DB) *Store {
	return &Store{db: db}
}

// GetGameInfo 查询作品基础信息。
func (s *Store) GetGameInfo(ctx context.Context, gameID string) (storage.GameInfo, error) {
	const query = `
SELECT
	external_id,
	resolution,
	game_name,
	game_traditional_name,
	game_english_name,
	game_lang,
	owner_user_id
FROM editor_games
WHERE external_id = ?
LIMIT 1
`

	var game storage.GameInfo // 作品基础信息
	err := s.db.QueryRowContext(ctx, query, gameID).Scan(
		&game.ID,
		&game.Resolution,
		&game.GameName,
		&game.GameTraditionalName,
		&game.GameEnglishName,
		&game.GameLang,
		&game.OwnerUserID,
	)
	if errors.Is(err, sql.ErrNoRows) {
		return storage.GameInfo{}, storage.ErrGameNotFound
	}
	if err != nil {
		return storage.GameInfo{}, err
	}

	return game, nil
}

// GetTeamLogin 查询当前用户进入作品时的团队身份。
func (s *Store) GetTeamLogin(ctx context.Context, gameID string, userID string) (storage.TeamLogin, error) {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return storage.TeamLogin{}, err
	}

	const query = `
SELECT authority
FROM editor_team_members
WHERE game_external_id = ? AND user_id = ?
LIMIT 1
`

	var authority int // 团队成员权限
	err := s.db.QueryRowContext(ctx, query, gameID, userID).Scan(&authority)
	if errors.Is(err, sql.ErrNoRows) {
		return storage.TeamLogin{
			Authority: 0,     // 非团队成员按单人作品处理
			Team:      false, // 避免前端误触发协作流程
		}, nil
	}
	if err != nil {
		return storage.TeamLogin{}, err
	}

	return storage.TeamLogin{
		Authority: authority, // 前端会直接消费这个值
		Team:      true,      // 命中成员表时按团队态进入
	}, nil
}

// ListFonts 返回编辑器字体列表。
func (s *Store) ListFonts(ctx context.Context) ([]storage.Font, error) {
	const query = `
SELECT name, url
FROM editor_fonts
ORDER BY sort_order ASC, id ASC
`

	rows, err := s.db.QueryContext(ctx, query)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	fonts := make([]storage.Font, 0, 8) // 首屏字体通常数量有限
	for rows.Next() {
		var font storage.Font // 当前行字体记录
		if err := rows.Scan(&font.Name, &font.URL); err != nil {
			return nil, err
		}
		fonts = append(fonts, font)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	return fonts, nil
}

// GetTreeDocument 查询指定作品和类型的目录 JSON 文本。
func (s *Store) GetTreeDocument(ctx context.Context, gameID string, treeKind string) (string, error) {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return "", err
	}

	const query = `
SELECT data
FROM editor_tree_documents
WHERE game_external_id = ? AND tree_kind = ?
LIMIT 1
`

	var data string // 目录 JSON 文本
	err := s.db.QueryRowContext(ctx, query, gameID, treeKind).Scan(&data)
	if errors.Is(err, sql.ErrNoRows) {
		return "null", nil
	}
	if err != nil {
		return "", err
	}

	return data, nil
}

// GetNodeContent 查询指定节点的详情内容。
func (s *Store) GetNodeContent(ctx context.Context, nodeID string, contentKind string) (string, bool, error) {
	const query = `
SELECT data
FROM editor_node_contents
WHERE node_id = ? AND content_kind = ?
LIMIT 1
`

	var data string // 节点详情内容
	err := s.db.QueryRowContext(ctx, query, nodeID, contentKind).Scan(&data)
	if errors.Is(err, sql.ErrNoRows) {
		return "", false, nil
	}
	if err != nil {
		return "", false, err
	}

	return data, true, nil
}

// ListUINodeContents 查询指定作品下的 UI 详情映射。
func (s *Store) ListUINodeContents(ctx context.Context, gameID string, ids []string) (map[string]string, error) {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return nil, err
	}

	args := []any{gameID, storage.TreeKindUI} // 查询参数
	queryBuilder := strings.Builder{}         // 动态拼接批量查询 SQL
	queryBuilder.WriteString(`
SELECT node_id, data
FROM editor_node_contents
WHERE game_external_id = ? AND content_kind = ?
`)

	if len(ids) > 0 {
		queryBuilder.WriteString("AND node_id IN (")
		for index, nodeID := range ids {
			if index > 0 {
				queryBuilder.WriteString(",")
			}
			queryBuilder.WriteString("?")
			args = append(args, nodeID)
		}
		queryBuilder.WriteString(")\n")
	}
	queryBuilder.WriteString("ORDER BY node_id ASC")

	rows, err := s.db.QueryContext(ctx, queryBuilder.String(), args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	result := make(map[string]string) // UI 详情返回映射
	for rows.Next() {
		var nodeID string // 节点 ID
		var data string   // 节点详情 JSON 文本
		if err := rows.Scan(&nodeID, &data); err != nil {
			return nil, err
		}
		result[nodeID] = data
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	return result, nil
}

// ListStoryContents 查询指定作品下的剧情正文映射，ids 为空时返回全部。
func (s *Store) ListStoryContents(ctx context.Context, gameID string, ids []string) (map[string]string, error) {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return nil, err
	}

	args := []any{gameID, storage.TreeKindStory} // 查询参数
	queryBuilder := strings.Builder{}            // 动态拼接批量查询 SQL
	queryBuilder.WriteString(`
SELECT node_id, data
FROM editor_node_contents
WHERE game_external_id = ? AND content_kind = ?
`)

	if len(ids) > 0 {
		queryBuilder.WriteString("AND node_id IN (")
		for index, nodeID := range ids {
			if index > 0 {
				queryBuilder.WriteString(",")
			}
			queryBuilder.WriteString("?")
			args = append(args, nodeID)
		}
		queryBuilder.WriteString(")\n")
	}
	queryBuilder.WriteString("ORDER BY node_id ASC")

	rows, err := s.db.QueryContext(ctx, queryBuilder.String(), args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	result := make(map[string]string) // 剧情正文返回映射
	for rows.Next() {
		var nodeID string // 节点 ID
		var data string   // 剧情正文文本
		if err := rows.Scan(&nodeID, &data); err != nil {
			return nil, err
		}
		result[nodeID] = data
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	return result, nil
}

// CreateUINode 创建新的 UI 节点，并预留可 JSON.parse 的默认正文。
func (s *Store) CreateUINode(ctx context.Context, gameID string, data string) (string, error) {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return "", err
	}

	if strings.TrimSpace(data) == "" {
		data = "null" // 未初始化 UI 详情时，让前端走 JSON.parse("null") 的默认回退。
	}

	nodeID, err := newNodeID()
	if err != nil {
		return "", err
	}

	const query = `
INSERT INTO editor_node_contents (node_id, game_external_id, content_kind, data, word_count)
VALUES (?, ?, ?, ?, 0)
`

	if _, err := s.db.ExecContext(ctx, query, nodeID, gameID, storage.TreeKindUI, data); err != nil {
		return "", err
	}

	return nodeID, nil
}

// CopyUINode 复制一个现有 UI 节点正文并返回新的节点 ID。
func (s *Store) CopyUINode(ctx context.Context, nodeID string) (string, error) {
	const sourceQuery = `
SELECT game_external_id, data
FROM editor_node_contents
WHERE node_id = ? AND content_kind = ?
LIMIT 1
`

	var gameID string // 原始 UI 所属作品 ID
	var data string   // 原始 UI 详情 JSON 文本
	err := s.db.QueryRowContext(ctx, sourceQuery, nodeID, storage.TreeKindUI).Scan(&gameID, &data)
	if errors.Is(err, sql.ErrNoRows) {
		return "", fmt.Errorf("ui node %s not found", nodeID)
	}
	if err != nil {
		return "", err
	}

	newNodeID, err := newNodeID()
	if err != nil {
		return "", err
	}

	const insertQuery = `
INSERT INTO editor_node_contents (node_id, game_external_id, content_kind, data, word_count)
VALUES (?, ?, ?, ?, 0)
`

	if _, err := s.db.ExecContext(ctx, insertQuery, newNodeID, gameID, storage.TreeKindUI, data); err != nil {
		return "", err
	}

	return newNodeID, nil
}

// FindUIGameID 通过 UI 节点 ID 反查所属作品 ID。
func (s *Store) FindUIGameID(ctx context.Context, nodeID string) (string, bool, error) {
	const contentQuery = `
SELECT game_external_id
FROM editor_node_contents
WHERE node_id = ? AND content_kind = ?
LIMIT 1
`

	var gameID string // UI 正文记录关联的作品 ID
	err := s.db.QueryRowContext(ctx, contentQuery, nodeID, storage.TreeKindUI).Scan(&gameID)
	if err == nil {
		return gameID, true, nil
	}
	if err != nil && !errors.Is(err, sql.ErrNoRows) {
		return "", false, err
	}

	const treeQuery = `
SELECT game_external_id
FROM editor_tree_documents
WHERE tree_kind = ? AND data LIKE ?
LIMIT 1
`

	likePattern := `%"` + nodeID + `"%` // 尚未保存正文的 UI 节点，通过树结构反查作品归属
	err = s.db.QueryRowContext(ctx, treeQuery, storage.TreeKindUI, likePattern).Scan(&gameID)
	if errors.Is(err, sql.ErrNoRows) {
		return "", false, nil
	}
	if err != nil {
		return "", false, err
	}

	return gameID, true, nil
}

// CreateCodeNode 创建新的函数节点并预留空正文。
func (s *Store) CreateCodeNode(ctx context.Context, gameID string) (string, error) {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return "", err
	}

	nodeID, err := newNodeID()
	if err != nil {
		return "", err
	}

	const query = `
INSERT INTO editor_node_contents (node_id, game_external_id, content_kind, data, word_count)
VALUES (?, ?, ?, '', 0)
`

	if _, err := s.db.ExecContext(ctx, query, nodeID, gameID, storage.TreeKindCode); err != nil {
		return "", err
	}

	return nodeID, nil
}

// CreateStoryNode 创建新的剧情节点并预留空正文。
func (s *Store) CreateStoryNode(ctx context.Context, gameID string) (string, error) {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return "", err
	}

	nodeID, err := newNodeID()
	if err != nil {
		return "", err
	}

	const query = `
INSERT INTO editor_node_contents (node_id, game_external_id, content_kind, data, word_count)
VALUES (?, ?, ?, '', 0)
`

	if _, err := s.db.ExecContext(ctx, query, nodeID, gameID, storage.TreeKindStory); err != nil {
		return "", err
	}

	return nodeID, nil
}

// SaveTreeDocument 覆盖保存指定作品和类型的目录 JSON。
func (s *Store) SaveTreeDocument(ctx context.Context, gameID string, treeKind string, data string) error {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return err
	}

	const query = `
INSERT INTO editor_tree_documents (game_external_id, tree_kind, data)
VALUES (?, ?, ?)
ON DUPLICATE KEY UPDATE
	data = VALUES(data)
`

	_, err := s.db.ExecContext(ctx, query, gameID, treeKind, data)
	return err
}

// SaveUIContent 更新 UI 表单 JSON 文本。
func (s *Store) SaveUIContent(ctx context.Context, nodeID string, data string) error {
	const query = `
UPDATE editor_node_contents
SET data = ?
WHERE node_id = ? AND content_kind = ?
`

	result, err := s.db.ExecContext(ctx, query, data, nodeID, storage.TreeKindUI)
	if err != nil {
		return err
	}
	rowsAffected, err := result.RowsAffected()
	if err != nil {
		return err
	}
	if rowsAffected == 0 {
		return fmt.Errorf("ui node %s not found", nodeID)
	}

	return nil
}

// SaveCodeContent 更新函数正文。
func (s *Store) SaveCodeContent(ctx context.Context, nodeID string, data string) error {
	const query = `
UPDATE editor_node_contents
SET data = ?
WHERE node_id = ? AND content_kind = ?
`

	result, err := s.db.ExecContext(ctx, query, data, nodeID, storage.TreeKindCode)
	if err != nil {
		return err
	}
	rowsAffected, err := result.RowsAffected()
	if err != nil {
		return err
	}
	if rowsAffected == 0 {
		return fmt.Errorf("code node %s not found", nodeID)
	}

	return nil
}

// SaveStoryContent 更新剧情正文和字数。
func (s *Store) SaveStoryContent(ctx context.Context, nodeID string, data string, wordCount int) error {
	const query = `
UPDATE editor_node_contents
SET data = ?, word_count = ?
WHERE node_id = ? AND content_kind = ?
`

	result, err := s.db.ExecContext(ctx, query, data, wordCount, nodeID, storage.TreeKindStory)
	if err != nil {
		return err
	}
	rowsAffected, err := result.RowsAffected()
	if err != nil {
		return err
	}
	if rowsAffected == 0 {
		return fmt.Errorf("story node %s not found", nodeID)
	}

	return nil
}

// ListStoryWordCounts 返回指定作品下全部剧情字数字典。
func (s *Store) ListStoryWordCounts(ctx context.Context, gameID string) (map[string]int, error) {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return nil, err
	}

	const query = `
SELECT node_id, word_count
FROM editor_node_contents
WHERE game_external_id = ? AND content_kind = ?
ORDER BY node_id ASC
`

	rows, err := s.db.QueryContext(ctx, query, gameID, storage.TreeKindStory)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	result := make(map[string]int) // 剧情字数字典
	for rows.Next() {
		var nodeID string // 节点 ID
		var wordCount int // 当前节点字数
		if err := rows.Scan(&nodeID, &wordCount); err != nil {
			return nil, err
		}
		result[nodeID] = wordCount
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	return result, nil
}

// DeleteUIContent 删除指定 UI 节点正文。
func (s *Store) DeleteUIContent(ctx context.Context, nodeID string) error {
	const query = `
DELETE FROM editor_node_contents
WHERE node_id = ? AND content_kind = ?
`

	_, err := s.db.ExecContext(ctx, query, nodeID, storage.TreeKindUI)
	return err
}

// DeleteCodeContent 删除指定函数节点正文。
func (s *Store) DeleteCodeContent(ctx context.Context, nodeID string) error {
	const query = `
DELETE FROM editor_node_contents
WHERE node_id = ? AND content_kind = ?
`

	_, err := s.db.ExecContext(ctx, query, nodeID, storage.TreeKindCode)
	return err
}

// DeleteStoryContent 删除指定剧情节点正文。
func (s *Store) DeleteStoryContent(ctx context.Context, nodeID string) error {
	const query = `
DELETE FROM editor_node_contents
WHERE node_id = ? AND content_kind = ?
`

	_, err := s.db.ExecContext(ctx, query, nodeID, storage.TreeKindStory)
	return err
}

// GetGameDocument 查询指定作品下的作品级文档字符串。
func (s *Store) GetGameDocument(ctx context.Context, gameID string, documentKind string) (string, error) {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return "", err
	}

	const query = `
SELECT data
FROM editor_game_documents
WHERE game_external_id = ? AND document_kind = ?
LIMIT 1
`

	var data string // 作品级文档内容
	err := s.db.QueryRowContext(ctx, query, gameID, documentKind).Scan(&data)
	if errors.Is(err, sql.ErrNoRows) {
		return "", nil
	}
	if err != nil {
		return "", err
	}

	return data, nil
}

// SaveGameDocument 保存指定作品下的作品级文档字符串。
func (s *Store) SaveGameDocument(ctx context.Context, gameID string, documentKind string, data string) error {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return err
	}

	const query = `
INSERT INTO editor_game_documents (game_external_id, document_kind, data)
VALUES (?, ?, ?)
ON DUPLICATE KEY UPDATE
	data = VALUES(data)
`

	_, err := s.db.ExecContext(ctx, query, gameID, documentKind, data)
	return err
}

// ListFavorItems 返回指定作品下的常用组件列表。
func (s *Store) ListFavorItems(ctx context.Context, gameID string) ([]string, error) {
	data, err := s.GetGameDocument(ctx, gameID, storage.DocumentKindFavor)
	if err != nil {
		return nil, err
	}
	if data == "" {
		return []string{}, nil
	}

	items := make([]string, 0) // 常用组件数组
	if err := json.Unmarshal([]byte(data), &items); err != nil {
		return nil, err
	}

	return items, nil
}

// AddFavorItem 追加一条常用组件，已存在时保持幂等。
func (s *Store) AddFavorItem(ctx context.Context, gameID string, name string) error {
	name = strings.TrimSpace(name)
	if name == "" {
		return fmt.Errorf("missing favor name")
	}

	items, err := s.ListFavorItems(ctx, gameID)
	if err != nil {
		return err
	}
	for _, item := range items {
		if item == name {
			return nil // 已存在时直接返回，避免重复写入
		}
	}

	items = append(items, name)         // 追加新的常用组件名
	payload, err := json.Marshal(items) // 回写为前端当前消费的 JSON 数组
	if err != nil {
		return err
	}

	return s.SaveGameDocument(ctx, gameID, storage.DocumentKindFavor, string(payload))
}

// DeleteFavorItem 删除一条常用组件，缺失时保持幂等。
func (s *Store) DeleteFavorItem(ctx context.Context, gameID string, name string) error {
	name = strings.TrimSpace(name)
	if name == "" {
		return fmt.Errorf("missing favor name")
	}

	items, err := s.ListFavorItems(ctx, gameID)
	if err != nil {
		return err
	}

	filtered := make([]string, 0, len(items)) // 删除后的常用组件数组
	for _, item := range items {
		if item != name {
			filtered = append(filtered, item)
		}
	}

	payload, err := json.Marshal(filtered) // 回写为前端当前消费的 JSON 数组
	if err != nil {
		return err
	}

	return s.SaveGameDocument(ctx, gameID, storage.DocumentKindFavor, string(payload))
}

// ListVariableGroups 返回指定作品和类型下的变量分组列表。
func (s *Store) ListVariableGroups(ctx context.Context, gameID string, variableType int) ([]storage.VariableGroup, error) {
	if variableType == storage.VariableTypeSystem {
		return storage.SystemVariableGroups(), nil // 系统变量当前按只读内置列表返回
	}
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return nil, err
	}
	if err := s.ensureDefaultVariableCatalog(ctx, gameID, variableType); err != nil {
		return nil, err
	}

	const catalogQuery = `
SELECT catalog_id, name
FROM editor_variable_catalogs
WHERE game_external_id = ? AND variable_type = ?
ORDER BY sort_order ASC, id ASC
`

	rows, err := s.db.QueryContext(ctx, catalogQuery, gameID, variableType)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	groupMap := make(map[string]*storage.VariableGroup) // 按分组 ID 聚合变量
	order := make([]string, 0)                          // 记录分组顺序
	for rows.Next() {
		var catalogID string // 当前分组 ID
		var name string      // 当前分组名称
		if err := rows.Scan(&catalogID, &name); err != nil {
			return nil, err
		}
		groupMap[catalogID] = &storage.VariableGroup{
			ID:       catalogID,
			Label:    name,
			Children: []storage.Variable{},
		}
		order = append(order, catalogID)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	const variableQuery = `
SELECT variable_id, catalog_id, var_key, number_value, rand_max, rand_min, string_value, comment, value_type, flag
FROM editor_variables
WHERE game_external_id = ? AND variable_type = ?
ORDER BY sort_order ASC, id ASC
`

	varRows, err := s.db.QueryContext(ctx, variableQuery, gameID, variableType)
	if err != nil {
		return nil, err
	}
	defer varRows.Close()

	for varRows.Next() {
		var item storage.Variable // 当前变量记录
		if err := varRows.Scan(
			&item.ID,
			&item.CatalogID,
			&item.Key,
			&item.NumberValue,
			&item.RandMax,
			&item.RandMin,
			&item.StringValue,
			&item.Comment,
			&item.ValueType,
			&item.Flag,
		); err != nil {
			return nil, err
		}

		group, ok := groupMap[item.CatalogID]
		if !ok {
			continue // 避免脏数据导致读取失败，后续验收再补清理策略
		}
		group.Children = append(group.Children, item)
	}
	if err := varRows.Err(); err != nil {
		return nil, err
	}

	result := make([]storage.VariableGroup, 0, len(order)) // 按目录顺序输出变量分组
	for _, catalogID := range order {
		result = append(result, *groupMap[catalogID])
	}

	return result, nil
}

// CreateVariableCatalog 创建一个变量分组；同名分组按幂等处理。
func (s *Store) CreateVariableCatalog(ctx context.Context, gameID string, variableType int, name string) error {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return err
	}

	name = strings.TrimSpace(name)
	if name == "" {
		return fmt.Errorf("missing variable catalog name")
	}

	catalogID, err := newNodeID()
	if err != nil {
		return err
	}
	nextSort, err := s.nextVariableCatalogSortOrder(ctx, gameID, variableType)
	if err != nil {
		return err
	}

	const query = `
INSERT INTO editor_variable_catalogs (
	catalog_id,
	game_external_id,
	variable_type,
	name,
	sort_order
)
VALUES (?, ?, ?, ?, ?)
ON DUPLICATE KEY UPDATE name = VALUES(name)
`

	_, err = s.db.ExecContext(ctx, query, catalogID, gameID, variableType, name, nextSort)
	return err
}

// RenameVariableCatalog 重命名指定变量分组。
func (s *Store) RenameVariableCatalog(ctx context.Context, catalogID string, name string) error {
	catalogID = strings.TrimSpace(catalogID)
	name = strings.TrimSpace(name)
	if catalogID == "" || name == "" {
		return fmt.Errorf("missing variable catalog fields")
	}

	var currentName string // 当前分组名称
	if err := s.db.QueryRowContext(ctx, `
SELECT name
FROM editor_variable_catalogs
WHERE catalog_id = ?
LIMIT 1
`, catalogID).Scan(&currentName); err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return fmt.Errorf("variable catalog %s not found", catalogID)
		}
		return err
	}
	if currentName == "default" {
		return nil // 默认分组不开放改名，保持前端现状
	}

	const query = `
UPDATE editor_variable_catalogs
SET name = ?
WHERE catalog_id = ?
`

	_, err := s.db.ExecContext(ctx, query, name, catalogID)
	return err
}

// DeleteVariableCatalog 删除指定变量分组及其内部变量。
func (s *Store) DeleteVariableCatalog(ctx context.Context, catalogID string) error {
	catalogID = strings.TrimSpace(catalogID)
	if catalogID == "" {
		return fmt.Errorf("missing variable catalog id")
	}

	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()

	var currentName string // 当前分组名称
	if err := tx.QueryRowContext(ctx, `
SELECT name
FROM editor_variable_catalogs
WHERE catalog_id = ?
LIMIT 1
`, catalogID).Scan(&currentName); err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return fmt.Errorf("variable catalog %s not found", catalogID)
		}
		return err
	}
	if currentName == "default" {
		return nil // 默认分组不开放删除，保持前端现状
	}

	if _, err := tx.ExecContext(ctx, `
DELETE FROM editor_variables
WHERE catalog_id = ?
`, catalogID); err != nil {
		return err
	}
	if _, err := tx.ExecContext(ctx, `
DELETE FROM editor_variable_catalogs
WHERE catalog_id = ?
`, catalogID); err != nil {
		return err
	}

	return tx.Commit()
}

// CreateVariable 创建一条变量记录。
func (s *Store) CreateVariable(ctx context.Context, gameID string, variableType int, item storage.Variable) (string, error) {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return "", err
	}

	item.CatalogID = strings.TrimSpace(item.CatalogID)
	if item.CatalogID == "" || strings.TrimSpace(item.Key) == "" {
		return "", fmt.Errorf("missing variable fields")
	}

	targetCatalog, err := s.getVariableCatalog(ctx, item.CatalogID)
	if err != nil {
		return "", err
	}
	if targetCatalog.GameID != gameID || targetCatalog.VariableType != variableType {
		return "", fmt.Errorf("variable catalog %s does not belong to game %s type %d", item.CatalogID, gameID, variableType)
	}

	variableID, err := newNodeID()
	if err != nil {
		return "", err
	}
	nextSort, err := s.nextVariableSortOrder(ctx, item.CatalogID)
	if err != nil {
		return "", err
	}

	const query = `
INSERT INTO editor_variables (
	variable_id,
	game_external_id,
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
)
VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`

	_, err = s.db.ExecContext(
		ctx,
		query,
		variableID,
		gameID,
		variableType,
		item.CatalogID,
		strings.TrimSpace(item.Key),
		item.NumberValue,
		item.RandMax,
		item.RandMin,
		item.StringValue,
		item.Comment,
		item.ValueType,
		item.Flag,
		nextSort,
	)
	if err != nil {
		return "", err
	}

	return variableID, nil
}

// UpdateVariable 更新变量内容，并按 toCatalogId 决定是否同步换组。
func (s *Store) UpdateVariable(ctx context.Context, item storage.Variable, toCatalogID string) error {
	item.ID = strings.TrimSpace(item.ID)
	if item.ID == "" || strings.TrimSpace(item.Key) == "" {
		return fmt.Errorf("missing variable fields")
	}

	targetCatalogID := strings.TrimSpace(toCatalogID)
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()

	sourceInfo, err := s.getVariableRecordTx(ctx, tx, item.ID)
	if err != nil {
		return err
	}
	if targetCatalogID == "" {
		targetCatalogID = sourceInfo.CatalogID
	}

	targetCatalog, err := s.getVariableCatalogTx(ctx, tx, targetCatalogID)
	if err != nil {
		return err
	}
	if targetCatalog.GameID != sourceInfo.GameID || targetCatalog.VariableType != sourceInfo.VariableType {
		return fmt.Errorf("target variable catalog %s does not belong to source variable", targetCatalogID)
	}

	sortOrder := sourceInfo.SortOrder // 同组编辑时保留原排序
	if targetCatalogID != sourceInfo.CatalogID {
		sortOrder, err = s.nextVariableSortOrderTx(ctx, tx, targetCatalogID)
		if err != nil {
			return err
		}
	}

	const query = `
UPDATE editor_variables
SET catalog_id = ?, var_key = ?, number_value = ?, rand_max = ?, rand_min = ?, string_value = ?, comment = ?, value_type = ?, flag = ?, sort_order = ?
WHERE variable_id = ?
`

	if _, err := tx.ExecContext(
		ctx,
		query,
		targetCatalogID,
		strings.TrimSpace(item.Key),
		item.NumberValue,
		item.RandMax,
		item.RandMin,
		item.StringValue,
		item.Comment,
		item.ValueType,
		item.Flag,
		sortOrder,
		item.ID,
	); err != nil {
		return err
	}

	return tx.Commit()
}

// MoveVariable 把一条变量移动到新的分组。
func (s *Store) MoveVariable(ctx context.Context, variableID string, toCatalogID string) error {
	variableID = strings.TrimSpace(variableID)
	toCatalogID = strings.TrimSpace(toCatalogID)
	if variableID == "" || toCatalogID == "" {
		return fmt.Errorf("missing variable move fields")
	}

	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()

	sourceInfo, err := s.getVariableRecordTx(ctx, tx, variableID)
	if err != nil {
		return err
	}
	targetCatalog, err := s.getVariableCatalogTx(ctx, tx, toCatalogID)
	if err != nil {
		return err
	}
	if targetCatalog.GameID != sourceInfo.GameID || targetCatalog.VariableType != sourceInfo.VariableType {
		return fmt.Errorf("target variable catalog %s does not belong to source variable", toCatalogID)
	}
	if toCatalogID == sourceInfo.CatalogID {
		return nil
	}

	nextSort, err := s.nextVariableSortOrderTx(ctx, tx, toCatalogID)
	if err != nil {
		return err
	}

	if _, err := tx.ExecContext(ctx, `
UPDATE editor_variables
SET catalog_id = ?, sort_order = ?
WHERE variable_id = ?
`, toCatalogID, nextSort, variableID); err != nil {
		return err
	}

	return tx.Commit()
}

// DeleteVariable 删除一条变量记录。
func (s *Store) DeleteVariable(ctx context.Context, variableID string) error {
	variableID = strings.TrimSpace(variableID)
	if variableID == "" {
		return fmt.Errorf("missing variable id")
	}

	if _, err := s.db.ExecContext(ctx, `
DELETE FROM editor_variables
WHERE variable_id = ?
`, variableID); err != nil {
		return err
	}
	return nil
}

// ListArrayGroups 返回指定作品和类型下的数组定义列表。
func (s *Store) ListArrayGroups(ctx context.Context, gameID string, arrayType int) ([]storage.ArrayGroup, error) {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return nil, err
	}

	const groupQuery = `
SELECT array_id, name, value_type, max_count
FROM editor_arrays
WHERE game_external_id = ? AND array_type = ?
ORDER BY sort_order ASC, id ASC
`

	rows, err := s.db.QueryContext(ctx, groupQuery, gameID, arrayType)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	groupMap := make(map[string]*storage.ArrayGroup) // 按数组 ID 聚合数组项
	order := make([]string, 0)                       // 记录数组顺序
	for rows.Next() {
		var group storage.ArrayGroup // 当前数组定义
		if err := rows.Scan(&group.ID, &group.Label, &group.ValueType, &group.MaxCount); err != nil {
			return nil, err
		}
		group.Children = []storage.ArrayItem{}
		groupMap[group.ID] = &group
		order = append(order, group.ID)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	const itemQuery = `
SELECT item_id, array_id, number_value, rand_max, rand_min, string_value, comment, value_type, flag
FROM editor_array_items
WHERE game_external_id = ? AND array_type = ?
ORDER BY sort_order ASC, id ASC
`

	itemRows, err := s.db.QueryContext(ctx, itemQuery, gameID, arrayType)
	if err != nil {
		return nil, err
	}
	defer itemRows.Close()

	for itemRows.Next() {
		var item storage.ArrayItem // 当前数组项记录
		if err := itemRows.Scan(
			&item.ID,
			&item.CatalogID,
			&item.NumberValue,
			&item.RandMax,
			&item.RandMin,
			&item.StringValue,
			&item.Comment,
			&item.ValueType,
			&item.Flag,
		); err != nil {
			return nil, err
		}

		group, ok := groupMap[item.CatalogID]
		if !ok {
			continue // 忽略父数组缺失的脏数据，避免影响整页读取
		}
		group.Children = append(group.Children, item)
	}
	if err := itemRows.Err(); err != nil {
		return nil, err
	}

	result := make([]storage.ArrayGroup, 0, len(order)) // 按数组顺序输出结果
	for _, arrayID := range order {
		result = append(result, *groupMap[arrayID])
	}

	return result, nil
}

// CreateArrayGroup 新增一个数组定义；同名数组按幂等处理。
func (s *Store) CreateArrayGroup(ctx context.Context, gameID string, arrayType int, name string) error {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return err
	}

	name = strings.TrimSpace(name)
	if name == "" {
		return fmt.Errorf("missing array name")
	}

	arrayID, err := newNodeID()
	if err != nil {
		return err
	}
	nextSort, err := s.nextArrayGroupSortOrder(ctx, gameID, arrayType)
	if err != nil {
		return err
	}

	const query = `
INSERT INTO editor_arrays (
	array_id,
	game_external_id,
	array_type,
	name,
	value_type,
	max_count,
	sort_order
)
VALUES (?, ?, ?, ?, 1, 1, ?)
ON DUPLICATE KEY UPDATE name = VALUES(name)
`

	_, err = s.db.ExecContext(ctx, query, arrayID, gameID, arrayType, name, nextSort)
	return err
}

// ModifyArrayGroup 修改数组配置，并在缩容时删除尾部数组项。
func (s *Store) ModifyArrayGroup(ctx context.Context, arrayID string, valueType int, maxCount int) error {
	arrayID = strings.TrimSpace(arrayID)
	if arrayID == "" {
		return fmt.Errorf("missing array id")
	}
	if maxCount < 1 || maxCount > 50 {
		return fmt.Errorf("invalid maxCount %d", maxCount)
	}

	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()

	if _, err := s.getArrayGroupTx(ctx, tx, arrayID); err != nil {
		return err
	}
	if _, err := tx.ExecContext(ctx, `
UPDATE editor_arrays
SET value_type = ?, max_count = ?
WHERE array_id = ?
`, valueType, maxCount, arrayID); err != nil {
		return err
	}
	if _, err := tx.ExecContext(ctx, `
DELETE FROM editor_array_items
WHERE array_id = ? AND sort_order >= ?
`, arrayID, maxCount); err != nil {
		return err
	}
	if err := s.normalizeArrayItemSortOrdersTx(ctx, tx, arrayID); err != nil {
		return err
	}

	return tx.Commit()
}

// DeleteArrayGroup 删除整个数组定义及其数组项。
func (s *Store) DeleteArrayGroup(ctx context.Context, arrayID string) error {
	arrayID = strings.TrimSpace(arrayID)
	if arrayID == "" {
		return fmt.Errorf("missing array id")
	}

	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()

	if _, err := s.getArrayGroupTx(ctx, tx, arrayID); err != nil {
		return err
	}
	if _, err := tx.ExecContext(ctx, `
DELETE FROM editor_array_items
WHERE array_id = ?
`, arrayID); err != nil {
		return err
	}
	if _, err := tx.ExecContext(ctx, `
DELETE FROM editor_arrays
WHERE array_id = ?
`, arrayID); err != nil {
		return err
	}

	return tx.Commit()
}

// CreateArrayItem 新增一条数组项记录。
func (s *Store) CreateArrayItem(ctx context.Context, arrayType int, item storage.ArrayItem) (string, error) {
	item.CatalogID = strings.TrimSpace(item.CatalogID)
	if item.CatalogID == "" {
		return "", fmt.Errorf("missing array item fields")
	}

	group, err := s.getArrayGroup(ctx, item.CatalogID)
	if err != nil {
		return "", err
	}
	if group.ArrayType != arrayType {
		return "", fmt.Errorf("array %s does not match type %d", item.CatalogID, arrayType)
	}
	count, err := s.countArrayItems(ctx, item.CatalogID)
	if err != nil {
		return "", err
	}
	if count >= group.MaxCount {
		return "", fmt.Errorf("array %s exceeds maxCount %d", item.CatalogID, group.MaxCount)
	}

	itemID, err := newNodeID()
	if err != nil {
		return "", err
	}
	nextSort, err := s.nextArrayItemSortOrder(ctx, item.CatalogID)
	if err != nil {
		return "", err
	}

	const query = `
INSERT INTO editor_array_items (
	item_id,
	game_external_id,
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
)
VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`

	_, err = s.db.ExecContext(
		ctx,
		query,
		itemID,
		group.GameID,
		group.ArrayType,
		item.CatalogID,
		item.NumberValue,
		item.RandMax,
		item.RandMin,
		item.StringValue,
		item.Comment,
		item.ValueType,
		item.Flag,
		nextSort,
	)
	if err != nil {
		return "", err
	}

	return itemID, nil
}

// UpdateArrayItem 更新一条数组项记录。
func (s *Store) UpdateArrayItem(ctx context.Context, item storage.ArrayItem) error {
	item.ID = strings.TrimSpace(item.ID)
	item.CatalogID = strings.TrimSpace(item.CatalogID)
	if item.ID == "" {
		return fmt.Errorf("missing array item fields")
	}

	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()

	itemInfo, err := s.getArrayItemTx(ctx, tx, item.ID)
	if err != nil {
		return err
	}
	if item.CatalogID == "" {
		item.CatalogID = itemInfo.ArrayID
	}
	if item.CatalogID != itemInfo.ArrayID {
		return fmt.Errorf("array item %s cannot move across arrays", item.ID)
	}

	if _, err := tx.ExecContext(ctx, `
UPDATE editor_array_items
SET number_value = ?, rand_max = ?, rand_min = ?, string_value = ?, comment = ?, value_type = ?, flag = ?
WHERE item_id = ?
`, item.NumberValue, item.RandMax, item.RandMin, item.StringValue, item.Comment, item.ValueType, item.Flag, item.ID); err != nil {
		return err
	}

	return tx.Commit()
}

// DeleteArrayItem 删除一条数组项记录。
func (s *Store) DeleteArrayItem(ctx context.Context, itemID string) error {
	itemID = strings.TrimSpace(itemID)
	if itemID == "" {
		return fmt.Errorf("missing array item id")
	}

	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()

	itemInfo, err := s.getArrayItemTx(ctx, tx, itemID)
	if err != nil {
		return err
	}
	if _, err := tx.ExecContext(ctx, `
DELETE FROM editor_array_items
WHERE item_id = ?
`, itemID); err != nil {
		return err
	}
	if err := s.normalizeArrayItemSortOrdersTx(ctx, tx, itemInfo.ArrayID); err != nil {
		return err
	}

	return tx.Commit()
}

// ListResourceGroups 返回指定类型的资源分组列表。
func (s *Store) ListResourceGroups(ctx context.Context, gameID string, resourceType int) ([]storage.ResourceGroup, error) {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return nil, err
	}

	const catalogQuery = `
SELECT catalog_name
FROM editor_resource_catalogs
WHERE game_external_id = ? AND resource_type = ?
ORDER BY sort_order ASC, id ASC
`

	catalogRows, err := s.db.QueryContext(ctx, catalogQuery, gameID, resourceType)
	if err != nil {
		return nil, err
	}
	defer catalogRows.Close()

	groupMap := make(map[string]*storage.ResourceGroup) // 方便按目录名聚合资源
	order := make([]string, 0)                          // 记录目录顺序，先放显式目录
	for catalogRows.Next() {
		var catalogName string // 当前目录名
		if err := catalogRows.Scan(&catalogName); err != nil {
			return nil, err
		}
		groupMap[catalogName] = &storage.ResourceGroup{Label: catalogName}
		order = append(order, catalogName)
	}
	if err := catalogRows.Err(); err != nil {
		return nil, err
	}

	const resourceQuery = `
SELECT catalog_name, resource_id, name, url, size, uploaded_at, width, height, spine_id
FROM editor_resources
WHERE game_external_id = ? AND resource_type = ?
ORDER BY catalog_sort_order ASC, resource_sort_order ASC, id ASC
`

	resourceRows, err := s.db.QueryContext(ctx, resourceQuery, gameID, resourceType)
	if err != nil {
		return nil, err
	}
	defer resourceRows.Close()

	for resourceRows.Next() {
		var catalogName string        // 资源目录名
		var item storage.ResourceInfo // 当前资源
		var uploadedAt int64          // 上传时间戳
		if err := resourceRows.Scan(&catalogName, &item.ID, &item.Name, &item.URL, &item.Size, &uploadedAt, &item.Width, &item.Height, &item.SpineID); err != nil {
			return nil, err
		}
		item.Time = uploadedAt

		group, ok := groupMap[catalogName]
		if !ok {
			group = &storage.ResourceGroup{Label: catalogName} // 首次出现时创建新分组
			groupMap[catalogName] = group
			order = append(order, catalogName)
		}
		group.Children = append(group.Children, item)
	}
	if err := resourceRows.Err(); err != nil {
		return nil, err
	}

	result := make([]storage.ResourceGroup, 0, len(order)) // 按目录顺序输出分组
	for _, catalogName := range order {
		result = append(result, *groupMap[catalogName])
	}

	return result, nil
}

// ListResourcesByIDs 返回指定资源 ID 集合的详情列表。
func (s *Store) ListResourcesByIDs(ctx context.Context, gameID string, ids []string) ([]storage.ResourceInfo, error) {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return nil, err
	}
	normalizedIDs := normalizeIDs(ids) // 先去空去重，避免重复查询同一条资源
	if len(normalizedIDs) == 0 {
		return []storage.ResourceInfo{}, nil
	}

	directArgs := make([]any, 0, 1+len(normalizedIDs)) // 先按 resource_id 精确命中
	directArgs = append(directArgs, gameID)
	directQuery := strings.Builder{}
	directQuery.WriteString(`
SELECT resource_id, name, url, size, uploaded_at, width, height, spine_id
FROM editor_resources
WHERE game_external_id = ? AND resource_id IN (
`)
	for index, id := range normalizedIDs {
		if index > 0 {
			directQuery.WriteString(",")
		}
		directQuery.WriteString("?")
		directArgs = append(directArgs, id)
	}
	directQuery.WriteString(")\nORDER BY id ASC")

	rows, err := s.db.QueryContext(ctx, directQuery.String(), directArgs...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	directMap := make(map[string]storage.ResourceInfo, len(normalizedIDs)) // 按 resource_id 索引的精确命中结果
	for rows.Next() {
		var item storage.ResourceInfo // 当前资源
		var uploadedAt int64          // 上传时间戳
		if err := rows.Scan(&item.ID, &item.Name, &item.URL, &item.Size, &uploadedAt, &item.Width, &item.Height, &item.SpineID); err != nil {
			return nil, err
		}
		item.Time = uploadedAt
		directMap[item.ID] = item
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	result := make([]storage.ResourceInfo, 0, len(normalizedIDs)) // 按前端请求顺序返回资源详情
	missing := make([]string, 0, len(normalizedIDs))              // 未命中 resource_id 的请求 ID
	for _, id := range normalizedIDs {
		if item, ok := directMap[id]; ok {
			result = append(result, item)
			continue
		}
		missing = append(missing, id)
	}
	if len(missing) == 0 {
		return result, nil
	}

	fallbackArgs := make([]any, 0, 1+len(missing)) // 再按 spine_id 回退，只补未命中的请求
	fallbackArgs = append(fallbackArgs, gameID)
	fallbackQuery := strings.Builder{}
	fallbackQuery.WriteString(`
SELECT resource_id, name, url, size, uploaded_at, width, height, spine_id, resource_type
FROM editor_resources
WHERE game_external_id = ? AND spine_id IN (
`)
	for index, id := range missing {
		if index > 0 {
			fallbackQuery.WriteString(",")
		}
		fallbackQuery.WriteString("?")
		fallbackArgs = append(fallbackArgs, id)
	}
	fallbackQuery.WriteString(`
)
ORDER BY (resource_type = 8) DESC, id ASC
`)

	fallbackRows, err := s.db.QueryContext(ctx, fallbackQuery.String(), fallbackArgs...)
	if err != nil {
		return nil, err
	}
	defer fallbackRows.Close()

	fallbackMap := make(map[string]storage.ResourceInfo, len(missing)) // 只保留每个 spine_id 的首条最佳记录
	for fallbackRows.Next() {
		var item storage.ResourceInfo // 当前按 spine_id 回退命中的资源
		var uploadedAt int64          // 上传时间戳
		var resourceType int          // 用于优先挑选 type=8 的组级资源
		if err := fallbackRows.Scan(&item.ID, &item.Name, &item.URL, &item.Size, &uploadedAt, &item.Width, &item.Height, &item.SpineID, &resourceType); err != nil {
			return nil, err
		}
		item.Time = uploadedAt
		if _, exists := fallbackMap[item.SpineID]; exists {
			continue
		}
		fallbackMap[item.SpineID] = item
	}
	if err := fallbackRows.Err(); err != nil {
		return nil, err
	}

	for _, id := range missing {
		if item, ok := fallbackMap[id]; ok {
			result = append(result, item)
		}
	}

	return result, nil
}

// CreateResourceCatalogs 创建一个或多个素材分组；已存在的分组按幂等处理。
func (s *Store) CreateResourceCatalogs(ctx context.Context, gameID string, resourceType int, names []string) error {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return err
	}

	normalized := normalizeCatalogNames(names) // 去空、去重后的分组列表
	if len(normalized) == 0 {
		return nil
	}

	nextSort, err := s.nextCatalogSortOrder(ctx, gameID, resourceType)
	if err != nil {
		return err
	}

	for _, name := range normalized {
		const query = `
INSERT INTO editor_resource_catalogs (
	game_external_id,
	resource_type,
	catalog_name,
	sort_order
)
VALUES (?, ?, ?, ?)
ON DUPLICATE KEY UPDATE catalog_name = VALUES(catalog_name)
`
		if _, err := s.db.ExecContext(ctx, query, gameID, resourceType, name, nextSort); err != nil {
			return err
		}
		nextSort++
	}

	return nil
}

// RenameResourceCatalog 重命名素材分组。
func (s *Store) RenameResourceCatalog(ctx context.Context, gameID string, resourceType int, fromName string, toName string) error {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return err
	}

	fromName = strings.TrimSpace(fromName) // 旧分组名
	toName = strings.TrimSpace(toName)     // 新分组名
	if fromName == "" || toName == "" || fromName == toName {
		return nil
	}

	if err := s.CreateResourceCatalogs(ctx, gameID, resourceType, []string{fromName}); err != nil {
		return err
	}

	const updateCatalogQuery = `
UPDATE editor_resource_catalogs
SET catalog_name = ?
WHERE game_external_id = ? AND resource_type = ? AND catalog_name = ?
`
	if _, err := s.db.ExecContext(ctx, updateCatalogQuery, toName, gameID, resourceType, fromName); err != nil {
		return err
	}

	const updateResourceQuery = `
UPDATE editor_resources
SET catalog_name = ?
WHERE game_external_id = ? AND resource_type = ? AND catalog_name = ?
`
	_, err := s.db.ExecContext(ctx, updateResourceQuery, toName, gameID, resourceType, fromName)
	return err
}

// DeleteResourceCatalog 删除一个素材分组，并按前端文案一并删除组内素材。
func (s *Store) DeleteResourceCatalog(ctx context.Context, gameID string, resourceType int, name string) error {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return err
	}

	name = strings.TrimSpace(name) // 待删除的分组名
	if name == "" {
		return nil
	}
	if resourceType == 8 {
		spineIDs, err := s.listCatalogSpineIDs(ctx, gameID, name)
		if err != nil {
			return err
		}
		if err := s.deleteSpineResources(ctx, gameID, spineIDs); err != nil {
			return err
		}

		const deleteCatalogQuery = `
DELETE FROM editor_resource_catalogs
WHERE game_external_id = ? AND resource_type = ? AND catalog_name = ?
`
		_, err = s.db.ExecContext(ctx, deleteCatalogQuery, gameID, resourceType, name)
		return err
	}

	const deleteResourceQuery = `
DELETE FROM editor_resources
WHERE game_external_id = ? AND resource_type = ? AND catalog_name = ?
`
	if _, err := s.db.ExecContext(ctx, deleteResourceQuery, gameID, resourceType, name); err != nil {
		return err
	}

	const deleteCatalogQuery = `
DELETE FROM editor_resource_catalogs
WHERE game_external_id = ? AND resource_type = ? AND catalog_name = ?
`
	_, err := s.db.ExecContext(ctx, deleteCatalogQuery, gameID, resourceType, name)
	return err
}

// MoveResources 把一批资源移动到指定分组。
func (s *Store) MoveResources(ctx context.Context, gameID string, resourceType int, ids []string, catalogName string) error {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return err
	}

	catalogName = strings.TrimSpace(catalogName) // 目标分组名
	normalizedIDs := normalizeIDs(ids)           // 逗号分隔资源 ID 或 spineId
	if catalogName == "" || len(normalizedIDs) == 0 {
		return nil
	}
	if err := s.CreateResourceCatalogs(ctx, gameID, resourceType, []string{catalogName}); err != nil {
		return err
	}

	query, args := buildResourceIDFilterQuery(
		`
UPDATE editor_resources
SET catalog_name = ?
WHERE game_external_id = ? AND resource_type = ? AND (
`,
		")",
		gameID,
		resourceType,
		catalogName,
		normalizedIDs,
	)
	_, err := s.db.ExecContext(ctx, query, args...)
	return err
}

// DeleteResources 删除一批资源。
func (s *Store) DeleteResources(ctx context.Context, gameID string, resourceType int, ids []string) error {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return err
	}

	normalizedIDs := normalizeIDs(ids) // 逗号分隔资源 ID 或 spineId
	if len(normalizedIDs) == 0 {
		return nil
	}
	if resourceType == 8 {
		return s.deleteSpineResources(ctx, gameID, normalizedIDs)
	}

	query, args := buildResourceIDFilterQuery(
		`
DELETE FROM editor_resources
WHERE game_external_id = ? AND resource_type = ? AND (
`,
		")",
		gameID,
		resourceType,
		nil,
		normalizedIDs,
	)
	_, err := s.db.ExecContext(ctx, query, args...)
	return err
}

// RenameResource 更新资源展示名称；URL 保持不变，兼容历史引用。
func (s *Store) RenameResource(ctx context.Context, gameID string, resourceType int, id string, toName string) error {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return err
	}

	id = strings.TrimSpace(id)         // 资源 ID 或 spineId
	toName = strings.TrimSpace(toName) // 新展示名
	if id == "" || toName == "" {
		return nil
	}

	query, args := buildResourceIDFilterQuery(
		`
UPDATE editor_resources
SET name = ?
WHERE game_external_id = ? AND resource_type = ? AND (
`,
		")",
		gameID,
		resourceType,
		toName,
		[]string{id},
	)
	_, err := s.db.ExecContext(ctx, query, args...)
	return err
}

// SaveUploadedResource 保存一条已完成直传的素材元数据。
func (s *Store) SaveUploadedResource(ctx context.Context, resource storage.UploadedResource) error {
	if _, err := s.GetGameInfo(ctx, resource.GameID); err != nil {
		return err
	}

	catalogName := strings.TrimSpace(resource.CatalogName) // 当前阶段默认先进入 default 目录
	if catalogName == "" {
		catalogName = "default"
	}
	if err := s.CreateResourceCatalogs(ctx, resource.GameID, resource.ResourceType, []string{catalogName}); err != nil {
		return err
	}

	const query = `
INSERT INTO editor_resources (
	resource_id,
	game_external_id,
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
)
VALUES (?, ?, ?, ?, 0, 0, ?, ?, ?, ?, ?, ?, ?)
ON DUPLICATE KEY UPDATE
	resource_type = VALUES(resource_type),
	catalog_name = VALUES(catalog_name),
	name = VALUES(name),
	url = VALUES(url),
	size = VALUES(size),
	uploaded_at = VALUES(uploaded_at),
	width = VALUES(width),
	height = VALUES(height),
	spine_id = VALUES(spine_id)
`

	_, err := s.db.ExecContext(
		ctx,
		query,
		resource.ResourceID,
		resource.GameID,
		resource.ResourceType,
		catalogName,
		resource.Name,
		resource.URL,
		resource.Size,
		resource.UploadedAt,
		resource.Width,
		resource.Height,
		resource.SpineID,
	)
	return err
}

// CreateSpine 创建一个新的 Spine 组 ID，供前端后续上传子文件和保存组装结果。
func (s *Store) CreateSpine(ctx context.Context, gameID string) (string, error) {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return "", err
	}

	return newNodeID()
}

// SaveSpine 保存一组 Spine 资源关系，并同步维护一条 type=8 组级资源。
func (s *Store) SaveSpine(ctx context.Context, bundle storage.SpineBundle) error {
	if _, err := s.GetGameInfo(ctx, bundle.GameID); err != nil {
		return err
	}

	bundle.ID = strings.TrimSpace(bundle.ID)       // Spine 组 ID
	bundle.Cover = strings.TrimSpace(bundle.Cover) // 封面资源 ID
	bundle.Atlas = strings.TrimSpace(bundle.Atlas) // atlas 资源 ID
	bundle.JSON = strings.TrimSpace(bundle.JSON)   // json 资源 ID
	bundle.Pics = normalizeIDs(bundle.Pics)        // 清理空 pic ID，但保留前端顺序
	if bundle.ID == "" || bundle.Cover == "" || bundle.Atlas == "" || bundle.JSON == "" {
		return fmt.Errorf("invalid spine bundle")
	}

	coverInfo, err := s.getResourceByExactID(ctx, bundle.GameID, bundle.Cover) // 组级资源预览沿用封面图
	if err != nil {
		return err
	}
	if _, err := s.getResourceByExactID(ctx, bundle.GameID, bundle.Atlas); err != nil {
		return err
	}
	if _, err := s.getResourceByExactID(ctx, bundle.GameID, bundle.JSON); err != nil {
		return err
	}
	for _, picID := range bundle.Pics {
		if _, err := s.getResourceByExactID(ctx, bundle.GameID, picID); err != nil {
			return err
		}
	}

	picsJSON, err := json.Marshal(bundle.Pics) // MySQL 中保留数组顺序，供 querySpineApi 原样返回
	if err != nil {
		return err
	}

	const spineQuery = `
INSERT INTO editor_spines (
	spine_id,
	game_external_id,
	cover_resource_id,
	atlas_resource_id,
	json_resource_id,
	pics_json,
	width,
	height
)
VALUES (?, ?, ?, ?, ?, ?, ?, ?)
ON DUPLICATE KEY UPDATE
	cover_resource_id = VALUES(cover_resource_id),
	atlas_resource_id = VALUES(atlas_resource_id),
	json_resource_id = VALUES(json_resource_id),
	pics_json = VALUES(pics_json),
	width = VALUES(width),
	height = VALUES(height)
`
	if _, err := s.db.ExecContext(
		ctx,
		spineQuery,
		bundle.ID,
		bundle.GameID,
		bundle.Cover,
		bundle.Atlas,
		bundle.JSON,
		string(picsJSON),
		bundle.Width,
		bundle.Height,
	); err != nil {
		return err
	}

	catalogName, err := s.currentSpineCatalog(ctx, bundle.GameID, bundle.ID) // 编辑已存在组时保留当前目录
	if err != nil {
		return err
	}
	if err := s.CreateResourceCatalogs(ctx, bundle.GameID, 8, []string{catalogName}); err != nil {
		return err
	}

	const groupResourceQuery = `
INSERT INTO editor_resources (
	resource_id,
	game_external_id,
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
)
VALUES (?, ?, 8, ?, 0, 0, ?, ?, ?, ?, ?, ?, ?)
ON DUPLICATE KEY UPDATE
	catalog_name = VALUES(catalog_name),
	name = VALUES(name),
	url = VALUES(url),
	size = VALUES(size),
	uploaded_at = VALUES(uploaded_at),
	width = VALUES(width),
	height = VALUES(height),
	spine_id = VALUES(spine_id)
`
	_, err = s.db.ExecContext(
		ctx,
		groupResourceQuery,
		bundle.ID,
		bundle.GameID,
		catalogName,
		coverInfo.Name,
		coverInfo.URL,
		coverInfo.Size,
		coverInfo.Time,
		coverInfo.Width,
		coverInfo.Height,
		bundle.ID,
	)
	return err
}

// GetSpine 返回前端 querySpineApi 所需的 Spine 详情。
func (s *Store) GetSpine(ctx context.Context, spineID string) (storage.SpineBundleDetail, error) {
	const query = `
SELECT game_external_id, cover_resource_id, atlas_resource_id, json_resource_id, pics_json, width, height
FROM editor_spines
WHERE spine_id = ?
LIMIT 1
`

	spineID = strings.TrimSpace(spineID) // 统一清洗 query 参数中的 Spine 组 ID
	if spineID == "" {
		return storage.SpineBundleDetail{}, fmt.Errorf("missing spine id")
	}

	var gameID string   // Spine 组所属作品 ID
	var coverID string  // 封面资源 ID
	var atlasID string  // atlas 资源 ID
	var jsonID string   // json 资源 ID
	var picsJSON string // 按顺序保存的 png 图集资源 ID 数组
	var width int       // json skeleton.width
	var height int      // json skeleton.height
	if err := s.db.QueryRowContext(ctx, query, spineID).Scan(&gameID, &coverID, &atlasID, &jsonID, &picsJSON, &width, &height); err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return storage.SpineBundleDetail{}, fmt.Errorf("spine %s not found", spineID)
		}
		return storage.SpineBundleDetail{}, err
	}

	pics := make([]string, 0) // 按前端上传顺序保存的 png 图集资源 ID
	if strings.TrimSpace(picsJSON) != "" {
		if err := json.Unmarshal([]byte(picsJSON), &pics); err != nil {
			return storage.SpineBundleDetail{}, err
		}
	}

	coverInfo, err := s.getResourceByExactID(ctx, gameID, coverID) // 封面资源
	if err != nil {
		return storage.SpineBundleDetail{}, err
	}
	atlasInfo, err := s.getResourceByExactID(ctx, gameID, atlasID) // atlas 资源
	if err != nil {
		return storage.SpineBundleDetail{}, err
	}
	jsonInfo, err := s.getResourceByExactID(ctx, gameID, jsonID) // json 资源
	if err != nil {
		return storage.SpineBundleDetail{}, err
	}

	picURLs := make([]string, 0, len(pics)) // 与 pics 一一对应的 png URL 列表
	for _, picID := range pics {
		info, err := s.getResourceByExactID(ctx, gameID, picID)
		if err != nil {
			return storage.SpineBundleDetail{}, err
		}
		picURLs = append(picURLs, info.URL)
	}

	return storage.SpineBundleDetail{
		Cover:    coverID,       // 封面资源 ID
		CoverURL: coverInfo.URL, // 封面资源地址
		Atlas:    atlasID,       // atlas 资源 ID
		AtlasURL: atlasInfo.URL, // atlas 资源地址
		JSON:     jsonID,        // json 资源 ID
		JSONURL:  jsonInfo.URL,  // json 资源地址
		Pics:     pics,          // png 图集资源 ID 列表
		PicURLs:  picURLs,       // png 图集资源地址列表
		Width:    width,         // 逻辑宽度
		Height:   height,        // 逻辑高度
	}, nil
}

type variableCatalogRecord struct {
	GameID       string // 分组所属作品 ID
	VariableType int    // 分组所属变量类型
	Name         string // 分组名称
}

type variableRecordInfo struct {
	GameID       string // 变量所属作品 ID
	VariableType int    // 变量所属类型
	CatalogID    string // 变量当前分组 ID
	SortOrder    int    // 变量当前排序号
}

type arrayGroupRecord struct {
	GameID    string // 数组所属作品 ID
	ArrayType int    // 数组所属类型
	MaxCount  int    // 数组当前最大行数
}

type arrayItemRecord struct {
	ArrayID string // 数组项所属数组 ID
}

type commodityRecord struct {
	GameID      string // 商品所属作品 ID
	ProductType int    // 商品所属种类，1 单品，2 礼包
	BuyNum      int    // 商品当前购买属性
}

// ensureDefaultVariableCatalog 确保普通变量和永久变量至少存在一个 default 分组。
func (s *Store) ensureDefaultVariableCatalog(ctx context.Context, gameID string, variableType int) error {
	if variableType != storage.VariableTypeNormal && variableType != storage.VariableTypePermanent {
		return nil
	}

	return s.CreateVariableCatalog(ctx, gameID, variableType, "default")
}

// nextVariableCatalogSortOrder 返回指定作品和变量类型下下一个可用的分组排序号。
func (s *Store) nextVariableCatalogSortOrder(ctx context.Context, gameID string, variableType int) (int, error) {
	const query = `
SELECT COALESCE(MAX(sort_order), -1) + 1
FROM editor_variable_catalogs
WHERE game_external_id = ? AND variable_type = ?
`

	var nextSort int // 下一个变量分组排序号
	if err := s.db.QueryRowContext(ctx, query, gameID, variableType).Scan(&nextSort); err != nil {
		return 0, err
	}

	return nextSort, nil
}

// nextVariableSortOrder 返回指定分组下下一个可用的变量排序号。
func (s *Store) nextVariableSortOrder(ctx context.Context, catalogID string) (int, error) {
	const query = `
SELECT COALESCE(MAX(sort_order), -1) + 1
FROM editor_variables
WHERE catalog_id = ?
`

	var nextSort int // 下一个变量排序号
	if err := s.db.QueryRowContext(ctx, query, catalogID).Scan(&nextSort); err != nil {
		return 0, err
	}

	return nextSort, nil
}

// nextVariableSortOrderTx 返回指定分组下下一个可用的变量排序号，并复用当前事务。
func (s *Store) nextVariableSortOrderTx(ctx context.Context, tx *sql.Tx, catalogID string) (int, error) {
	const query = `
SELECT COALESCE(MAX(sort_order), -1) + 1
FROM editor_variables
WHERE catalog_id = ?
`

	var nextSort int // 下一个变量排序号
	if err := tx.QueryRowContext(ctx, query, catalogID).Scan(&nextSort); err != nil {
		return 0, err
	}

	return nextSort, nil
}

// getVariableCatalog 读取一个变量分组的所属作品、类型和名称。
func (s *Store) getVariableCatalog(ctx context.Context, catalogID string) (variableCatalogRecord, error) {
	return s.getVariableCatalogWithQueryRow(ctx, s.db.QueryRowContext, catalogID)
}

// getVariableCatalogTx 读取一个变量分组的所属作品、类型和名称，并复用当前事务。
func (s *Store) getVariableCatalogTx(ctx context.Context, tx *sql.Tx, catalogID string) (variableCatalogRecord, error) {
	return s.getVariableCatalogWithQueryRow(ctx, tx.QueryRowContext, catalogID)
}

// getVariableCatalogWithQueryRow 抽象分组读取逻辑，便于复用普通连接和事务。
func (s *Store) getVariableCatalogWithQueryRow(ctx context.Context, queryRow func(context.Context, string, ...any) *sql.Row, catalogID string) (variableCatalogRecord, error) {
	const query = `
SELECT game_external_id, variable_type, name
FROM editor_variable_catalogs
WHERE catalog_id = ?
LIMIT 1
`

	var record variableCatalogRecord // 当前命中的变量分组信息
	if err := queryRow(ctx, query, catalogID).Scan(&record.GameID, &record.VariableType, &record.Name); err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return variableCatalogRecord{}, fmt.Errorf("variable catalog %s not found", catalogID)
		}
		return variableCatalogRecord{}, err
	}

	return record, nil
}

// getVariableRecordTx 读取变量所属作品、类型、分组和排序信息，并复用当前事务。
func (s *Store) getVariableRecordTx(ctx context.Context, tx *sql.Tx, variableID string) (variableRecordInfo, error) {
	const query = `
SELECT game_external_id, variable_type, catalog_id, sort_order
FROM editor_variables
WHERE variable_id = ?
LIMIT 1
`

	var record variableRecordInfo // 当前命中的变量信息
	if err := tx.QueryRowContext(ctx, query, variableID).Scan(&record.GameID, &record.VariableType, &record.CatalogID, &record.SortOrder); err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return variableRecordInfo{}, fmt.Errorf("variable %s not found", variableID)
		}
		return variableRecordInfo{}, err
	}

	return record, nil
}

// nextArrayGroupSortOrder 返回指定作品和数组类型下下一个可用的数组排序号。
func (s *Store) nextArrayGroupSortOrder(ctx context.Context, gameID string, arrayType int) (int, error) {
	const query = `
SELECT COALESCE(MAX(sort_order), -1) + 1
FROM editor_arrays
WHERE game_external_id = ? AND array_type = ?
`

	var nextSort int // 下一个数组排序号
	if err := s.db.QueryRowContext(ctx, query, gameID, arrayType).Scan(&nextSort); err != nil {
		return 0, err
	}

	return nextSort, nil
}

// nextArrayItemSortOrder 返回指定数组下下一个可用的数组项排序号。
func (s *Store) nextArrayItemSortOrder(ctx context.Context, arrayID string) (int, error) {
	const query = `
SELECT COALESCE(MAX(sort_order), -1) + 1
FROM editor_array_items
WHERE array_id = ?
`

	var nextSort int // 下一个数组项排序号
	if err := s.db.QueryRowContext(ctx, query, arrayID).Scan(&nextSort); err != nil {
		return 0, err
	}

	return nextSort, nil
}

// countArrayItems 返回指定数组当前已保存的数组项数量。
func (s *Store) countArrayItems(ctx context.Context, arrayID string) (int, error) {
	const query = `
SELECT COUNT(*)
FROM editor_array_items
WHERE array_id = ?
`

	var count int // 当前数组项数量
	if err := s.db.QueryRowContext(ctx, query, arrayID).Scan(&count); err != nil {
		return 0, err
	}

	return count, nil
}

// getArrayGroup 读取一个数组定义的所属作品、类型和最大行数。
func (s *Store) getArrayGroup(ctx context.Context, arrayID string) (arrayGroupRecord, error) {
	return s.getArrayGroupWithQueryRow(ctx, s.db.QueryRowContext, arrayID)
}

// getArrayGroupTx 读取一个数组定义的所属作品、类型和最大行数，并复用当前事务。
func (s *Store) getArrayGroupTx(ctx context.Context, tx *sql.Tx, arrayID string) (arrayGroupRecord, error) {
	return s.getArrayGroupWithQueryRow(ctx, tx.QueryRowContext, arrayID)
}

// getArrayGroupWithQueryRow 抽象数组读取逻辑，便于复用普通连接和事务。
func (s *Store) getArrayGroupWithQueryRow(ctx context.Context, queryRow func(context.Context, string, ...any) *sql.Row, arrayID string) (arrayGroupRecord, error) {
	const query = `
SELECT game_external_id, array_type, max_count
FROM editor_arrays
WHERE array_id = ?
LIMIT 1
`

	var record arrayGroupRecord // 当前命中的数组信息
	if err := queryRow(ctx, query, arrayID).Scan(&record.GameID, &record.ArrayType, &record.MaxCount); err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return arrayGroupRecord{}, fmt.Errorf("array %s not found", arrayID)
		}
		return arrayGroupRecord{}, err
	}

	return record, nil
}

// getArrayItemTx 读取数组项所属的数组 ID，并复用当前事务。
func (s *Store) getArrayItemTx(ctx context.Context, tx *sql.Tx, itemID string) (arrayItemRecord, error) {
	const query = `
SELECT array_id
FROM editor_array_items
WHERE item_id = ?
LIMIT 1
`

	var record arrayItemRecord // 当前命中的数组项信息
	if err := tx.QueryRowContext(ctx, query, itemID).Scan(&record.ArrayID); err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return arrayItemRecord{}, fmt.Errorf("array item %s not found", itemID)
		}
		return arrayItemRecord{}, err
	}

	return record, nil
}

// normalizeArrayItemSortOrdersTx 重新压实指定数组下的数组项排序号。
func (s *Store) normalizeArrayItemSortOrdersTx(ctx context.Context, tx *sql.Tx, arrayID string) error {
	rows, err := tx.QueryContext(ctx, `
SELECT item_id
FROM editor_array_items
WHERE array_id = ?
ORDER BY sort_order ASC, id ASC
`, arrayID)
	if err != nil {
		return err
	}
	defer rows.Close()

	itemIDs := make([]string, 0, 8) // 当前数组下按顺序保留的数组项 ID
	for rows.Next() {
		var itemID string // 当前数组项 ID
		if err := rows.Scan(&itemID); err != nil {
			return err
		}
		itemIDs = append(itemIDs, itemID)
	}
	if err := rows.Err(); err != nil {
		return err
	}

	for index, itemID := range itemIDs {
		if _, err := tx.ExecContext(ctx, `
UPDATE editor_array_items
SET sort_order = ?
WHERE item_id = ?
`, index, itemID); err != nil {
			return err
		}
	}

	return nil
}

// nextCommoditySortOrder 返回指定作品和商品种类下下一个可用的排序号。
func (s *Store) nextCommoditySortOrder(ctx context.Context, gameID string, productType int) (int, error) {
	const query = `
SELECT COALESCE(MAX(sort_order), -1) + 1
FROM editor_commodities
WHERE game_external_id = ? AND product_type = ?
`

	var nextSort int // 下一个商品排序号
	if err := s.db.QueryRowContext(ctx, query, gameID, productType).Scan(&nextSort); err != nil {
		return 0, err
	}

	return nextSort, nil
}

// getCommodity 读取一个商品的所属作品、类型和购买属性。
func (s *Store) getCommodity(ctx context.Context, commodityID string) (commodityRecord, error) {
	const query = `
SELECT game_external_id, product_type, buy_num
FROM editor_commodities
WHERE product_id = ?
LIMIT 1
`

	var record commodityRecord // 当前命中的商品信息
	if err := s.db.QueryRowContext(ctx, query, commodityID).Scan(&record.GameID, &record.ProductType, &record.BuyNum); err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return commodityRecord{}, fmt.Errorf("commodity %s not found", commodityID)
		}
		return commodityRecord{}, err
	}

	return record, nil
}

// isCommodityReferenced 判断当前单品是否仍被同作品礼包引用。
func (s *Store) isCommodityReferenced(ctx context.Context, gameID string, commodityID string) (bool, error) {
	rows, err := s.db.QueryContext(ctx, `
SELECT effect_json
FROM editor_commodities
WHERE game_external_id = ? AND product_type = 2
`, gameID)
	if err != nil {
		return false, err
	}
	defer rows.Close()

	for rows.Next() {
		var effectJSON string // 当前礼包的引用列表 JSON
		if err := rows.Scan(&effectJSON); err != nil {
			return false, err
		}
		if storage.CommodityBundleReferences(effectJSON, commodityID) {
			return true, nil
		}
	}
	if err := rows.Err(); err != nil {
		return false, err
	}

	return false, nil
}

// normalizeCatalogNames 清洗分组名并保持前端传入顺序。
func normalizeCatalogNames(names []string) []string {
	result := make([]string, 0, len(names)) // 归一化后的分组名列表
	seen := make(map[string]bool)           // 避免重复创建同名分组
	for _, rawName := range names {
		for _, part := range strings.Split(rawName, ";") { // 多语言分组创建会一次传多个名字
			name := strings.TrimSpace(part)
			if name == "" || seen[name] {
				continue
			}
			seen[name] = true
			result = append(result, name)
		}
	}

	return result
}

// normalizeIDs 清洗资源 ID 列表，兼容逗号分隔字符串拆分后的空值。
func normalizeIDs(ids []string) []string {
	result := make([]string, 0, len(ids)) // 归一化后的资源 ID 列表
	seen := make(map[string]bool)         // 避免重复匹配同一条资源
	for _, rawID := range ids {
		id := strings.TrimSpace(rawID)
		if id == "" || seen[id] {
			continue
		}
		seen[id] = true
		result = append(result, id)
	}

	return result
}

// nextCatalogSortOrder 读取当前作品和类型下下一个可用的目录排序号。
func (s *Store) nextCatalogSortOrder(ctx context.Context, gameID string, resourceType int) (int, error) {
	const query = `
SELECT COALESCE(MAX(sort_order), -1) + 1
FROM editor_resource_catalogs
WHERE game_external_id = ? AND resource_type = ?
`

	var nextSort int // 下一个目录排序号
	if err := s.db.QueryRowContext(ctx, query, gameID, resourceType).Scan(&nextSort); err != nil {
		return 0, err
	}

	return nextSort, nil
}

// buildResourceIDFilterQuery 构造兼容 resource_id 与 spine_id 的更新或删除 SQL。
func buildResourceIDFilterQuery(prefix string, suffix string, gameID string, resourceType int, firstArg any, ids []string) (string, []any) {
	args := make([]any, 0, 3+len(ids)*2) // SQL 参数列表
	queryBuilder := strings.Builder{}    // 动态 SQL 构造器
	queryBuilder.WriteString(prefix)
	if firstArg != nil {
		args = append(args, firstArg)
	}
	args = append(args, gameID, resourceType)
	for index := range ids {
		if index > 0 {
			queryBuilder.WriteString(" OR ")
		}
		queryBuilder.WriteString("resource_id = ? OR spine_id = ?")
		args = append(args, ids[index], ids[index])
	}
	queryBuilder.WriteString(suffix)

	return queryBuilder.String(), args
}

// currentSpineCatalog 返回指定 Spine 组当前所在目录；若还没有组级资源则默认落到 default。
func (s *Store) currentSpineCatalog(ctx context.Context, gameID string, spineID string) (string, error) {
	const query = `
SELECT catalog_name
FROM editor_resources
WHERE game_external_id = ? AND resource_type = 8 AND resource_id = ?
LIMIT 1
`

	var catalogName string // 当前 Spine 组所在目录
	if err := s.db.QueryRowContext(ctx, query, gameID, spineID).Scan(&catalogName); err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return "default", nil
		}
		return "", err
	}

	return catalogName, nil
}

// listCatalogSpineIDs 返回指定目录下全部 Spine 组 ID。
func (s *Store) listCatalogSpineIDs(ctx context.Context, gameID string, catalogName string) ([]string, error) {
	const query = `
SELECT resource_id
FROM editor_resources
WHERE game_external_id = ? AND resource_type = 8 AND catalog_name = ?
ORDER BY id ASC
`

	rows, err := s.db.QueryContext(ctx, query, gameID, catalogName)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	result := make([]string, 0) // 指定目录下的 Spine 组 ID 列表
	for rows.Next() {
		var spineID string // 当前 Spine 组 ID
		if err := rows.Scan(&spineID); err != nil {
			return nil, err
		}
		result = append(result, spineID)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	return result, nil
}

// deleteSpineResources 级联删除 Spine 组装记录、组级资源和关联子文件。
func (s *Store) deleteSpineResources(ctx context.Context, gameID string, spineIDs []string) error {
	normalizedSpineIDs := normalizeIDs(spineIDs) // 统一清洗待删除的 Spine 组 ID
	if len(normalizedSpineIDs) == 0 {
		return nil
	}

	args := make([]any, 0, 1+len(normalizedSpineIDs)) // 读取 Spine 组装记录的查询参数
	args = append(args, gameID)
	queryBuilder := strings.Builder{}
	queryBuilder.WriteString(`
SELECT spine_id, cover_resource_id, atlas_resource_id, json_resource_id, pics_json
FROM editor_spines
WHERE game_external_id = ? AND spine_id IN (
`)
	for index, spineID := range normalizedSpineIDs {
		if index > 0 {
			queryBuilder.WriteString(",")
		}
		queryBuilder.WriteString("?")
		args = append(args, spineID)
	}
	queryBuilder.WriteString(")")

	rows, err := s.db.QueryContext(ctx, queryBuilder.String(), args...)
	if err != nil {
		return err
	}
	defer rows.Close()

	removeIDs := make(map[string]bool, len(normalizedSpineIDs)*4) // 需要删除的全部资源 ID
	actualSpineIDs := make([]string, 0, len(normalizedSpineIDs))  // 实际存在的 Spine 组 ID
	for rows.Next() {
		var spineID string  // 当前 Spine 组 ID
		var coverID string  // 封面资源 ID
		var atlasID string  // atlas 资源 ID
		var jsonID string   // json 资源 ID
		var picsJSON string // png 图集资源 ID JSON 数组
		if err := rows.Scan(&spineID, &coverID, &atlasID, &jsonID, &picsJSON); err != nil {
			return err
		}

		removeIDs[spineID] = true
		if coverID != "" {
			removeIDs[coverID] = true
		}
		if atlasID != "" {
			removeIDs[atlasID] = true
		}
		if jsonID != "" {
			removeIDs[jsonID] = true
		}

		pics := make([]string, 0) // 当前 Spine 组关联的 png 图集资源 ID
		if strings.TrimSpace(picsJSON) != "" {
			if err := json.Unmarshal([]byte(picsJSON), &pics); err != nil {
				return err
			}
		}
		for _, picID := range pics {
			removeIDs[picID] = true
		}
		actualSpineIDs = append(actualSpineIDs, spineID)
	}
	if err := rows.Err(); err != nil {
		return err
	}
	if len(actualSpineIDs) == 0 {
		return nil
	}

	deleteSpineArgs := make([]any, 0, 1+len(actualSpineIDs)) // 删除 editor_spines 的参数
	deleteSpineArgs = append(deleteSpineArgs, gameID)
	deleteSpineQuery := strings.Builder{}
	deleteSpineQuery.WriteString(`
DELETE FROM editor_spines
WHERE game_external_id = ? AND spine_id IN (
`)
	for index, spineID := range actualSpineIDs {
		if index > 0 {
			deleteSpineQuery.WriteString(",")
		}
		deleteSpineQuery.WriteString("?")
		deleteSpineArgs = append(deleteSpineArgs, spineID)
	}
	deleteSpineQuery.WriteString(")")
	if _, err := s.db.ExecContext(ctx, deleteSpineQuery.String(), deleteSpineArgs...); err != nil {
		return err
	}

	resourceIDs := make([]string, 0, len(removeIDs)) // 需要从资源表删除的精确 resource_id 列表
	for resourceID := range removeIDs {
		resourceIDs = append(resourceIDs, resourceID)
	}

	deleteResourceArgs := make([]any, 0, 1+len(resourceIDs)+len(actualSpineIDs)) // 删除 editor_resources 的参数
	deleteResourceArgs = append(deleteResourceArgs, gameID)
	deleteResourceQuery := strings.Builder{}
	deleteResourceQuery.WriteString(`
DELETE FROM editor_resources
WHERE game_external_id = ? AND (
	resource_id IN (
`)
	for index, resourceID := range resourceIDs {
		if index > 0 {
			deleteResourceQuery.WriteString(",")
		}
		deleteResourceQuery.WriteString("?")
		deleteResourceArgs = append(deleteResourceArgs, resourceID)
	}
	deleteResourceQuery.WriteString(`
	)
	OR spine_id IN (
`)
	for index, spineID := range actualSpineIDs {
		if index > 0 {
			deleteResourceQuery.WriteString(",")
		}
		deleteResourceQuery.WriteString("?")
		deleteResourceArgs = append(deleteResourceArgs, spineID)
	}
	deleteResourceQuery.WriteString(`
	)
)
`)
	_, err = s.db.ExecContext(ctx, deleteResourceQuery.String(), deleteResourceArgs...)
	return err
}

// getResourceByExactID 按 resource_id 精确读取一条资源详情。
func (s *Store) getResourceByExactID(ctx context.Context, gameID string, resourceID string) (storage.ResourceInfo, error) {
	const query = `
SELECT resource_id, name, url, size, uploaded_at, width, height, spine_id
FROM editor_resources
WHERE game_external_id = ? AND resource_id = ?
LIMIT 1
`

	var item storage.ResourceInfo // 当前命中的资源详情
	var uploadedAt int64          // 上传时间戳
	if err := s.db.QueryRowContext(ctx, query, gameID, resourceID).Scan(
		&item.ID,
		&item.Name,
		&item.URL,
		&item.Size,
		&uploadedAt,
		&item.Width,
		&item.Height,
		&item.SpineID,
	); err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return storage.ResourceInfo{}, fmt.Errorf("resource %s not found", resourceID)
		}
		return storage.ResourceInfo{}, err
	}
	item.Time = uploadedAt
	return item, nil
}

// ListCommodities 返回指定作品下的商品列表。
func (s *Store) ListCommodities(ctx context.Context, gameID string, productType int) ([]storage.Commodity, error) {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return nil, err
	}

	args := []any{gameID} // 商品查询参数
	queryBuilder := strings.Builder{}
	queryBuilder.WriteString(`
SELECT product_id, name, product_type, type, price_coins, price_coupons, buy_num, effect_json
FROM editor_commodities
WHERE game_external_id = ?
`)
	if productType != 0 {
		queryBuilder.WriteString("AND product_type = ?\n")
		args = append(args, productType)
	}
	queryBuilder.WriteString("ORDER BY sort_order ASC, id ASC")

	rows, err := s.db.QueryContext(ctx, queryBuilder.String(), args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	result := make([]storage.Commodity, 0) // 商品列表
	for rows.Next() {
		var item storage.Commodity // 当前商品
		if err := rows.Scan(&item.ID, &item.Name, &item.ProductType, &item.Type, &item.PriceCoins, &item.PriceCoupons, &item.BuyNum, &item.Effect); err != nil {
			return nil, err
		}
		result = append(result, item)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	return result, nil
}

// CreateCommodity 新增一条商品记录。
func (s *Store) CreateCommodity(ctx context.Context, gameID string, item storage.Commodity) (string, error) {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return "", err
	}

	commodityID, err := newNodeID()
	if err != nil {
		return "", err
	}
	nextSort, err := s.nextCommoditySortOrder(ctx, gameID, item.ProductType)
	if err != nil {
		return "", err
	}

	const query = `
INSERT INTO editor_commodities (
	product_id,
	game_external_id,
	product_type,
	type,
	name,
	price_coins,
	price_coupons,
	buy_num,
	effect_json,
	sort_order
)
VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`

	_, err = s.db.ExecContext(
		ctx,
		query,
		commodityID,
		gameID,
		item.ProductType,
		item.Type,
		strings.TrimSpace(item.Name),
		item.PriceCoins,
		item.PriceCoupons,
		item.BuyNum,
		item.Effect,
		nextSort,
	)
	if err != nil {
		return "", err
	}

	return commodityID, nil
}

// UpdateCommodity 更新一条商品记录，仅覆盖当前前端允许编辑的字段。
func (s *Store) UpdateCommodity(ctx context.Context, item storage.Commodity) error {
	item.ID = strings.TrimSpace(item.ID)
	if item.ID == "" {
		return fmt.Errorf("missing commodity id")
	}

	commodityInfo, err := s.getCommodity(ctx, item.ID)
	if err != nil {
		return err
	}

	const query = `
UPDATE editor_commodities
SET price_coins = ?, price_coupons = ?, buy_num = ?, effect_json = ?
WHERE product_id = ?
`

	buyNum := commodityInfo.BuyNum // 礼包不开放编辑购买属性，沿用原值
	if commodityInfo.ProductType == 1 {
		buyNum = item.BuyNum
	}

	_, err = s.db.ExecContext(ctx, query, item.PriceCoins, item.PriceCoupons, buyNum, item.Effect, item.ID)
	return err
}

// DeleteCommodity 删除一条商品记录；单品被礼包引用时返回业务错误。
func (s *Store) DeleteCommodity(ctx context.Context, gameID string, commodityID string) error {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return err
	}

	commodityInfo, err := s.getCommodity(ctx, commodityID)
	if err != nil {
		return err
	}
	if commodityInfo.GameID != gameID {
		return storage.ErrGameNotFound
	}

	if commodityInfo.ProductType == 1 {
		referenced, err := s.isCommodityReferenced(ctx, gameID, commodityID)
		if err != nil {
			return err
		}
		if referenced {
			return storage.ErrCommodityReferenced
		}
	}

	if _, err := s.db.ExecContext(ctx, `
DELETE FROM editor_commodities
WHERE product_id = ? AND game_external_id = ?
`, commodityID, gameID); err != nil {
		return err
	}
	return nil
}

// ListTeamMembers 返回作品所有者与全部协作者，所有者固定排在首位。
func (s *Store) ListTeamMembers(ctx context.Context, gameID string) ([]storage.TeamMember, error) {
	game, err := s.GetGameInfo(ctx, gameID)
	if err != nil {
		return nil, err
	}

	result := make([]storage.TeamMember, 0, 8)     // 团队成员列表
	ownerID := strings.TrimSpace(game.OwnerUserID) // 作品所有者，可能为空
	if ownerID != "" {
		owner, err := s.getTeamUser(ctx, ownerID)
		if err != nil {
			return nil, err
		}
		owner.Authority = storage.AuthorityOwner // 所有者固定为 0，不写进成员表
		result = append(result, owner)
	}

	const query = `
SELECT m.user_id, COALESCE(u.name, ''), COALESCE(u.avatar, ''), m.authority
FROM editor_team_members m
LEFT JOIN editor_users u ON u.user_id = m.user_id
WHERE m.game_external_id = ?
ORDER BY m.authority ASC, m.id ASC
`
	rows, err := s.db.QueryContext(ctx, query, gameID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	for rows.Next() {
		var member storage.TeamMember // 当前协作者
		if err := rows.Scan(&member.UserID, &member.Name, &member.Avatar, &member.Authority); err != nil {
			return nil, err
		}
		result = append(result, member)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	return result, nil
}

// SearchTeamUsers 按用户 ID 或昵称模糊搜索可添加的用户目录。
func (s *Store) SearchTeamUsers(ctx context.Context, keyword string) ([]storage.TeamMember, error) {
	keyword = strings.TrimSpace(keyword)
	if keyword == "" {
		return []storage.TeamMember{}, nil
	}

	const query = `
SELECT user_id, name, avatar
FROM editor_users
WHERE user_id LIKE ? OR name LIKE ?
ORDER BY id ASC
LIMIT 50
`

	pattern := "%" + keyword + "%" // 兼容账号与昵称两种输入
	rows, err := s.db.QueryContext(ctx, query, pattern, pattern)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	result := make([]storage.TeamMember, 0, 8) // 搜索结果列表
	for rows.Next() {
		member := storage.TeamMember{Authority: storage.AuthorityView} // 搜索结果默认给最保守的可查看权限
		if err := rows.Scan(&member.UserID, &member.Name, &member.Avatar); err != nil {
			return nil, err
		}
		result = append(result, member)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	return result, nil
}

// AddTeamMembers 批量添加协作者，重复添加时更新其权限。
func (s *Store) AddTeamMembers(ctx context.Context, gameID string, members []storage.TeamMember) error {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return err
	}
	if len(members) == 0 {
		return nil
	}

	const query = `
INSERT INTO editor_team_members (game_external_id, user_id, authority)
VALUES (?, ?, ?)
ON DUPLICATE KEY UPDATE authority = VALUES(authority)
`
	for _, member := range members {
		userID := strings.TrimSpace(member.UserID) // 前端批量提交时可能带上空项
		if userID == "" {
			continue
		}
		if _, err := s.db.ExecContext(ctx, query, gameID, userID, member.Authority); err != nil {
			return err
		}
	}

	return nil
}

// UpdateTeamMember 修改协作者权限；authority 为 -1 时表示移除该成员。
func (s *Store) UpdateTeamMember(ctx context.Context, gameID string, userID string, authority int) error {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return err
	}

	userID = strings.TrimSpace(userID)
	if userID == "" {
		return fmt.Errorf("missing team member user id")
	}

	if authority < 0 { // 前端的移除操作统一传 -1
		_, err := s.db.ExecContext(ctx, `
DELETE FROM editor_team_members
WHERE game_external_id = ? AND user_id = ?
`, gameID, userID)
		return err
	}

	_, err := s.db.ExecContext(ctx, `
UPDATE editor_team_members
SET authority = ?
WHERE game_external_id = ? AND user_id = ?
`, authority, gameID, userID)
	return err
}

// QuitTeam 让当前用户退出作品团队，并释放其遗留占用。
func (s *Store) QuitTeam(ctx context.Context, gameID string, userID string) error {
	game, err := s.GetGameInfo(ctx, gameID)
	if err != nil {
		return err
	}

	userID = strings.TrimSpace(userID)
	if userID == "" {
		return fmt.Errorf("missing team member user id")
	}
	if userID == strings.TrimSpace(game.OwnerUserID) {
		return nil // 所有者不能退出自己的作品，保持作品始终有主
	}

	if _, err := s.db.ExecContext(ctx, `
DELETE FROM editor_team_members
WHERE game_external_id = ? AND user_id = ?
`, gameID, userID); err != nil {
		return err
	}

	return s.UnlockTeamTopic(ctx, gameID, "", userID) // 退出后不再保留本人占用
}

// ListTeamLocks 返回作品当前的编辑占用列表。
func (s *Store) ListTeamLocks(ctx context.Context, gameID string) ([]storage.TeamLock, error) {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return nil, err
	}

	const query = `
SELECT l.id, l.topic, l.holder_user_id, COALESCE(u.name, ''), COALESCE(u.avatar, '')
FROM editor_locks l
LEFT JOIN editor_users u ON u.user_id = l.holder_user_id
WHERE l.game_external_id = ?
ORDER BY l.id ASC
`
	rows, err := s.db.QueryContext(ctx, query, gameID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	result := make([]storage.TeamLock, 0, 8) // 占用记录列表
	for rows.Next() {
		var lock storage.TeamLock // 当前占用记录
		var rowID int64           // 自增主键，转成字符串后对齐前端 id 字段
		if err := rows.Scan(&rowID, &lock.Topic, &lock.UserID, &lock.NickName, &lock.UserAvatar); err != nil {
			return nil, err
		}
		lock.ID = fmt.Sprint(rowID)
		result = append(result, lock)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	return result, nil
}

// LockTeamTopic 取得指定主题的编辑占用；同一主题保留先到者，后来者不改写记录。
func (s *Store) LockTeamTopic(ctx context.Context, gameID string, topic string, userID string) error {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return err
	}

	topic = strings.TrimSpace(topic)
	userID = strings.TrimSpace(userID)
	if topic == "" || userID == "" {
		return nil // 缺少主题或用户时不写入脏记录
	}

	_, err := s.db.ExecContext(ctx, `
INSERT INTO editor_locks (game_external_id, topic, holder_user_id)
VALUES (?, ?, ?)
ON DUPLICATE KEY UPDATE id = id
`, gameID, topic, userID)
	return err
}

// UnlockTeamTopic 释放指定用户的编辑占用；topic 为空表示释放该用户在本作品下的全部占用。
func (s *Store) UnlockTeamTopic(ctx context.Context, gameID string, topic string, userID string) error {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return err
	}

	topic = strings.TrimSpace(topic)
	userID = strings.TrimSpace(userID)
	if userID == "" {
		return fmt.Errorf("missing lock holder user id")
	}

	if topic == "" {
		_, err := s.db.ExecContext(ctx, `
DELETE FROM editor_locks
WHERE game_external_id = ? AND holder_user_id = ?
`, gameID, userID)
		return err
	}

	_, err := s.db.ExecContext(ctx, `
DELETE FROM editor_locks
WHERE game_external_id = ? AND topic = ? AND holder_user_id = ?
`, gameID, topic, userID)
	return err
}

// getTeamUser 从用户目录读取一条展示信息，目录缺失时退化为用户 ID。
func (s *Store) getTeamUser(ctx context.Context, userID string) (storage.TeamMember, error) {
	const query = `
SELECT user_id, name, avatar
FROM editor_users
WHERE user_id = ?
LIMIT 1
`

	var member storage.TeamMember // 用户目录中的一条记录
	if err := s.db.QueryRowContext(ctx, query, userID).Scan(&member.UserID, &member.Name, &member.Avatar); err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return storage.TeamMember{UserID: userID, Name: userID}, nil // 目录缺失时用 ID 兜底展示
		}
		return storage.TeamMember{}, err
	}

	return member, nil
}

// newNodeID 生成用于剧情节点的随机字符串 ID。
func newNodeID() (string, error) {
	bytes := make([]byte, 8) // 16 位十六进制足够支撑本地联调
	if _, err := rand.Read(bytes); err != nil {
		return "", fmt.Errorf("generate node id failed: %w", err)
	}

	return hex.EncodeToString(bytes), nil
}
