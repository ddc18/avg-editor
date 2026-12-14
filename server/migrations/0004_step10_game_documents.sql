-- 0004_step10_game_documents.sql
-- 步骤 10 需要按作品保存设置、收藏、防作弊条件和多语言文档。

CREATE TABLE IF NOT EXISTS editor_game_documents (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    game_external_id BIGINT NOT NULL,
    document_kind VARCHAR(32) NOT NULL,
    data LONGTEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_editor_game_documents_game_kind (game_external_id, document_kind),
    KEY idx_editor_game_documents_game (game_external_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
