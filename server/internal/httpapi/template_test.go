package httpapi

import (
	"net/http"
	"net/http/httptest"
	"testing"
)

// TestTemplateCreateReturnsTemplateID 验证模板创建接口返回可展示的模板 ID。
func TestTemplateCreateReturnsTemplateID(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	recorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(
		recorder,
		newJSONRequest(t, http.MethodPost, "/template/create", map[string]any{"gameId": "1001", "name": "模板 A"}),
	)
	assertSuccessEnvelope(t, recorder, "create template")

	var envelope responseEnvelope // 统一响应外壳
	mustDecodeJSON(t, recorder.Body.Bytes(), &envelope)

	var templateID string // 模板 ID
	mustDecodeJSON(t, envelope.Data, &templateID)
	if templateID == "" {
		t.Fatalf("expected non-empty template id")
	}
}

// TestTemplateCreateRequiresName 验证缺少模板名称时返回参数错误。
func TestTemplateCreateRequiresName(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	recorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(
		recorder,
		newJSONRequest(t, http.MethodPost, "/template/create", map[string]any{"gameId": "1001", "name": ""}),
	)

	if recorder.Code != http.StatusBadRequest {
		t.Fatalf("unexpected status code: got %d want %d", recorder.Code, http.StatusBadRequest)
	}
}
