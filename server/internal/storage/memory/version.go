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
