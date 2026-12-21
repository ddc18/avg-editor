package memory

import (
	"context"
	"encoding/json"
	"fmt"
	"strings"
	"time"

	"avg-editor-html/server/internal/storage"
)

// memoryTemplate 表示内存中的一条模板快照记录。
type memoryTemplate struct {
	ID        string    // 模板 ID
	GameID    string    // 来源作品 ID
	Name      string    // 模板名称
	Snapshot  string    // 模板内容快照 JSON
	CreatedAt time.Time // 创建时间
}

// CreateTemplate 把当前作品内容保存为模板快照，并返回模板 ID。
func (s *Store) CreateTemplate(ctx context.Context, gameID string, name string) (string, error) {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return "", err
	}

	name = strings.TrimSpace(name) // 前端输入允许携带首尾空格，这里统一收敛
	if name == "" {
		return "", fmt.Errorf("missing template name")
	}

	snapshot := s.buildSnapshot(gameID) // 复用版本快照的覆盖范围，避免模板与版本域不一致
	if err := storage.ValidateSnapshot(snapshot); err != nil {
		return "", err
	}

	payload, err := json.Marshal(snapshot) // 模板仍以单份 JSON 快照持久化
	if err != nil {
		return "", err
	}

	templateID := storage.NewTemplateID() // 模板 ID 仅作为前端展示与后续消费端索引键
	if s.templates == nil {
		s.templates = make(map[string]memoryTemplate)
	}
	s.templates[templateID] = memoryTemplate{
		ID:        templateID,      // 模板 ID
		GameID:    gameID,          // 来源作品
		Name:      name,            // 模板名称
		Snapshot:  string(payload), // 模板快照
		CreatedAt: time.Now(),      // 创建时间
	}

	return templateID, nil
}
