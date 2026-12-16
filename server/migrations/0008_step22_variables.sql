-- 0008_step22_variables.sql
-- 步骤 22 和 23 需要变量分组与变量值的持久化模型。

CREATE TABLE IF NOT EXISTS editor_variable_catalogs (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    catalog_id VARCHAR(128) NOT NULL,
    game_external_id BIGINT NOT NULL,
    variable_type INT NOT NULL,
    name VARCHAR(128) NOT NULL,
    sort_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_editor_variable_catalogs_catalog_id (catalog_id),
    UNIQUE KEY uk_editor_variable_catalogs_game_type_name (game_external_id, variable_type, name),
    KEY idx_editor_variable_catalogs_game_type_sort (game_external_id, variable_type, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS editor_variables (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    variable_id VARCHAR(128) NOT NULL,
    game_external_id BIGINT NOT NULL,
    variable_type INT NOT NULL,
    catalog_id VARCHAR(128) NOT NULL,
    var_key VARCHAR(128) NOT NULL,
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
    UNIQUE KEY uk_editor_variables_variable_id (variable_id),
    UNIQUE KEY uk_editor_variables_catalog_key (catalog_id, var_key),
    KEY idx_editor_variables_game_type_catalog_sort (game_external_id, variable_type, catalog_id, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
