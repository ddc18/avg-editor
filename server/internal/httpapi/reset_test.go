package httpapi

import (
	"net/http"
	"net/http/httptest"
	"testing"
)

// TestPlayerResetAllReturnsSuccess 验证测试清档接口返回成功壳子。
func TestPlayerResetAllReturnsSuccess(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	recorder := httptest.NewRecorder()
	request := newJSONRequest(t, http.MethodPost, "/player/resetAll", map[string]any{"gameId": "1001"})
	request.Header.Set("userid", "user-editor")
	server.Handler().ServeHTTP(recorder, request)

	assertSuccessEnvelope(t, recorder, "reset all players")
}

// TestPlayerResetAllRequiresGameID 验证缺少 gameId 时返回参数错误。
func TestPlayerResetAllRequiresGameID(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	recorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(recorder, newJSONRequest(t, http.MethodPost, "/player/resetAll", map[string]any{"gameId": ""}))

	if recorder.Code != http.StatusBadRequest {
		t.Fatalf("unexpected status code: got %d want %d", recorder.Code, http.StatusBadRequest)
	}
}
