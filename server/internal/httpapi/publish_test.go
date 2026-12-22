package httpapi

import (
	"net/http"
	"net/http/httptest"
	"strconv"
	"testing"

	"avg-editor-html/server/internal/storage"
)

// TestGameQueryStatusReturnsIdleBeforePublish 验证测试发布前状态查询返回 status=0 的 JSON 文本。
func TestGameQueryStatusReturnsIdleBeforePublish(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	status := queryPublishStatus(t, server, "1001", storage.PublishTypeTest)
	if status.Status != storage.PublishStatusIdle {
		t.Fatalf("unexpected idle status: got %d want %d", status.Status, storage.PublishStatusIdle)
	}
	if status.Invitation != "" || status.Expiration != "" {
		t.Fatalf("expected no invitation info before publish, got %+v", status)
	}
}

// TestGamePublishTestCreatesInvitationAndStatus 验证测试发布返回邀请码，并可被状态查询读回。
func TestGamePublishTestCreatesInvitationAndStatus(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	recorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(
		recorder,
		newJSONRequest(t, http.MethodPost, "/game/publish", map[string]any{"game_id": "1001", "type": 1}),
	)
	assertSuccessEnvelope(t, recorder, "publish game test")

	status := decodePublishStatusFromEnvelope(t, recorder)
	if status.Status != storage.PublishStatusReady {
		t.Fatalf("unexpected publish status: got %d want %d", status.Status, storage.PublishStatusReady)
	}
	if status.Invitation == "" || status.Expiration == "" {
		t.Fatalf("expected invitation and expiration, got %+v", status)
	}

	queried := queryPublishStatus(t, server, "1001", storage.PublishTypeTest)
	if queried.Invitation != status.Invitation {
		t.Fatalf("unexpected queried invitation: got %q want %q", queried.Invitation, status.Invitation)
	}
}

// TestGamePublishPreviewAcceptsEnterID 验证指定剧情预览可成功提交。
func TestGamePublishPreviewAcceptsEnterID(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	recorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(
		recorder,
		newJSONRequest(t, http.MethodPost, "/game/publish", map[string]any{"game_id": "1001", "type": 0, "enterId": "story-1001"}),
	)
	assertSuccessEnvelope(t, recorder, "publish game preview")
}

// decodePublishStatusFromEnvelope 解析统一成功外壳中的发布状态 JSON 文本。
func decodePublishStatusFromEnvelope(t *testing.T, recorder *httptest.ResponseRecorder) storage.PublishStatus {
	t.Helper()

	var envelope responseEnvelope // 统一响应外壳
	mustDecodeJSON(t, recorder.Body.Bytes(), &envelope)

	var payload string // 被二次包装的发布状态 JSON 文本
	mustDecodeJSON(t, envelope.Data, &payload)

	var status storage.PublishStatus // 解析后的发布状态
	mustDecodeJSON(t, []byte(payload), &status)

	return status
}

// queryPublishStatus 读取指定作品和类型的发布状态。
func queryPublishStatus(t *testing.T, server *Server, gameID string, publishType int) storage.PublishStatus {
	t.Helper()

	recorder := httptest.NewRecorder()
	request := httptest.NewRequest(http.MethodGet, "/game/queryStatus?game_id="+gameID+"&type="+strconv.Itoa(publishType), nil)
	server.Handler().ServeHTTP(recorder, request)
	assertSuccessEnvelope(t, recorder, "query publish status")

	return decodePublishStatusFromEnvelope(t, recorder)
}
