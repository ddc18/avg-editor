package memory

import (
	"context"
	"testing"

	"avg-editor-html/server/internal/storage"
)

// TestResetAllPlayersRecordsRequest 验证测试清档会在内存仓储中留下请求记录。
func TestResetAllPlayersRecordsRequest(t *testing.T) {
	store := NewStore(Seed{
		Games: map[string]storage.GameInfo{
			"1001": {ID: 1001, GameName: "演示作品 A"}, // 清档来源作品
		},
	})

	if err := store.ResetAllPlayers(context.Background(), "1001", "user-editor"); err != nil {
		t.Fatalf("reset all players failed: %v", err)
	}

	requests := store.resets["1001"] // 当前作品的清档请求记录
	if len(requests) != 1 {
		t.Fatalf("expected one reset request, got %d", len(requests))
	}
	if requests[0].UserID != "user-editor" {
		t.Fatalf("unexpected reset user id: got %q want %q", requests[0].UserID, "user-editor")
	}
	if requests[0].RequestedAt.IsZero() {
		t.Fatalf("expected reset request time to be filled")
	}
}
