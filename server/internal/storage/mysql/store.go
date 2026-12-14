package mysql

import (
	"context"
	"database/sql"
	"errors"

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
	game_lang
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
			Authority: 0,    // 非团队成员按单人作品处理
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
