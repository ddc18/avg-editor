-- 0001_bootstrap_m1.sql
-- 首批首屏接口所需的最小表结构：
-- 1. /game/getInfo
-- 2. /team/login
-- 3. /font/queryList

CREATE TABLE IF NOT EXISTS editor_games (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    external_id BIGINT NOT NULL,
    resolution VARCHAR(32) NOT NULL,
    game_name VARCHAR(255) NOT NULL,
    game_traditional_name VARCHAR(255) NOT NULL DEFAULT '',
    game_english_name VARCHAR(255) NOT NULL DEFAULT '',
    game_lang VARCHAR(32) NOT NULL DEFAULT 'zh-CN',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_editor_games_external_id (external_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS editor_team_members (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    game_external_id BIGINT NOT NULL,
    user_id VARCHAR(64) NOT NULL,
    authority INT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_editor_team_members_game_user (game_external_id, user_id),
    KEY idx_editor_team_members_game (game_external_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS editor_fonts (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    name VARCHAR(255) NOT NULL,
    url VARCHAR(1024) NOT NULL,
    sort_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
