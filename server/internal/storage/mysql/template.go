package mysql

import (
	"context"
	"encoding/json"
	"fmt"
	"strings"

	"avg-editor-html/server/internal/storage"
)

// CreateTemplate 把当前作品内容保存为模板快照，并返回模板 ID。
// 模板快照与版本快照共用同一套读取范围，保证“备份”和“模板导出”的内容域一致。
func (s *Store) CreateTemplate(ctx context.Context, gameID string, name string) (string, error) {
	if _, err := s.GetGameInfo(ctx, gameID); err != nil {
		return "", err
	}

	name = strings.TrimSpace(name) // 前端输入允许携带首尾空格，这里统一收敛
	if name == "" {
		return "", fmt.Errorf("missing template name")
	}

	tx, err := s.db.BeginTx(ctx, nil) // 复用默认的 REPEATABLE READ 隔离级别
	if err != nil {
		return "", err
	}
	defer func() {
		_ = tx.Rollback() // 已提交时回滚为空操作
	}()

	snapshot, err := s.buildSnapshotTx(ctx, tx, gameID) // 复用版本快照读取逻辑
	if err != nil {
		return "", err
	}
	if err := storage.ValidateSnapshot(snapshot); err != nil {
		return "", err
	}

	payload, err := json.Marshal(snapshot) // 模板仍以单份 JSON 快照持久化
	if err != nil {
		return "", err
	}

	templateID := storage.NewTemplateID() // 模板 ID 仅作为前端展示与后续消费端索引键
	const insertQuery = `
INSERT INTO editor_templates (template_id, source_game_external_id, name, snapshot)
VALUES (?, ?, ?, ?)
`
	if _, err := tx.ExecContext(ctx, insertQuery, templateID, gameID, name, string(payload)); err != nil {
		return "", err
	}

	if err := tx.Commit(); err != nil {
		return "", err
	}

	return templateID, nil
}
