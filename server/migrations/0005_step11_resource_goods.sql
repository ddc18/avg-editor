-- 0005_step11_resource_goods.sql
-- 步骤 11 需要素材目录、素材条目和商品读取模型。

CREATE TABLE IF NOT EXISTS editor_resources (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    resource_id VARCHAR(128) NOT NULL,
    game_external_id BIGINT NOT NULL,
    resource_type INT NOT NULL,
    catalog_name VARCHAR(128) NOT NULL,
    catalog_sort_order INT NOT NULL DEFAULT 0,
    resource_sort_order INT NOT NULL DEFAULT 0,
    name VARCHAR(255) NOT NULL,
    url TEXT NOT NULL,
    size BIGINT NOT NULL DEFAULT 0,
    uploaded_at BIGINT NOT NULL DEFAULT 0,
    width INT NOT NULL DEFAULT 0,
    height INT NOT NULL DEFAULT 0,
    spine_id VARCHAR(128) NOT NULL DEFAULT '',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_editor_resources_resource_id (resource_id),
    KEY idx_editor_resources_game_type_catalog (game_external_id, resource_type, catalog_name),
    KEY idx_editor_resources_spine_id (spine_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS editor_commodities (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    product_id VARCHAR(128) NOT NULL,
    game_external_id BIGINT NOT NULL,
    product_type INT NOT NULL,
    type INT NOT NULL DEFAULT 0,
    name VARCHAR(255) NOT NULL,
    price_coins INT NOT NULL DEFAULT 0,
    price_coupons INT NOT NULL DEFAULT 0,
    buy_num INT NOT NULL DEFAULT 1,
    effect_json LONGTEXT NOT NULL,
    sort_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_editor_commodities_product_id (product_id),
    KEY idx_editor_commodities_game_type (game_external_id, product_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
