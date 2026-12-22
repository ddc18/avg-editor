package mysql

import (
	"context"
	"database/sql"
	"fmt"
	"strings"
	"time"

	"avg-editor-html/server/internal/storage"
)

// PublishGame 为指定作品生成预览或测试发布状态。
func (s *Store) PublishGame(ctx context.Context, gameID string, publishType int, enterID string) (storage.PublishStatus, error) {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return storage.PublishStatus{}, err
	}

	enterID = strings.TrimSpace(enterID) // 剧情右键预览会透传指定入口
	if publishType == storage.PublishTypePreview && enterID != "" {
		if _, found, err := s.GetNodeContent(ctx, enterID, storage.TreeKindStory); err != nil {
			return storage.PublishStatus{}, err
		} else if !found {
			return storage.PublishStatus{}, fmt.Errorf("invalid enterId")
		}
	}

	status := storage.PublishStatus{Status: storage.PublishStatusReady, EnterID: enterID} // 对外返回的发布状态
	var expirationAt sql.NullTime                                                         // 测试邀请码过期时间
	if publishType == storage.PublishTypeTest {
		status.Invitation = storage.NewPublishInvitation()                                           // 测试发布返回邀请码
		expirationAt = sql.NullTime{Time: storage.NewPublishExpirationTime(time.Now()), Valid: true} // 邀请默认有效期
		status.Expiration = expirationAt.Time.UTC().Format(storage.PublishTimeLayout)
	}

	const upsertQuery = `
INSERT INTO editor_game_publish_statuses
	(game_external_id, publish_type, status, enter_id, invitation, expiration_at)
VALUES
	(?, ?, ?, ?, ?, ?)
ON DUPLICATE KEY UPDATE
	status = VALUES(status),
	enter_id = VALUES(enter_id),
	invitation = VALUES(invitation),
	expiration_at = VALUES(expiration_at),
	updated_at = CURRENT_TIMESTAMP
`
	if _, err := s.db.ExecContext(ctx, upsertQuery, gameID, publishType, status.Status, status.EnterID, status.Invitation, expirationAt); err != nil {
		return storage.PublishStatus{}, err
	}

	return status, nil
}

// GetPublishStatus 返回作品当前的发布状态；测试邀请码过期后按未发布处理。
func (s *Store) GetPublishStatus(ctx context.Context, gameID string, publishType int) (storage.PublishStatus, error) {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return storage.PublishStatus{}, err
	}

	const query = `
SELECT status, enter_id, invitation, expiration_at
FROM editor_game_publish_statuses
WHERE game_external_id = ? AND publish_type = ?
LIMIT 1
`

	var status storage.PublishStatus // 对外返回的发布状态
	var expirationAt sql.NullTime    // 测试邀请码过期时间
	err := s.db.QueryRowContext(ctx, query, gameID, publishType).Scan(
		&status.Status,
		&status.EnterID,
		&status.Invitation,
		&expirationAt,
	)
	if err == sql.ErrNoRows {
		return storage.PublishStatus{Status: storage.PublishStatusIdle}, nil
	}
	if err != nil {
		return storage.PublishStatus{}, err
	}

	if publishType == storage.PublishTypeTest && expirationAt.Valid {
		if time.Now().After(expirationAt.Time) {
			return storage.PublishStatus{Status: storage.PublishStatusIdle}, nil
		}
		status.Expiration = expirationAt.Time.UTC().Format(storage.PublishTimeLayout)
	}
	if status.Status == 0 {
		return storage.PublishStatus{Status: storage.PublishStatusIdle}, nil
	}

	return status, nil
}
