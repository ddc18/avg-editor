package memory

import (
	"context"

	"avg-editor-html/server/internal/storage"
)

// Store 用内存数据承载 httptest 的固定样本。
type Store struct {
	games      map[string]storage.GameInfo              // 按作品 ID 索引的测试作品
	teamLogins map[string]map[string]storage.TeamLogin // 按作品和用户索引的团队身份
	fonts      []storage.Font                           // 首屏字体列表
	trees      map[string]map[string]string            // 按作品和树类型索引的目录 JSON
	contents   map[string]SeedContent                  // 按节点 ID 索引的详情内容
}

// Seed 打包测试时需要的最小样本。
type Seed struct {
	Games      map[string]storage.GameInfo             // 作品基础信息
	TeamLogins map[string]map[string]storage.TeamLogin // 团队身份样本
	Fonts      []storage.Font                          // 字体样本
	Trees      map[string]map[string]string            // 树结构样本
	Contents   map[string]SeedContent                  // 节点详情样本
}

// SeedContent 表示一个节点详情在内存中的固定样本。
type SeedContent struct {
	GameID string // 所属作品 ID
	Kind   string // 详情类型，ui/code/story
	Data   string // 原始详情内容
}

// NewStore 根据固定样本创建内存仓储。
func NewStore(seed Seed) *Store {
	return &Store{
		games:      seed.Games,
		teamLogins: seed.TeamLogins,
		fonts:      seed.Fonts,
		trees:      seed.Trees,
		contents:   seed.Contents,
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
		Authority: 0,    // 默认按所有者或单人作品处理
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
