package realtime

import (
	"encoding/json"
	"strings"
	"testing"
)

// TestHubPublishRoutesByDestination 验证消息只投递给订阅了同一目的地的连接。
func TestHubPublishRoutesByDestination(t *testing.T) {
	hub := NewHub()

	var first, second []string // 两个连接各自收到的消息
	clientA := hub.Register("a", "user-a", func(payload string) error {
		first = append(first, payload)
		return nil
	})
	clientB := hub.Register("b", "user-b", func(payload string) error {
		second = append(second, payload)
		return nil
	})

	clientA.Subscribe(Destination("1001"), "sub-a")
	clientB.Subscribe(Destination("2002"), "sub-b")

	hub.Publish(Destination("1001"), "payload", nil)

	if len(first) != 1 {
		t.Fatalf("expected client a to receive 1 message, got %d", len(first))
	}
	if len(second) != 0 {
		t.Fatalf("expected client b to receive no message, got %d", len(second))
	}
	if !strings.Contains(first[0], "destination:"+Destination("1001")) {
		t.Fatalf("message frame missing destination: %q", first[0])
	}
	if !strings.Contains(first[0], "subscription:sub-a") {
		t.Fatalf("message frame missing subscription id: %q", first[0])
	}
}

// TestHubPublishRespectsAllowedSet 验证失去权限的连接不再接收消息。
func TestHubPublishRespectsAllowedSet(t *testing.T) {
	hub := NewHub()

	delivered := 0 // 已投递次数
	client := hub.Register("a", "user-removed", func(string) error {
		delivered++
		return nil
	})
	client.Subscribe(Destination("1001"), "sub-a")

	hub.Publish(Destination("1001"), "payload", map[string]struct{}{"user-editor": {}})
	if delivered != 0 {
		t.Fatalf("expected no delivery for user outside audience, got %d", delivered)
	}

	hub.Publish(Destination("1001"), "payload", map[string]struct{}{"user-removed": {}})
	if delivered != 1 {
		t.Fatalf("expected delivery for user inside audience, got %d", delivered)
	}
}

// TestHubUnsubscribeByIDStopsDelivery 验证按订阅 ID 退订后不再投递。
func TestHubUnsubscribeByIDStopsDelivery(t *testing.T) {
	hub := NewHub()

	delivered := 0 // 已投递次数
	client := hub.Register("a", "user-a", func(string) error {
		delivered++
		return nil
	})
	client.Subscribe(Destination("1001"), "sub-a")
	client.UnsubscribeByID("sub-a")

	hub.Publish(Destination("1001"), "payload", nil)
	if delivered != 0 {
		t.Fatalf("expected no delivery after unsubscribe, got %d", delivered)
	}
}

// TestHubPublishMessageWrapsFrontendEnvelope 验证消息外壳字段与前端约定一致。
func TestHubPublishMessageWrapsFrontendEnvelope(t *testing.T) {
	hub := NewHub()

	var received string // 连接收到的原始帧
	client := hub.Register("a", "user-a", func(payload string) error {
		received = payload
		return nil
	})
	client.Subscribe(Destination("1001"), "sub-a")

	hub.PublishMessage("1001", "user-a", "action", "0", "[]", nil)

	_, body, found := strings.Cut(received, "\n\n")
	if !found {
		t.Fatalf("message frame missing body separator: %q", received)
	}
	body = strings.TrimSuffix(body, "\x00")

	var envelope Envelope // 解析出的消息外壳
	if err := json.Unmarshal([]byte(body), &envelope); err != nil {
		t.Fatalf("unmarshal envelope: %v", err)
	}
	if envelope.UserID != "user-a" || envelope.Topic != "action" || envelope.SubTopic != "0" || envelope.Data != "[]" {
		t.Fatalf("unexpected envelope: %#v", envelope)
	}
}
