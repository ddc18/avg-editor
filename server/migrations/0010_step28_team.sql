-- 0010_step28_team.sql
-- 步骤 28 与 29 需要用户目录、作品所有者与编辑占用三类持久化模型。
-- 团队成员的既有表 editor_team_members 继续复用，这里只补缺失的部分。

CREATE TABLE IF NOT EXISTS editor_users (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id VARCHAR(64) NOT NULL,
    name VARCHAR(128) NOT NULL,
    avatar VARCHAR(1024) NOT NULL DEFAULT '',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_editor_users_user_id (user_id),
    KEY idx_editor_users_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 作品所有者：team/info 用它补出 authority=0 的所有者行，不必写进成员表。
SET @has_owner_user_id = (
    SELECT COUNT(*)
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'editor_games'
      AND COLUMN_NAME = 'owner_user_id'
);

SET @ddl = IF(
    @has_owner_user_id = 0,
    CONCAT('ALTER TABLE editor_games ADD COLUMN owner_user_id VARCHAR(64) NOT NULL DEFAULT ', QUOTE('')),
    'SELECT 1'
);

PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- 编辑占用：同一作品同一主题只允许一个持有人，先到者持有，后来者不改写记录。
CREATE TABLE IF NOT EXISTS editor_locks (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    game_external_id BIGINT NOT NULL,
    topic VARCHAR(64) NOT NULL,
    holder_user_id VARCHAR(64) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_editor_locks_game_topic (game_external_id, topic),
    KEY idx_editor_locks_game (game_external_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
