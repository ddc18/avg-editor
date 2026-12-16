-- 0009_step24_arrays.sql
-- 步骤 24 和 25 需要数组定义与数组项的持久化模型。

CREATE TABLE IF NOT EXISTS editor_arrays (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    array_id VARCHAR(128) NOT NULL,
    game_external_id BIGINT NOT NULL,
    array_type INT NOT NULL,
    name VARCHAR(128) NOT NULL,
    value_type INT NOT NULL DEFAULT 1,
    max_count INT NOT NULL DEFAULT 1,
    sort_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_editor_arrays_array_id (array_id),
    UNIQUE KEY uk_editor_arrays_game_type_name (game_external_id, array_type, name),
    KEY idx_editor_arrays_game_type_sort (game_external_id, array_type, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS editor_array_items (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    item_id VARCHAR(128) NOT NULL,
    game_external_id BIGINT NOT NULL,
    array_type INT NOT NULL,
    array_id VARCHAR(128) NOT NULL,
    number_value INT NOT NULL DEFAULT 0,
    rand_max INT NOT NULL DEFAULT 0,
    rand_min INT NOT NULL DEFAULT 0,
    string_value TEXT NOT NULL,
    comment VARCHAR(255) NOT NULL DEFAULT '',
    value_type INT NOT NULL DEFAULT 1,
    flag INT NOT NULL DEFAULT 0,
    sort_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_editor_array_items_item_id (item_id),
    KEY idx_editor_array_items_game_type_array_sort (game_external_id, array_type, array_id, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
