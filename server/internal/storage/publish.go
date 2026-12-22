package storage

import (
	"crypto/rand"
	"encoding/json"
	"math/big"
	"time"
)

const (
	PublishTypePreview     = 0            // 指定剧情预览
	PublishTypeTest        = 1            // 测试发布
	PublishStatusIdle      = 0            // 当前无可用发布
	PublishStatusReady     = 1            // 当前已有可用发布
	PublishInvitationBytes = 8            // 邀请码长度
	PublishTimeLayout      = time.RFC3339 // 前端 moment 可直接解析的时间格式
)

var PublishExpirationDuration = 7 * 24 * time.Hour // 测试发布默认有效期

// PublishStatus 表示编辑器可查询的发布状态。
type PublishStatus struct {
	Status     int    `json:"status"`               // 0 无可用发布，1 有可用发布
	EnterID    string `json:"enterId,omitempty"`    // 预览入口节点 ID
	Invitation string `json:"invitation,omitempty"` // 测试邀请码
	Expiration string `json:"expiration,omitempty"` // 测试邀请过期时间
}

// MarshalPublishStatus 把发布状态编码成前端约定的 JSON 文本。
func MarshalPublishStatus(status PublishStatus) (string, error) {
	payload, err := json.Marshal(status)
	if err != nil {
		return "", err
	}

	return string(payload), nil
}

// NewPublishInvitation 生成一条大写字母+数字的邀请码。
func NewPublishInvitation() string {
	const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"

	result := make([]byte, PublishInvitationBytes) // 邀请码字符缓冲区
	limit := big.NewInt(int64(len(alphabet)))      // 随机索引上界
	for index := range result {
		value, err := rand.Int(rand.Reader, limit)
		if err != nil {
			result[index] = alphabet[index%len(alphabet)]
			continue
		}
		result[index] = alphabet[value.Int64()]
	}

	return string(result)
}

// NewPublishExpirationTime 统一生成秒级 UTC 的测试发布过期时间，避免写库前后出现 1 秒级格式差异。
func NewPublishExpirationTime(now time.Time) time.Time {
	return now.UTC().Add(PublishExpirationDuration).Truncate(time.Second)
}
