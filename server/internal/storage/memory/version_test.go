package memory

import (
	"context"
	"encoding/json"
	"testing"

	"avg-editor-html/server/internal/storage"
)

// TestCreateVersionSnapshotCoversGameContent 验证快照覆盖各业务数据，且不含作品基础信息。
func TestCreateVersionSnapshotCoversGameContent(t *testing.T) {
	store := NewStore(Seed{
		Games: map[string]storage.GameInfo{
			"1001": {ID: 1001, GameName: "演示作品 A", OwnerUserID: "user-owner"}, // 作品基础信息不应进入快照
		},
		Trees: map[string]map[string]string{
			"1001": {storage.TreeKindUI: `[{"id":"node-1"}]`}, // 一棵 UI 目录树
		},
		Contents: map[string]SeedContent{
			"node-1": {GameID: "1001", Kind: storage.TreeKindUI, Data: `{"text":"hello"}`}, // 一个 UI 节点正文
		},
		Documents: map[string]map[string]string{
			"1001": {storage.DocumentKindSetting: `{"bgm":"a.mp3"}`}, // 作品级设置文档
		},
		Variables: map[string]map[int][]storage.VariableGroup{
			"1001": {storage.VariableTypeNormal: {
				{ID: "var-catalog-1", Label: "default", Children: []storage.Variable{
					{ID: "var-1", CatalogID: "var-catalog-1", Key: "hp", NumberValue: 3},
				}},
			}},
		},
		Arrays: map[string]map[int][]storage.ArrayGroup{
			"1001": {1: {
				{ID: "array-1", Label: "背包", ValueType: 1, MaxCount: 5, Children: []storage.ArrayItem{
					{ID: "array-item-1", CatalogID: "array-1", NumberValue: 1},
				}},
			}},
		},
		Resources: map[string][]SeedResourceGroup{
			"1001": {
				{Type: 1, Label: "default", Children: []SeedResourceInfo{
					{ID: "res-1", Name: "bg.png", URL: "https://example.com/bg.png", Size: 12, Width: 8, Height: 6},
				}},
			},
		},
		Spines: map[string]storage.SpineBundle{
			"spine-1": {ID: "spine-1", GameID: "1001", Cover: "res-1", Atlas: "res-1", JSON: "res-1", Pics: []string{"res-1"}, Width: 8, Height: 6},
		},
		Commodities: map[string][]storage.Commodity{
			"1001": {{ID: "goods-1", ProductType: 1, Type: 1, Name: "道具", Effect: "[]"}},
		},
	})

	version, err := store.CreateVersion(context.Background(), "1001", "无名1", storage.VersionTypeBackup)
	if err != nil {
		t.Fatalf("create version failed: %v", err)
	}
	if version == "" {
		t.Fatalf("expected non-empty version number")
	}

	records := store.versions["1001"] // 该作品的版本记录
	if len(records) != 1 {
		t.Fatalf("expected one version record, got %d", len(records))
	}

	var snapshot storage.GameSnapshot // 快照内容
	if err := json.Unmarshal([]byte(records[0].Snapshot), &snapshot); err != nil {
		t.Fatalf("decode snapshot failed: %v", err)
	}

	if len(snapshot.TreeDocuments) != 1 || snapshot.TreeDocuments[0].TreeKind != storage.TreeKindUI {
		t.Fatalf("unexpected tree documents: %+v", snapshot.TreeDocuments)
	}
	if len(snapshot.NodeContents) != 1 || snapshot.NodeContents[0].Data != `{"text":"hello"}` {
		t.Fatalf("unexpected node contents: %+v", snapshot.NodeContents)
	}
	if len(snapshot.GameDocuments) != 1 || snapshot.GameDocuments[0].DocumentKind != storage.DocumentKindSetting {
		t.Fatalf("unexpected game documents: %+v", snapshot.GameDocuments)
	}
	if len(snapshot.ResourceCatalogs) != 1 || len(snapshot.Resources) != 1 {
		t.Fatalf("unexpected resources: catalogs=%+v resources=%+v", snapshot.ResourceCatalogs, snapshot.Resources)
	}
	if len(snapshot.Spines) != 1 || snapshot.Spines[0].PicsJSON != `["res-1"]` {
		t.Fatalf("unexpected spines: %+v", snapshot.Spines)
	}
	if len(snapshot.VariableCatalogs) != 1 || len(snapshot.Variables) != 1 || snapshot.Variables[0].VarKey != "hp" {
		t.Fatalf("unexpected variables: catalogs=%+v variables=%+v", snapshot.VariableCatalogs, snapshot.Variables)
	}
	if len(snapshot.Arrays) != 1 || len(snapshot.ArrayItems) != 1 {
		t.Fatalf("unexpected arrays: arrays=%+v items=%+v", snapshot.Arrays, snapshot.ArrayItems)
	}
	if len(snapshot.Commodities) != 1 || snapshot.Commodities[0].ProductID != "goods-1" {
		t.Fatalf("unexpected commodities: %+v", snapshot.Commodities)
	}
}

// TestCreateVersionEnforcesBackupLimit 验证手工备份超过上限时返回业务错误。
func TestCreateVersionEnforcesBackupLimit(t *testing.T) {
	store := NewStore(Seed{
		Games: map[string]storage.GameInfo{"1001": {ID: 1001}}, // 只准备一个作品
	})
	ctx := context.Background()

	for index := 0; index < storage.VersionBackupLimit; index++ {
		if _, err := store.CreateVersion(ctx, "1001", "备份", storage.VersionTypeBackup); err != nil {
			t.Fatalf("create version within limit failed: %v", err)
		}
	}

	if _, err := store.CreateVersion(ctx, "1001", "溢出", storage.VersionTypeBackup); err != storage.ErrVersionLimitReached {
		t.Fatalf("expected ErrVersionLimitReached, got %v", err)
	}

	// 历史版本不受手工备份上限约束
	if _, err := store.CreateVersion(ctx, "1001", "恢复前存档", storage.VersionTypeHistory); err != nil {
		t.Fatalf("create history version failed: %v", err)
	}
}
