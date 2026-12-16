-- 0006_step19_resource_catalogs.sql
-- 步骤 19 需要显式保存素材分组，支持空目录创建、重命名和删除。

CREATE TABLE IF NOT EXISTS editor_resource_catalogs (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    game_external_id BIGINT NOT NULL,
    resource_type INT NOT NULL,
    catalog_name VARCHAR(128) NOT NULL,
    sort_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_editor_resource_catalogs_game_type_name (game_external_id, resource_type, catalog_name),
    KEY idx_editor_resource_catalogs_game_type_sort (game_external_id, resource_type, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO editor_resource_catalogs (
    game_external_id,
    resource_type,
    catalog_name,
    sort_order
)
SELECT
    game_external_id,
    resource_type,
    catalog_name,
    MIN(catalog_sort_order) AS sort_order
FROM editor_resources
GROUP BY game_external_id, resource_type, catalog_name
ON DUPLICATE KEY UPDATE
    sort_order = LEAST(sort_order, VALUES(sort_order));
