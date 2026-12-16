-- 0007_step21_spines.sql
-- 步骤 21 需要显式保存 Spine 组装结果，支撑 spine/query 回读与 type=8 组级资源维护。

CREATE TABLE IF NOT EXISTS editor_spines (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    spine_id VARCHAR(64) NOT NULL,
    game_external_id BIGINT NOT NULL,
    cover_resource_id VARCHAR(64) NOT NULL,
    atlas_resource_id VARCHAR(64) NOT NULL,
    json_resource_id VARCHAR(64) NOT NULL,
    pics_json LONGTEXT NOT NULL,
    width INT NOT NULL DEFAULT 0,
    height INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_editor_spines_spine_id (spine_id),
    KEY idx_editor_spines_game_id (game_external_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
