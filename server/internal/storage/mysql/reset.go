package mysql

import (
	"context"
	"strings"
)

// ResetAllPlayers 记录一条清档请求，供运行端后续对接真实删档流程时审计和回放。
func (s *Store) ResetAllPlayers(ctx context.Context, gameID string, userID string) error {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return err
	}

	const insertQuery = `
INSERT INTO editor_player_reset_requests (game_external_id, requested_by_user_id)
VALUES (?, ?)
`
	_, err := s.db.ExecContext(ctx, insertQuery, gameID, strings.TrimSpace(userID))

	return err
}
