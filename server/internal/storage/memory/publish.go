package memory

import (
	"context"
	"fmt"
	"strings"
	"time"

	"avg-editor-html/server/internal/storage"
)

// memoryPublish 表示内存中的一条发布状态记录。
type memoryPublish struct {
	Type       int       // 发布类型：0 预览，1 测试发布
	Status     int       // 当前状态：0 无可用发布，1 有可用发布
	EnterID    string    // 预览入口剧情节点 ID
	Invitation string    // 测试邀请码
	Expiration time.Time // 测试邀请码过期时间
}

// PublishGame 为指定作品生成预览或测试发布状态。
func (s *Store) PublishGame(ctx context.Context, gameID string, publishType int, enterID string) (storage.PublishStatus, error) {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return storage.PublishStatus{}, err
	}

	enterID = strings.TrimSpace(enterID) // 剧情右键预览会透传指定入口
	if publishType == storage.PublishTypePreview && enterID != "" {
		if _, found, err := s.GetNodeContent(ctx, enterID, storage.TreeKindStory); err != nil {
			return storage.PublishStatus{}, err
		} else if !found {
			return storage.PublishStatus{}, fmt.Errorf("invalid enterId")
		}
	}

	if s.publishes == nil {
		s.publishes = make(map[string]map[int]memoryPublish)
	}
	if s.publishes[gameID] == nil {
		s.publishes[gameID] = make(map[int]memoryPublish)
	}

	record := memoryPublish{Type: publishType, Status: storage.PublishStatusReady, EnterID: enterID} // 当前发布记录
	if publishType == storage.PublishTypeTest {
		record.Invitation = storage.NewPublishInvitation()               // 测试发布返回邀请码
		record.Expiration = storage.NewPublishExpirationTime(time.Now()) // 邀请默认有效期
	}
	s.publishes[gameID][publishType] = record

	return toPublishStatus(record), nil
}

// GetPublishStatus 返回作品当前的发布状态；测试邀请码过期后按未发布处理。
func (s *Store) GetPublishStatus(ctx context.Context, gameID string, publishType int) (storage.PublishStatus, error) {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return storage.PublishStatus{}, err
	}

	record, ok := s.publishes[gameID][publishType] // 当前发布记录
	if !ok {
		return storage.PublishStatus{Status: storage.PublishStatusIdle}, nil
	}
	if publishType == storage.PublishTypeTest && !record.Expiration.IsZero() && time.Now().After(record.Expiration) {
		return storage.PublishStatus{Status: storage.PublishStatusIdle}, nil
	}

	return toPublishStatus(record), nil
}

// toPublishStatus 把内存发布记录转换为对外暴露的查询结构。
func toPublishStatus(record memoryPublish) storage.PublishStatus {
	status := storage.PublishStatus{
		Status:  record.Status,  // 当前发布状态
		EnterID: record.EnterID, // 预览入口剧情节点
	}
	if !record.Expiration.IsZero() {
		status.Expiration = record.Expiration.UTC().Format(storage.PublishTimeLayout)
	}
	if record.Invitation != "" {
		status.Invitation = record.Invitation
	}

	return status
}
