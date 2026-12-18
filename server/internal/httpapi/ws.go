package httpapi

import (
	"context"
	"encoding/json"
	"net/http"
	"strings"

	"avg-editor-html/server/internal/realtime"

	sockjs "github.com/igm/sockjs-go/v3/sockjs"
)

// mountWebSocket 把 /ws 挂载到兼容 SockJS 的处理器上。
// SockJS 客户端的 info 探测与各传输通道都位于 /ws 之下。
func (s *Server) mountWebSocket(mux *http.ServeMux) {
	handler := s.webSocketHandler()
	mux.Handle("/ws/", handler)
	mux.Handle("/ws", handler)
}

// webSocketHandler 构造 SockJS 处理器，会话建立后进入最小 STOMP 循环。
func (s *Server) webSocketHandler() http.Handler {
	options := sockjs.DefaultOptions
	options.Websocket = true     // 浏览器优先走原生 WebSocket
	options.RawWebsocket = false // 关闭裸 WebSocket，保持标准 SockJS 协议
	return sockjs.NewHandler("/ws", options, s.serveStompSession)
}

// serveStompSession 维护一条实时连接的 STOMP 帧读写。
// 这里只实现前端实际使用的最小指令集：CONNECT、SUBSCRIBE、UNSUBSCRIBE、DISCONNECT。
func (s *Server) serveStompSession(session sockjs.Session) {
	// 前端把身份放在连接 URL 上，不设置 connectHeaders。
	userID := strings.TrimSpace(session.Request().URL.Query().Get("userId"))

	client := s.hub.Register(session.ID(), userID, func(payload string) error {
		return session.Send(payload)
	})
	defer s.hub.Unregister(session.ID())

	for {
		raw, err := session.Recv()
		if err != nil {
			return // 对端断开或会话关闭
		}

		frame, ok := realtime.DecodeFrame(raw)
		if !ok {
			continue // 心跳帧
		}

		switch frame.Command {
		case "CONNECT", "STOMP":
			if err := session.Send(realtime.ConnectedFrame(session.ID())); err != nil {
				return
			}
		case "SUBSCRIBE":
			destination := strings.TrimSpace(frame.Headers["destination"])
			if destination == "" {
				continue
			}
			client.Subscribe(destination, frame.Headers["id"])
		case "UNSUBSCRIBE":
			client.UnsubscribeByID(frame.Headers["id"])
		case "DISCONNECT":
			return // 前端主动断开，交给 defer 清理订阅
		}
	}
}

// publishTeamAction 广播作品最新的编辑占用列表，前端据此刷新锁状态。
// actor 为触发本次变更的用户，仅用于消息外壳透传。
func (s *Server) publishTeamAction(ctx context.Context, gameID, actor string) {
	locks, err := s.store.ListTeamLocks(ctx, gameID)
	if err != nil {
		s.logger.Printf("list team locks for broadcast failed: %v", err)
		return
	}

	payload, err := json.Marshal(locks)
	if err != nil {
		s.logger.Printf("marshal team locks for broadcast failed: %v", err)
		return
	}

	s.hub.PublishMessage(gameID, actor, "action", "0", string(payload), s.teamAudience(ctx, gameID))
}

// teamAudience 返回有权接收该作品实时消息的用户集合（所有者 + 协作者）。
// 读取失败时返回 nil，表示不做身份过滤，避免因目录异常静默丢失消息。
func (s *Server) teamAudience(ctx context.Context, gameID string) map[string]struct{} {
	members, err := s.store.ListTeamMembers(ctx, gameID)
	if err != nil {
		s.logger.Printf("list team members for broadcast failed: %v", err)
		return nil
	}

	audience := make(map[string]struct{}, len(members))
	for _, member := range members {
		audience[member.UserID] = struct{}{}
	}
	return audience
}
