package memory

import (
	"context"
	"encoding/json"
	"fmt"
	"sort"
	"strconv"
	"strings"
	"time"

	"avg-editor-html/server/internal/storage"
)

// memoryVersion 表示内存中的一条版本记录。
type memoryVersion struct {
	Version   string    // 版本号
	Name      string    // 版本名称
	Type      int       // 1 手工备份、2 历史版本
	Snapshot  string    // 作品内容快照 JSON
	CreatedAt time.Time // 备份时间
}

// ListVersions 返回作品下的全部版本，按时间倒序，与前端 OpenModal 的展示顺序一致。
func (s *Store) ListVersions(ctx context.Context, gameID string) ([]storage.VersionInfo, error) {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return nil, err
	}

	records := s.versions[gameID] // 当前作品的全部版本
	result := make([]storage.VersionInfo, 0, len(records))
	for _, record := range records {
		result = append(result, storage.VersionInfo{
			Version: record.Version,
			Name:    record.Name,
			Type:    record.Type,
			Time:    record.CreatedAt.Format(storage.VersionTimeLayout),
		})
	}
	// 时间格式统一后，字符串倒序与时间倒序等价
	sort.SliceStable(result, func(i int, j int) bool { return result[i].Time > result[j].Time })

	return result, nil
}

// CreateVersion 把当前作品内容记录为一个版本，并返回新版本号。
func (s *Store) CreateVersion(ctx context.Context, gameID string, name string, versionType int) (string, error) {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return "", err
	}

	name = strings.TrimSpace(name)
	if name == "" {
		return "", fmt.Errorf("missing version name")
	}
	if versionType == storage.VersionTypeBackup && s.countBackups(gameID) >= storage.VersionBackupLimit {
		return "", storage.ErrVersionLimitReached
	}

	payload, err := json.Marshal(s.buildSnapshot(gameID)) // 作品内容快照
	if err != nil {
		return "", err
	}

	version := strconv.FormatInt(time.Now().UnixNano(), 10) // 版本号只作为前端列表 rowKey
	if s.versions == nil {
		s.versions = make(map[string][]memoryVersion)
	}
	s.versions[gameID] = append(s.versions[gameID], memoryVersion{
		Version:   version,
		Name:      name,
		Type:      versionType,
		Snapshot:  string(payload),
		CreatedAt: time.Now(),
	})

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

	for index := range s.versions[gameID] {
		record := &s.versions[gameID][index]
		if record.Version != version || record.Type != storage.VersionTypeBackup {
			continue
		}
		record.Name = name
		return nil
	}

	return nil // 未命中时保持幂等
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

	records := s.versions[gameID]                  // 当前作品的全部版本
	kept := make([]memoryVersion, 0, len(records)) // 删除后的保留列表
	for _, record := range records {
		if record.Version == version && (versionType <= 0 || record.Type == versionType) {
			continue
		}
		kept = append(kept, record)
	}
	s.versions[gameID] = kept

	return nil
}

// countBackups 统计作品下手工备份的数量。
func (s *Store) countBackups(gameID string) int {
	count := 0 // 手工备份计数
	for _, record := range s.versions[gameID] {
		if record.Type == storage.VersionTypeBackup {
			count++
		}
	}

	return count
}

// RecoverVersion 按目标版本的快照恢复作品内容。
// 处理顺序：定位版本 → 校验快照完整性 → 恢复前把当前状态存为历史版本 → 整体回写内存结构。
func (s *Store) RecoverVersion(ctx context.Context, gameID string, version string) error {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return err
	}

	record, ok := s.findVersion(gameID, strings.TrimSpace(version)) // 目标版本记录
	if !ok {
		return storage.ErrVersionNotFound
	}

	snapshot, err := storage.DecodeSnapshot(record.Snapshot) // 先校验快照完整性，失败时不产生任何副作用
	if err != nil {
		return err
	}

	if err := s.archiveCurrentState(gameID); err != nil { // 恢复前自动存档当前状态
		return err
	}

	s.applySnapshot(gameID, snapshot)

	// TODO（步骤 30）：恢复成功后向协作者广播 load_version，通知其余编辑器刷新。
	return nil
}

// findVersion 返回作品下指定版本号的记录。
func (s *Store) findVersion(gameID string, version string) (memoryVersion, bool) {
	for _, record := range s.versions[gameID] {
		if record.Version == version {
			return record, true
		}
	}

	return memoryVersion{}, false
}

// archiveCurrentState 把当前作品内容存为一条历史版本（type=2）。
func (s *Store) archiveCurrentState(gameID string) error {
	payload, err := json.Marshal(s.buildSnapshot(gameID)) // 当前作品内容快照
	if err != nil {
		return err
	}

	if s.versions == nil {
		s.versions = make(map[string][]memoryVersion)
	}
	s.versions[gameID] = append(s.versions[gameID], memoryVersion{
		Version:   strconv.FormatInt(time.Now().UnixNano(), 10), // 版本号只作为前端列表 rowKey
		Name:      storage.VersionHistoryRecoverName,            // 历史版本固定名称
		Type:      storage.VersionTypeHistory,                   // 恢复前自动存档
		Snapshot:  string(payload),
		CreatedAt: time.Now(),
	})

	return nil
}

// applySnapshot 用快照整体覆盖作品内容：先清空该作品的旧数据，再按快照回写各内存结构。
func (s *Store) applySnapshot(gameID string, snapshot storage.GameSnapshot) {
	if s.trees == nil {
		s.trees = make(map[string]map[string]string)
	}
	if s.contents == nil {
		s.contents = make(map[string]SeedContent)
	}
	if s.documents == nil {
		s.documents = make(map[string]map[string]string)
	}
	if s.spines == nil {
		s.spines = make(map[string]storage.SpineBundle)
	}
	if s.commodities == nil {
		s.commodities = make(map[string][]storage.Commodity)
	}

	// 目录树：整表替换
	trees := make(map[string]string, len(snapshot.TreeDocuments))
	for _, row := range snapshot.TreeDocuments {
		trees[row.TreeKind] = row.Data
	}
	s.trees[gameID] = trees

	// 节点正文：先剔除本作品旧正文，再写入快照正文
	for nodeID, content := range s.contents {
		if content.GameID == gameID {
			delete(s.contents, nodeID)
		}
	}
	for _, row := range snapshot.NodeContents {
		s.contents[row.NodeID] = SeedContent{
			GameID:    gameID,          // 恢复后的正文仍归属当前作品
			Kind:      row.ContentKind, // ui/code/story
			Data:      row.Data,        // 原文
			WordCount: row.WordCount,   // 剧情字数
		}
	}

	// 作品级文档：整表替换
	documents := make(map[string]string, len(snapshot.GameDocuments))
	for _, row := range snapshot.GameDocuments {
		documents[row.DocumentKind] = row.Data
	}
	s.documents[gameID] = documents

	// 素材与索引：先清旧索引，再按快照重建目录、资源与 lookup
	s.dropGameResourceIndex(gameID)
	s.resources[gameID] = s.rebuildResources(snapshot)

	// Spine：先清空本作品旧组装结果，再写入快照结果
	for spineID, bundle := range s.spines {
		if bundle.GameID == gameID {
			delete(s.spines, spineID)
		}
	}
	for _, row := range snapshot.Spines {
		pics := []string{} // 图集资源 ID 列表
		if err := json.Unmarshal([]byte(row.PicsJSON), &pics); err != nil {
			pics = []string{}
		}
		s.spines[row.SpineID] = storage.SpineBundle{
			ID:     row.SpineID,
			GameID: gameID,
			Cover:  row.CoverResourceID,
			Atlas:  row.AtlasResourceID,
			JSON:   row.JSONResourceID,
			Pics:   pics,
			Width:  row.Width,
			Height: row.Height,
		}
	}

	// 变量、数组与商品
	s.variableMap[gameID] = buildVariableGroups(snapshot)
	s.arrayMap[gameID] = buildArrayGroups(snapshot)
	s.commodities[gameID] = buildCommodities(snapshot)
}

// dropGameResourceIndex 删除本作品素材在全局 lookup 中的旧索引。
func (s *Store) dropGameResourceIndex(gameID string) {
	for _, group := range s.resources[gameID] {
		for _, item := range group.Children {
			delete(s.lookup, item.ID)
			if item.SpineID != "" {
				delete(s.lookup, item.SpineID)
			}
		}
	}
}

// rebuildResources 按快照重建素材目录与资源，并同步刷新全局 lookup。
func (s *Store) rebuildResources(snapshot storage.GameSnapshot) []SeedResourceGroup {
	if s.lookup == nil {
		s.lookup = make(map[string]SeedResourceInfo)
	}

	groups := make([]SeedResourceGroup, 0, len(snapshot.ResourceCatalogs)) // 重建后的素材目录
	indexByKey := make(map[string]int)                                     // 目录键 -> 下标
	groupKey := func(resourceType int, catalogName string) string {        // 目录唯一键
		return fmt.Sprintf("%d|%s", resourceType, catalogName)
	}

	catalogs := append([]storage.SnapshotResourceCatalog(nil), snapshot.ResourceCatalogs...)
	sort.SliceStable(catalogs, func(i int, j int) bool { return catalogs[i].SortOrder < catalogs[j].SortOrder })
	for _, catalog := range catalogs {
		key := groupKey(catalog.ResourceType, catalog.CatalogName)
		if _, ok := indexByKey[key]; ok {
			continue
		}
		indexByKey[key] = len(groups)
		groups = append(groups, SeedResourceGroup{Type: catalog.ResourceType, Label: catalog.CatalogName, Children: []SeedResourceInfo{}})
	}

	resources := append([]storage.SnapshotResource(nil), snapshot.Resources...)
	sort.SliceStable(resources, func(i int, j int) bool {
		if resources[i].ResourceType != resources[j].ResourceType {
			return resources[i].ResourceType < resources[j].ResourceType
		}
		if resources[i].CatalogSortOrder != resources[j].CatalogSortOrder {
			return resources[i].CatalogSortOrder < resources[j].CatalogSortOrder
		}
		return resources[i].ResourceSortOrder < resources[j].ResourceSortOrder
	})
	for _, row := range resources {
		key := groupKey(row.ResourceType, row.CatalogName)
		groupIndex, ok := indexByKey[key] // 快照未登记目录时按需补建
		if !ok {
			groupIndex = len(groups)
			indexByKey[key] = groupIndex
			groups = append(groups, SeedResourceGroup{Type: row.ResourceType, Label: row.CatalogName, Children: []SeedResourceInfo{}})
		}

		info := SeedResourceInfo{
			ID:      row.ResourceID,
			Name:    row.Name,
			URL:     row.URL,
			Size:    row.Size,
			Time:    row.UploadedAt,
			Width:   row.Width,
			Height:  row.Height,
			SpineID: row.SpineID,
		}
		groups[groupIndex].Children = append(groups[groupIndex].Children, info)
		s.lookup[row.ResourceID] = info
		if row.SpineID != "" {
			s.lookup[row.SpineID] = info // 兼容按 spineId 查询资源详情
		}
	}

	return groups
}

// buildVariableGroups 按快照重建变量分组与变量。
func buildVariableGroups(snapshot storage.GameSnapshot) map[int][]storage.VariableGroup {
	catalogs := append([]storage.SnapshotVariableCatalog(nil), snapshot.VariableCatalogs...)
	sort.SliceStable(catalogs, func(i int, j int) bool {
		if catalogs[i].VariableType != catalogs[j].VariableType {
			return catalogs[i].VariableType < catalogs[j].VariableType
		}
		return catalogs[i].SortOrder < catalogs[j].SortOrder
	})

	byType := make(map[int][]storage.VariableGroup) // 类型 -> 分组列表
	indexByCatalog := make(map[string]int)          // 分组 ID -> 组内下标
	locationByCatalog := make(map[string]int)       // 分组 ID -> 变量类型
	for _, catalog := range catalogs {
		if _, ok := indexByCatalog[catalog.CatalogID]; ok {
			continue
		}
		indexByCatalog[catalog.CatalogID] = len(byType[catalog.VariableType])
		locationByCatalog[catalog.CatalogID] = catalog.VariableType
		byType[catalog.VariableType] = append(byType[catalog.VariableType], storage.VariableGroup{
			ID:       catalog.CatalogID,
			Label:    catalog.Name,
			Children: []storage.Variable{},
		})
	}

	for _, row := range snapshot.Variables {
		variableType, ok := locationByCatalog[row.CatalogID]
		if !ok {
			continue // 变量所属分组不在快照中时跳过，避免写入悬空变量
		}
		groupIndex := indexByCatalog[row.CatalogID]
		byType[variableType][groupIndex].Children = append(byType[variableType][groupIndex].Children, storage.Variable{
			CatalogID:   row.CatalogID,
			ID:          row.VariableID,
			Key:         row.VarKey,
			NumberValue: row.NumberValue,
			RandMax:     row.RandMax,
			RandMin:     row.RandMin,
			StringValue: row.StringValue,
			Comment:     row.Comment,
			ValueType:   row.ValueType,
			Flag:        row.Flag,
		})
	}

	return byType
}

// buildArrayGroups 按快照重建数组定义与数组项。
func buildArrayGroups(snapshot storage.GameSnapshot) map[int][]storage.ArrayGroup {
	arrays := append([]storage.SnapshotArray(nil), snapshot.Arrays...)
	sort.SliceStable(arrays, func(i int, j int) bool {
		if arrays[i].ArrayType != arrays[j].ArrayType {
			return arrays[i].ArrayType < arrays[j].ArrayType
		}
		return arrays[i].SortOrder < arrays[j].SortOrder
	})

	byType := make(map[int][]storage.ArrayGroup) // 类型 -> 数组定义列表
	indexByArray := make(map[string]int)         // 数组 ID -> 组内下标
	locationByArray := make(map[string]int)      // 数组 ID -> 数组类型
	for _, row := range arrays {
		if _, ok := indexByArray[row.ArrayID]; ok {
			continue
		}
		indexByArray[row.ArrayID] = len(byType[row.ArrayType])
		locationByArray[row.ArrayID] = row.ArrayType
		byType[row.ArrayType] = append(byType[row.ArrayType], storage.ArrayGroup{
			ID:        row.ArrayID,
			Label:     row.Name,
			ValueType: row.ValueType,
			MaxCount:  row.MaxCount,
			Children:  []storage.ArrayItem{},
		})
	}

	for _, row := range snapshot.ArrayItems {
		arrayType, ok := locationByArray[row.ArrayID]
		if !ok {
			continue // 数组项所属数组不在快照中时跳过
		}
		groupIndex := indexByArray[row.ArrayID]
		byType[arrayType][groupIndex].Children = append(byType[arrayType][groupIndex].Children, storage.ArrayItem{
			CatalogID:   row.ArrayID,
			ID:          row.ItemID,
			NumberValue: row.NumberValue,
			RandMax:     row.RandMax,
			RandMin:     row.RandMin,
			StringValue: row.StringValue,
			Comment:     row.Comment,
			ValueType:   row.ValueType,
			Flag:        row.Flag,
		})
	}

	return byType
}

// buildCommodities 按快照重建商品列表，保持快照中的顺序。
func buildCommodities(snapshot storage.GameSnapshot) []storage.Commodity {
	items := append([]storage.SnapshotCommodity(nil), snapshot.Commodities...)
	sort.SliceStable(items, func(i int, j int) bool { return items[i].SortOrder < items[j].SortOrder })

	result := make([]storage.Commodity, 0, len(items)) // 重建后的商品列表
	for _, row := range items {
		result = append(result, storage.Commodity{
			ID:           row.ProductID,
			Name:         row.Name,
			ProductType:  row.ProductType,
			Type:         row.Type,
			PriceCoins:   row.PriceCoins,
			PriceCoupons: row.PriceCoupons,
			BuyNum:       row.BuyNum,
			Effect:       row.EffectJSON,
		})
	}

	return result
}

// buildSnapshot 导出作品当前的内容数据；顺序固定，便于比对快照内容。
func (s *Store) buildSnapshot(gameID string) storage.GameSnapshot {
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

	// 三棵目录树：按固定类型顺序导出
	treeKinds := []string{storage.TreeKindUI, storage.TreeKindCode, storage.TreeKindStory}
	treeByKind := s.trees[gameID]
	for _, kind := range treeKinds {
		data, ok := treeByKind[kind]
		if !ok {
			continue
		}
		snapshot.TreeDocuments = append(snapshot.TreeDocuments, storage.SnapshotTreeDocument{TreeKind: kind, Data: data})
	}

	// 节点正文：按节点 ID 排序，保证快照内容稳定
	nodeIDs := make([]string, 0, len(s.contents)) // 属于该作品的节点 ID
	for nodeID, content := range s.contents {
		if content.GameID == gameID {
			nodeIDs = append(nodeIDs, nodeID)
		}
	}
	sort.Strings(nodeIDs)
	for _, nodeID := range nodeIDs {
		content := s.contents[nodeID] // 当前节点详情
		snapshot.NodeContents = append(snapshot.NodeContents, storage.SnapshotNodeContent{
			NodeID:      nodeID,
			ContentKind: content.Kind,
			Data:        content.Data,
			WordCount:   content.WordCount,
		})
	}

	// 作品级文档：设置、常用组件、防作弊条件与多语言
	documentKinds := []string{
		storage.DocumentKindSetting,
		storage.DocumentKindFavor,
		storage.DocumentKindCheat,
		storage.DocumentKindI18n,
	}
	documentByKind := s.documents[gameID]
	for _, kind := range documentKinds {
		data, ok := documentByKind[kind]
		if !ok {
			continue
		}
		snapshot.GameDocuments = append(snapshot.GameDocuments, storage.SnapshotGameDocument{DocumentKind: kind, Data: data})
	}

	// 素材目录与素材条目：目录顺序取首次出现位置，组内顺序取切片下标
	catalogOrder := make(map[string]int) // 目录键 -> 顺序号
	for _, group := range s.resources[gameID] {
		key := fmt.Sprintf("%d|%s", group.Type, group.Label) // 目录唯一键
		if _, ok := catalogOrder[key]; !ok {
			catalogOrder[key] = len(snapshot.ResourceCatalogs)
			snapshot.ResourceCatalogs = append(snapshot.ResourceCatalogs, storage.SnapshotResourceCatalog{
				ResourceType: group.Type,
				CatalogName:  group.Label,
				SortOrder:    catalogOrder[key],
			})
		}

		for itemIndex, item := range group.Children {
			snapshot.Resources = append(snapshot.Resources, storage.SnapshotResource{
				ResourceID:        item.ID,
				ResourceType:      group.Type,
				CatalogName:       group.Label,
				CatalogSortOrder:  catalogOrder[key],
				ResourceSortOrder: itemIndex,
				Name:              item.Name,
				URL:               item.URL,
				Size:              item.Size,
				UploadedAt:        item.Time,
				Width:             item.Width,
				Height:            item.Height,
				SpineID:           item.SpineID,
			})
		}
	}

	// Spine 组装结果：按组 ID 排序
	spineIDs := make([]string, 0, len(s.spines)) // 属于该作品的 Spine 组 ID
	for spineID, bundle := range s.spines {
		if bundle.GameID == gameID {
			spineIDs = append(spineIDs, spineID)
		}
	}
	sort.Strings(spineIDs)
	for _, spineID := range spineIDs {
		bundle := s.spines[spineID]                // 当前 Spine 组装结果
		picsJSON, err := json.Marshal(bundle.Pics) // 图集数组保持原顺序
		if err != nil {
			picsJSON = []byte("[]")
		}
		snapshot.Spines = append(snapshot.Spines, storage.SnapshotSpine{
			SpineID:         bundle.ID,
			CoverResourceID: bundle.Cover,
			AtlasResourceID: bundle.Atlas,
			JSONResourceID:  bundle.JSON,
			PicsJSON:        string(picsJSON),
			Width:           bundle.Width,
			Height:          bundle.Height,
		})
	}

	// 变量分组与变量
	variableTypes := s.sortedVariableTypes(gameID) // 该作品出现过的变量类型
	for _, variableType := range variableTypes {
		groups := s.variableMap[gameID][variableType] // 当前类型的变量分组
		for groupIndex, group := range groups {
			snapshot.VariableCatalogs = append(snapshot.VariableCatalogs, storage.SnapshotVariableCatalog{
				CatalogID:    group.ID,
				VariableType: variableType,
				Name:         group.Label,
				SortOrder:    groupIndex,
			})
			for itemIndex, item := range group.Children {
				snapshot.Variables = append(snapshot.Variables, storage.SnapshotVariable{
					VariableID:   item.ID,
					VariableType: variableType,
					CatalogID:    group.ID,
					VarKey:       item.Key,
					NumberValue:  item.NumberValue,
					RandMax:      item.RandMax,
					RandMin:      item.RandMin,
					StringValue:  item.StringValue,
					Comment:      item.Comment,
					ValueType:    item.ValueType,
					Flag:         item.Flag,
					SortOrder:    itemIndex,
				})
			}
		}
	}

	// 数组定义与数组项
	arrayTypes := s.sortedArrayTypes(gameID) // 该作品出现过的数组类型
	for _, arrayType := range arrayTypes {
		groups := s.arrayMap[gameID][arrayType] // 当前类型的数组定义
		for groupIndex, group := range groups {
			snapshot.Arrays = append(snapshot.Arrays, storage.SnapshotArray{
				ArrayID:   group.ID,
				ArrayType: arrayType,
				Name:      group.Label,
				ValueType: group.ValueType,
				MaxCount:  group.MaxCount,
				SortOrder: groupIndex,
			})
			for itemIndex, item := range group.Children {
				snapshot.ArrayItems = append(snapshot.ArrayItems, storage.SnapshotArrayItem{
					ItemID:      item.ID,
					ArrayType:   arrayType,
					ArrayID:     group.ID,
					NumberValue: item.NumberValue,
					RandMax:     item.RandMax,
					RandMin:     item.RandMin,
					StringValue: item.StringValue,
					Comment:     item.Comment,
					ValueType:   item.ValueType,
					Flag:        item.Flag,
					SortOrder:   itemIndex,
				})
			}
		}
	}

	// 商品：按原切片顺序导出
	for itemIndex, item := range s.commodities[gameID] {
		snapshot.Commodities = append(snapshot.Commodities, storage.SnapshotCommodity{
			ProductID:    item.ID,
			ProductType:  item.ProductType,
			Type:         item.Type,
			Name:         item.Name,
			PriceCoins:   item.PriceCoins,
			PriceCoupons: item.PriceCoupons,
			BuyNum:       item.BuyNum,
			EffectJSON:   item.Effect,
			SortOrder:    itemIndex,
		})
	}

	return snapshot
}

// sortedVariableTypes 返回作品下出现过的变量类型，升序排列。
func (s *Store) sortedVariableTypes(gameID string) []int {
	groupsByType := s.variableMap[gameID] // 当前作品的变量分组
	types := make([]int, 0, len(groupsByType))
	for variableType := range groupsByType {
		types = append(types, variableType)
	}
	sort.Ints(types)

	return types
}

// sortedArrayTypes 返回作品下出现过的数组类型，升序排列。
func (s *Store) sortedArrayTypes(gameID string) []int {
	groupsByType := s.arrayMap[gameID] // 当前作品的数组定义
	types := make([]int, 0, len(groupsByType))
	for arrayType := range groupsByType {
		types = append(types, arrayType)
	}
	sort.Ints(types)

	return types
}
