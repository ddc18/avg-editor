package realtime

import (
	"strconv"
	"strings"
	"testing"
)

// TestDecodeFrameParsesConnect 验证 CONNECT 帧的指令与帧头解析。
func TestDecodeFrameParsesConnect(t *testing.T) {
	frame, ok := DecodeFrame("CONNECT\naccept-version:1.2\nheart-beat:0,0\n\n\x00")
	if !ok {
		t.Fatal("expected connect frame to be parsed")
	}
	if frame.Command != "CONNECT" {
		t.Fatalf("unexpected command: %q", frame.Command)
	}
	if frame.Headers["accept-version"] != "1.2" {
		t.Fatalf("unexpected accept-version: %q", frame.Headers["accept-version"])
	}
}

// TestDecodeFrameSkipsHeartbeat 验证心跳与空帧被识别为可忽略。
func TestDecodeFrameSkipsHeartbeat(t *testing.T) {
	for _, raw := range []string{"", "\n", "\n\n"} {
		if _, ok := DecodeFrame(raw); ok {
			t.Fatalf("expected heartbeat %q to be ignored", raw)
		}
	}
}

// TestDecodeFrameParsesBody 验证空行之后的内容被识别为消息体。
func TestDecodeFrameParsesBody(t *testing.T) {
	frame, ok := DecodeFrame("SEND\ndestination:/queue/a\n\nhello\x00")
	if !ok {
		t.Fatal("expected send frame to be parsed")
	}
	if frame.Body != "hello" {
		t.Fatalf("unexpected body: %q", frame.Body)
	}
}

// TestConnectedFrameNegotiatesNoHeartbeat 验证握手帧声明 1.2 且不要求心跳。
func TestConnectedFrameNegotiatesNoHeartbeat(t *testing.T) {
	frame := ConnectedFrame("session-1")
	if !strings.HasPrefix(frame, "CONNECTED\n") {
		t.Fatalf("unexpected connect frame prefix: %q", frame)
	}
	if !strings.Contains(frame, "version:1.2\n") {
		t.Fatalf("expected version 1.2: %q", frame)
	}
	if !strings.Contains(frame, "heart-beat:0,0\n") {
		t.Fatalf("expected heart-beat 0,0: %q", frame)
	}
	if !strings.HasSuffix(frame, "\x00") {
		t.Fatalf("expected NULL terminated frame: %q", frame)
	}
}

// TestMessageFrameCarriesRoutingHeaders 验证消息帧携带路由、订阅与长度帧头。
func TestMessageFrameCarriesRoutingHeaders(t *testing.T) {
	body := `{"topic":"action"}`
	frame := MessageFrame("/topic/edits/1001", "sub-0", body)

	expected := []string{
		"destination:/topic/edits/1001\n",
		"subscription:sub-0\n",
		"content-length:" + strconv.Itoa(len(body)) + "\n",
	}
	for _, want := range expected {
		if !strings.Contains(frame, want) {
			t.Fatalf("expected %q in frame %q", want, frame)
		}
	}
	if !strings.HasSuffix(frame, body+"\x00") {
		t.Fatalf("expected frame to end with body and NULL: %q", frame)
	}
}
