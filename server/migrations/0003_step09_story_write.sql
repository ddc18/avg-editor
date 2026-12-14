-- 0003_step09_story_write.sql
-- 步骤 09 需要为剧情正文补充字数字段。

SET @has_word_count = (
    SELECT COUNT(*)
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'editor_node_contents'
      AND COLUMN_NAME = 'word_count'
);

SET @ddl = IF(
    @has_word_count = 0,
    'ALTER TABLE editor_node_contents ADD COLUMN word_count INT NOT NULL DEFAULT 0 AFTER data',
    'SELECT 1'
);

PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
