package memory

import (
	"context"
	"strings"
	"time"
)

// memoryResetRequest 表示内存中的一条清档请求记录。
type memoryResetRequest struct {
	UserID      string    // 发起清档的用户 ID
	RequestedAt time.Time // 发起时间
}

// ResetAllPlayers 记录一条清档请求，供编辑器侧验证“先清档，再预览”的调用顺序。
func (s *Store) ResetAllPlayers(ctx context.Context, gameID string, userID string) error {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return err
	}

	if s.resets == nil {
		s.resets = make(map[string][]memoryResetRequest)
	}
	s.resets[gameID] = append(s.resets[gameID], memoryResetRequest{
		UserID:      strings.TrimSpace(userID), // 当前登录用户可能为空，空值也保留为一条审计记录
		RequestedAt: time.Now(),                // 记录请求时间，便于断言链路是否走通
	})

	return nil
}
