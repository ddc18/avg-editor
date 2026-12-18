-- 0011_step31_versions.sql
-- 步骤 31 需要版本备份的持久化模型：
-- 1. 元数据：版本号、名称、类型与时间，供 version/queryList 直接读取
-- 2. 快照：把当前作品的全部内容数据序列化为一份 JSON，恢复时用于整体回写
-- 快照不含作品基础信息、团队成员与编辑占用，避免恢复版本时改动这些数据。

CREATE TABLE IF NOT EXISTS editor_versions (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    game_external_id BIGINT NOT NULL,
    `version` VARCHAR(64) NOT NULL,
    name VARCHAR(255) NOT NULL,
    version_type INT NOT NULL,
    snapshot LONGTEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_editor_versions_game_version (game_external_id, `version`),
    KEY idx_editor_versions_game_type_time (game_external_id, version_type, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
