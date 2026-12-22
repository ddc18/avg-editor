package memory

import (
	"context"
	"encoding/json"
	"fmt"
	"sort"
	"strconv"
	"strings"
	"sync/atomic"

	"avg-editor-html/server/internal/storage"
)

// Store 用内存数据承载 httptest 的固定样本。
type Store struct {
	games       map[string]storage.GameInfo                // 按作品 ID 索引的测试作品
	teamLogins  map[string]map[string]storage.TeamLogin    // 按作品和用户索引的团队身份
	teamMembers map[string][]storage.TeamMember            // 按作品索引的协作者列表
	teamUsers   map[string]storage.TeamMember              // 按用户 ID 索引的用户目录
	teamLocks   map[string]map[string]storage.TeamLock     // 按作品和占用主题索引的编辑占用
	fonts       []storage.Font                             // 首屏字体列表
	trees       map[string]map[string]string               // 按作品和树类型索引的目录 JSON
	contents    map[string]SeedContent                     // 按节点 ID 索引的详情内容
	documents   map[string]map[string]string               // 按作品和文档类型索引的作品级文档
	variableMap map[string]map[int][]storage.VariableGroup // 按作品和变量类型索引的变量分组
	arrayMap    map[string]map[int][]storage.ArrayGroup    // 按作品和数组类型索引的数组定义
	resources   map[string][]SeedResourceGroup             // 按作品索引的资源分组样本
	lookup      map[string]SeedResourceInfo                // 按资源 ID 或 spineId 索引的资源详情
	spines      map[string]storage.SpineBundle             // 按 Spine 组 ID 索引的组装结果
	commodities map[string][]storage.Commodity             // 按作品索引的商品样本
	versions    map[string][]memoryVersion                 // 按作品索引的版本备份与历史版本
	templates   map[string]memoryTemplate                  // 按模板 ID 索引的模板快照
	publishes   map[string]map[int]memoryPublish           // 按作品和发布类型索引的当前发布状态
	resets      map[string][]memoryResetRequest            // 按作品索引的清档请求记录
	nextNodeID  uint64                                     // 复用的内存 ID 游标，供节点和 Spine 测试生成唯一 ID
}

// Seed 打包测试时需要的最小样本。
type Seed struct {
	Games       map[string]storage.GameInfo                // 作品基础信息
	TeamLogins  map[string]map[string]storage.TeamLogin    // 团队身份样本
	TeamMembers map[string][]storage.TeamMember            // 协作者样本
	TeamUsers   []storage.TeamMember                       // 用户目录样本
	TeamLocks   map[string][]storage.TeamLock              // 编辑占用样本
	Fonts       []storage.Font                             // 字体样本
	Trees       map[string]map[string]string               // 树结构样本
	Contents    map[string]SeedContent                     // 节点详情样本
	Documents   map[string]map[string]string               // 作品级文档样本
	Variables   map[string]map[int][]storage.VariableGroup // 变量分组样本
	Arrays      map[string]map[int][]storage.ArrayGroup    // 数组定义样本
	Resources   map[string][]SeedResourceGroup             // 资源分组样本
	Lookup      map[string]SeedResourceInfo                // 资源详情样本
	Spines      map[string]storage.SpineBundle             // Spine 组装样本
	Commodities map[string][]storage.Commodity             // 商品样本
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
	teamUsers := make(map[string]storage.TeamMember, len(seed.TeamUsers)) // 按用户 ID 索引的目录
	for _, user := range seed.TeamUsers {
		teamUsers[user.UserID] = user
	}

	store := &Store{
		games:       seed.Games,
		teamLogins:  seed.TeamLogins,
		teamMembers: seed.TeamMembers,
		teamUsers:   teamUsers,
		teamLocks:   make(map[string]map[string]storage.TeamLock),
		fonts:       seed.Fonts,
		trees:       seed.Trees,
		contents:    seed.Contents,
		documents:   seed.Documents,
		variableMap: seed.Variables,
		arrayMap:    seed.Arrays,
		resources:   seed.Resources,
		lookup:      seed.Lookup,
		spines:      seed.Spines,
		commodities: seed.Commodities,
		versions:    make(map[string][]memoryVersion),
		templates:   make(map[string]memoryTemplate),
		publishes:   make(map[string]map[int]memoryPublish),
		resets:      make(map[string][]memoryResetRequest),
		nextNodeID:  2000,
	}

	for gameID, locks := range seed.TeamLocks {
		byTopic := make(map[string]storage.TeamLock, len(locks)) // 按主题索引占用记录
		for _, lock := range locks {
			byTopic[lock.Topic] = lock
		}
		store.teamLocks[gameID] = byTopic
	}

	return store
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

// ListTeamMembers 返回作品所有者与全部协作者。
func (s *Store) ListTeamMembers(ctx context.Context, gameID string) ([]storage.TeamMember, error) {
	game, err := s.GetGameInfo(ctx, gameID)
	if err != nil {
		return nil, err
	}

	result := make([]storage.TeamMember, 0, 8) // 团队成员列表
	if ownerID := strings.TrimSpace(game.OwnerUserID); ownerID != "" {
		owner := s.teamMemberView(ownerID)
		owner.Authority = storage.AuthorityOwner // 所有者固定为 0
		result = append(result, owner)
	}

	for _, member := range s.teamMembers[gameID] {
		view := s.teamMemberView(member.UserID)
		view.Authority = member.Authority
		result = append(result, view)
	}
	sort.SliceStable(result, func(i int, j int) bool { return result[i].Authority < result[j].Authority })

	return result, nil
}

// SearchTeamUsers 按用户 ID 或昵称模糊搜索用户目录。
func (s *Store) SearchTeamUsers(_ context.Context, keyword string) ([]storage.TeamMember, error) {
	keyword = strings.TrimSpace(keyword)
	if keyword == "" {
		return []storage.TeamMember{}, nil
	}

	result := make([]storage.TeamMember, 0, 8) // 搜索结果列表
	for _, user := range s.teamUsers {
		if !strings.Contains(user.UserID, keyword) && !strings.Contains(user.Name, keyword) {
			continue
		}
		member := user
		member.Authority = storage.AuthorityView // 搜索结果默认给最保守的可查看权限
		result = append(result, member)
	}
	sort.Slice(result, func(i int, j int) bool { return result[i].UserID < result[j].UserID })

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

	current := s.teamMembers[gameID] // 当前协作者列表
	for _, member := range members {
		userID := strings.TrimSpace(member.UserID) // 前端批量提交时可能带上空项
		if userID == "" {
			continue
		}

		updated := false // 标记是否命中已有成员
		for index := range current {
			if current[index].UserID == userID {
				current[index].Authority = member.Authority
				updated = true
				break
			}
		}
		if !updated {
			current = append(current, storage.TeamMember{UserID: userID, Authority: member.Authority})
		}
	}

	if s.teamMembers == nil {
		s.teamMembers = make(map[string][]storage.TeamMember)
	}
	s.teamMembers[gameID] = current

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

	current := s.teamMembers[gameID]                    // 当前协作者列表
	next := make([]storage.TeamMember, 0, len(current)) // 更新后的协作者列表
	for _, member := range current {
		if member.UserID != userID {
			next = append(next, member)
			continue
		}
		if authority < 0 {
			continue // 前端的移除操作统一传 -1
		}
		member.Authority = authority
		next = append(next, member)
	}

	if s.teamMembers == nil {
		s.teamMembers = make(map[string][]storage.TeamMember)
	}
	s.teamMembers[gameID] = next

	return nil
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
		return nil // 所有者不能退出自己的作品
	}

	if err := s.UpdateTeamMember(ctx, gameID, userID, -1); err != nil {
		return err
	}

	return s.UnlockTeamTopic(ctx, gameID, "", userID)
}

// ListTeamLocks 返回作品当前的编辑占用列表。
func (s *Store) ListTeamLocks(ctx context.Context, gameID string) ([]storage.TeamLock, error) {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return nil, err
	}

	byTopic := s.teamLocks[gameID] // 当前作品的占用记录
	topics := make([]string, 0, len(byTopic))
	for topic := range byTopic {
		topics = append(topics, topic)
	}
	sort.Strings(topics)

	result := make([]storage.TeamLock, 0, len(topics)) // 占用记录列表
	for _, topic := range topics {
		lock := byTopic[topic]
		view := s.teamMemberView(lock.UserID)
		lock.NickName = view.Name
		lock.UserAvatar = view.Avatar
		result = append(result, lock)
	}

	return result, nil
}

// LockTeamTopic 取得指定主题的编辑占用；同一主题保留先到者。
func (s *Store) LockTeamTopic(ctx context.Context, gameID string, topic string, userID string) error {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return err
	}

	topic = strings.TrimSpace(topic)
	userID = strings.TrimSpace(userID)
	if topic == "" || userID == "" {
		return nil // 缺少主题或用户时不写入脏记录
	}

	if s.teamLocks == nil {
		s.teamLocks = make(map[string]map[string]storage.TeamLock)
	}
	if _, ok := s.teamLocks[gameID]; !ok {
		s.teamLocks[gameID] = make(map[string]storage.TeamLock)
	}
	if _, held := s.teamLocks[gameID][topic]; held {
		return nil // 同一主题保留先到者
	}

	s.teamLocks[gameID][topic] = storage.TeamLock{ID: topic, UserID: userID, Topic: topic}

	return nil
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

	for key, lock := range s.teamLocks[gameID] {
		if lock.UserID != userID {
			continue
		}
		if topic != "" && key != topic {
			continue
		}
		delete(s.teamLocks[gameID], key)
	}

	return nil
}

// teamMemberView 返回用户目录中的展示信息，目录缺失时退化为用户 ID。
func (s *Store) teamMemberView(userID string) storage.TeamMember {
	if user, ok := s.teamUsers[userID]; ok {
		return user
	}

	return storage.TeamMember{UserID: userID, Name: userID}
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

// ListVariableGroups 返回指定作品和类型下的变量分组列表。
func (s *Store) ListVariableGroups(ctx context.Context, gameID string, variableType int) ([]storage.VariableGroup, error) {
	if variableType == storage.VariableTypeSystem {
		return cloneVariableGroups(storage.SystemVariableGroups()), nil // 系统变量当前按只读内置样本返回
	}
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return nil, err
	}

	groups := s.ensureVariableGroups(gameID, variableType) // 当前作品与类型对应的变量分组
	return cloneVariableGroups(groups), nil
}

// CreateVariableCatalog 新增一个变量分组；同名分组按幂等处理。
func (s *Store) CreateVariableCatalog(ctx context.Context, gameID string, variableType int, name string) error {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return err
	}

	name = strings.TrimSpace(name)
	if name == "" {
		return fmt.Errorf("missing variable catalog name")
	}

	groups := s.ensureVariableGroups(gameID, variableType) // 当前作品与类型对应的变量分组
	for _, group := range groups {
		if group.Label == name {
			return nil // 已存在同名分组时保持幂等
		}
	}

	catalogID := "var-catalog-" + strconv.FormatUint(atomic.AddUint64(&s.nextNodeID, 1), 10) // 新分组 ID
	s.variableMap[gameID][variableType] = append(groups, storage.VariableGroup{
		ID:       catalogID,
		Label:    name,
		Children: []storage.Variable{},
	})
	return nil
}

// RenameVariableCatalog 重命名一个变量分组。
func (s *Store) RenameVariableCatalog(_ context.Context, catalogID string, name string) error {
	catalogID = strings.TrimSpace(catalogID)
	name = strings.TrimSpace(name)
	if catalogID == "" || name == "" {
		return fmt.Errorf("missing variable catalog fields")
	}

	gameID, variableType, groupIndex := s.findVariableCatalog(catalogID) // 命中的分组位置
	if groupIndex < 0 {
		return fmt.Errorf("variable catalog %s not found", catalogID)
	}
	if s.variableMap[gameID][variableType][groupIndex].Label == "default" {
		return nil // 默认分组不开放改名，保持前端现状
	}

	for index, group := range s.variableMap[gameID][variableType] {
		if index != groupIndex && group.Label == name {
			return nil // 同名分组已存在时保持幂等
		}
	}

	s.variableMap[gameID][variableType][groupIndex].Label = name
	return nil
}

// DeleteVariableCatalog 删除一个变量分组及其内部变量。
func (s *Store) DeleteVariableCatalog(_ context.Context, catalogID string) error {
	catalogID = strings.TrimSpace(catalogID)
	if catalogID == "" {
		return fmt.Errorf("missing variable catalog id")
	}

	gameID, variableType, groupIndex := s.findVariableCatalog(catalogID) // 命中的分组位置
	if groupIndex < 0 {
		return fmt.Errorf("variable catalog %s not found", catalogID)
	}
	if s.variableMap[gameID][variableType][groupIndex].Label == "default" {
		return nil // 默认分组不开放删除，保持前端现状
	}

	s.variableMap[gameID][variableType] = append(
		s.variableMap[gameID][variableType][:groupIndex],
		s.variableMap[gameID][variableType][groupIndex+1:]...,
	)
	return nil
}

// CreateVariable 新增一条变量记录。
func (s *Store) CreateVariable(ctx context.Context, gameID string, variableType int, item storage.Variable) (string, error) {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return "", err
	}

	groupIndex := s.findVariableCatalogInGame(gameID, variableType, item.CatalogID) // 目标分组位置
	if groupIndex < 0 {
		return "", fmt.Errorf("variable catalog %s not found", item.CatalogID)
	}

	variableID := "var-" + strconv.FormatUint(atomic.AddUint64(&s.nextNodeID, 1), 10) // 新变量 ID
	item.ID = variableID
	item.CatalogID = strings.TrimSpace(item.CatalogID)
	s.variableMap[gameID][variableType][groupIndex].Children = append(s.variableMap[gameID][variableType][groupIndex].Children, item)
	return variableID, nil
}

// UpdateVariable 更新变量内容，并按 toCatalogId 决定是否同步移动分组。
func (s *Store) UpdateVariable(_ context.Context, item storage.Variable, toCatalogID string) error {
	gameID, variableType, groupIndex, itemIndex := s.findVariable(item.ID) // 命中的变量位置
	if itemIndex < 0 {
		return fmt.Errorf("variable %s not found", item.ID)
	}

	targetCatalogID := strings.TrimSpace(toCatalogID)
	if targetCatalogID == "" {
		targetCatalogID = item.CatalogID
	}
	targetGroupIndex := s.findVariableCatalogInGame(gameID, variableType, targetCatalogID) // 目标分组位置
	if targetGroupIndex < 0 {
		return fmt.Errorf("target variable catalog %s not found", targetCatalogID)
	}

	item.CatalogID = targetCatalogID
	if groupIndex == targetGroupIndex {
		s.variableMap[gameID][variableType][groupIndex].Children[itemIndex] = item
		return nil
	}

	s.variableMap[gameID][variableType][groupIndex].Children = append(
		s.variableMap[gameID][variableType][groupIndex].Children[:itemIndex],
		s.variableMap[gameID][variableType][groupIndex].Children[itemIndex+1:]...,
	)
	s.variableMap[gameID][variableType][targetGroupIndex].Children = append(s.variableMap[gameID][variableType][targetGroupIndex].Children, item)
	return nil
}

// MoveVariable 把一条变量移动到新的分组。
func (s *Store) MoveVariable(_ context.Context, variableID string, toCatalogID string) error {
	gameID, variableType, groupIndex, itemIndex := s.findVariable(variableID) // 命中的变量位置
	if itemIndex < 0 {
		return fmt.Errorf("variable %s not found", variableID)
	}

	targetGroupIndex := s.findVariableCatalogInGame(gameID, variableType, strings.TrimSpace(toCatalogID)) // 目标分组位置
	if targetGroupIndex < 0 {
		return fmt.Errorf("target variable catalog %s not found", toCatalogID)
	}
	if groupIndex == targetGroupIndex {
		return nil
	}

	item := s.variableMap[gameID][variableType][groupIndex].Children[itemIndex] // 待移动的变量记录
	item.CatalogID = strings.TrimSpace(toCatalogID)
	s.variableMap[gameID][variableType][groupIndex].Children = append(
		s.variableMap[gameID][variableType][groupIndex].Children[:itemIndex],
		s.variableMap[gameID][variableType][groupIndex].Children[itemIndex+1:]...,
	)
	s.variableMap[gameID][variableType][targetGroupIndex].Children = append(s.variableMap[gameID][variableType][targetGroupIndex].Children, item)
	return nil
}

// DeleteVariable 删除一条变量记录。
func (s *Store) DeleteVariable(_ context.Context, variableID string) error {
	gameID, variableType, groupIndex, itemIndex := s.findVariable(variableID) // 命中的变量位置
	if itemIndex < 0 {
		return fmt.Errorf("variable %s not found", variableID)
	}

	s.variableMap[gameID][variableType][groupIndex].Children = append(
		s.variableMap[gameID][variableType][groupIndex].Children[:itemIndex],
		s.variableMap[gameID][variableType][groupIndex].Children[itemIndex+1:]...,
	)
	return nil
}

// ListArrayGroups 返回指定作品和类型下的数组定义列表。
func (s *Store) ListArrayGroups(ctx context.Context, gameID string, arrayType int) ([]storage.ArrayGroup, error) {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return nil, err
	}

	groups := s.ensureArrayGroups(gameID, arrayType) // 当前作品与类型下的数组定义
	return cloneArrayGroups(groups), nil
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

	groups := s.ensureArrayGroups(gameID, arrayType) // 当前作品与类型下的数组定义
	for _, group := range groups {
		if group.Label == name {
			return nil // 已存在同名数组时保持幂等
		}
	}

	arrayID := "array-" + strconv.FormatUint(atomic.AddUint64(&s.nextNodeID, 1), 10) // 新数组 ID
	s.arrayMap[gameID][arrayType] = append(groups, storage.ArrayGroup{
		ID:        arrayID,
		Label:     name,
		ValueType: 1,
		MaxCount:  1,
		Children:  []storage.ArrayItem{},
	})
	return nil
}

// ModifyArrayGroup 修改数组配置，并在缩容时裁剪尾部数组项。
func (s *Store) ModifyArrayGroup(_ context.Context, arrayID string, valueType int, maxCount int) error {
	gameID, arrayType, groupIndex := s.findArrayGroup(arrayID) // 命中的数组位置
	if groupIndex < 0 {
		return fmt.Errorf("array %s not found", arrayID)
	}
	if maxCount < 1 || maxCount > 50 {
		return fmt.Errorf("invalid maxCount %d", maxCount)
	}

	group := s.arrayMap[gameID][arrayType][groupIndex] // 当前命中的数组定义
	group.ValueType = valueType
	group.MaxCount = maxCount
	if len(group.Children) > maxCount {
		group.Children = append([]storage.ArrayItem(nil), group.Children[:maxCount]...) // 缩容时裁剪尾部数组项
	}
	s.arrayMap[gameID][arrayType][groupIndex] = group
	return nil
}

// DeleteArrayGroup 删除整个数组定义及其项。
func (s *Store) DeleteArrayGroup(_ context.Context, arrayID string) error {
	gameID, arrayType, groupIndex := s.findArrayGroup(arrayID) // 命中的数组位置
	if groupIndex < 0 {
		return fmt.Errorf("array %s not found", arrayID)
	}

	s.arrayMap[gameID][arrayType] = append(
		s.arrayMap[gameID][arrayType][:groupIndex],
		s.arrayMap[gameID][arrayType][groupIndex+1:]...,
	)
	return nil
}

// CreateArrayItem 新增一条数组项记录。
func (s *Store) CreateArrayItem(_ context.Context, arrayType int, item storage.ArrayItem) (string, error) {
	gameID, resolvedType, groupIndex := s.findArrayGroup(item.CatalogID) // 命中的数组位置
	if groupIndex < 0 {
		return "", fmt.Errorf("array %s not found", item.CatalogID)
	}
	if resolvedType != arrayType {
		return "", fmt.Errorf("array %s does not match type %d", item.CatalogID, arrayType)
	}

	group := s.arrayMap[gameID][arrayType][groupIndex] // 当前数组定义
	if len(group.Children) >= group.MaxCount {
		return "", fmt.Errorf("array %s exceeds maxCount %d", item.CatalogID, group.MaxCount)
	}

	itemID := "array-item-" + strconv.FormatUint(atomic.AddUint64(&s.nextNodeID, 1), 10) // 新数组项 ID
	item.ID = itemID
	s.arrayMap[gameID][arrayType][groupIndex].Children = append(group.Children, item)
	return itemID, nil
}

// UpdateArrayItem 更新一条数组项记录。
func (s *Store) UpdateArrayItem(_ context.Context, item storage.ArrayItem) error {
	gameID, arrayType, groupIndex, itemIndex := s.findArrayItem(item.ID) // 命中的数组项位置
	if itemIndex < 0 {
		return fmt.Errorf("array item %s not found", item.ID)
	}

	group := s.arrayMap[gameID][arrayType][groupIndex] // 当前数组定义
	if strings.TrimSpace(item.CatalogID) == "" {
		item.CatalogID = group.ID
	}
	if item.CatalogID != group.ID {
		return fmt.Errorf("array item %s cannot move across arrays", item.ID)
	}

	s.arrayMap[gameID][arrayType][groupIndex].Children[itemIndex] = item
	return nil
}

// DeleteArrayItem 删除一条数组项记录。
func (s *Store) DeleteArrayItem(_ context.Context, itemID string) error {
	gameID, arrayType, groupIndex, itemIndex := s.findArrayItem(itemID) // 命中的数组项位置
	if itemIndex < 0 {
		return fmt.Errorf("array item %s not found", itemID)
	}

	s.arrayMap[gameID][arrayType][groupIndex].Children = append(
		s.arrayMap[gameID][arrayType][groupIndex].Children[:itemIndex],
		s.arrayMap[gameID][arrayType][groupIndex].Children[itemIndex+1:]...,
	)
	return nil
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
	if resourceType == 8 {
		ids := make([]string, 0, len(s.resources[gameID][index].Children)) // 待级联删除的 Spine 组 ID
		for _, item := range s.resources[gameID][index].Children {
			if item.SpineID != "" {
				ids = append(ids, item.SpineID)
				continue
			}
			ids = append(ids, item.ID)
		}
		if err := s.DeleteResources(ctx, gameID, resourceType, ids); err != nil {
			return err
		}

		index = s.findResourceGroupIndex(gameID, resourceType, strings.TrimSpace(name)) // 重新定位目录，删除空壳分组
		if index >= 0 {
			s.resources[gameID] = append(s.resources[gameID][:index], s.resources[gameID][index+1:]...)
		}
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
	if resourceType == 8 {
		return s.deleteSpineResources(gameID, ids)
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

// CreateSpine 创建一个新的 Spine 组 ID，并预留空组结构供后续 edit 填充。
func (s *Store) CreateSpine(ctx context.Context, gameID string) (string, error) {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return "", err
	}
	if s.spines == nil {
		s.spines = map[string]storage.SpineBundle{} // 兜底初始化 Spine 组字典，兼容旧测试样本。
	}

	spineID := "spine-" + strconv.FormatUint(atomic.AddUint64(&s.nextNodeID, 1), 10) // 生成稳定可读的测试 Spine 组 ID
	s.spines[spineID] = storage.SpineBundle{
		ID:     spineID, // 新建的 Spine 组 ID
		GameID: gameID,  // Spine 组所属作品
	}
	return spineID, nil
}

// SaveSpine 保存一组 Spine 资源映射，并同步维护 type=8 的组级资源。
func (s *Store) SaveSpine(ctx context.Context, bundle storage.SpineBundle) error {
	if _, err := s.GetGameInfo(ctx, bundle.GameID); err != nil {
		return err
	}
	if s.spines == nil {
		s.spines = map[string]storage.SpineBundle{} // 兜底初始化 Spine 组字典，兼容未显式 Seed 的场景。
	}
	if strings.TrimSpace(bundle.ID) == "" {
		return fmt.Errorf("missing spine id")
	}

	bundle.ID = strings.TrimSpace(bundle.ID)        // 统一清洗 Spine 组 ID，避免查询键不一致
	bundle.Cover = strings.TrimSpace(bundle.Cover)  // 封面资源 ID
	bundle.Atlas = strings.TrimSpace(bundle.Atlas)  // atlas 资源 ID
	bundle.JSON = strings.TrimSpace(bundle.JSON)    // json 资源 ID
	bundle.Pics = normalizeResourceIDs(bundle.Pics) // 去空但保留前端传入顺序
	coverInfo, ok := s.lookup[bundle.Cover]         // 封面资源详情决定素材窗口预览
	if !ok {
		return fmt.Errorf("spine cover %s not found", bundle.Cover)
	}
	if _, ok := s.lookup[bundle.Atlas]; !ok {
		return fmt.Errorf("spine atlas %s not found", bundle.Atlas)
	}
	if _, ok := s.lookup[bundle.JSON]; !ok {
		return fmt.Errorf("spine json %s not found", bundle.JSON)
	}
	for _, picID := range bundle.Pics {
		if _, ok := s.lookup[picID]; !ok {
			return fmt.Errorf("spine pic %s not found", picID)
		}
	}

	s.spines[bundle.ID] = bundle
	groupInfo := SeedResourceInfo{
		ID:      bundle.ID,        // 组级资源直接复用 spineId，便于 move/rename/delete 统一按一个 ID 操作
		Name:    coverInfo.Name,   // 素材窗口沿用封面文件名
		URL:     coverInfo.URL,    // 组级预览直接展示封面图
		Size:    coverInfo.Size,   // 封面文件大小
		Time:    coverInfo.Time,   // 封面上传时间
		Width:   coverInfo.Width,  // 封面宽度
		Height:  coverInfo.Height, // 封面高度
		SpineID: bundle.ID,        // 前端会优先消费 spineId 判断这是 Spine 组
	}

	s.lookup[bundle.ID] = groupInfo // getImageInfo 按 spineId 查询时应优先返回组级资源，而不是子文件。
	s.upsertResourceGroupChild(bundle.GameID, 8, s.currentSpineCatalog(bundle.GameID, bundle.ID), groupInfo)
	return nil
}

// GetSpine 返回前端 querySpineApi 直接消费的 Spine 详情对象。
func (s *Store) GetSpine(_ context.Context, spineID string) (storage.SpineBundleDetail, error) {
	bundle, ok := s.spines[strings.TrimSpace(spineID)]
	if !ok {
		return storage.SpineBundleDetail{}, fmt.Errorf("spine %s not found", spineID)
	}

	coverInfo, ok := s.lookup[bundle.Cover] // 封面资源详情
	if !ok {
		return storage.SpineBundleDetail{}, fmt.Errorf("spine cover %s not found", bundle.Cover)
	}
	atlasInfo, ok := s.lookup[bundle.Atlas] // atlas 资源详情
	if !ok {
		return storage.SpineBundleDetail{}, fmt.Errorf("spine atlas %s not found", bundle.Atlas)
	}
	jsonInfo, ok := s.lookup[bundle.JSON] // json 资源详情
	if !ok {
		return storage.SpineBundleDetail{}, fmt.Errorf("spine json %s not found", bundle.JSON)
	}

	picURLs := make([]string, 0, len(bundle.Pics)) // 与 pics 保持同序的图片 URL 列表
	for _, picID := range bundle.Pics {
		info, ok := s.lookup[picID] // 单张 png 图集资源
		if !ok {
			return storage.SpineBundleDetail{}, fmt.Errorf("spine pic %s not found", picID)
		}
		picURLs = append(picURLs, info.URL)
	}

	return storage.SpineBundleDetail{
		Cover:    bundle.Cover,  // 封面资源 ID
		CoverURL: coverInfo.URL, // 封面资源地址
		Atlas:    bundle.Atlas,  // atlas 资源 ID
		AtlasURL: atlasInfo.URL, // atlas 资源地址
		JSON:     bundle.JSON,   // json 资源 ID
		JSONURL:  jsonInfo.URL,  // json 资源地址
		Pics:     append([]string(nil), bundle.Pics...),
		PicURLs:  picURLs,
		Width:    bundle.Width,  // json skeleton.width
		Height:   bundle.Height, // json skeleton.height
	}, nil
}

// ensureVariableGroups 确保指定作品和类型至少存在一个 default 分组。
func (s *Store) ensureVariableGroups(gameID string, variableType int) []storage.VariableGroup {
	if s.variableMap == nil {
		s.variableMap = map[string]map[int][]storage.VariableGroup{} // 兜底初始化变量分组字典
	}
	if s.variableMap[gameID] == nil {
		s.variableMap[gameID] = map[int][]storage.VariableGroup{}
	}

	groups := s.variableMap[gameID][variableType] // 当前作品与类型下的变量分组
	for _, group := range groups {
		if group.Label == "default" {
			return groups
		}
	}

	defaultGroup := storage.VariableGroup{
		ID:       "var-catalog-" + strconv.FormatUint(atomic.AddUint64(&s.nextNodeID, 1), 10),
		Label:    "default",
		Children: []storage.Variable{},
	}
	s.variableMap[gameID][variableType] = append([]storage.VariableGroup{defaultGroup}, groups...)
	return s.variableMap[gameID][variableType]
}

// findVariableCatalog 返回指定分组 ID 的作品、类型和下标。
func (s *Store) findVariableCatalog(catalogID string) (string, int, int) {
	for gameID, groupsByType := range s.variableMap {
		for variableType, groups := range groupsByType {
			for groupIndex, group := range groups {
				if group.ID == catalogID {
					return gameID, variableType, groupIndex
				}
			}
		}
	}

	return "", 0, -1
}

// findVariableCatalogInGame 返回指定作品和类型下某个分组的下标。
func (s *Store) findVariableCatalogInGame(gameID string, variableType int, catalogID string) int {
	groups := s.ensureVariableGroups(gameID, variableType) // 当前作品与类型下的变量分组
	for groupIndex, group := range groups {
		if group.ID == catalogID {
			return groupIndex
		}
	}

	return -1
}

// findVariable 返回指定变量 ID 的作品、类型、分组下标和变量下标。
func (s *Store) findVariable(variableID string) (string, int, int, int) {
	for gameID, groupsByType := range s.variableMap {
		for variableType, groups := range groupsByType {
			for groupIndex, group := range groups {
				for itemIndex, item := range group.Children {
					if item.ID == variableID {
						return gameID, variableType, groupIndex, itemIndex
					}
				}
			}
		}
	}

	return "", 0, -1, -1
}

// cloneVariableGroups 深拷贝变量分组，避免测试读接口直接改动内存样本。
func cloneVariableGroups(groups []storage.VariableGroup) []storage.VariableGroup {
	cloned := make([]storage.VariableGroup, 0, len(groups)) // 深拷贝后的变量分组
	for _, group := range groups {
		children := append([]storage.Variable(nil), group.Children...) // 分组下的变量副本
		cloned = append(cloned, storage.VariableGroup{
			ID:       group.ID,
			Label:    group.Label,
			Children: children,
		})
	}

	return cloned
}

// ensureArrayGroups 确保指定作品和类型下至少有一个数组定义切片。
func (s *Store) ensureArrayGroups(gameID string, arrayType int) []storage.ArrayGroup {
	if s.arrayMap == nil {
		s.arrayMap = map[string]map[int][]storage.ArrayGroup{} // 兜底初始化数组定义字典
	}
	if s.arrayMap[gameID] == nil {
		s.arrayMap[gameID] = map[int][]storage.ArrayGroup{}
	}
	if s.arrayMap[gameID][arrayType] == nil {
		s.arrayMap[gameID][arrayType] = []storage.ArrayGroup{}
	}

	return s.arrayMap[gameID][arrayType]
}

// findArrayGroup 返回指定数组 ID 的作品、类型和下标。
func (s *Store) findArrayGroup(arrayID string) (string, int, int) {
	for gameID, groupsByType := range s.arrayMap {
		for arrayType, groups := range groupsByType {
			for groupIndex, group := range groups {
				if group.ID == arrayID {
					return gameID, arrayType, groupIndex
				}
			}
		}
	}

	return "", 0, -1
}

// findArrayItem 返回指定数组项 ID 的作品、类型、数组下标和项下标。
func (s *Store) findArrayItem(itemID string) (string, int, int, int) {
	for gameID, groupsByType := range s.arrayMap {
		for arrayType, groups := range groupsByType {
			for groupIndex, group := range groups {
				for itemIndex, item := range group.Children {
					if item.ID == itemID {
						return gameID, arrayType, groupIndex, itemIndex
					}
				}
			}
		}
	}

	return "", 0, -1, -1
}

// cloneArrayGroups 深拷贝数组定义，避免测试读接口直接改动内存样本。
func cloneArrayGroups(groups []storage.ArrayGroup) []storage.ArrayGroup {
	cloned := make([]storage.ArrayGroup, 0, len(groups)) // 深拷贝后的数组定义
	for _, group := range groups {
		children := append([]storage.ArrayItem(nil), group.Children...) // 数组项副本
		cloned = append(cloned, storage.ArrayGroup{
			ID:        group.ID,
			Label:     group.Label,
			ValueType: group.ValueType,
			MaxCount:  group.MaxCount,
			Children:  children,
		})
	}

	return cloned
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

// currentSpineCatalog 返回指定 Spine 组当前所在目录；首次保存时默认落到 default。
func (s *Store) currentSpineCatalog(gameID string, spineID string) string {
	for _, group := range s.resources[gameID] {
		if group.Type != 8 {
			continue
		}
		for _, item := range group.Children {
			if item.ID == spineID || item.SpineID == spineID {
				return group.Label
			}
		}
	}

	return "default"
}

// upsertResourceGroupChild 把一条资源插入或更新到指定分组，并保留原有目录位置。
func (s *Store) upsertResourceGroupChild(gameID string, resourceType int, catalogName string, info SeedResourceInfo) {
	if catalogName == "" {
		catalogName = "default" // 首次保存 Spine 组时默认进入 default 目录。
	}

	groupIndex := s.findResourceGroupIndex(gameID, resourceType, catalogName) // 目标目录下标
	if groupIndex < 0 {
		s.resources[gameID] = append(s.resources[gameID], SeedResourceGroup{
			Type:     resourceType,         // 目标资源类型
			Label:    catalogName,          // 目标目录名
			Children: []SeedResourceInfo{}, // 新目录初始化为空列表
		})
		groupIndex = len(s.resources[gameID]) - 1
	}

	for currentIndex := range s.resources[gameID] {
		group := &s.resources[gameID][currentIndex]
		if group.Type != resourceType {
			continue
		}

		filtered := make([]SeedResourceInfo, 0, len(group.Children)) // 移除旧组级资源后的保留列表
		for _, item := range group.Children {
			if item.ID == info.ID || (info.SpineID != "" && item.SpineID == info.SpineID) {
				continue
			}
			filtered = append(filtered, item)
		}
		group.Children = filtered
	}

	s.resources[gameID][groupIndex].Children = append(s.resources[gameID][groupIndex].Children, info)
}

// deleteSpineResources 级联删除 Spine 组级资源、组装记录与关联子文件。
func (s *Store) deleteSpineResources(gameID string, ids []string) error {
	spineBundles := make(map[string]storage.SpineBundle) // 本次命中的 Spine 组装记录
	removeIDs := make(map[string]bool)                   // 需要删除的资源 ID 集合
	for _, rawID := range ids {
		id := strings.TrimSpace(rawID)
		if id == "" {
			continue
		}

		spineID := id // 优先把请求值视为 spineId
		if item, ok := s.lookup[id]; ok && item.SpineID != "" {
			spineID = item.SpineID // 兼容前端误传组级资源 id 或 spineId 两种形式。
		}

		bundle, ok := s.spines[spineID]
		if !ok {
			continue
		}

		spineBundles[spineID] = bundle
		removeIDs[spineID] = true
		if bundle.Cover != "" {
			removeIDs[bundle.Cover] = true
		}
		if bundle.Atlas != "" {
			removeIDs[bundle.Atlas] = true
		}
		if bundle.JSON != "" {
			removeIDs[bundle.JSON] = true
		}
		for _, picID := range bundle.Pics {
			removeIDs[picID] = true
		}
	}

	for spineID := range spineBundles {
		delete(s.spines, spineID)
		delete(s.lookup, spineID)
	}

	for groupIndex := range s.resources[gameID] {
		group := &s.resources[gameID][groupIndex]
		kept := make([]SeedResourceInfo, 0, len(group.Children)) // 删除后的剩余资源列表
		for _, item := range group.Children {
			if removeIDs[item.ID] || (item.SpineID != "" && removeIDs[item.SpineID]) {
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

// normalizeResourceIDs 清洗资源 ID 列表，同时保留原始顺序。
func normalizeResourceIDs(ids []string) []string {
	result := make([]string, 0, len(ids)) // 去空后的资源 ID 列表
	for _, rawID := range ids {
		id := strings.TrimSpace(rawID)
		if id == "" {
			continue
		}
		result = append(result, id)
	}

	return result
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

// CreateCommodity 新增一条商品记录。
func (s *Store) CreateCommodity(ctx context.Context, gameID string, item storage.Commodity) (string, error) {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return "", err
	}

	commodityID := "goods-" + strconv.FormatUint(atomic.AddUint64(&s.nextNodeID, 1), 10) // 新商品 ID
	item.ID = commodityID
	s.commodities[gameID] = append(s.commodities[gameID], item)
	return commodityID, nil
}

// UpdateCommodity 更新一条商品记录，仅覆盖当前前端允许编辑的字段。
func (s *Store) UpdateCommodity(_ context.Context, item storage.Commodity) error {
	for gameID, list := range s.commodities {
		for index, current := range list {
			if current.ID != item.ID {
				continue
			}

			s.commodities[gameID][index].PriceCoins = item.PriceCoins
			s.commodities[gameID][index].PriceCoupons = item.PriceCoupons
			s.commodities[gameID][index].Effect = item.Effect
			if current.ProductType == 1 {
				s.commodities[gameID][index].BuyNum = item.BuyNum
			}
			return nil
		}
	}

	return fmt.Errorf("commodity %s not found", item.ID)
}

// DeleteCommodity 删除一条商品记录；单品被礼包引用时返回业务错误。
func (s *Store) DeleteCommodity(ctx context.Context, gameID string, commodityID string) error {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return err
	}

	list := s.commodities[gameID] // 当前作品全部商品
	targetIndex := -1             // 待删除商品下标
	target := storage.Commodity{} // 待删除商品
	for index, item := range list {
		if item.ID == commodityID {
			targetIndex = index
			target = item
			break
		}
	}
	if targetIndex < 0 {
		return fmt.Errorf("commodity %s not found", commodityID)
	}

	if target.ProductType == 1 {
		for _, item := range list {
			if item.ProductType != 2 || !storage.CommodityBundleReferences(item.Effect, commodityID) {
				continue
			}
			return storage.ErrCommodityReferenced
		}
	}

	s.commodities[gameID] = append(list[:targetIndex], list[targetIndex+1:]...)
	return nil
}
