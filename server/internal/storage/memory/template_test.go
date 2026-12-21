package memory

import (
	"context"
	"encoding/json"
	"testing"

	"avg-editor-html/server/internal/storage"
)

// TestCreateTemplateCreatesSnapshot 验证作品可被保存为模板快照，并返回非空模板 ID。
func TestCreateTemplateCreatesSnapshot(t *testing.T) {
	store := NewStore(Seed{
		Games: map[string]storage.GameInfo{
			"1001": {ID: 1001, GameName: "演示作品 A"}, // 模板来源作品
		},
		Trees: map[string]map[string]string{
			"1001": {storage.TreeKindUI: `[{"id":"ui-1"}]`}, // UI 树样本
		},
		Contents: map[string]SeedContent{
			"ui-1": {GameID: "1001", Kind: storage.TreeKindUI, Data: `{"bgImg":"res-1"}`}, // UI 正文样本
		},
		Documents: map[string]map[string]string{
			"1001": {storage.DocumentKindSetting: `{"title":"demo"}`}, // 设置文档样本
		},
		Resources: map[string][]SeedResourceGroup{
			"1001": {{Type: 1, Label: "default", Children: []SeedResourceInfo{
				{ID: "res-1", Name: "bg.png", URL: "https://example.com/bg.png", Size: 12, Width: 8, Height: 6},
			}}},
		},
		Commodities: map[string][]storage.Commodity{
			"1001": {{ID: "goods-1", ProductType: 1, Type: 1, Name: "道具", Effect: "[]"}}, // 商品样本
		},
	})

	templateID, err := store.CreateTemplate(context.Background(), "1001", "模板 A")
	if err != nil {
		t.Fatalf("create template failed: %v", err)
	}
	if templateID == "" {
		t.Fatalf("expected non-empty template id")
	}

	record, ok := store.templates[templateID] // 内存中的模板记录
	if !ok {
		t.Fatalf("expected template record to be stored")
	}
	if record.Name != "模板 A" {
		t.Fatalf("unexpected template name: got %q want %q", record.Name, "模板 A")
	}
	if record.GameID != "1001" {
		t.Fatalf("unexpected source game id: got %q want %q", record.GameID, "1001")
	}

	var snapshot storage.GameSnapshot // 模板快照内容
	if err := json.Unmarshal([]byte(record.Snapshot), &snapshot); err != nil {
		t.Fatalf("decode template snapshot failed: %v", err)
	}
	if len(snapshot.TreeDocuments) != 1 || snapshot.TreeDocuments[0].TreeKind != storage.TreeKindUI {
		t.Fatalf("unexpected tree documents: %+v", snapshot.TreeDocuments)
	}
	if len(snapshot.NodeContents) != 1 || snapshot.NodeContents[0].NodeID != "ui-1" {
		t.Fatalf("unexpected node contents: %+v", snapshot.NodeContents)
	}
	if len(snapshot.GameDocuments) != 1 || snapshot.GameDocuments[0].DocumentKind != storage.DocumentKindSetting {
		t.Fatalf("unexpected game documents: %+v", snapshot.GameDocuments)
	}
	if len(snapshot.Resources) != 1 || snapshot.Resources[0].ResourceID != "res-1" {
		t.Fatalf("unexpected resources: %+v", snapshot.Resources)
	}
	if len(snapshot.Commodities) != 1 || snapshot.Commodities[0].ProductID != "goods-1" {
		t.Fatalf("unexpected commodities: %+v", snapshot.Commodities)
	}
}
