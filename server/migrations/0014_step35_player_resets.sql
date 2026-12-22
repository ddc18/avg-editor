-- 0014_step35_player_resets.sql
-- 步骤 35 先补编辑器侧“测试清档”契约的审计落库：
-- 1. 记录哪部作品、由谁发起了 resetAll
-- 2. 供本地 MySQL 冒烟与后续运行端真实删档流程对接时核对范围
-- 当前阶段不直接删改运行端玩家存档，仅保存请求记录。

CREATE TABLE IF NOT EXISTS editor_player_reset_requests (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    game_external_id VARCHAR(32) NOT NULL,
    requested_by_user_id VARCHAR(64) NOT NULL DEFAULT '',
    requested_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_editor_player_reset_requests_game_time (game_external_id, requested_at),
    KEY idx_editor_player_reset_requests_user_time (requested_by_user_id, requested_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
