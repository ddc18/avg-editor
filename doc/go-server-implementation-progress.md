# Go 服务实施进度记录

用于记录 Go 服务重建过程中每一步的实际完成情况、产出文件、验证结果和下一步衔接点，方便中途切换人员后继续接入。

## 当前状态

- 当前目标：在已完成 M1 本地联调的基础上，继续补齐 M2 的核心写接口。
- 当前阶段：已完成步骤 13、16；函数写链路和设置/多语言/常用组件写链路已经接通，步骤 14、15 仍待补齐。
- 下一步：
  - 进入步骤 14，补齐 UI 节点的创建、复制、写树和删除。
  - 完成步骤 14 后继续步骤 15，把 UI 表单保存、还原和入口标记补成闭环。
  - 若要继续补强步骤 12、13、16 的验收样本，可补一段包含真实对白文本的剧情，再复核 `story/words` 的字数口径，并补一次设置/多语言页面侧保存回读。

## 已完成步骤

### 2026-12-14 1. 建立 Go 服务最小骨架

- 对应实施步骤：04（部分完成）
- 结果：
  - 初始化 `server/go.mod`
  - 建立启动入口 `server/cmd/editor-api/main.go`
  - 建立配置层 `server/internal/config/config.go`
  - 建立首批 HTTP 接口骨架：
    - `GET /game/getInfo`
    - `POST /team/login`
    - `GET /font/queryList`
  - 建立存储层抽象与实现：
    - `server/internal/storage/store.go`
    - `server/internal/storage/memory/store.go`
    - `server/internal/storage/mysql/store.go`
  - 建立首个迁移脚本 `server/migrations/0001_bootstrap_m1.sql`
  - 建立接口测试：
    - `server/internal/httpapi/server_test.go`
    - `server/internal/config/config_test.go`
- 说明：
  - `game/getInfo` 与 `font/queryList` 已按前端契约返回 JSON 字符串。
  - `team/login` 已按前端契约返回对象。

### 2026-12-14 2. 补齐本地配置文件读取能力

- 对应实施步骤：01、04（本地运行准备）
- 结果：
  - Go 配置读取支持优先读取 `server/.env.local`，再回退环境变量。
  - `.gitignore` 已忽略：
    - `server/.env`
    - `server/.env.local`
  - 已提供样例文件 `server/.env.local.example`
  - 已创建本地文件 `server/.env.local`
- 当前本地约定：
  - 监听地址：`127.0.0.1:8080`
  - 数据库名：`avg_editor`

## 待执行步骤

### 紧接下一步

1. 进入步骤 14，补齐 UI 节点的创建、复制、写树和删除
2. 继续沿用当前本地联调环境：
   - Go：`127.0.0.1:8080`
   - 前端：test 模式指向本地 Go
3. 完成步骤 14 后继续步骤 15，补齐 UI 表单保存、还原和两个入口标记
4. 若需补强步骤 12、13、16：
   - 新增一段包含真实对白文本的剧情
   - 再复核 `story/words` 的字数统计口径
   - 补一次设置页和多语言页的浏览器保存回读验收

### 2026-12-14 3. 初始化数据库并验证服务可启动

- 对应实施步骤：01、04、05（最小启动路径）
- 结果：
  - 已创建数据库 `avg_editor`
  - 已执行迁移脚本 `server/migrations/0001_bootstrap_m1.sql`
  - 已确认当前表：
    - `editor_fonts`
    - `editor_games`
    - `editor_team_members`
  - 已在 `server/` 下完成：
    - `go mod tidy`
    - `go test ./...`
    - `go run ./cmd/editor-api`
  - 已验证服务监听：`127.0.0.1:8080`
  - 已验证接口：
    - `GET /font/queryList` 返回成功态，当前为空数组
    - `GET /game/getInfo?gameId=1001` 在无作品样本时返回业务码 `1006`

### 2026-12-14 4. 补充最小联调种子

- 对应实施步骤：05、07（本地联调准备）
- 结果：
  - 新增种子脚本 `server/testdata/bootstrap_seed.sql`
  - 用于提供：
    - 作品 `gameId=1001`
    - 一条字体数据
- 目的：
  - 让 `/game/getInfo` 与 `/font/queryList` 能直接进入成功态
  - 方便后续联调前端首屏

### 2026-12-14 5. 修复响应字段名并完成首批接口成功态验证

- 对应实施步骤：07（首屏接口契约）
- 问题：
  - 初次成功态验证时，接口 JSON 字段名仍为 Go 默认导出名：
    - `ID`
    - `Resolution`
    - `Name`
    - `Authority`
  - 该格式不兼容前端实际消费字段。
- 修复：
  - 为 `GameInfo`、`Font`、`TeamLogin` 增加 `json` 标签
  - 补充测试，断言小写或 camelCase 字段名
  - 修正种子脚本的字体插入逻辑，避免重复执行后产生重复字体
  - 清理一次重复字体后重新导入种子
- 当前验证结果：
  - `GET /font/queryList`
    - 返回成功态
    - 返回值字段为 `name`、`url`
  - `GET /game/getInfo?gameId=1001`
    - 返回成功态
    - 返回值字段为 `id`、`resolution`、`gameName`、`gameTraditionalName`、`gameEnglishName`、`gameLang`
  - `POST /team/login`
    - 返回成功态
    - 返回值字段为 `authority`、`team`
- 当前运行状态：
  - Go 服务已在本地 `127.0.0.1:8080` 成功启动
  - `go test ./...` 已通过

### 2026-12-14 6. 补齐 `POST /team/unlock`

- 对应实施步骤：07（首屏接口剩余项）
- 实现方式：
  - 新增路由 `POST /team/unlock`
  - 解析 `gameId`、`target`、`topic`
  - 先校验作品存在
  - 当前阶段返回成功壳子，不提前引入锁表和实时广播
- 验证结果：
  - 请求：
    - `{"gameId":"1001","target":"local-user","topic":"var"}`
  - 响应：
    - `{"success":true,"data":""}`
- 说明：
  - 这一步先满足前端离开页面和弹窗关闭时的解锁调用
  - 真正的占用状态落库与协作广播留到 M5 再接

### 2026-12-14 7. 完成步骤 08 的三棵树与详情读取

- 对应实施步骤：08
- 新增迁移：
  - `server/migrations/0002_step08_read_models.sql`
- 新增或扩展数据：
  - `editor_tree_documents`：按作品保存 `ui`、`code`、`story` 三棵树 JSON
  - `editor_node_contents`：按 `node_id` 保存 `ui`、`code`、`story` 详情
  - `server/testdata/bootstrap_seed.sql` 已补步骤 08 的最小树与详情样本
- 新增接口：
  - `GET /ui/queryList`
  - `GET /code/queryList`
  - `GET /story/queryList`
  - `GET /ui/query`
  - `GET /code/query`
  - `GET /story/query`
  - `GET /ui/batchQuery`
- 契约要点：
  - 三棵树 `queryList` 的 `data` 为 JSON 字符串
  - `ui/query` 的 `data` 为 UI 文档 JSON 字符串
  - `code/query`、`story/query` 的 `data` 为脚本原文字符串
  - `ui/batchQuery` 的 `data` 为对象，键为 UI 节点 id，值为字符串化 UI 文档
- 真实 HTTP 验证结果：
  - `GET /ui/queryList?gameId=1001` 成功返回基础 UI 四个根用途与顺序
  - `GET /code/queryList?gameId=1001` 成功返回函数根与一个叶子
  - `GET /story/queryList?gameId=1001` 成功返回剧情根与一个叶子
  - `GET /ui/query?id=ui-cover-1001` 成功返回可 `JSON.parse` 的 UI 文档
  - `GET /code/query?id=code-1001` 成功返回脚本原文
  - `GET /story/query?id=story-1001` 成功返回脚本原文
  - `GET /ui/batchQuery?gameId=1001` 成功返回按 id 索引的对象
- 本地测试建议：
  - 可以现在把前端接口暂时指向 Go 做“局部读接口联调”，用于看 Network 是否命中步骤 07、08 的接口
  - 不建议现在就做完整编辑器本地验收，因为步骤 12 依赖 09、10、11；首屏和编辑流程仍会缺少剧情写入、设置、多语言、素材与商品读取

### 2026-12-14 8. 完成步骤 09 的剧情创建、保存、字数与删除

- 对应实施步骤：09
- 新增迁移：
  - `server/migrations/0003_step09_story_write.sql`
- 存储变更：
  - `editor_node_contents` 增加 `word_count`
  - 存储层新增：
    - `CreateStoryNode`
    - `SaveTreeDocument`
    - `SaveStoryContent`
    - `ListStoryWordCounts`
    - `DeleteStoryContent`
- 新增接口：
  - `POST /story/create`
  - `POST /story/editList`
  - `POST /story/edit`
  - `GET /story/words`
  - `DELETE /story/del`
- 契约要点：
  - `story/create` 只吃 `gameId`，返回新剧情节点 ID
  - `story/editList` 吃 `{ gameId, data }`，保存整棵剧情树 JSON
  - `story/edit` 吃 `{ id, data, total }`，保存剧情原文和前端统计字数
  - `story/words` 返回当前作品下按节点 ID 索引的字数字典
  - `story/del` 只删正文，树结构仍由后续 `story/editList` 写回
- 真实 HTTP 验证结果：
  - `POST /story/create` 返回新 id：`a6c74ddc648a82e4`
  - `POST /story/edit` 保存新剧情成功
  - `GET /story/words?gameId=1001` 返回：
    - `story-1001: 13`
    - `a6c74ddc648a82e4: 14`
  - `POST /story/editList` 保存含新剧情的树成功
  - `GET /story/queryList?gameId=1001` 能读回新剧情节点
  - `GET /story/query?id=a6c74ddc648a82e4` 能读回新剧情正文
  - `DELETE /story/del?id=a6c74ddc648a82e4` 成功
  - 删除后 `GET /story/query?id=a6c74ddc648a82e4` 返回空串
- 当前判断：
  - 步骤 09 已形成最小可闭环
  - 现在离步骤 12 还差步骤 10、11；前端可以做更完整的局部联调，但仍不建议直接按“首个可用版本”标准签收

### 2026-12-14 9. 完成步骤 10 的设置、收藏、防作弊条件与多语言读取

- 对应实施步骤：10
- 新增迁移：
  - `server/migrations/0004_step10_game_documents.sql`
- 存储变更：
  - 新增 `editor_game_documents`，按作品保存作品级文档
  - 存储层新增：
    - `GetGameDocument`
    - `ListFavorItems`
- 新增接口：
  - `GET /setting/query`
  - `GET /favor/queryList`
  - `GET /cheat/query`
  - `GET /i18n/query`
- 契约要点：
  - `setting/query` 的 `data` 为 JSON 字符串
  - `favor/queryList` 的 `data` 为原生字符串数组
  - `cheat/query` 的 `data` 为 JSON 字符串
  - `i18n/query` 的 `data` 为 JSON 字符串
- 种子数据：
  - `setting`：最小设置文档，包含 `data/menuSetData/videoSetData/preferenceData/cursorData`
  - `favor`：两个常用组件名
  - `cheat`：一条默认防作弊条件
  - `i18n`：一条五语种文案
- 真实 HTTP 验证结果：
  - `GET /setting/query?gameId=1001` 成功返回可 `JSON.parse` 的设置文档
  - `GET /favor/queryList?gameId=1001` 成功返回 `["InsertPlot$as_display","InsertPlot$as_jump"]`
  - `GET /cheat/query?gameId=1001` 成功返回防作弊条件字符串
  - `GET /i18n/query?gameId=1001` 成功返回多语言文档字符串
- 当前判断：
  - 现在只剩步骤 11，做完就可以按步骤 12 切前端到 Go 做完整联调
  - 如果现在切前端做局部联调，会比步骤 09 之前更完整，但素材和商品相关入口仍会缺失

### 2026-12-14 10. 完成步骤 11 的素材与商品读取

- 对应实施步骤：11
- 新增迁移：
  - `server/migrations/0005_step11_resource_goods.sql`
- 存储变更：
  - 新增 `editor_resources`，保存素材分组与资源条目
  - 新增 `editor_commodities`，保存商品列表
  - 存储层新增：
    - `ListResourceGroups`
    - `ListResourcesByIDs`
    - `ListCommodities`
- 新增接口：
  - `GET /resource/query`
  - `GET /resource/getImageInfo`
  - `GET /commodity/queryList`
- 契约要点：
  - `resource/query` 的 `data` 为 JSON 字符串，内容是分组数组
  - `resource/getImageInfo` 的 `data` 为 JSON 字符串，内容是资源对象数组
  - `commodity/queryList` 的 `data` 为 JSON 字符串，内容是商品数组
  - 商品中的 `effect` 字段保持字符串，前端会再 `JSON.parse`
  - `resource/getImageInfo` 兼容普通资源 id 和 `spineId`
- 种子数据：
  - 资源：
    - 背景图 1 条
    - 立绘 1 条
    - 音乐 1 条
    - Spine 封面 1 条，带 `spineId`
    - 多语言图片 2 条（`zh-CN`、`en-US`）
  - 商品：
    - 单品 1 条
    - 复合商品 1 条
- 真实 HTTP 验证结果：
  - `GET /resource/query?gameId=1001&type=1` 成功返回 `default` 分组和背景图
  - `GET /resource/getImageInfo?gameId=1001&ids=res-bg-1001,spine-group-1001` 成功同时返回普通资源和 Spine 资源
  - `GET /commodity/queryList?gameId=1001&type=0` 成功返回两条商品，并保留字符串化 `effect`
- 当前判断：
  - M1 文档里的步骤 07、08、09、10、11 已全部补齐
  - 现在可以正式进入步骤 12，把前端切到 Go 做首个可用版本联调

### 2026-12-14 11. 完成步骤 12 的首个可用版本联调验收

- 对应实施步骤：12
- 联调前补的最小修复：
  - 新增 `GET /team/action`
    - 作用：补齐首屏初始化链路缺的协作占用查询
    - 当前返回空数组成功态，真实多人占用逻辑留到 M5
  - 新增 HTTP 入口 CORS 处理
    - 允许 `GET, POST, DELETE, OPTIONS`
    - 允许 `Content-Type, userid, token`
    - `OPTIONS` 直接返回 `204 No Content`
  - 调整联调模式
    - 不再使用 `pnpm dev`
    - 改为 `NEXT_PUBLIC_API_URL=http://127.0.0.1:8080 NEXT_PUBLIC_CONFIGLINK=missing-local-go.json pnpm dev:test`
    - 原因：dev 模式下 `game/getInfo` 会走前端本地构造，不会真实命中 Go
- 真实联调过程：
  - 用 test 模式打开 `http://127.0.0.1:3000/?game_id=1001`
  - 页面标题显示“本地演示作品 A”，确认 `GET /game/getInfo` 已真实命中 Go
  - 首屏请求已打通：
    - `game/getInfo`
    - `team/login`
    - `team/action`
    - `font/queryList`
    - `setting/query`
    - `ui/queryList`
    - `code/queryList`
    - `story/queryList`
    - `resource/query`
    - `commodity/queryList`
  - 在剧情树中新建 `剧情2`
  - 在代码模式写入：
    - `// step12 save check`
    - `showDialog("step12")`
  - 通过切换节点触发失焦保存
  - 服务端直接校验：
    - `GET /story/queryList?gameId=1001` 可读回 `剧情2`
    - `GET /story/query?id=fe6d4f5403c0da07` 可读回保存后的正文
  - 重启 Go 后重新打开页面
  - 再次在浏览器中选中 `剧情2` 并切到代码模式，仍能读到同一段正文
- 当前结论：
  - 步骤 12 已达到“打开作品 -> 新建剧情 -> 保存 -> 重启 Go -> 刷新后继续编辑”的验收目标
  - M1 的第一个可交付版本可以签收
- 关于 `story/words` 的说明：
  - 当前保存样本为 `showDialog("step12")` 调用脚本，不包含真实对白文本
  - 前端字数统计逻辑只统计 `sysdialog_On` 与 `RichText` 中的文案内容
  - 因此 `GET /story/words?gameId=1001` 中 `剧情2` 返回 `0`，当前更像是口径符合预期，而不是后端持久化失败
- 衔接建议：
  - 后续步骤 13 起可以直接在当前本地联调环境上继续补函数/UI 写接口
  - 若要继续补强步骤 12，可新增一段带真实对白的剧情样本，再复核字数统计链路

### 后续排期

1. 步骤 14：实现 UI 节点的创建、复制、写树和删除

### 2026-12-15 12. 完成步骤 13 的函数节点写接口

- 对应实施步骤：13
- 复用策略：
  - 直接复用步骤 09 已验证的“新建节点 -> 写树 -> 保存正文 -> 删除正文”链路
  - 树结构仍沿用 `editor_tree_documents`
  - 函数正文仍沿用 `editor_node_contents`，仅按 `content_kind=code` 区分
- 后端实现：
  - 新增接口：
    - `POST /code/create`
    - `POST /code/editList`
    - `POST /code/edit`
    - `DELETE /code/del`
  - 存储层新增：
    - `CreateCodeNode`
    - `SaveCodeContent`
    - `DeleteCodeContent`
  - `SaveTreeDocument` 继续复用于函数树保存，不新增迁移
- 契约处理：
  - `code/create` 接收 `{ gameId, name }`，当前阶段由后端生成节点 ID，名称仍以随后的树保存结果为准
  - `code/edit` 兼容前端复用的 `{ id, data, total }` 结构，其中 `total` 仅接收不落库
  - `code/del` 当前阶段仍只删除正文，不直接改树结构
- 测试与验证：
  - 新增 HTTP 测试覆盖：
    - 函数创建返回新 ID
    - 函数正文保存后可重新查询
    - 函数树保存后 `queryList` 可读回新节点
    - 删除函数正文后 `query` 返回空串
  - 已执行：
    - `go test ./...`
  - 结果：
    - `server/internal/httpapi` 测试通过
    - 当前 Go 服务端代码可继续在步骤 14 基础上扩展 UI 写链路
- 当前判断：
  - 步骤 13 已形成最小闭环
  - 函数树和函数正文的写路径已经和剧情写路径对齐，适合作为步骤 14、15 的参照实现

### 2026-12-15 13. 完成步骤 16 的设置、多语言与常用组件写接口

- 对应实施步骤：16
- 复用策略：
  - `setting`、`i18n` 继续复用 `editor_game_documents`
  - `favor` 继续复用 `DocumentKindFavor` 的 JSON 数组存储，不新增表结构
- 后端实现：
  - 新增接口：
    - `POST /setting/edit`
    - `POST /i18n/edit`
    - `POST /favor/add`
    - `DELETE /favor/del`
  - 存储层新增：
    - `SaveGameDocument`
    - `AddFavorItem`
    - `DeleteFavorItem`
- 契约处理：
  - `setting/edit`、`i18n/edit` 均接收 `{ gameId, data }`
  - `favor/add` 接收 `{ gameId, name }`
  - `favor/del` 通过 query 接收 `gameId` 和 `name`
  - `favor` 的新增与删除都按幂等处理，避免重复写入和重复删除导致异常
- 测试与验证：
  - 新增 HTTP 测试覆盖：
    - 设置保存后可重新查询
    - 多语言保存后可重新查询
    - 常用组件新增后列表可读回新项
    - 常用组件删除后列表不再包含目标项
  - 已执行：
    - `go test ./...`
  - 结果：
    - `server/internal/httpapi` 测试通过
- 当前判断：
  - 步骤 16 已形成最小闭环
  - 当前 M2 已补齐两块低风险写链路，接下来应回到步骤 14、15 完成 UI 写路径

## 接手说明

- 本地敏感配置文件：`server/.env.local`（已忽略，不入库）
- 当前数据库已完成初始化：
  - 已创建 `avg_editor`
  - 已执行首个迁移
  - 已导入最小联调种子
- 若后续由他人继续：
  - 先读本文件
  - 再读 `doc/go-server-implementation-steps.md`
  - 然后从“紧接下一步”继续执行
