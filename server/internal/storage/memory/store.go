package memory

import (
	"context"

	"avg-editor-html/server/internal/storage"
)

// Store 用内存数据承载 httptest 的固定样本。
type Store struct {
	games      map[string]storage.GameInfo           // 按作品 ID 索引的测试作品
	teamLogins map[string]map[string]storage.TeamLogin // 按作品和用户索引的团队身份
	fonts      []storage.Font                        // 首屏字体列表
}

// Seed 打包测试时需要的最小样本。
type Seed struct {
	Games      map[string]storage.GameInfo             // 作品基础信息
	TeamLogins map[string]map[string]storage.TeamLogin // 团队身份样本
	Fonts      []storage.Font                          // 字体样本
}

// NewStore 根据固定样本创建内存仓储。
func NewStore(seed Seed) *Store {
	return &Store{
		games:      seed.Games,
		teamLogins: seed.TeamLogins,
		fonts:      seed.Fonts,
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
