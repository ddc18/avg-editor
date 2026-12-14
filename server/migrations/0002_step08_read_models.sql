-- 0002_step08_read_models.sql
-- 步骤 08 读接口所需的最小持久化模型：
-- 1. 三棵目录树 JSON
-- 2. UI / 函数 / 剧情详情内容

CREATE TABLE IF NOT EXISTS editor_tree_documents (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    game_external_id BIGINT NOT NULL,
    tree_kind VARCHAR(32) NOT NULL,
    data LONGTEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_editor_tree_documents_game_kind (game_external_id, tree_kind),
    KEY idx_editor_tree_documents_game (game_external_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS editor_node_contents (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    node_id VARCHAR(128) NOT NULL,
    game_external_id BIGINT NOT NULL,
    content_kind VARCHAR(32) NOT NULL,
    data LONGTEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_editor_node_contents_node_kind (node_id, content_kind),
    KEY idx_editor_node_contents_game_kind (game_external_id, content_kind)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
