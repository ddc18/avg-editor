package memory

import (
	"context"
	"testing"

	"avg-editor-html/server/internal/storage"
)

// TestPublishGameStoresPreviewEnterID 验证指定剧情预览会记录入口节点。
func TestPublishGameStoresPreviewEnterID(t *testing.T) {
	store := NewStore(Seed{
		Games: map[string]storage.GameInfo{
			"1001": {ID: 1001, GameName: "演示作品 A"}, // 预览来源作品
		},
		Contents: map[string]SeedContent{
			"story-1001": {GameID: "1001", Kind: storage.TreeKindStory, Data: "showDialog()"}, // 剧情入口样本
		},
	})

	status, err := store.PublishGame(context.Background(), "1001", storage.PublishTypePreview, "story-1001")
	if err != nil {
		t.Fatalf("publish preview failed: %v", err)
	}
	if status.Status != storage.PublishStatusReady {
		t.Fatalf("unexpected preview status: got %d want %d", status.Status, storage.PublishStatusReady)
	}
	if status.EnterID != "story-1001" {
		t.Fatalf("unexpected preview enter id: got %q want %q", status.EnterID, "story-1001")
	}
	if record := store.publishes["1001"][storage.PublishTypePreview]; record.EnterID != "story-1001" {
		t.Fatalf("unexpected stored preview record: %+v", record)
	}
}

// TestPublishGameCreatesTestInvitation 验证测试发布会生成邀请码并可被后续查询读回。
func TestPublishGameCreatesTestInvitation(t *testing.T) {
	store := NewStore(Seed{
		Games: map[string]storage.GameInfo{
			"1001": {ID: 1001, GameName: "演示作品 A"}, // 测试发布来源作品
		},
	})

	publishStatus, err := store.PublishGame(context.Background(), "1001", storage.PublishTypeTest, "")
	if err != nil {
		t.Fatalf("publish test failed: %v", err)
	}
	if publishStatus.Status != storage.PublishStatusReady {
		t.Fatalf("unexpected publish status: got %d want %d", publishStatus.Status, storage.PublishStatusReady)
	}
	if publishStatus.Invitation == "" || publishStatus.Expiration == "" {
		t.Fatalf("expected invitation and expiration to be filled, got %+v", publishStatus)
	}

	queryStatus, err := store.GetPublishStatus(context.Background(), "1001", storage.PublishTypeTest)
	if err != nil {
		t.Fatalf("query publish status failed: %v", err)
	}
	if queryStatus.Invitation != publishStatus.Invitation {
		t.Fatalf("unexpected query invitation: got %q want %q", queryStatus.Invitation, publishStatus.Invitation)
	}
	if queryStatus.Expiration != publishStatus.Expiration {
		t.Fatalf("unexpected query expiration: got %q want %q", queryStatus.Expiration, publishStatus.Expiration)
	}
}
