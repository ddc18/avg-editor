package storage

// ResetRequestGameIDMaxLength 约束清档请求中作品 ID 字段的长度，便于迁移统一 varchar 大小。
const ResetRequestGameIDMaxLength = 32

// ResetRequestUserIDMaxLength 约束清档请求中用户 ID 字段的长度，便于迁移统一 varchar 大小。
const ResetRequestUserIDMaxLength = 64
