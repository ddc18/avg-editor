-- 0012_step33_templates.sql
-- 步骤 33 需要模板快照的持久化模型：
-- 1. 元数据：模板 ID、来源作品与模板名称，供后续消费端按模板 ID 查找
-- 2. 快照：复用版本快照的覆盖范围，把作品内容序列化为一份 JSON
-- 当前阶段只实现编辑器侧导出契约，模板消费端联调留待后续补充。

CREATE TABLE IF NOT EXISTS editor_templates (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    template_id VARCHAR(32) NOT NULL,
    source_game_external_id BIGINT NOT NULL,
    name VARCHAR(255) NOT NULL,
    snapshot LONGTEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_editor_templates_template_id (template_id),
    KEY idx_editor_templates_source_game_time (source_game_external_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
