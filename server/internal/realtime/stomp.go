package realtime

import (
	"strconv"
	"strings"
	"sync/atomic"
)

// messageSeq 进程内自增，保证 STOMP message-id 全局唯一。
var messageSeq atomic.Uint64

// Frame 表示一条 STOMP 帧的最小子集。
type Frame struct {
	Command string            // 指令，如 CONNECT、SUBSCRIBE
	Headers map[string]string // 帧头
	Body    string            // 消息体
}

// DecodeFrame 解析前端经 SockJS 发来的一条原始文本。
// 返回 ok=false 表示这是心跳或空帧，调用方应直接忽略。
func DecodeFrame(raw string) (Frame, bool) {
	// 心跳帧是孤立的换行符，先按换行裁剪即可识别空帧。
	text := strings.Trim(raw, "\n")
	if text == "" {
		return Frame{}, false
	}

	// STOMP 帧以 NULL 结尾，截断后再按行解析。
	if idx := strings.IndexByte(text, 0); idx >= 0 {
		text = text[:idx]
	}
	if text == "" {
		return Frame{}, false
	}

	lines := strings.Split(text, "\n")
	frame := Frame{
		Command: strings.TrimSpace(lines[0]),
		Headers: make(map[string]string, len(lines)),
	}

	bodyStart := len(lines) // 空行之后的行都归入消息体
	for i := 1; i < len(lines); i++ {
		line := strings.TrimRight(lines[i], "\r")
		if line == "" {
			bodyStart = i + 1
			break
		}

		key, value, found := strings.Cut(line, ":")
		if !found {
			continue
		}
		frame.Headers[key] = value
	}
	if bodyStart < len(lines) {
		frame.Body = strings.Join(lines[bodyStart:], "\n")
	}

	return frame, true
}

// header 用于按固定顺序写出帧头，保证输出可预期、便于断言。
type header struct {
	key   string
	value string
}

// encodeFrame 按 STOMP 1.2 规则拼接一条以 NULL 结尾的帧。
func encodeFrame(command string, headers []header, body string) string {
	var builder strings.Builder
	builder.WriteString(command)
	builder.WriteByte('\n')
	for _, item := range headers {
		builder.WriteString(item.key)
		builder.WriteByte(':')
		builder.WriteString(item.value)
		builder.WriteByte('\n')
	}
	builder.WriteByte('\n')
	builder.WriteString(body)
	builder.WriteByte(0)
	return builder.String()
}

// ConnectedFrame 生成 STOMP 握手成功帧。
// 心跳固定回 0,0，表示服务端既不发送也不要求前端发送心跳。
func ConnectedFrame(sessionID string) string {
	return encodeFrame("CONNECTED", []header{
		{"version", "1.2"},
		{"heart-beat", "0,0"},
		{"session", sessionID},
	}, "")
}

// MessageFrame 生成 STOMP MESSAGE 帧，body 为前端约定的 JSON 字符串。
func MessageFrame(destination, subscriptionID, body string) string {
	return encodeFrame("MESSAGE", []header{
		{"destination", destination},
		{"message-id", "msg-" + strconv.FormatUint(messageSeq.Add(1), 10)},
		{"subscription", subscriptionID},
		{"content-type", "application/json;charset=utf-8"},
		{"content-length", strconv.Itoa(len(body))},
	}, body)
}
