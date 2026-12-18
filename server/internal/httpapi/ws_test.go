package httpapi

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"
)

// wsTestClient 为实时链路测试预留超时，避免轮询异常时挂死。
var wsTestClient = &http.Client{Timeout: 5 * time.Second}

// TestWebSocketInfoEndpoint 验证 /ws/info 沿用 SockJS 的探测响应。
func TestWebSocketInfoEndpoint(t *testing.T) {
	server := newTestServer()

	req := httptest.NewRequest(http.MethodGet, "/ws/info", nil)
	recorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(recorder, req)

	if recorder.Code != http.StatusOK {
		t.Fatalf("unexpected status: %d", recorder.Code)
	}

	var info struct {
		Websocket bool `json:"websocket"` // 是否向客户端通告 websocket 传输
	}
	mustDecodeJSON(t, recorder.Body.Bytes(), &info)
	if !info.Websocket {
		t.Fatalf("expected websocket transport to be advertised, got %s", recorder.Body.String())
	}
}

// TestStompSessionReceivesActionBroadcast 端到端验证 SockJS 握手、STOMP 订阅与占用广播。
func TestStompSessionReceivesActionBroadcast(t *testing.T) {
	server := newTestServer()
	httpServer := httptest.NewServer(server.Handler())
	defer httpServer.Close()

	const sessionID = "stomp-session" // 复用同一会话 ID 模拟前端连续轮询
	const userID = "user-editor"      // 连接身份须在作品成员表内才可接收广播

	// 首次轮询创建会话，SockJS 返回开帧 "o"。
	if body := xhrPoll(t, httpServer.URL, sessionID, userID); strings.TrimSpace(body) != "o" {
		t.Fatalf("expected SockJS open frame, got %q", body)
	}

	// 发送 CONNECT 并取回 CONNECTED，完成 STOMP 握手。
	xhrSend(t, httpServer.URL, sessionID, userID, "CONNECT\naccept-version:1.2\nheart-beat:0,0\n\n\x00")
	connected := xhrPoll(t, httpServer.URL, sessionID, userID)
	if !strings.Contains(connected, "CONNECTED") {
		t.Fatalf("expected CONNECTED frame, got %q", connected)
	}

	// 订阅前端约定的作品频道。
	xhrSend(t, httpServer.URL, sessionID, userID, "SUBSCRIBE\nid:sub-0\ndestination:/topic/edits/1001\n\n\x00")

	// SUBSCRIBE 无响应帧，等待会话读循环登记订阅后再触发广播。
	time.Sleep(100 * time.Millisecond)

	// 另一名成员读取变量主题即触发自动加锁，服务端应广播 action。
	lockReq, err := http.NewRequest(http.MethodGet, httpServer.URL+"/var/queryList?gameId=1001&type=1", nil)
	if err != nil {
		t.Fatalf("build lock request: %v", err)
	}
	lockReq.Header.Set("userid", "user-viewer")

	lockResp, err := wsTestClient.Do(lockReq)
	if err != nil {
		t.Fatalf("lock request failed: %v", err)
	}
	lockResp.Body.Close()

	// 下一次轮询应取回广播的 MESSAGE 帧。
	broadcast := xhrPoll(t, httpServer.URL, sessionID, userID)
	if !strings.Contains(broadcast, "MESSAGE") {
		t.Fatalf("expected MESSAGE frame, got %q", broadcast)
	}
	if !strings.Contains(broadcast, "action") {
		t.Fatalf("expected action topic in broadcast, got %q", broadcast)
	}
	if !strings.Contains(broadcast, "user-viewer") {
		t.Fatalf("expected lock holder in broadcast payload, got %q", broadcast)
	}
}

// xhrPoll 执行一次 SockJS xhr 轮询，返回原始响应文本。
func xhrPoll(t *testing.T, baseURL string, sessionID string, userID string) string {
	t.Helper()

	target := fmt.Sprintf("%s/ws/000/%s/xhr?userId=%s", baseURL, sessionID, userID)
	req, err := http.NewRequest(http.MethodPost, target, nil)
	if err != nil {
		t.Fatalf("build xhr poll request: %v", err)
	}

	resp, err := wsTestClient.Do(req)
	if err != nil {
		t.Fatalf("xhr poll failed: %v", err)
	}
	defer resp.Body.Close()

	body, err := io.ReadAll(resp.Body)
	if err != nil {
		t.Fatalf("read xhr poll body: %v", err)
	}
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("xhr poll status = %d, body = %s", resp.StatusCode, body)
	}
	return string(body)
}

// xhrSend 通过 SockJS xhr 通道发送一帧文本。
func xhrSend(t *testing.T, baseURL string, sessionID string, userID string, frames ...string) {
	t.Helper()

	payload, err := json.Marshal(frames) // SockJS 约定一次可发送多条消息
	if err != nil {
		t.Fatalf("marshal xhr frames: %v", err)
	}

	target := fmt.Sprintf("%s/ws/000/%s/xhr_send?userId=%s", baseURL, sessionID, userID)
	resp, err := wsTestClient.Post(target, "text/plain", bytes.NewReader(payload))
	if err != nil {
		t.Fatalf("xhr send failed: %v", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusNoContent {
		body, _ := io.ReadAll(resp.Body)
		t.Fatalf("xhr send status = %d, body = %s", resp.StatusCode, body)
	}
}
