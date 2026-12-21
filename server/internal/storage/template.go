package storage

import (
	"strconv"
	"strings"
	"time"
)

// TemplateIDMaxLength 约束模板 ID 字符串的最大长度，便于建表时统一 varchar 长度。
const TemplateIDMaxLength = 32

// NewTemplateID 生成模板 ID。
// 当前项目缺少旧端样本与消费端格式证据，因此先采用稳定的数字字符串，
// 满足前端“展示模板 ID”的契约，并避免引入带前缀的额外假设。
func NewTemplateID() string {
	return strings.TrimSpace(strconv.FormatInt(time.Now().UnixNano(), 10))
}
