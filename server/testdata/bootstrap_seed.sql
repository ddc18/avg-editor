-- bootstrap_seed.sql
-- 用于本地首屏联调的最小种子数据。
-- 目标：
-- 1. /game/getInfo 返回成功态
-- 2. /font/queryList 返回至少一条字体
-- 3. /team/login 在未命中成员时返回默认单人态
-- 4. /team/info、/team/search 能返回作品所有者与协作者

DELETE FROM editor_fonts
WHERE name = 'SourceHanSansCN-Regular.ttf';

INSERT INTO editor_users (
    user_id,
    name,
    avatar
) VALUES (
    'user-owner',
    '本地所有者',
    'https://example.com/avatar-owner.png'
), (
    'user-editor',
    '本地编辑',
    'https://example.com/avatar-editor.png'
), (
    'user-viewer',
    '本地访客',
    'https://example.com/avatar-viewer.png'
)
ON DUPLICATE KEY UPDATE
    name = VALUES(name),
    avatar = VALUES(avatar);

INSERT INTO editor_games (
    external_id,
    resolution,
    game_name,
    game_traditional_name,
    game_english_name,
    game_lang,
    owner_user_id
) VALUES (
    1001,
    'horizontal',
    '本地演示作品 A',
    '本地演示作品 A',
    'Local Demo A',
    'zh-CN',
    'user-owner'
)
ON DUPLICATE KEY UPDATE
    resolution = VALUES(resolution),
    game_name = VALUES(game_name),
    game_traditional_name = VALUES(game_traditional_name),
    game_english_name = VALUES(game_english_name),
    game_lang = VALUES(game_lang),
    owner_user_id = VALUES(owner_user_id);

INSERT INTO editor_team_members (
    game_external_id,
    user_id,
    authority
) VALUES (
    1001,
    'user-editor',
    2
), (
    1001,
    'user-viewer',
    3
)
ON DUPLICATE KEY UPDATE
    authority = VALUES(authority);

INSERT INTO editor_fonts (
    name,
    url,
    sort_order
) VALUES (
    'SourceHanSansCN-Regular.ttf',
    'https://example.com/fonts/SourceHanSansCN-Regular.ttf',
    1
)
ON DUPLICATE KEY UPDATE
    url = VALUES(url),
    sort_order = VALUES(sort_order);

INSERT INTO editor_tree_documents (
    game_external_id,
    tree_kind,
    data
) VALUES (
    1001,
    'ui',
    '[{"key":"0-0","title":"基础UI","children":[{"key":"0-0-0","title":"基础界面","children":[{"key":"ui-cover-1001","title":"封面","isCover":true},{"key":"ui-record-1001","title":"存档"},{"key":"ui-review-1001","title":"回顾"},{"key":"ui-setup-1001","title":"设置"},{"key":"ui-menu-1001","title":"菜单"}]},{"key":"0-0-1","title":"高级界面","children":[]}]},{"key":"0-1","title":"高级UI","children":[]},{"key":"0-2","title":"对话框","children":[]},{"key":"0-3","title":"视频分支界面","children":[]}]'
), (
    1001,
    'code',
    '[{"key":"0-0","title":"函数","children":[{"key":"code-1001","title":"function1"}]}]'
), (
    1001,
    'story',
    '[{"key":"0-0","title":"剧情","children":[{"key":"story-1001","title":"剧情1"}]}]'
)
ON DUPLICATE KEY UPDATE
    data = VALUES(data);

INSERT INTO editor_node_contents (
    node_id,
    game_external_id,
    content_kind,
    data,
    word_count
) VALUES (
    'ui-cover-1001',
    1001,
    'ui',
    '{"data":{"bgImg":{"height":720,"width":1280,"name":"","url":"","id":"","x":0,"y":0,"h":720,"w":1280},"startBtn":{"nHeight":20,"nWidth":113,"h":20,"w":113,"nId":"","nName":"","nUrl":"","aHeight":0,"aWidth":0,"aName":"","aId":"","aUrl":"","hHeight":0,"hWidth":0,"hId":"","hName":"","hUrl":"","x":-474,"y":149},"loadBtn":{"nHeight":20,"nWidth":113,"h":20,"w":113,"nId":"","nName":"","nUrl":"","aHeight":0,"aWidth":0,"aName":"","aId":"","aUrl":"","hHeight":0,"hWidth":0,"hId":"","hName":"","hUrl":"","x":-475,"y":201},"optionBtn":{"nHeight":20,"nWidth":113,"h":20,"w":113,"nId":"","nName":"","nUrl":"","aHeight":0,"aWidth":0,"aName":"","aId":"","aUrl":"","hHeight":0,"hWidth":0,"hId":"","hName":"","hUrl":"","x":-475,"y":255},"music":{"url":"","id":"","name":"","loop":true,"volume":80,"disable":false}}}',
    0
), (
    'code-1001',
    1001,
    'code',
    '// 本地联调函数样本\nreturn true',
    0
), (
    'story-1001',
    1001,
    'story',
    '// 本地联调剧情样本\nshowDialog(\"hello\")',
    13
)
ON DUPLICATE KEY UPDATE
    data = VALUES(data),
    word_count = VALUES(word_count);

INSERT INTO editor_game_documents (
    game_external_id,
    document_kind,
    data
) VALUES (
    1001,
    'setting',
    '{"data":{"option":{"show_name":true},"btn":{"showHistoryBtn":true}},"menuSetData":{"gameMenu":{},"platformMenu":{}},"videoSetData":{"common":{"duration":1000,"autoHideSeconds":3000}},"preferenceData":{},"cursorData":{"pageChange":{},"waitClick":{}}}'
), (
    1001,
    'favor',
    '["InsertPlot$as_display","InsertPlot$as_jump"]'
), (
    1001,
    'cheat',
    '[{"id":"cheat-1001","name":"默认防作弊","condition":"player.gold > 100"}]'
), (
    1001,
    'i18n',
    '[{"key":"i18n-1001","id":"text1","zh-CN":"你好","zh-TW":"你好","en-US":"Hello","ja-JP":"こんにちは","ko-KR":"안녕하세요"}]'
)
ON DUPLICATE KEY UPDATE
    data = VALUES(data);

INSERT INTO editor_variable_catalogs (
    catalog_id,
    game_external_id,
    variable_type,
    name,
    sort_order
) VALUES (
    'var-cat-default-1001',
    1001,
    1,
    'default',
    0
), (
    'var-cat-story-1001',
    1001,
    1,
    'storyFlags',
    1
), (
    'var-cat-perm-default-1001',
    1001,
    2,
    'default',
    0
)
ON DUPLICATE KEY UPDATE
    game_external_id = VALUES(game_external_id),
    variable_type = VALUES(variable_type),
    name = VALUES(name),
    sort_order = VALUES(sort_order);

INSERT INTO editor_variables (
    variable_id,
    game_external_id,
    variable_type,
    catalog_id,
    var_key,
    number_value,
    rand_max,
    rand_min,
    string_value,
    comment,
    value_type,
    flag,
    sort_order
) VALUES (
    'var-normal-gold-1001',
    1001,
    1,
    'var-cat-default-1001',
    'gold',
    100,
    0,
    0,
    '',
    '金币数量',
    1,
    0,
    0
), (
    'var-normal-route-1001',
    1001,
    1,
    'var-cat-story-1001',
    'routeFlag',
    0,
    3,
    1,
    '',
    '剧情分线',
    1,
    1,
    0
), (
    'var-perm-name-1001',
    1001,
    2,
    'var-cat-perm-default-1001',
    'playerName',
    0,
    0,
    0,
    'Alice',
    '玩家名称',
    2,
    0,
    0
)
ON DUPLICATE KEY UPDATE
    game_external_id = VALUES(game_external_id),
    variable_type = VALUES(variable_type),
    catalog_id = VALUES(catalog_id),
    var_key = VALUES(var_key),
    number_value = VALUES(number_value),
    rand_max = VALUES(rand_max),
    rand_min = VALUES(rand_min),
    string_value = VALUES(string_value),
    comment = VALUES(comment),
    value_type = VALUES(value_type),
    flag = VALUES(flag),
    sort_order = VALUES(sort_order);

INSERT INTO editor_arrays (
    array_id,
    game_external_id,
    array_type,
    name,
    value_type,
    max_count,
    sort_order
) VALUES (
    'array-normal-scores-1001',
    1001,
    1,
    'scores',
    1,
    3,
    0
), (
    'array-normal-lines-1001',
    1001,
    1,
    'dialogLines',
    2,
    2,
    1
), (
    'array-perm-badge-1001',
    1001,
    2,
    'badges',
    1,
    2,
    0
)
ON DUPLICATE KEY UPDATE
    game_external_id = VALUES(game_external_id),
    array_type = VALUES(array_type),
    name = VALUES(name),
    value_type = VALUES(value_type),
    max_count = VALUES(max_count),
    sort_order = VALUES(sort_order);

INSERT INTO editor_array_items (
    item_id,
    game_external_id,
    array_type,
    array_id,
    number_value,
    rand_max,
    rand_min,
    string_value,
    comment,
    value_type,
    flag,
    sort_order
) VALUES (
    'array-item-scores-1',
    1001,
    1,
    'array-normal-scores-1001',
    10,
    0,
    0,
    '',
    '第一关分数',
    1,
    0,
    0
), (
    'array-item-scores-2',
    1001,
    1,
    'array-normal-scores-1001',
    0,
    20,
    5,
    '',
    '第二关随机分数',
    1,
    1,
    1
), (
    'array-item-lines-1',
    1001,
    1,
    'array-normal-lines-1001',
    0,
    0,
    0,
    '你好',
    '第一句台词',
    2,
    0,
    0
), (
    'array-item-badges-1',
    1001,
    2,
    'array-perm-badge-1001',
    1,
    0,
    0,
    '',
    '永久徽章',
    1,
    0,
    0
)
ON DUPLICATE KEY UPDATE
    game_external_id = VALUES(game_external_id),
    array_type = VALUES(array_type),
    array_id = VALUES(array_id),
    number_value = VALUES(number_value),
    rand_max = VALUES(rand_max),
    rand_min = VALUES(rand_min),
    string_value = VALUES(string_value),
    comment = VALUES(comment),
    value_type = VALUES(value_type),
    flag = VALUES(flag),
    sort_order = VALUES(sort_order);

INSERT INTO editor_resources (
    resource_id,
    game_external_id,
    resource_type,
    catalog_name,
    catalog_sort_order,
    resource_sort_order,
    name,
    url,
    size,
    uploaded_at,
    width,
    height,
    spine_id
) VALUES (
    'res-bg-1001',
    1001,
    1,
    'default',
    0,
    0,
    'background-demo.png',
    'https://coresg-normal.trae.ai/api/ide/v1/text_to_image?prompt=soft%20anime%20visual%20novel%20background%2C%20sunlit%20classroom%2C%20clean%20illustration%2C%20website%20asset&image_size=landscape_16_9',
    245760,
    1734163200,
    1280,
    720,
    ''
), (
    'res-portrait-1001',
    1001,
    2,
    'default',
    0,
    0,
    'portrait-demo.png',
    'https://coresg-normal.trae.ai/api/ide/v1/text_to_image?prompt=anime%20character%20portrait%2C%20female%20heroine%2C%20transparent%20background%20style%2C%20clean%20visual%20novel%20asset&image_size=portrait_4_3',
    188416,
    1734163201,
    720,
    1280,
    ''
), (
    'res-bgm-1001',
    1001,
    5,
    'default',
    0,
    0,
    'bgm-demo.mp3',
    'https://example.com/assets/bgm-demo.mp3',
    1048576,
    1734163202,
    0,
    0,
    ''
), (
    'res-spine-cover-1001',
    1001,
    8,
    'default',
    0,
    0,
    'spine-cover-demo.png',
    'https://coresg-normal.trae.ai/api/ide/v1/text_to_image?prompt=anime%20monster%20spine%20cover%2C%20dynamic%20pose%2C%20clean%20game%20asset&image_size=portrait_4_3',
    210944,
    1734163203,
    720,
    1280,
    'spine-group-1001'
), (
    'res-i18n-zh-1001',
    1001,
    9,
    'zh-CN',
    0,
    0,
    'hero-zh.png',
    'https://coresg-normal.trae.ai/api/ide/v1/text_to_image?prompt=anime%20hero%20illustration%2C%20chinese%20localization%20art%2C%20clean%20visual%20novel%20asset&image_size=portrait_4_3',
    192512,
    1734163204,
    720,
    1280,
    ''
), (
    'res-i18n-en-1001',
    1001,
    9,
    'en-US',
    1,
    0,
    'hero-en.png',
    'https://coresg-normal.trae.ai/api/ide/v1/text_to_image?prompt=anime%20hero%20illustration%2C%20english%20localization%20art%2C%20clean%20visual%20novel%20asset&image_size=portrait_4_3',
    193024,
    1734163205,
    720,
    1280,
    ''
)
ON DUPLICATE KEY UPDATE
    resource_type = VALUES(resource_type),
    catalog_name = VALUES(catalog_name),
    catalog_sort_order = VALUES(catalog_sort_order),
    resource_sort_order = VALUES(resource_sort_order),
    name = VALUES(name),
    url = VALUES(url),
    size = VALUES(size),
    uploaded_at = VALUES(uploaded_at),
    width = VALUES(width),
    height = VALUES(height),
    spine_id = VALUES(spine_id);

INSERT INTO editor_commodities (
    product_id,
    game_external_id,
    product_type,
    type,
    name,
    price_coins,
    price_coupons,
    buy_num,
    effect_json,
    sort_order
) VALUES (
    'goods-single-1001',
    1001,
    1,
    2,
    '金币礼包',
    10,
    0,
    1,
    '[{"varName":"gold","value":100,"operation":"ADD"}]',
    0
), (
    'goods-multi-1001',
    1001,
    2,
    0,
    '新手组合包',
    18,
    2,
    1,
    '[{"name":"金币礼包","id":"goods-single-1001","count":2}]',
    1
)
ON DUPLICATE KEY UPDATE
    product_type = VALUES(product_type),
    type = VALUES(type),
    name = VALUES(name),
    price_coins = VALUES(price_coins),
    price_coupons = VALUES(price_coupons),
    buy_num = VALUES(buy_num),
    effect_json = VALUES(effect_json),
    sort_order = VALUES(sort_order);
