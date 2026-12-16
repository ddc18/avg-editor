package memory

import (
	"context"
	"encoding/json"
	"fmt"
	"strconv"
	"strings"
	"sync/atomic"

	"avg-editor-html/server/internal/storage"
)

// Store 用内存数据承载 httptest 的固定样本。
type Store struct {
	games       map[string]storage.GameInfo             // 按作品 ID 索引的测试作品
	teamLogins  map[string]map[string]storage.TeamLogin // 按作品和用户索引的团队身份
	fonts       []storage.Font                          // 首屏字体列表
	trees       map[string]map[string]string            // 按作品和树类型索引的目录 JSON
	contents    map[string]SeedContent                  // 按节点 ID 索引的详情内容
	documents   map[string]map[string]string            // 按作品和文档类型索引的作品级文档
	resources   map[string][]SeedResourceGroup          // 按作品索引的资源分组样本
	lookup      map[string]SeedResourceInfo             // 按资源 ID 或 spineId 索引的资源详情
	commodities map[string][]storage.Commodity          // 按作品索引的商品样本
	nextNodeID  uint64                                  // 自增的剧情节点 ID 游标
}

// Seed 打包测试时需要的最小样本。
type Seed struct {
	Games       map[string]storage.GameInfo             // 作品基础信息
	TeamLogins  map[string]map[string]storage.TeamLogin // 团队身份样本
	Fonts       []storage.Font                          // 字体样本
	Trees       map[string]map[string]string            // 树结构样本
	Contents    map[string]SeedContent                  // 节点详情样本
	Documents   map[string]map[string]string            // 作品级文档样本
	Resources   map[string][]SeedResourceGroup          // 资源分组样本
	Lookup      map[string]SeedResourceInfo             // 资源详情样本
	Commodities map[string][]storage.Commodity          // 商品样本
}

// SeedContent 表示一个节点详情在内存中的固定样本。
type SeedContent struct {
	GameID    string // 所属作品 ID
	Kind      string // 详情类型，ui/code/story
	Data      string // 原始详情内容
	WordCount int    // 剧情节点字数
}

// SeedResourceGroup 表示一组素材窗口样本。
type SeedResourceGroup struct {
	Type     int                // 资源类型
	Label    string             // 分组名称
	Children []SeedResourceInfo // 分组下的资源列表
}

// SeedResourceInfo 表示资源读取接口的最小样本。
type SeedResourceInfo struct {
	ID      string // 资源 ID
	Name    string // 资源名称
	URL     string // 资源地址
	Size    int64  // 文件大小
	Time    int64  // 上传时间戳
	Width   int    // 资源宽度
	Height  int    // 资源高度
	SpineID string // Spine 组 ID
}

// NewStore 根据固定样本创建内存仓储。
func NewStore(seed Seed) *Store {
	return &Store{
		games:       seed.Games,
		teamLogins:  seed.TeamLogins,
		fonts:       seed.Fonts,
		trees:       seed.Trees,
		contents:    seed.Contents,
		documents:   seed.Documents,
		resources:   seed.Resources,
		lookup:      seed.Lookup,
		commodities: seed.Commodities,
		nextNodeID:  2000,
	}
}

// GetGameInfo 返回指定作品的基础信息。
func (s *Store) GetGameInfo(_ context.Context, gameID string) (storage.GameInfo, error) {
	game, ok := s.games[gameID]
	if !ok {
		return storage.GameInfo{}, storage.ErrGameNotFound
	}

	return game, nil
}

// GetTeamLogin 返回指定用户在作品下的团队登录态。
func (s *Store) GetTeamLogin(ctx context.Context, gameID string, userID string) (storage.TeamLogin, error) {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return storage.TeamLogin{}, err
	}

	if teamByUser, ok := s.teamLogins[gameID]; ok {
		if teamLogin, found := teamByUser[userID]; found {
			return teamLogin, nil
		}
	}

	// 未配置团队身份时，按作品所有者或单人态返回默认值。
	return storage.TeamLogin{
		Authority: 0,     // 默认按所有者或单人作品处理
		Team:      false, // 避免首屏继续请求协作接口
	}, nil
}

// ListFonts 返回全部字体。
func (s *Store) ListFonts(_ context.Context) ([]storage.Font, error) {
	return append([]storage.Font(nil), s.fonts...), nil
}

// GetTreeDocument 返回指定作品和类型的目录 JSON 文本。
func (s *Store) GetTreeDocument(ctx context.Context, gameID string, treeKind string) (string, error) {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return "", err
	}

	if treeByKind, ok := s.trees[gameID]; ok {
		if data, found := treeByKind[treeKind]; found {
			return data, nil
		}
	}

	return "null", nil
}

// GetNodeContent 返回指定节点的详情内容。
func (s *Store) GetNodeContent(_ context.Context, nodeID string, contentKind string) (string, bool, error) {
	content, ok := s.contents[nodeID]
	if !ok || content.Kind != contentKind {
		return "", false, nil
	}

	return content.Data, true, nil
}

// ListUINodeContents 返回指定作品下的 UI 详情映射。
func (s *Store) ListUINodeContents(ctx context.Context, gameID string, ids []string) (map[string]string, error) {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return nil, err
	}

	result := make(map[string]string) // UI 详情返回映射
	if len(ids) == 0 {
		for nodeID, content := range s.contents {
			if content.GameID == gameID && content.Kind == storage.TreeKindUI {
				result[nodeID] = content.Data
			}
		}
		return result, nil
	}

	for _, nodeID := range ids {
		if content, ok := s.contents[nodeID]; ok && content.GameID == gameID && content.Kind == storage.TreeKindUI {
			result[nodeID] = content.Data
		}
	}

	return result, nil
}

// ListStoryContents 返回指定作品下的剧情正文映射，ids 为空时返回全部。
func (s *Store) ListStoryContents(ctx context.Context, gameID string, ids []string) (map[string]string, error) {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return nil, err
	}

	result := make(map[string]string) // 剧情正文返回映射
	if len(ids) == 0 {
		for nodeID, content := range s.contents {
			if content.GameID == gameID && content.Kind == storage.TreeKindStory {
				result[nodeID] = content.Data
			}
		}
		return result, nil
	}

	// 指定 ids 时只回传属于当前作品的剧情节点，天然完成归属校验。
	for _, nodeID := range ids {
		if content, ok := s.contents[nodeID]; ok && content.GameID == gameID && content.Kind == storage.TreeKindStory {
			result[nodeID] = content.Data
		}
	}

	return result, nil
}

// CreateUINode 创建一个新的 UI 节点，并为前端保留可 JSON.parse 的默认正文。
func (s *Store) CreateUINode(ctx context.Context, gameID string, data string) (string, error) {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return "", err
	}

	if strings.TrimSpace(data) == "" {
		data = "null" // 未初始化 UI 详情时，让前端走 JSON.parse("null") 的默认回退。
	}

	nextID := atomic.AddUint64(&s.nextNodeID, 1) // 为新 UI 分配唯一节点 ID
	nodeID := strconv.FormatUint(nextID, 10)     // 前端消费的节点 ID 字符串
	s.contents[nodeID] = SeedContent{
		GameID:    gameID,             // 记录 UI 所属作品，便于入口标记回写树结构
		Kind:      storage.TreeKindUI, // 当前节点详情类型固定为 UI
		Data:      data,               // 保留前端提交的原始 UI JSON 字符串
		WordCount: 0,                  // UI 节点不使用字数字段
	}

	return nodeID, nil
}

// CopyUINode 复制一个现有 UI 节点正文并返回新的节点 ID。
func (s *Store) CopyUINode(_ context.Context, nodeID string) (string, error) {
	content, ok := s.contents[nodeID] // 原始 UI 节点详情
	if !ok || content.Kind != storage.TreeKindUI {
		return "", fmt.Errorf("ui node %s not found", nodeID)
	}

	nextID := atomic.AddUint64(&s.nextNodeID, 1) // 为复制结果分配新的节点 ID
	newNodeID := strconv.FormatUint(nextID, 10)  // 前端消费的复制节点 ID
	s.contents[newNodeID] = SeedContent{
		GameID:    content.GameID,     // 复制后的 UI 仍属于同一个作品
		Kind:      storage.TreeKindUI, // 复制后的详情类型保持 UI
		Data:      content.Data,       // 完整复用原始 UI JSON 字符串
		WordCount: 0,                  // UI 节点不使用字数字段
	}

	return newNodeID, nil
}

// FindUIGameID 通过 UI 节点 ID 反查所属作品 ID。
func (s *Store) FindUIGameID(_ context.Context, nodeID string) (string, bool, error) {
	if content, ok := s.contents[nodeID]; ok && content.Kind == storage.TreeKindUI {
		return content.GameID, true, nil // 已有 UI 正文时直接返回所属作品
	}

	for gameID, treeByKind := range s.trees {
		treeData := treeByKind[storage.TreeKindUI] // 当前作品的 UI 树 JSON
		if strings.Contains(treeData, `"`+nodeID+`"`) {
			return gameID, true, nil // 尚未保存正文的 UI 也可通过树结构反查归属
		}
	}

	return "", false, nil
}

// CreateCodeNode 创建一个新的函数节点并预留空正文。
func (s *Store) CreateCodeNode(ctx context.Context, gameID string) (string, error) {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return "", err
	}

	nextID := atomic.AddUint64(&s.nextNodeID, 1)                                                         // 为新函数分配唯一节点 ID
	nodeID := strconv.FormatUint(nextID, 10)                                                             // 前端消费的节点 ID 字符串
	s.contents[nodeID] = SeedContent{GameID: gameID, Kind: storage.TreeKindCode, Data: "", WordCount: 0} // 预留空正文

	return nodeID, nil
}

// CreateStoryNode 创建一个新的剧情节点并预留空正文。
func (s *Store) CreateStoryNode(ctx context.Context, gameID string) (string, error) {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return "", err
	}

	nextID := atomic.AddUint64(&s.nextNodeID, 1)                                                          // 为新剧情分配唯一节点 ID
	nodeID := strconv.FormatUint(nextID, 10)                                                              // 前端消费的节点 ID 字符串
	s.contents[nodeID] = SeedContent{GameID: gameID, Kind: storage.TreeKindStory, Data: "", WordCount: 0} // 预留空正文

	return nodeID, nil
}

// SaveTreeDocument 保存指定作品和类型的目录 JSON。
func (s *Store) SaveTreeDocument(ctx context.Context, gameID string, treeKind string, data string) error {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return err
	}
	if s.trees[gameID] == nil {
		s.trees[gameID] = map[string]string{} // 首次写入时初始化作品树集合
	}
	s.trees[gameID][treeKind] = data // 覆盖保存整份目录 JSON
	return nil
}

// SaveUIContent 保存 UI 表单 JSON 文本。
func (s *Store) SaveUIContent(_ context.Context, nodeID string, data string) error {
	content, ok := s.contents[nodeID] // 当前 UI 节点详情
	if !ok {
		return fmt.Errorf("ui node %s not found", nodeID)
	}
	if content.Kind != storage.TreeKindUI {
		return fmt.Errorf("node %s is not a ui node", nodeID)
	}

	content.Data = data // 保留前端当前提交的完整 UI JSON 字符串
	s.contents[nodeID] = content
	return nil
}

// SaveCodeContent 保存函数正文。
func (s *Store) SaveCodeContent(_ context.Context, nodeID string, data string) error {
	content, ok := s.contents[nodeID] // 当前函数节点详情
	if !ok {
		return fmt.Errorf("code node %s not found", nodeID)
	}
	if content.Kind != storage.TreeKindCode {
		return fmt.Errorf("node %s is not a code node", nodeID)
	}

	content.Data = data // 当前函数原文
	s.contents[nodeID] = content
	return nil
}

// SaveStoryContent 保存剧情正文和字数。
func (s *Store) SaveStoryContent(_ context.Context, nodeID string, data string, wordCount int) error {
	content, ok := s.contents[nodeID]
	if !ok {
		return fmt.Errorf("story node %s not found", nodeID)
	}
	if content.Kind != storage.TreeKindStory {
		return fmt.Errorf("node %s is not a story node", nodeID)
	}

	content.Data = data           // 当前剧情原文
	content.WordCount = wordCount // 当前剧情字数
	s.contents[nodeID] = content
	return nil
}

// ListStoryWordCounts 返回指定作品下全部剧情字数。
func (s *Store) ListStoryWordCounts(ctx context.Context, gameID string) (map[string]int, error) {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return nil, err
	}

	result := make(map[string]int) // 剧情字数字典
	for nodeID, content := range s.contents {
		if content.GameID == gameID && content.Kind == storage.TreeKindStory {
			result[nodeID] = content.WordCount
		}
	}

	return result, nil
}

// DeleteUIContent 删除指定 UI 节点正文。
func (s *Store) DeleteUIContent(_ context.Context, nodeID string) error {
	if content, ok := s.contents[nodeID]; ok && content.Kind == storage.TreeKindUI {
		delete(s.contents, nodeID) // 当前阶段只删正文，不改树结构
	}
	return nil
}

// DeleteCodeContent 删除指定函数节点正文。
func (s *Store) DeleteCodeContent(_ context.Context, nodeID string) error {
	if content, ok := s.contents[nodeID]; ok && content.Kind == storage.TreeKindCode {
		delete(s.contents, nodeID) // 当前阶段只删正文，不改树结构
	}
	return nil
}

// DeleteStoryContent 删除指定剧情节点正文。
func (s *Store) DeleteStoryContent(_ context.Context, nodeID string) error {
	if content, ok := s.contents[nodeID]; ok && content.Kind == storage.TreeKindStory {
		delete(s.contents, nodeID) // 当前阶段只删正文，不改树结构
	}
	return nil
}

// GetGameDocument 返回指定作品下的作品级文档字符串。
func (s *Store) GetGameDocument(ctx context.Context, gameID string, documentKind string) (string, error) {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return "", err
	}

	if documentByKind, ok := s.documents[gameID]; ok {
		if data, found := documentByKind[documentKind]; found {
			return data, nil
		}
	}

	return "", nil
}

// SaveGameDocument 保存指定作品下的作品级文档字符串。
func (s *Store) SaveGameDocument(ctx context.Context, gameID string, documentKind string, data string) error {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return err
	}
	if s.documents[gameID] == nil {
		s.documents[gameID] = map[string]string{} // 首次写入时初始化作品文档集合
	}

	s.documents[gameID][documentKind] = data // 覆盖保存整份作品级文档
	return nil
}

// ListFavorItems 返回指定作品下的常用组件列表。
func (s *Store) ListFavorItems(ctx context.Context, gameID string) ([]string, error) {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return nil, err
	}

	if documentByKind, ok := s.documents[gameID]; ok {
		if data, found := documentByKind[storage.DocumentKindFavor]; found && data != "" {
			items := make([]string, 0) // 常用组件数组
			if err := json.Unmarshal([]byte(data), &items); err != nil {
				return nil, err
			}
			return items, nil
		}
	}

	return []string{}, nil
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

// ListResourceGroups 返回指定类型的资源分组列表。
func (s *Store) ListResourceGroups(ctx context.Context, gameID string, resourceType int) ([]storage.ResourceGroup, error) {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return nil, err
	}

	groups := make([]storage.ResourceGroup, 0) // 素材分组列表
	for _, group := range s.resources[gameID] {
		if group.Type != resourceType {
			continue
		}

		children := make([]storage.ResourceInfo, 0, len(group.Children)) // 当前分组子项
		for _, item := range group.Children {
			children = append(children, storage.ResourceInfo{
				ID:      item.ID,
				Name:    item.Name,
				URL:     item.URL,
				Size:    item.Size,
				Time:    item.Time,
				Width:   item.Width,
				Height:  item.Height,
				SpineID: item.SpineID,
			})
		}

		groups = append(groups, storage.ResourceGroup{
			Label:    group.Label,
			Children: children,
		})
	}

	return groups, nil
}

// ListResourcesByIDs 返回指定资源 ID 集合的详情列表。
func (s *Store) ListResourcesByIDs(ctx context.Context, gameID string, ids []string) ([]storage.ResourceInfo, error) {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return nil, err
	}

	result := make([]storage.ResourceInfo, 0, len(ids)) // 资源详情列表
	seen := make(map[string]bool)                       // 去重后的资源键
	for _, id := range ids {
		item, ok := s.lookup[id]
		if !ok {
			continue
		}
		key := item.ID + "|" + item.SpineID // 同一条资源只返回一次
		if seen[key] {
			continue
		}
		seen[key] = true
		result = append(result, storage.ResourceInfo{
			ID:      item.ID,
			Name:    item.Name,
			URL:     item.URL,
			Size:    item.Size,
			Time:    item.Time,
			Width:   item.Width,
			Height:  item.Height,
			SpineID: item.SpineID,
		})
	}

	return result, nil
}

// CreateResourceCatalogs 创建一个或多个素材分组；已存在的分组直接跳过。
func (s *Store) CreateResourceCatalogs(ctx context.Context, gameID string, resourceType int, names []string) error {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return err
	}

	for _, rawName := range names {
		for _, part := range strings.Split(rawName, ";") { // 多语言批量创建会一次传入多个分组名
			name := strings.TrimSpace(part) // 单个分组名
			if name == "" || s.findResourceGroupIndex(gameID, resourceType, name) >= 0 {
				continue
			}

			s.resources[gameID] = append(s.resources[gameID], SeedResourceGroup{
				Type:     resourceType,         // 当前资源类型
				Label:    name,                 // 新分组名称
				Children: []SeedResourceInfo{}, // 空分组也要能被 queryList 读出来
			})
		}
	}

	return nil
}

// RenameResourceCatalog 重命名素材分组，并把组内资源的目录标签一起迁移。
func (s *Store) RenameResourceCatalog(ctx context.Context, gameID string, resourceType int, fromName string, toName string) error {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return err
	}

	fromName = strings.TrimSpace(fromName) // 旧分组名
	toName = strings.TrimSpace(toName)     // 新分组名
	if fromName == "" || toName == "" || fromName == toName {
		return nil
	}
	if s.findResourceGroupIndex(gameID, resourceType, toName) >= 0 {
		return nil
	}

	index := s.findResourceGroupIndex(gameID, resourceType, fromName) // 命中的原分组下标
	if index < 0 {
		return nil
	}

	s.resources[gameID][index].Label = toName
	return nil
}

// DeleteResourceCatalog 删除整个素材分组，并清理组内资源索引。
func (s *Store) DeleteResourceCatalog(ctx context.Context, gameID string, resourceType int, name string) error {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return err
	}

	index := s.findResourceGroupIndex(gameID, resourceType, strings.TrimSpace(name)) // 命中的分组下标
	if index < 0 {
		return nil
	}

	for _, item := range s.resources[gameID][index].Children {
		delete(s.lookup, item.ID)
		if item.SpineID != "" {
			delete(s.lookup, item.SpineID)
		}
	}

	s.resources[gameID] = append(s.resources[gameID][:index], s.resources[gameID][index+1:]...)
	return nil
}

// MoveResources 将资源移动到目标分组；目标分组不存在时按步骤 19 的规则自动补建。
func (s *Store) MoveResources(ctx context.Context, gameID string, resourceType int, ids []string, catalogName string) error {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return err
	}

	targetCatalog := strings.TrimSpace(catalogName) // 目标分组名称
	if targetCatalog == "" || len(ids) == 0 {
		return nil
	}
	if err := s.CreateResourceCatalogs(ctx, gameID, resourceType, []string{targetCatalog}); err != nil {
		return err
	}

	targetIndex := s.findResourceGroupIndex(gameID, resourceType, targetCatalog) // 目标分组下标
	if targetIndex < 0 {
		return nil
	}

	idSet := make(map[string]bool, len(ids)) // 待移动资源集合，兼容 resourceId 与 spineId
	for _, id := range ids {
		idSet[strings.TrimSpace(id)] = true
	}

	moved := make([]SeedResourceInfo, 0, len(ids)) // 待迁移的资源列表
	for groupIndex := range s.resources[gameID] {
		group := &s.resources[gameID][groupIndex]
		if group.Type != resourceType {
			continue
		}

		kept := make([]SeedResourceInfo, 0, len(group.Children)) // 移动后的保留资源
		for _, item := range group.Children {
			if idSet[item.ID] || (item.SpineID != "" && idSet[item.SpineID]) {
				moved = append(moved, item)
				continue
			}
			kept = append(kept, item)
		}
		group.Children = kept
	}

	targetChildren := s.resources[gameID][targetIndex].Children // 目标分组现有资源
	for _, item := range moved {
		if containsResource(targetChildren, item.ID, item.SpineID) {
			continue
		}
		targetChildren = append(targetChildren, item)
	}
	s.resources[gameID][targetIndex].Children = targetChildren
	return nil
}

// DeleteResources 删除一批资源，并同步清理 lookup 索引。
func (s *Store) DeleteResources(ctx context.Context, gameID string, resourceType int, ids []string) error {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return err
	}

	if len(ids) == 0 {
		return nil
	}
	idSet := make(map[string]bool, len(ids)) // 待删除资源集合
	for _, id := range ids {
		idSet[strings.TrimSpace(id)] = true
	}

	for groupIndex := range s.resources[gameID] {
		group := &s.resources[gameID][groupIndex]
		if group.Type != resourceType {
			continue
		}

		kept := make([]SeedResourceInfo, 0, len(group.Children)) // 删除后的剩余资源
		for _, item := range group.Children {
			if idSet[item.ID] || (item.SpineID != "" && idSet[item.SpineID]) {
				delete(s.lookup, item.ID)
				if item.SpineID != "" {
					delete(s.lookup, item.SpineID)
				}
				continue
			}
			kept = append(kept, item)
		}
		group.Children = kept
	}

	return nil
}

// RenameResource 更新单个资源的展示名称；URL 保持不变，兼容已存引用。
func (s *Store) RenameResource(ctx context.Context, gameID string, resourceType int, id string, toName string) error {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return err
	}

	id = strings.TrimSpace(id)         // 资源 ID 或 spineId
	toName = strings.TrimSpace(toName) // 新的展示名称
	if id == "" || toName == "" {
		return nil
	}

	for groupIndex := range s.resources[gameID] {
		group := &s.resources[gameID][groupIndex]
		if group.Type != resourceType {
			continue
		}

		for itemIndex := range group.Children {
			item := &group.Children[itemIndex]
			if item.ID != id && item.SpineID != id {
				continue
			}

			item.Name = toName
			s.lookup[item.ID] = *item
			if item.SpineID != "" {
				s.lookup[item.SpineID] = *item
			}
			return nil
		}
	}

	return nil
}

// SaveUploadedResource 记录一条已完成直传的素材元数据。
func (s *Store) SaveUploadedResource(ctx context.Context, resource storage.UploadedResource) error {
	if _, err := s.GetGameInfo(ctx, resource.GameID); err != nil {
		return err
	}
	if s.lookup == nil {
		s.lookup = map[string]SeedResourceInfo{} // 兜底初始化资源索引，兼容测试按需写入。
	}

	groupLabel := strings.TrimSpace(resource.CatalogName) // 当前阶段默认归入 default 目录
	if groupLabel == "" {
		groupLabel = "default"
	}

	info := SeedResourceInfo{
		ID:      resource.ResourceID, // 资源唯一 ID
		Name:    resource.Name,       // 原始文件名
		URL:     resource.URL,        // 直传完成后的访问地址
		Size:    resource.Size,       // 文件大小
		Time:    resource.UploadedAt, // 上传完成时间
		Width:   resource.Width,      // 图片宽度
		Height:  resource.Height,     // 图片高度
		SpineID: resource.SpineID,    // Spine 组 ID
	}
	s.lookup[resource.ResourceID] = info
	if resource.SpineID != "" {
		s.lookup[resource.SpineID] = info // 兼容按 spineId 查询资源详情。
	}

	groupIndex := -1 // 命中的分组下标
	for index, group := range s.resources[resource.GameID] {
		if group.Type == resource.ResourceType && group.Label == groupLabel {
			groupIndex = index
			break
		}
	}
	if groupIndex == -1 {
		s.resources[resource.GameID] = append(s.resources[resource.GameID], SeedResourceGroup{
			Type:     resource.ResourceType, // 上传时透传的素材类型
			Label:    groupLabel,            // 当前阶段默认使用 default 目录
			Children: []SeedResourceInfo{},
		})
		groupIndex = len(s.resources[resource.GameID]) - 1
	}

	children := s.resources[resource.GameID][groupIndex].Children // 当前目录下的素材列表
	for index, item := range children {
		if item.ID == resource.ResourceID {
			children[index] = info
			s.resources[resource.GameID][groupIndex].Children = children
			return nil
		}
	}

	s.resources[resource.GameID][groupIndex].Children = append(children, info)
	return nil
}

// findResourceGroupIndex 返回指定作品和类型下分组的下标。
func (s *Store) findResourceGroupIndex(gameID string, resourceType int, label string) int {
	for index, group := range s.resources[gameID] {
		if group.Type == resourceType && group.Label == label {
			return index
		}
	}

	return -1
}

// containsResource 判断目标分组中是否已存在同一条资源。
func containsResource(children []SeedResourceInfo, id string, spineID string) bool {
	for _, item := range children {
		if item.ID == id || (spineID != "" && item.SpineID == spineID) {
			return true
		}
	}

	return false
}

// ListCommodities 返回指定作品下的商品列表。
func (s *Store) ListCommodities(ctx context.Context, gameID string, productType int) ([]storage.Commodity, error) {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return nil, err
	}

	all := s.commodities[gameID]                     // 当前作品全部商品
	result := make([]storage.Commodity, 0, len(all)) // 过滤后的商品列表
	for _, item := range all {
		if productType != 0 && item.ProductType != productType {
			continue
		}
		result = append(result, item)
	}

	return result, nil
}
