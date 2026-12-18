package httpapi

import (
	"net/http"
	"net/http/httptest"
	"testing"

	"avg-editor-html/server/internal/storage"
)

// TestVersionBackupLifecycle 覆盖备份列表的增、查、改名与删除。
func TestVersionBackupLifecycle(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	// 初始状态下列表为空，前端会自行按 type 拆分两个 tab
	empty := queryVersions(t, server, "1001")
	if len(empty) != 0 {
		t.Fatalf("expected empty version list, got %d", len(empty))
	}

	// 新增一条手工备份
	backupRequest := newJSONRequest(t, http.MethodPost, "/version/backup", map[string]any{"gameId": "1001", "name": "无名1"})
	backupRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(backupRecorder, backupRequest)
	assertSuccessEnvelope(t, backupRecorder, "backup version")

	versions := queryVersions(t, server, "1001") // 备份后的列表
	if len(versions) != 1 {
		t.Fatalf("expected one version after backup, got %d", len(versions))
	}
	created := versions[0] // 刚创建的备份
	if created.Name != "无名1" {
		t.Fatalf("unexpected version name: got %q want %q", created.Name, "无名1")
	}
	if created.Type != storage.VersionTypeBackup {
		t.Fatalf("unexpected version type: got %d want %d", created.Type, storage.VersionTypeBackup)
	}
	if created.Version == "" || created.Time == "" {
		t.Fatalf("expected version and time to be filled, got %+v", created)
	}

	// 重命名备份
	renameRequest := newJSONRequest(t, http.MethodPost, "/version/rename", map[string]any{
		"gameId":  "1001",
		"name":    "第一章",
		"version": created.Version,
	})
	renameRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(renameRecorder, renameRequest)
	assertSuccessEnvelope(t, renameRecorder, "rename version")

	renamed := queryVersions(t, server, "1001") // 改名后的列表
	if len(renamed) != 1 || renamed[0].Name != "第一章" {
		t.Fatalf("unexpected renamed version list: %+v", renamed)
	}

	// 删除备份：gameId、version、type 都走 query
	deleteRequest := httptest.NewRequest(
		http.MethodDelete,
		"/version/delete?gameId=1001&version="+created.Version+"&type=1",
		nil,
	)
	deleteRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(deleteRecorder, deleteRequest)
	assertSuccessEnvelope(t, deleteRecorder, "delete version")

	if remaining := queryVersions(t, server, "1001"); len(remaining) != 0 {
		t.Fatalf("expected empty version list after delete, got %d", len(remaining))
	}
}

// TestVersionBackupLimit 覆盖手工备份达到上限后的服务端拦截。
func TestVersionBackupLimit(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	for index := 0; index < storage.VersionBackupLimit; index++ {
		request := newJSONRequest(t, http.MethodPost, "/version/backup", map[string]any{"gameId": "1001", "name": "备份"})
		recorder := httptest.NewRecorder()
		server.Handler().ServeHTTP(recorder, request)
		assertSuccessEnvelope(t, recorder, "backup version within limit")
	}

	overflowRequest := newJSONRequest(t, http.MethodPost, "/version/backup", map[string]any{"gameId": "1001", "name": "溢出"})
	overflowRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(overflowRecorder, overflowRequest)
	assertBusinessErrorEnvelope(t, overflowRecorder, messageVersionLimit, "backup version over limit")
}

// TestVersionQueryListRequiresGameID 验证缺少 gameId 时返回参数错误。
func TestVersionQueryListRequiresGameID(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	request := httptest.NewRequest(http.MethodGet, "/version/queryList", nil)
	recorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(recorder, request)

	if recorder.Code != http.StatusBadRequest {
		t.Fatalf("unexpected status code: got %d want %d", recorder.Code, http.StatusBadRequest)
	}
}

// queryVersions 读取指定作品的版本列表。
func queryVersions(t *testing.T, server *Server, gameID string) []storage.VersionInfo {
	t.Helper()

	request := httptest.NewRequest(http.MethodGet, "/version/queryList?gameId="+gameID, nil)
	recorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(recorder, request)
	assertSuccessEnvelope(t, recorder, "query version list")

	var envelope responseEnvelope // 统一响应外壳
	mustDecodeJSON(t, recorder.Body.Bytes(), &envelope)

	var versions []storage.VersionInfo // 版本列表
	mustDecodeJSON(t, envelope.Data, &versions)

	return versions
}
