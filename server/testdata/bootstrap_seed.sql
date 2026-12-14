-- bootstrap_seed.sql
-- 用于本地首屏联调的最小种子数据。
-- 目标：
-- 1. /game/getInfo 返回成功态
-- 2. /font/queryList 返回至少一条字体
-- 3. /team/login 在未命中成员时返回默认单人态

DELETE FROM editor_fonts
WHERE name = 'SourceHanSansCN-Regular.ttf';

INSERT INTO editor_games (
    external_id,
    resolution,
    game_name,
    game_traditional_name,
    game_english_name,
    game_lang
) VALUES (
    1001,
    'horizontal',
    '本地演示作品 A',
    '本地演示作品 A',
    'Local Demo A',
    'zh-CN'
)
ON DUPLICATE KEY UPDATE
    resolution = VALUES(resolution),
    game_name = VALUES(game_name),
    game_traditional_name = VALUES(game_traditional_name),
    game_english_name = VALUES(game_english_name),
    game_lang = VALUES(game_lang);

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
