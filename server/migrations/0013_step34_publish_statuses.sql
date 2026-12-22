-- 0013_step34_publish_statuses.sql
-- 步骤 34 先补编辑器侧“预览 / 测试发布”契约的持久化状态：
-- 1. type=0 记录最近一次预览所选的入口节点，供后续运行端按作品 + 类型读取
-- 2. type=1 记录测试发布的邀请码与有效期，供发布弹窗重开后继续展示
-- 当前阶段不在库内保存真实 Cocos 产物目录，仅保存编辑器已确认的发布状态。

CREATE TABLE IF NOT EXISTS editor_game_publish_statuses (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    game_external_id BIGINT NOT NULL,
    publish_type TINYINT NOT NULL,
    status TINYINT NOT NULL DEFAULT 0,
    enter_id VARCHAR(64) NOT NULL DEFAULT '',
    invitation VARCHAR(32) NOT NULL DEFAULT '',
    expiration_at DATETIME NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_editor_game_publish_statuses_game_type (game_external_id, publish_type),
    KEY idx_editor_game_publish_statuses_expiration (expiration_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
