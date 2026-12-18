// Package realtime 提供作品级实时消息的订阅注册表与最小 STOMP 编解码。
// 该包只依赖标准库，便于在 httptest 中直接单测，不绑定具体传输实现。
package realtime

import (
	"encoding/json"
	"sync"
)

// topicPrefix 与前端 variable.ts 中的 `${topic}` 保持一致，订阅目的地为 `${topic}${gameId}`。
const topicPrefix = "/topic/edits/"

// Destination 返回作品级的订阅目的地。
func Destination(gameID string) string {
	return topicPrefix + gameID
}

// Envelope 对齐前端 eventBus 消费的消息外壳。
type Envelope struct {
	UserID   string `json:"userId"`   // 触发本次变更的用户
	Topic    string `json:"topic"`    // 变更主题，如 action、story
	SubTopic string `json:"subTopic"` // 子主题；目录类消息必须是字符串 "0"
	Data     string `json:"data"`     // 业务负载，前端按主题自行解析
}

// Hub 维护当前所有实时连接，并按订阅目的地分发消息。
type Hub struct {
	mu      sync.RWMutex       // 保护 clients 的并发读写
	clients map[string]*Client // 会话 ID -> 连接
}

// NewHub 构造一个空的连接注册表。
func NewHub() *Hub {
	return &Hub{clients: make(map[string]*Client)}
}

// Client 表示一条已完成 SockJS 建连的实时连接。
type Client struct {
	id     string                     // SockJS 会话 ID
	userID string                     // 连接携带的用户身份，来自 URL query
	sink   func(payload string) error // 把最终文本写回连接的出口

	mu   sync.Mutex        // 保护 subs
	subs map[string]string // 订阅目的地 -> STOMP 订阅 ID
}

// Register 注册一条新连接；sink 返回错误即视为连接不可用。
func (h *Hub) Register(id, userID string, sink func(payload string) error) *Client {
	client := &Client{
		id:     id,
		userID: userID,
		sink:   sink,
		subs:   make(map[string]string),
	}

	h.mu.Lock()
	h.clients[id] = client
	h.mu.Unlock()
	return client
}

// Unregister 移除连接及其全部订阅。
func (h *Hub) Unregister(id string) {
	h.mu.Lock()
	delete(h.clients, id)
	h.mu.Unlock()
}

// Subscribe 记录一条订阅关系；重复订阅同一目的地时覆盖订阅 ID。
func (c *Client) Subscribe(destination, subscriptionID string) {
	c.mu.Lock()
	c.subs[destination] = subscriptionID
	c.mu.Unlock()
}

// UnsubscribeByID 按 STOMP 订阅 ID 移除订阅关系，UNSUBSCRIBE 帧只携带 id。
func (c *Client) UnsubscribeByID(subscriptionID string) {
	if subscriptionID == "" {
		return
	}

	c.mu.Lock()
	defer c.mu.Unlock()
	for destination, id := range c.subs {
		if id == subscriptionID {
			delete(c.subs, destination)
			return
		}
	}
}

// subscription 返回该连接在指定目的地上的订阅 ID。
func (c *Client) subscription(destination string) (string, bool) {
	c.mu.Lock()
	defer c.mu.Unlock()
	subscriptionID, ok := c.subs[destination]
	return subscriptionID, ok
}

// Publish 向订阅了指定目的地、且属于 allowed 集合的连接投递消息。
// allowed 为 nil 时不做身份过滤。
func (h *Hub) Publish(destination, payload string, allowed map[string]struct{}) {
	h.mu.RLock()
	targets := make([]*Client, 0, len(h.clients))
	for _, client := range h.clients {
		targets = append(targets, client)
	}
	h.mu.RUnlock()

	for _, client := range targets {
		if allowed != nil {
			if _, ok := allowed[client.userID]; !ok {
				continue // 已失去权限的连接不再接收消息
			}
		}

		subscriptionID, ok := client.subscription(destination)
		if !ok {
			continue // 未订阅该目的地
		}

		// 投递失败通常意味着连接已断开，清理交由会话读循环负责。
		_ = client.sink(MessageFrame(destination, subscriptionID, payload))
	}
}

// PublishMessage 把业务数据封装成前端外壳后，投递给指定作品的订阅者。
// actor 为触发本次变更的用户，topic 为变更主题，subTopic 目录类消息固定传 "0"。
func (h *Hub) PublishMessage(gameID, actor, topic, subTopic, data string, allowed map[string]struct{}) {
	payload, err := json.Marshal(Envelope{
		UserID:   actor,
		Topic:    topic,
		SubTopic: subTopic,
		Data:     data,
	})
	if err != nil {
		return
	}

	h.Publish(Destination(gameID), string(payload), allowed)
}
