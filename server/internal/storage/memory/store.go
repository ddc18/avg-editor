package memory

import (
	"context"
	"encoding/json"
	"fmt"
	"strconv"
	"sync/atomic"

	"avg-editor-html/server/internal/storage"
)

// Store 用内存数据承载 httptest 的固定样本。
type Store struct {
	games      map[string]storage.GameInfo             // 按作品 ID 索引的测试作品
	teamLogins map[string]map[string]storage.TeamLogin // 按作品和用户索引的团队身份
	fonts      []storage.Font                          // 首屏字体列表
	trees      map[string]map[string]string            // 按作品和树类型索引的目录 JSON
	contents   map[string]SeedContent                  // 按节点 ID 索引的详情内容
	documents  map[string]map[string]string            // 按作品和文档类型索引的作品级文档
	nextNodeID uint64                                  // 自增的剧情节点 ID 游标
}

// Seed 打包测试时需要的最小样本。
type Seed struct {
	Games      map[string]storage.GameInfo             // 作品基础信息
	TeamLogins map[string]map[string]storage.TeamLogin // 团队身份样本
	Fonts      []storage.Font                          // 字体样本
	Trees      map[string]map[string]string            // 树结构样本
	Contents   map[string]SeedContent                  // 节点详情样本
	Documents  map[string]map[string]string            // 作品级文档样本
}

// SeedContent 表示一个节点详情在内存中的固定样本。
type SeedContent struct {
	GameID    string // 所属作品 ID
	Kind      string // 详情类型，ui/code/story
	Data      string // 原始详情内容
	WordCount int    // 剧情节点字数
}

// NewStore 根据固定样本创建内存仓储。
func NewStore(seed Seed) *Store {
	return &Store{
		games:      seed.Games,
		teamLogins: seed.TeamLogins,
		fonts:      seed.Fonts,
		trees:      seed.Trees,
		contents:   seed.Contents,
		documents:  seed.Documents,
		nextNodeID: 2000,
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
