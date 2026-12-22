# Go 服务实施进度记录

用于记录 Go 服务重建过程中每一步的实际完成情况、产出文件、验证结果和下一步衔接点，方便中途切换人员后继续接入。

## 当前状态

- 当前目标：在已完成 M3 素材链路和 M4 全量玩法数据链路基础上，推进 M6（版本/模板/发布）与 M7（迁移/回滚/切换）；**步骤 30 共享/实时协调整体后置到最后处理**。
- 当前阶段：已完成步骤 13–29、步骤 30a、步骤 31、步骤 32 与步骤 33；函数写链路、UI 写链路、设置/多语言/常用组件写链路、剧情查找替换、普通文件签名直传、素材目录/多语言建组/改名/移动/删除、Spine 组装与回读、变量/数组/商品/防作弊条件查询写入链路，成员管理、编辑占用与解锁规则，`/ws` 实时通道与 `action` 广播，版本备份/改名/删除/查询/恢复链路，以及模板导出链路均已接通。步骤 34 的编辑器侧发布契约（`/game/publish`、`/game/queryStatus`）与步骤 35 的编辑器侧清档契约（`/player/resetAll`）也已落地，但真实 Cocos 产物、运行端删档与创作者端联调尚未完成，因此步骤 34–35 仍保持进行中。
- 步骤 30（共享/实时协作）处置：**置后到最后统一处理**。已落地的 30a（`/ws` 通道 + 最小 STOMP + `action` 广播）代码与测试保留，其余 30b（版本/冲突检测）、双浏览器真机验收、其余主题广播（`story`/`code`/`ui`/`resource`/`i18n`/`load_version`）均随步骤 30 一并后置，待 M6/M7 完成后再回头收尾。
- 下一步（按依赖顺序推进 M6 → M7）：
  - **步骤 34–35 联调验收**：真实 Cocos 预览 / 测试发布 / 清档后重开 / 创作者端交接
  - **步骤 36–39**：全量对账、迁移演练、回滚演练、切换上线
- 遗留待办（步骤 30 收尾时统一接入）：`load_version` 广播（恢复接口已留 TODO）、`story`/`code`/`ui`/`resource`/`i18n` 主题广播、30b 版本/冲突检测与双浏览器真机验收。另有步骤 33 的跨端模板消费联调待补（当前仅完成编辑器侧导出契约）。
- 文档一致性：步骤 01–12 与 18–21 已按本文件登记的结果补勾选，并核对一致。其中步骤 02、03 走的是各自「旧端暂不可用」的降级路径（本地种子 + 前端源码固定契约），已在 `go-server-implementation-steps.md` 对应步骤的**进展**中标注，旧端比对项待有可用环境时补录。

### 2026-12-21 34. 推进步骤 34 的编辑器侧预览 / 测试发布契约

- 对应实施步骤：34（依赖 13、15、16、21、25、26、27；后续 35）
- 当前结论：
  - **已完成**：编辑器侧契约与持久化状态。`POST /game/publish`、`GET /game/queryStatus` 已接通，前端弹窗和指定剧情预览所需的字段形状已对齐
  - **暂缺证据**：仓库内没有旧样包、真实 Cocos 产物生成链路和运行端读取位置说明，因此本步不能宣称“Cocos 已验通”
- 契约判断（按前端源码核对）：
  - `POST /game/publish`
    - `type=0`：剧情右键预览时会带 `enterId`，前端只关心成功壳子，随后直接打开 Cocos URL
    - `type=1`：测试发布成功后，前端会把 `res.data` 当 JSON 文本再 `JSON.parse`，消费 `invitation` 与 `expiration`
  - `GET /game/queryStatus?game_id=&type=1`
    - 前端会把 `res.data` 当 JSON 文本再 `JSON.parse`
    - 未发布时必须返回 `{"status":0}`；前端对 `status !== 0` 做严格比较来显示已有邀请码
- 数据库迁移：
  - 新增 `server/migrations/0013_step34_publish_statuses.sql`：`editor_game_publish_statuses`（`game_external_id`、`publish_type`、`status`、`enter_id`、`invitation`、`expiration_at`、`created_at`/`updated_at`），唯一键 `(game_external_id, publish_type)`
- 代码产出：
  - `server/internal/storage/publish.go`：新增 `PublishTypePreview=0`、`PublishTypeTest=1`、`PublishStatus{status, enterId, invitation, expiration}`、`MarshalPublishStatus`、`NewPublishInvitation`、`NewPublishExpirationTime`
  - `server/internal/storage/store.go`：`BootstrapStore` 新增 `PublishGame`、`GetPublishStatus`
  - `server/internal/storage/memory/store.go`：新增 `publishes` 内存索引
  - `server/internal/storage/memory/publish.go`：实现预览 / 测试发布状态写入与查询；`type=0` 可记录指定剧情入口；`type=1` 生成邀请码并返回秒级 UTC 过期时间
  - `server/internal/storage/mysql/publish.go`：实现 MySQL 状态写入与查询；`type=1` 的过期时间按秒级 UTC 统一格式化，避免“发布响应”和“状态查询”出现时间字符串漂移
  - `server/internal/httpapi/publish_handlers.go`：新增 `handleGamePublish`、`handleGameQueryStatus`
  - `server/internal/httpapi/server.go`：注册路由 `POST /game/publish`、`GET /game/queryStatus`
- 测试补充：
  - `server/internal/storage/memory/publish_test.go`：验证 `type=0` 记录 `enterId`、`type=1` 生成邀请码并可被查询读回
  - `server/internal/httpapi/publish_test.go`：验证未发布前 `status=0`、测试发布后返回邀请码且 `queryStatus` 可读回、指定剧情预览提交成功
- 验证结果：
  - `gofmt`、`go build ./...`、`go test ./...` 通过；发布相关回归 `go test ./internal/httpapi ./internal/storage/memory` 通过
  - 本地 MySQL 冒烟：
    - `GET /game/queryStatus?game_id=1001&type=1` 初始返回 `{"status":0}`
    - `POST /game/publish` with `type=1` 成功返回邀请码与有效期，重查 `queryStatus` 可读回相同的 `invitation` 与 `expiration`
    - `POST /game/publish` with `type=0, enterId=story-1001` 成功，库内 `editor_game_publish_statuses` 记录到 `publish_type=0, enter_id=story-1001`
    - 冒烟数据已清理
- 本次未覆盖、留待后续：
  - 真实 Cocos 产物生成与加载、默认入口 / 指定 `enterId` 的实际可玩验证
  - 运行端对测试邀请码的消费、过期行为、失败时回退到旧有效产物
  - 大作品发布耗时、超时重试、两次发布逆序完成的最终生效版本校验

### 2026-12-22 35. 推进步骤 35 的编辑器侧清档契约

- 对应实施步骤：35（依赖 34；后续 36）
- 当前结论：
  - **已完成**：编辑器侧契约。`POST /player/resetAll` 已接通，请求成功后前端可继续发 `type=0` 预览；服务端会记录作品、用户和请求时间，便于后续与运行端清档日志对齐
  - **暂缺证据**：仓库内没有真实玩家存档系统，也没有创作者端联调环境，因此本步不能宣称“运行端已清档”或“创作者端已完成交接”
- 契约判断（按前端源码核对）：
  - `POST /player/resetAll` 的请求体为 `{gameId}`
  - 前端只依赖成功响应；成功后会立刻再发一次 `POST /game/publish` with `type=0`
  - “正式发布交接”不走新增后端接口，而是前端直接跳转 `.../game-management/online-game/detail?id={gameId}&saveType=release`
- 数据库迁移：
  - 新增 `server/migrations/0014_step35_player_resets.sql`：`editor_player_reset_requests`（`game_external_id`、`requested_by_user_id`、`requested_at`），用于记录清档请求
- 代码产出：
  - `server/internal/storage/reset.go`：新增清档请求字段长度常量
  - `server/internal/storage/store.go`：`BootstrapStore` 新增 `ResetAllPlayers(ctx, gameID, userID) error`
  - `server/internal/storage/memory/store.go`：新增 `resets` 内存索引
  - `server/internal/storage/memory/reset.go`：实现内存版清档请求记录
  - `server/internal/storage/mysql/reset.go`：实现 MySQL 版清档请求落库
  - `server/internal/httpapi/reset_handlers.go`：新增 `handlePlayerResetAll`
  - `server/internal/httpapi/server.go`：注册路由 `POST /player/resetAll`
- 测试补充：
  - `server/internal/storage/memory/reset_test.go`：验证清档请求会在内存仓储留下记录
  - `server/internal/httpapi/reset_test.go`：验证接口成功返回、缺少 `gameId` 时返回 400
- 验证结果：
  - `gofmt`、`go build ./...`、`go test ./...` 通过
  - 本地 MySQL 冒烟：
    - `POST /player/resetAll` with `gameId=1001`、header `userid=user-editor` 成功返回
    - `editor_player_reset_requests` 可查到一条 `requested_by_user_id=user-editor` 的记录
    - 紧接着 `POST /game/publish` with `type=0` 成功，说明“先清档，再预览”的编辑器链路可走通
    - 冒烟数据已清理
- 本次未覆盖、留待后续：
  - resetAll 在运行端的真实作用范围：按玩家 / 按作品 / 按环境的实际删档边界
  - 约定范围外的对照存档不受影响
  - 清档后预览在运行端确实可玩
  - 创作者端收到 `saveType=release` 后的实际行为与作品落点

### 2026-12-21 33. 完成步骤 33 的作品存模板

- 对应实施步骤：33（依赖 31；后续 36）
- 范围：`POST /template/create`
- 契约判断：
  - **已完成**：编辑器侧导出契约。前端请求体为 `{gameId, name}`，成功后只消费返回的模板 ID 并在弹窗中展示
  - **暂缺证据**：仓库内没有“现有模板消费端”的可运行样本，也没有旧模板 ID 格式的直接证据，因此本步不把“跨端可消费”写成已验证结论
- 方案落地：
  - 复用步骤 31 的快照覆盖范围，把当前作品内容导出为单份 JSON 快照，避免“版本备份”和“模板导出”内容域不一致
  - 新增表 `editor_templates` 持久化模板 ID、来源作品 ID、名称与快照；当前资源引用方式保持与快照一致，不额外改写资源 URL 或资源 ID
  - 模板 ID 先采用稳定的数字字符串（`UnixNano`），满足编辑器“展示模板 ID”的现有契约，并避免在缺少旧样本时引入带前缀等额外假设
- 数据库迁移：
  - 新增 `server/migrations/0012_step33_templates.sql`：`editor_templates`（`id`、`template_id`、`source_game_external_id`、`name`、`snapshot LONGTEXT`、`created_at`/`updated_at`），唯一键 `template_id`，索引 `(source_game_external_id, created_at)`
- 代码产出：
  - `server/internal/storage/template.go`：新增 `TemplateIDMaxLength` 与 `NewTemplateID()`
  - `server/internal/storage/store.go`：`BootstrapStore` 新增 `CreateTemplate(ctx, gameID, name) (string, error)`
  - `server/internal/storage/memory/store.go`：新增 `templates` 内存索引
  - `server/internal/storage/memory/template.go`：实现 `CreateTemplate`，复用 `buildSnapshot` 导出模板快照
  - `server/internal/storage/mysql/template.go`：实现 `CreateTemplate`，事务内复用 `buildSnapshotTx` 导出并写入 `editor_templates`
  - `server/internal/httpapi/template_handlers.go`：新增 `templateCreateRequest` 与 `handleTemplateCreate`
  - `server/internal/httpapi/server.go`：注册路由 `POST /template/create`
- 测试补充：
  - `server/internal/storage/memory/template_test.go`：验证创建模板后返回非空模板 ID，且快照覆盖树、正文、作品级文档、素材与商品
  - `server/internal/httpapi/template_test.go`：验证接口成功返回模板 ID、缺少 `name` 时返回 400
- 验证结果：
  - `gofmt`、`go build ./...`、`go test ./...` 通过；`go test -race -run Template ./internal/httpapi/... ./internal/storage/...` 通过
  - 本地 MySQL 冒烟：执行 `0012_step33_templates.sql` 后，`POST /template/create` 成功返回模板 ID；`editor_templates` 可查到同一条 `source_game_external_id=1001`、`name=冒烟模板-33` 的记录，且快照中的 `treeDocuments/nodeContents/gameDocuments/resources/commodities` 分段数量均大于 0；冒烟数据已保留在库中作为最近一次样本
- 本次未覆盖、留待后续：
  - 现有模板消费端联调：用返回的模板 ID 打开或创建作品，并验证资源引用可解析
  - 旧模板 ID 格式与资源引用方式的取证，待拿到旧样本后补录

### 2026-12-18 32. 完成步骤 32 的原子恢复版本

- 对应实施步骤：32（依赖 30、31；后续 36）
- 范围：`POST /version/recover`。**按方案 A**：本步只实现恢复主体（快照完整性校验、单事务切换、提交后返回成功），`load_version` 广播**暂不发送**
- 恢复语义（本次实现）：
  - 校验快照完整性 → 校验失败整体放弃、不留任何副作用
  - 恢复前自动把当前状态存为 `type=2` 历史版本，名称固定 `恢复前存档`（新增常量 `storage.VersionHistoryRecoverName`），**补齐步骤 31 遗留的「`type=2` 历史版本无写入入口」问题**
  - 在单一事务内整体覆盖快照的 11 类内容（先 DELETE 后 INSERT）
  - 提交成功后返回；`load_version` 广播在存储层与 handler 两处留 TODO 指向步骤 30
- 新增业务码：`messageVersionNotFound = 2006`（版本不存在）、`messageSnapshotInvalid = 2007`（快照残缺）。**前端 `zh-CN.js` 尚未补 2006/2007 文案**（待确认）
- 数据库：无需新增迁移，复用 0011 的 `editor_versions` 表
- 代码产出：
  - `server/internal/storage/store.go`：新增 `ErrVersionNotFound`、`ErrSnapshotInvalid` 错误；`BootstrapStore` 新增 `RecoverVersion(ctx, gameID, version) error`
  - `server/internal/storage/version.go`：新增 `VersionHistoryRecoverName` 常量、`DecodeSnapshot`（解析 + 完整性校验）、`ValidateSnapshot`（逐段校验最小内容，供 memory/mysql 共用）
  - `server/internal/storage/memory/version.go`：`RecoverVersion` + 辅助函数 `findVersion`/`archiveCurrentState`/`applySnapshot`/`dropGameResourceIndex`/`rebuildResources`/`buildVariableGroups`/`buildArrayGroups`/`buildCommodities`。恢复后节点正文 `gameId` 强制写为当前作品；变量/数组项若分组不在快照中则跳过，避免悬空写入
  - `server/internal/storage/mysql/version.go`：`RecoverVersion` + `archiveCurrentStateTx` + `restoreSnapshotTx`，全部在同一个 `BeginTx` 事务内完成；`editor_commodities.type` 等保留字用反引号
  - `server/internal/httpapi/version_handlers.go`：`versionRecoverRequest{gameId, version}` + `handleVersionRecover`
  - `server/internal/httpapi/server.go`：新增业务码 2006/2007、注册路由 `POST /version/recover`、`mapStoreError` 增加 `ErrVersionNotFound`/`ErrSnapshotInvalid` 分支
- 测试补充：
  - `server/internal/storage/memory/version_test.go`：`TestRecoverVersionRestoresSnapshotAndArchivesCurrentState`（备份 T1→制造 T2→恢复→校验树/正文/变量/商品回到 T1，且恰有 1 条 `type=2` 名为 `恢复前存档`）、`TestRecoverVersionRejectsInvalidSnapshot`（残缺/非 JSON 均返回 `ErrSnapshotInvalid` 且无副作用与存档）、`TestRecoverVersionRejectsUnknownVersion`
  - `server/internal/httpapi/version_test.go`：`TestVersionRecoverRestoresSnapshot`（backup→commodity/create→recover→商品数回滚、queryList 2 条含 1 条历史 `恢复前存档`）、`TestVersionRecoverRejectsUnknownVersion`（返回 2006）
- 验证结果：
  - `gofmt`、`go build ./...`、`go vet ./...` 通过；`go test ./...` 与 `go test -race -run Version ./...` 全部通过
  - 本地 MySQL 冒烟：以作品 `1001` 执行 `backup(T1) -> commodity/create(T2) -> recover(T1)` 闭环，商品数从 `2 -> 3 -> 2`；`/version/queryList` 与 `editor_versions` 均显示 `1 条 type=1 手工备份 + 1 条 type=2 恢复前存档`；随后已删除两条版本记录，基线恢复为 `editor_versions=0`、`editor_commodities=2`
- 本次未覆盖、留待后续：
  - `load_version` 广播（留 TODO，待步骤 30）
  - 步骤 32 验收项的协作者项（另一浏览器 5 秒自动刷新、旧请求/重试的冲突识别）依赖步骤 30b，一并延后
  - 前端 `zh-CN.js` 的 2006/2007 文案未补

### 2026-12-18 31. 完成步骤 31 的版本备份、改名、删除与查询

- 对应实施步骤：31（依赖 13、15、16、21、23、25、26、27；后续 32、33）
- 范围：`GET /version/queryList`、`POST /version/backup`、`POST /version/rename`、`DELETE /version/delete`。**恢复（`POST /version/recover`）与 `load_version` 广播属步骤 32，本步未实现**
- 快照方案（三项决策已确认）：
  - 持久化模型 = 元数据表 `editor_versions` + 单份 JSON 快照（`snapshot` 存整个作品内容）
  - `type=2` 历史版本在每次「恢复」前自动存当前状态（写入由步骤 32 触发）
  - 快照**不含**作品基础信息（`editor_games`）、团队成员与编辑占用，恢复时不改动它们
- 数据库迁移：
  - 新增 `server/migrations/0011_step31_versions.sql`：`editor_versions`（`id`、`game_external_id`、`` `version` ``、`name`、`version_type`、`snapshot LONGTEXT`、`created_at`/`updated_at`），唯一键 `(game_external_id, version)`，索引 `(game_external_id, version_type, created_at)`
  - 已应用到本地 MySQL（`avg_editor`），重复执行幂等；迁移前库内无版本表与存量样本
- 新增文件：
  - `server/internal/storage/version.go`：`VersionTypeBackup=1`、`VersionTypeHistory=2`、`VersionBackupLimit=10`、`VersionTimeLayout`、`VersionInfo` 与 `GameSnapshot` 及 11 个分段结构体（对应 11 张业务表）
  - `server/internal/storage/memory/version.go`：`ListVersions`（按时间倒序）、`CreateVersion`（含上限校验）、`RenameVersion`（仅 type=1）、`DeleteVersion`（`versionType>0` 时校验类型）、`buildSnapshot`（按固定类型顺序导出 11 类数据）
  - `server/internal/storage/mysql/version.go`：`ListVersions`（`ORDER BY created_at DESC, id DESC`）、`CreateVersion`（事务内 `COUNT(*)` 校验上限 → `buildSnapshotTx` 的 11 个查询 → `json.Marshal` → INSERT → 提交）、`RenameVersion`/`DeleteVersion`（SQL 追加 `version_type = 1` / `version_type = ?`）
  - `server/internal/httpapi/version_handlers.go`：4 个 handler
- 接口契约（对齐前端源码）：
  - `GET /version/queryList?gameId=` 返回全部版本，前端按 `type` 自行拆分手工备份/历史两个 tab
  - `POST /version/backup` body `{gameId, name}`，返回新版本号字符串
  - `POST /version/rename` body `{gameId, name, version}`
  - `DELETE /version/delete?gameId=&version=&type=`（删除走 query，`type` 可空表示不限制类型）
- 上线接线：
  - `server.go` 注册 4 条路由，新增业务码 `messageVersionLimit = 2005`（前端文案未占用）；`mapStoreError` 增加 `ErrVersionLimitReached` 分支
  - `storage/store.go` 新增 `ErrVersionLimitReached` 与 4 个接口方法；`memory/store.go` 新增 `versions` 字段
- 测试补充：
  - `server/internal/storage/memory/version_test.go`：快照覆盖树/正文/文档/变量/数组/素材/Spine/商品，并隐含验证不含作品基础信息；上限校验（第 11 条报错，历史版本不受限）
  - `server/internal/httpapi/version_test.go`：backup→queryList→rename→delete 生命周期、10 条上限返回 2005、缺 `gameId` 返回 400
- 验证结果：
  - `gofmt -l internal/` 对新增文件无输出；`go vet ./...`、`go build ./...` 通过；`go test ./...` 与 `go test -race ./...` 全部通过
  - 真实库冒烟（本地 `avg_editor` + 真实服务 18099）：backup→queryList→rename→delete 全链路成功；快照 11 段均有数据；第 11 条手工备份返回 `message:2005` 且库内计数保持 10；冒烟数据已清理
  - **未做**：步骤 31 验收项「并发备份不产生半份可见快照」由单事务保证，未做并发压测；`type=2` 历史版本的写入入口需步骤 32 恢复流程触发
- 本次未覆盖、留待后续：
  - `POST /version/recover`（原子恢复：快照校验、单事务/指针切换）与 `load_version` 广播属步骤 32
  - `type=2`「历史版本」当前无产生入口，待步骤 32 恢复前自动存档接入后才会出现

### 2026-12-17 30a. 完成步骤 30a 的 /ws 通道、最小 STOMP 与 action 广播

- 对应实施步骤：30（拆分后的 30a；30b 见 30 前置说明节）
- 范围：SockJS 传输 + 最小 STOMP 帧处理 + `action` 主题广播。`story`/`code`/`ui`/`resource`/`i18n` 广播与 30b 版本检测**不在本次范围**
- 新增依赖：`github.com/igm/sockjs-go/v3 v3.0.3`、`github.com/gorilla/websocket v1.4.2`（`go mod tidy` 后由 indirect 转为直接依赖）
- 新增包 `server/internal/realtime`（只依赖标准库，便于单测）：
  - `hub.go`：`Hub` 进程内连接注册表 + `Client` 订阅表（目的地 → 订阅 ID）；`Publish(destination, payload, allowed)` 按目的地与身份白名单分发；`PublishMessage(gameID, actor, topic, subTopic, data, allowed)` 封装前端外壳 `Envelope{userId, topic, subTopic, data}`；`Destination(gameID)` = `/topic/edits/{gameID}`
  - `stomp.go`：`DecodeFrame` 解析帧头与消息体，心跳（孤立换行）与空帧返回 `ok=false`；`ConnectedFrame` 固定回 `version:1.2` + `heart-beat:0,0`；`MessageFrame` 携带 `destination`/`message-id`/`subscription`/`content-type`/`content-length`
- HTTP 层新增 `server/internal/httpapi/ws.go`：
  - `mountWebSocket` 在 `Handler()` 内把 `/ws` 与 `/ws/` 挂到 `sockjs.NewHandler("/ws", opts, ...)`（`Websocket=true`、`RawWebsocket=false`）
  - `serveStompSession` 从连接 URL 的 `userId` query 取身份（前端不设置 `connectHeaders`），注册会话后按帧分派 `CONNECT`/`STOMP`、`SUBSCRIBE`、`UNSUBSCRIBE`、`DISCONNECT`；`DISCONNECT` 或 `Recv` 出错即结束会话并注销
  - `publishTeamAction` 读取 `ListTeamLocks` 后按 `action` 主题广播；`teamAudience` 用 `ListTeamMembers`（含所有者）作为投递白名单，读取失败时退化为不过滤并记日志
- 广播挂钩点（本次全部落在已有的占用链路上）：
  - 自动加锁：`var/queryList`、`array/queryList`、`commodity/queryList` 加锁成功后广播
  - `POST /team/unlock`：释放占用后广播
  - `POST /team/quit`：退出后广播（存储层已释放占用）
  - `POST /team/edit` 且 `authority = -1`：先补 `UnlockTeamTopic` 释放被移除成员的遗留占用再广播。**此前存储层只删成员、不释放占用**，此处补齐步骤 30 验收项「移除后原占用按规则释放」
- 测试补充：
  - `server/internal/realtime/hub_test.go`：按目的地路由、`allowed` 白名单过滤、按订阅 ID 退订、消息外壳字段（含 `subTopic` 为字符串 `"0"`）
  - `server/internal/realtime/stomp_test.go`：`CONNECT` 解析、心跳忽略、消息体解析、握手帧不要求心跳、`MESSAGE` 路由与长度帧头
  - `server/internal/httpapi/ws_test.go`：`/ws/info` 通告 websocket；用 `httptest.NewServer` 走真实 xhr 传输完成 `开帧 o → CONNECT → CONNECTED → SUBSCRIBE`，再由 `user-viewer` 触发自动加锁，断言连接收到 `action` 广播与持有人
- 验证结果：
  - `gofmt -l` 对新增文件无输出；`go vet ./...` 通过；`go build ./...` 通过；`go test -race ./...` 全部通过
  - **未做**：双浏览器真机验收（需真实 MySQL + 浏览器）
- 本次未覆盖、留待后续：
  - `story`/`code`/`ui`/`resource`/`i18n` 与 `load_version` 的广播尚未接线
  - 30b 版本号/冲突检测（读接口返回 version、写接口校验基线版本）未动
  - 投递白名单只按「是否为作品成员」判定，未细分 authority；降权（仍保留成员身份）不触发重广播
  - 连接断开未在服务端主动释放占用，现约定仍以 `beforeunload` 调 `/team/unlock` 为主（SockJS 轮询有 5s `DisconnectDelay`，服务端自动释放会误伤短暂断网，故未实现）

### 2026-12-17 30. 步骤 30 前置说明与实施建议（尚未实施）

- 对应实施步骤：30
- 状态：**仅完成前置调研与依赖确认，本节不包含实现代码**

#### 已确定的前端契约（来自本仓库源码）

| 项 | 值 | 出处 |
| --- | --- | --- |
| 连接入口 | `new SockJS(\`${baseUrl}/ws?userId=${u_id}&token=${TOKEN}\`)` | `src/common/stompService.ts:39` |
| 身份来源 | 只在 URL query；前端未设置 `connectHeaders`，STOMP 帧内无身份信息 | `src/common/stompService.ts:40-53` |
| 订阅通道 | 只有一条：`/topic/edits/{gameId}` | `src/common/variable.ts:12`、`src/common/stompService.ts:72` |
| 消息外壳 | `{ userId, topic, subTopic, data }`，`data` 为字符串 | `src/app/components/editorContent/left/TabsTree.tsx:268-313` |
| 重连 | `reconnectDelay: 1000`，`onConnect` 重放待订阅队列 | `src/common/stompService.ts:42-46` |

topic 消费规则：

| topic | 触发判定 | data 用法 |
| --- | --- | --- |
| `action` | 只看 topic | `JSON.parse` 成数组，按 `item.userId !== 自己` 逐项过滤 |
| `load_version` | 只看 topic | 不读 data，弹确认框并硬编码 5 秒后 `location.reload()` |
| `story` / `code` / `ui` | 需 `data.userId !== 自己`，且 `subTopic === '0'`（字符串） | `JSON.parse` 后整棵树覆盖 |
| `resource` | 需 `data.userId !== 自己`，且 `flag === Number(subTopic)` | 原样透传给 `setListFn` |
| `i18n` | 需 `data.userId !== 自己`，且 `data !== ''` | `JSON.parse` 后整表覆盖 |

由此得出的硬性实现要求：

1. `action` 的数组元素必须带 `userId` 字段。前端两处（`TabsTree.tsx:279`、`src/app/page.tsx:65`）都按 `item.userId` 过滤，而类型声明 `src/lib/features/action/actionSlice.ts:3-9` 写的是 `urserId`（拼写错误，类型与运行时不一致）。服务端 `TeamLock` 的 `json:"userId"` 恰好正确，需用测试固定住。
2. `story`/`code`/`ui` 的 `subTopic` 必须发字符串 `"0"`，发数字会走不进分支。
3. 不能依赖客户端 DISCONNECT 做清理：`stompService.unsubscribe` 只删本地记录、不发 STOMP 帧，`beforeunload` 只调 `unlockTeamApi()`。因此「浏览器失联后如何释放」只能由服务端靠连接 EOF/写失败判定。

#### 依赖方案（已确认并落地）

采用 `github.com/igm/sockjs-go/v3/sockjs` 承载 SockJS 传输层 + 手写最小 STOMP 帧处理。

- 已执行 `go get github.com/igm/sockjs-go/v3/sockjs`，新增 `github.com/igm/sockjs-go/v3 v3.0.3` 与 `github.com/gorilla/websocket v1.4.2`；本机需 `GOPROXY=https://goproxy.cn,direct` 才能拉取。
- `sockjs.NewHandler(prefix, opts, handler)` 内层仍是 `http.ResponseWriter + *http.Request`，body 为 SockJS 数据帧原文，因此工作量集中在 STOMP 帧解析而非传输层。
- STOMP 建议直接回 `version:1.2` + `heart-beat:0,0`，协商为双方都不要求心跳，避开半开连接判定。

#### 待确认（无法从本仓库证实，属推测）

- 广播点清单由「主题 + 消费端」反推：`story` ← `/story/*` 与 `/edit/replaceAll`；`code` ← `/code/*`；`ui` ← `/ui/*`；`resource` ← `/resource/*` 与 `/file/upload2`；`i18n` ← `/i18n/edit`；`action` ← 3 个 `/queryList`、`/team/unlock`、`/team/edit`(-1)、`/team/quit`。
- `resource` 的 `subTopic` 取值集合（已知等于素材页签 value，从 2 起）。
- 旧端 STOMP 版本与心跳。
- **风险**：实施步骤 30 要求以旧端实测为准（录制打开前后的 action 列表与请求顺序），当前没有可用旧端环境；若继续实施，等于以推测落地，验收记录中需标注「未与旧端比对」。

#### 实施范围建议

- 建议拆成 **30a（WS 通道 + 广播 + 双浏览器占用验收）** 与 **30b（版本/冲突检测）**。
- 30b 需要给读接口返回 version、写接口校验基线版本，涉及 3 个树读接口、文案读接口及其全部写接口，且会影响步骤 31 的快照设计，**在版本号协议确认前不动**。
- 30a 建议从 `action` 主题单点打通（步骤 29 的占用已落地，闭环最短），再补 `story`/`code`/`ui`/`resource`/`i18n`。

### 2026-12-17 28. 完成步骤 28 的成员列表、搜索、添加、改权与退出

- 对应实施步骤：28
- 存储层变更：
  - `server/internal/storage/store.go` 新增团队模型与权限常量：
    - `AuthorityOwner/AuthorityManage/AuthorityEdit/AuthorityView`（0/1/2/3，数字越小权限越高）
    - `TeamMember`（`userId/name/avatar/authority`）
    - `GameInfo.OwnerUserID`（`json:"-"`，仅团队逻辑内部使用）
    - 接口方法 `ListTeamMembers`、`SearchTeamUsers`、`AddTeamMembers`、`UpdateTeamMember`、`QuitTeam`
  - `server/internal/storage/mysql/store.go` 补齐 MySQL 实现：
    - 所有者取自 `editor_games.owner_user_id`，成员列表动态补 `authority=0` 的首行
    - 搜索按 `editor_users` 的 `user_id`/`name` 模糊匹配，`LIMIT 50`
    - 添加用 `INSERT ... ON DUPLICATE KEY UPDATE authority` 幂等处理重复添加
    - `authority=-1` 表示移除；退出会联动释放本人占用
  - `server/internal/storage/memory/store.go` 补齐与 MySQL 语义一致的内存实现
- 新增迁移：
  - `server/migrations/0010_step28_team.sql`
    - 新表 `editor_users`（用户目录）
    - 新表 `editor_locks`（编辑占用，唯一键 `game_external_id + topic`）
    - `editor_games` 新增列 `owner_user_id`（用 `information_schema` 守卫式 `ALTER`）
- HTTP 接口变更：
  - 新增 `server/internal/httpapi/team_handlers.go` 与路由：
    - `GET /team/info`（返回成员原生数组，所有者固定首位）
    - `GET /team/search`（消费 `user` query）
    - `POST /team/add`（消费 `userIds` JSON 字符串 `[{userId, authority}]`）
    - `POST /team/edit`（消费 `userId`/`authority`，`-1` 表示移除）
    - `POST /team/quit`（身份取自 `userid` header，所有者不可退出）
  - 改造 `handlers.go` 中既有的 `handleTeamLogin`/`handleTeamUnlock` 占位实现接入真实存储
- 契约实现要点：
  - 成员与搜索结果都直接返回原生数组，前端 `res.data.map(...)` 直接消费
  - 所有者不写入成员表，由作品所有者列动态补首行，避免出现多条 owner
- 测试补充：
  - `server/internal/httpapi/server_test.go` 新增用例：
    - `TestTeamInfoListsOwnerAndMembers`（所有者优先 + 目录昵称）
    - `TestTeamSearchMatchesKeyword`
    - `TestTeamAddEditAndQuit`（添加、降权、移除、退出，以及所有者退出被拒）

### 2026-12-17 29. 完成步骤 29 的占用与解锁规则

- 对应实施步骤：29
- 存储层变更：
  - `server/internal/storage/store.go` 新增占用模型与主题常量：
    - `TeamTopicVariable/TeamTopicArray/TeamTopicCommodity`（`var`/`array`/`commodity`）
    - `TeamLock`（`id/userId/nickName/userAvatar/topic`，字段名对齐前端 `actionSlice`）
    - 接口方法 `LockTeamTopic`、`UnlockTeamTopic`、`ListTeamLocks`
  - `server/internal/storage/mysql/store.go`：
    - `LockTeamTopic` 用 `INSERT ... ON DUPLICATE KEY UPDATE id = id` 实现“同一主题保留先到者”
    - `UnlockTeamTopic` 在 `topic` 为空时释放该用户在作品下的全部占用
    - `ListTeamLocks` 关联 `editor_users` 带出昵称与头像
  - `server/internal/storage/memory/store.go` 补齐与 MySQL 一致的内存实现
- 占用时机（已确认方案）：
  - 前端没有独立的“加锁”请求，只有 `team/action`（读）与 `team/unlock`（释放）。
  - 采用“读取数据主题时自动加锁”：在 `var/queryList`、`array/queryList`、`commodity/queryList` 内调用 `LockTeamTopic`，与前端关闭弹窗时 `unlockTeamApi('var'/'array'/'commodity')` 的时机完全对称，前端无需改动。
- HTTP 接口变更：
  - `GET /team/action` 由占位空数组改为 `ListTeamLocks` 的真实占用列表
  - `POST /team/unlock` 由只校验作品存在改为调用 `UnlockTeamTopic`
- 测试补充：
  - `TestTeamTopicLockKeepsFirstHolderAndUnlockReleases`：先到者持有、后到者不夺取、持有者释放后后者才取得
- 验证结果：
  - `go build ./...` 通过；`go test ./...` 通过
  - 迁移 `0010_step28_team.sql` 已应用到本地 MySQL，重复执行幂等
  - 用真实 MySQL 启动服务，实测 `/team/info`、`/team/search`、`/team/add`、`/team/edit`、`/team/quit`、`/var/queryList` 自动加锁与 `/team/unlock` 释放的完整闭环结果符合预期


### 2026-12-17 26. 完成步骤 26 的单品、礼包及其引用规则

- 对应实施步骤：26
- 存储层变更：
  - `server/internal/storage/store.go` 新增商品写接口与业务错误：
    - `CreateCommodity`
    - `UpdateCommodity`
    - `DeleteCommodity`
    - `ErrCommodityReferenced`
  - `server/internal/storage/memory/store.go` 补齐商品创建、编辑、删除逻辑：
    - 新增商品会分配新 ID
    - 编辑只覆盖当前前端允许修改的字段
    - 删除单品前会检查是否仍被礼包 `effect` 引用
  - `server/internal/storage/mysql/store.go` 补齐 MySQL 商品写链路：
    - 创建商品按 `productType` 追加 `sort_order`
    - 编辑商品保留礼包不开放修改的购买属性
    - 删除单品前遍历同作品礼包 `effect_json`，命中时返回业务错误
- HTTP 接口变更：
  - 新增路由与 handler：
    - `POST /commodity/create`
    - `POST /commodity/edit`
    - `DELETE /commodity/del`
- 契约实现要点：
  - `commodity/create` 返回新商品 ID
  - `effect` 继续按字符串保存，前端仍会对每项再做 `JSON.parse`
  - 删除单品时若仍被礼包引用，返回业务码 `2001`
- 测试补充：
  - `server/internal/httpapi/server_test.go` 新增闭环用例，覆盖：
    - 新建单品
    - 编辑单品价格、购买属性与 effect
    - 单品被礼包引用时删除返回 `2001`
    - 解除礼包引用后删除单品成功

### 2026-12-17 27. 完成步骤 27 的防作弊条件整组保存

- 对应实施步骤：27
- 存储层变更：
  - 复用已有作品级文档存储：
    - `storage.DocumentKindCheat`
    - `SaveGameDocument`
  - 本步未新增数据库迁移，沿用步骤 10 已建立的作品级文档持久化模型
- HTTP 接口变更：
  - 新增路由与 handler：
    - `POST /cheat/edit`
- 契约实现要点：
  - 沿用前端现有协议，接收：
    - `gameId`
    - `data`（含 `id`、`name`、`condition` 的数组 JSON 字符串）
  - 保存后可通过 `GET /cheat/query` 按原顺序完整读回
- 测试补充：
  - `server/internal/httpapi/server_test.go` 新增整组保存用例，覆盖：
    - 保存两条条件
    - 重新查询并逐字比对返回 JSON 文本
- 验证结果：
  - `"/Users/mengdongpeng/.local/toolchains/go-1.27.5/bin/go" test ./...` 已通过

### 2026-12-16 24. 完成步骤 24 的数组定义查询、创建、删除与行数调整

- 对应实施步骤：24
- 存储层变更：
  - `server/internal/storage/store.go` 新增数组模型与接口：
    - `ArrayGroup`
    - `ArrayItem`
    - `ListArrayGroups`
    - `CreateArrayGroup`
    - `ModifyArrayGroup`
    - `DeleteArrayGroup`
  - `server/internal/storage/memory/store.go` 新增内存态数组定义样本与配置修改能力：
    - 按作品、数组类型维护数组定义列表
    - 缩减 `maxCount` 时裁剪尾部数组项
  - `server/internal/storage/mysql/store.go` 新增 MySQL 数组定义读写：
    - 查询按 `sort_order` 返回数组与 children
    - 修改数组配置时保存 `valueType` 和 `maxCount`
    - 缩容后会同步删除越界数组项并重排剩余项顺序
- HTTP 接口变更：
  - 新增路由与 handler：
    - `GET /array/queryList`
    - `POST /array/createArray`
    - `POST /array/modifyArray`
    - `DELETE /array/delArray`
- 契约实现要点：
  - `array/queryList` 按前端约定返回 **JSON 字符串**
  - `createArray` 兼容前端 body 中的字符串 `"1"`、`"2"`
  - `modifyArray` 按页面约束校验 `maxCount` 在 `1~50`
- 数据库迁移：
  - 新增 `server/migrations/0009_step24_arrays.sql`
  - 新表：
    - `editor_arrays`
    - `editor_array_items`
- 测试补充：
  - `server/internal/httpapi/server_test.go` 新增覆盖：
    - 普通数组查询
    - 新建数组
    - 调整数组类型与最大行数
    - 删除整个数组

### 2026-12-16 25. 完成步骤 25 的数组项创建、编辑与删除

- 对应实施步骤：25
- 存储层变更：
  - `server/internal/storage/store.go` 新增数组项写接口：
    - `CreateArrayItem`
    - `UpdateArrayItem`
    - `DeleteArrayItem`
  - `server/internal/storage/mysql/store.go` 中数组项写链路已支持：
    - 新增数组项时按目标数组顺序追加
    - 删除数组项后会重新压实 `sort_order`
    - 缩容与删除中间项组合发生时，剩余项顺序仍按前端下标语义连续
  - `server/internal/storage/memory/store.go` 已补齐对应内存实现，供 `httptest` 使用
- HTTP 接口变更：
  - 新增路由与 handler：
    - `POST /array/createItem`
    - `POST /array/editVar`
    - `DELETE /array/delVar`
- 契约实现要点：
  - `createItem` 根据 `catalogId` 定位父数组，并校验前端传入的 `type`
  - `editVar` 沿用前端现有命名，消费数组项的值、备注和类型字段
  - `delVar` 延续前端最小字段协议，仅传数组项 ID
- 测试补充：
  - `server/internal/httpapi/server_test.go` 新增数组闭环用例，覆盖：
    - 新建数组
    - 新增数组项
    - 编辑数组项
    - 删除中间前项后保持顺序
    - 缩减行数后裁剪尾部数组项
    - 删除整个数组
- 验证结果：
  - `"/Users/mengdongpeng/.local/toolchains/go-1.27.5/bin/go" test ./...` 已通过

### 2026-12-16 22. 完成步骤 22 的变量分组查询与管理

- 对应实施步骤：22
- 存储层变更：
  - `server/internal/storage/store.go` 新增变量模型与接口：
    - `VariableGroup`
    - `Variable`
    - `ListVariableGroups`
    - `CreateVariableCatalog`
    - `RenameVariableCatalog`
    - `DeleteVariableCatalog`
  - `server/internal/storage/memory/store.go` 新增内存态变量分组样本与增删改能力：
    - 普通变量、永久变量会自动补一个 `default` 分组
    - 系统变量 `type=3` 直接返回内置只读分组
  - `server/internal/storage/mysql/store.go` 新增 MySQL 变量分组读写：
    - 查询按 `sort_order` 返回分组与 children
    - 普通变量和永久变量查询时自动补齐 `default` 分组
- HTTP 接口变更：
  - 新增路由与 handler：
    - `GET /var/queryList`
    - `POST /var/createCatalog`
    - `POST /var/renameCatalog`
    - `DELETE /var/delCatalog`
- 契约实现要点：
  - `var/queryList` 按前端约定返回 **JSON 字符串**
  - `createCatalog` 的 `type` 兼容前端 body 中的字符串 `"1"`、`"2"`
  - 系统变量沿用同一查询接口返回，当前内置：
    - `system_is_bought`
    - `system_language`
- 数据库迁移：
  - 新增 `server/migrations/0008_step22_variables.sql`
  - 新表：
    - `editor_variable_catalogs`
    - `editor_variables`
- 测试补充：
  - `server/internal/httpapi/server_test.go` 新增覆盖：
    - 普通变量分组查询
    - 系统变量查询
    - 分组创建、重命名、删除

### 2026-12-16 23. 完成步骤 23 的变量创建、编辑、移动与删除

- 对应实施步骤：23
- 存储层变更：
  - `server/internal/storage/store.go` 新增变量写接口：
    - `CreateVariable`
    - `UpdateVariable`
    - `MoveVariable`
    - `DeleteVariable`
  - `server/internal/storage/mysql/store.go` 中变量写链路已支持：
    - 新增变量按目标分组追加排序
    - 编辑变量时可同步切组
    - 移动变量会校验目标分组与源变量属于同一作品和同一变量类型
  - `server/internal/storage/memory/store.go` 已补齐对应内存实现，供 `httptest` 使用
- HTTP 接口变更：
  - 新增路由与 handler：
    - `POST /var/createVar`
    - `POST /var/editVar`
    - `POST /var/moveVar`
    - `DELETE /var/delVar`
- 契约实现要点：
  - `createVar` 兼容前端 body 中字符串类型的 `type`
  - `editVar` 按前端协议消费 `toCatalogId`
  - `moveVar` 和 `delVar` 延续前端现有的最小字段协议
- 测试补充：
  - `server/internal/httpapi/server_test.go` 新增变量闭环用例，覆盖：
    - 新增分组
    - 新增变量
    - 编辑变量并切组
    - 单独移动变量
    - 删除变量
    - 删除已重命名分组
- 验证结果：
  - `"/Users/mengdongpeng/.local/toolchains/go-1.27.5/bin/go" test ./...` 已通过

### 2026-12-16 21. 完成步骤 21 的 Spine 组装与回读

- 对应实施步骤：21
- 存储层变更：
  - `server/internal/storage/memory/store.go` 与 `server/internal/storage/mysql/store.go` 均已实现：
    - `CreateSpine`
    - `SaveSpine`
    - `GetSpine`
  - `SaveSpine` 会同步维护一条 type=8 的组级资源：
    - `resource_id = spineId`
    - `spine_id = spineId`
    - 预览图沿用封面资源
  - `DeleteResources(type=8)` 已升级为级联删除：
    - Spine 组装记录
    - type=8 组级资源
    - 关联的 cover / atlas / json / png 子文件
- HTTP 接口变更：
  - 新增路由与 handler：
    - `POST /spine/create`
    - `POST /spine/edit`
    - `GET /spine/query`
  - `POST /spine/edit` 已按前端真实协议兼容：
    - `gameId` 在 query
    - 组装字段在 body
    - `pics` 使用分号串并按原顺序保存
- 上传链路修正：
  - `POST /file/upload2` 现在兼容 multipart 字段 `type=2`
  - Spine 子文件上传不再错误落成普通素材类型，atlas/json/png 会按 Spine 子文件路径落库
- 数据库迁移：
  - 新增 `server/migrations/0007_step21_spines.sql`
  - 新表：
    - `editor_spines`
- 测试补充：
  - `server/internal/httpapi/server_test.go` 新增 Spine 闭环用例，覆盖：
    - `spine/create`
    - `spine/edit`
    - `spine/query`
    - `upload2` 对 `type=2` 的兼容
    - type=8 资源移动
    - type=8 删除时对子文件的级联清理
- 验证结果：
  - `"/Users/mengdongpeng/.local/toolchains/go-1.27.5/bin/go" test ./...` 已通过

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

### 2026-12-15 14. 完成步骤 14、15 的 UI 写接口

- 对应实施步骤：14、15
- 存储层变更：
  - `server/internal/storage/store.go` 扩展 UI 写链路接口：
    - `CreateUINode`
    - `CopyUINode`
    - `FindUIGameID`
    - `SaveUIContent`
    - `DeleteUIContent`
  - `server/internal/storage/memory/store.go` 与 `server/internal/storage/mysql/store.go` 均已接通：
    - UI 节点创建时默认保存字符串 `"null"`，保证前端 `JSON.parse(res.data)` 仍能回退默认表单
    - UI 节点复制会完整复制原始正文
    - 入口标记回写时可通过正文或 UI 树反查所属作品
- HTTP 接口变更：
  - 新增路由与 handler：
    - `POST /ui/create`
    - `POST /ui/copy`
    - `POST /ui/editList`
    - `DELETE /ui/del`
    - `POST /ui/edit`
    - `POST /ui/recover`
    - `POST /ui/setMallEntrance`
    - `POST /game/selectEnterType`
- 契约实现要点：
  - `ui/edit` 会保留前端提交的完整 UI JSON 字符串，并把 `uiType/type` 合并回顶层，供 `ui/recover` 推断默认模板
  - `ui/recover` 当前已支持：
    - `ui_cover`
    - `ui_menu`
    - `ui_setup`
    - `ui_review`
    - `ui_record`
  - `ui/setMallEntrance` 与 `game/selectEnterType` 通过回写 UI 树 JSON 中的 `isHostMall`、`isCover` 标记实现
- 测试补充：
  - `server/internal/httpapi/server_test.go` 新增覆盖：
    - UI 创建
    - UI 复制
    - UI 树保存
    - UI 正文保存
    - UI 默认还原
    - UI 删除
    - 商城入口标记
    - 封面入口切换
- 验证结果：
  - `"/Users/mengdongpeng/.local/toolchains/go-1.27.5/bin/go" test ./...` 已通过

## 待执行步骤

### 紧接下一步

1. 在本地 MySQL 执行 `server/migrations/0007_step21_spines.sql`
2. 继续沿用当前本地联调环境：
   - Go：`127.0.0.1:8080`
   - 前端：test 模式指向本地 Go
3. 优先补页面级真实点击验收：
   - Spine 新建、替换子文件、下载 ZIP、删除 Spine 组
   - 普通素材新建目录、上传、移动、重命名、删除、多语言分组
4. 页面侧验收稳定后，再继续后续 M3/M4 步骤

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

### 2026-12-15 14. 完成步骤 17 的剧情查找替换与剧本导入导出接口

- 对应实施步骤：17
- 存储层变更：
  - `server/internal/storage/store.go` 新增 `ListStoryContents(ctx, gameID, ids)`，返回按节点 ID 索引的剧情正文映射。
  - `server/internal/storage/memory/store.go` 与 `server/internal/storage/mysql/store.go` 均已实现：`ids` 为空返回该作品全部剧情节点，传入 `ids` 时只回传属于该作品的剧情节点，天然完成归属校验。
- HTTP 接口变更：
  - 新增路由与 handler：
    - `GET /story/batchQuery`（`handleStoryBatchQuery`）
    - `GET /edit/findAll`（`handleEditFindAll`）
    - `POST /edit/replaceAll`（`handleEditReplaceAll`）
  - 新增请求结构 `editReplaceAllRequest{ gameId, source, target, ids }`。
- 契约实现要点：
  - `story/batchQuery` 返回 `{ 节点ID: 正文 }` 映射，对应前端 `getAllStoryDataApi` 与导出全部剧情。
  - `edit/findAll` 按 `source` 做子串匹配，返回命中的剧情节点 ID 数组，并用 `sort.Strings` 固定顺序；空 `source` 直接返回空数组而非全量。
  - `edit/replaceAll` 用 `ids`（逗号分隔，空串表示整部作品）限定范围，仅替换命中关键词的节点，返回 `true`。
  - 替换后**沿用前端已保存的 `word_count`**：字数由前端按事件流统计（`Code.tsx` 的 `totalFn`），Go 端不复刻该口径。
- 测试补充（`server/internal/httpapi/server_test.go`）：
  - 新增样本：同作品第二段剧情 `story-1002`、另一部作品 `2002` 及其剧情 `story-2002`，用于验证子集替换与跨作品隔离。
  - 新增用例覆盖：batchQuery 全量与 ids 子集、缺失作品映射业务码、findAll 命中排序、空 `source` 返回空数组、findAll 跨作品隔离、replaceAll 整部作品、replaceAll 按 ids 子集、replaceAll 沿用字数、缺失 `source` 返回 400。
- 验证结果：
  - `"/Users/mengdongpeng/.local/toolchains/go-1.27.5/bin/go" test ./...` 已通过。
  - 已重启本地 Go 服务（`127.0.0.1:8080`）并对 MySQL 数据做实测：`story/batchQuery`、`edit/findAll`、`edit/replaceAll` 均返回预期结果，替换后再次查询与还原均正确。
- 当前判断：
  - 步骤 17 的 HTTP 层与存储层已形成最小闭环，M2 首批写接口全部接通。
  - 页面侧的导入 Excel/TXT、导出当前/全部剧情验收尚未在浏览器执行，可作为后续补验收项。

### 2026-12-15 15. 补充接口层端到端验收脚本

- 对应实施步骤：12、14、15、16、17（验收补齐）
- 背景说明：
  - 仓库无任何浏览器 e2e 基础设施（`package.json` 无 Playwright/Cypress 依赖，无 e2e 目录），无法做真实浏览器点击验收，因此本轮补的是**接口层**端到端验收。
- 产出文件：
  - `server/cmd/acceptance/main.go`（新建，`package main`）
- 脚本设计：
  - 只依赖正在运行的服务（默认 `http://127.0.0.1:8080`，可 `-base` 或 `AVG_ACCEPTANCE_BASE_URL` 覆盖）与真实 MySQL 数据，按前端真实请求形态调用。
  - 目标作品默认 `1001`，可 `-game` 或 `AVG_ACCEPTANCE_GAME_ID` 覆盖；启动前先确认作品可读，避免对错误目标做破坏性写入。
  - 可重复执行：运行前快照 setting / i18n / favor / UI 树，结束后 `restore` 还原现场并删除本次创建的临时节点；全部通过退出码 0，存在失败退出码 1。
- 覆盖用例（共 35 项）：
  - 步骤 12：`game/getInfo`、`font/queryList`、`team/login` 及 9 个读接口（ui/code/story queryList、setting/i18n/cheat/favor/resource/commodity）。
  - 步骤 14/15：`ui/create`（无附加字段与带 `data` 两种）、`ui/query`、`ui/copy`（副本与原件一致）、`ui/editList` 写树回读、`ui/edit` 保存后回读含 `uiType`、`ui/recover` 返回封面模板、`ui/setMallEntrance`（校验 `isHostMall` 在目标节点且全局唯一）、`game/selectEnterType`（校验 `isCover` 唯一）、`enterType=0` 清空全部封面标记、`ui/del` 删除后回读为 `null`。
  - 步骤 16：`setting/edit`、`i18n/edit` 保存后回读一致；`favor/add` 幂等（重复添加只保留一项）；`favor/del` 后不再包含。
  - 步骤 17：创建 2 段含标签与 emoji 的剧情并保存；`story/batchQuery` 返回新剧情正文；`edit/findAll` 命中/空关键词返回空数组；`edit/replaceAll` 整部作品替换、保留多字节样本、沿用原字数、按 `ids` 仅替换子集。
- 验证结果：
  - `gofmt` 与 `go build ./cmd/acceptance` 均通过。
  - 对运行中的本地服务（`127.0.0.1:8080`）执行 `go run ./cmd/acceptance -game 1001`：**35 项全部 PASS，退出码 0**。
  - 还原后复查：剧情列表仍为原始 `story-1001`、`fe6d4f5403c0da07`，设置文档与收藏列表均恢复原状，无数据污染。
- 当前判断：
  - 步骤 12/14/15/16/17 的接口层验收已闭环，可作为回归基线复用。
  - 浏览器侧（页面点击）真实交互验收仍未执行，属已知缺口；如后续引入 e2e 框架可在此基础上补页面级用例。

### 2026-12-15 16. 引入 Playwright 浏览器端到端（e2e）测试

- 目的：补齐上一节遗留的“浏览器侧真实交互验收”缺口，让前端页面 + Go 服务能在真实浏览器里联动验证。
- 技术选型：Playwright（`@playwright/test@1.66.0`），项目包管理器为 **pnpm**（存在 `pnpm-lock.yaml`）。
- 变更文件：
  - `package.json`：新增 devDependency `@playwright/test`，新增脚本：
    - `dev:e2e`：`dotenv -e .env.test -- next dev -p 3210`（e2e 专用前端，端口 3210，避免与 dev 的 3000 冲突）
    - `e2e` / `e2e:headed` / `e2e:report`：运行、有头运行、查看报告
    - `e2e:install`：走 npmmirror 镜像安装 Chromium（见下方“网络注意”）
  - `playwright.config.ts`（新建）：testDir `./e2e`，baseURL `http://127.0.0.1:3210`，自动拉起/复用前端 dev 服务。
  - `e2e/editor.smoke.spec.ts`（新建）：首屏冒烟用例。
  - `.gitignore`：忽略 `test-results/`、`playwright-report/`、`blob-report/`、`playwright/.cache/`。
- 用例（2 条，均为页面级真实交互）：
  - 首屏能取到作品信息并渲染顶部导航：断言 `/game/getInfo` 从浏览器发起且 `success=true`，`h1` 显示作品名“本地演示作品 A”，“共享项目”按钮可见。
  - 首屏读取链路可达：断言 `/ui/queryList`、`/code/queryList`、`/story/queryList` 均从浏览器发起且 `success=true`。
- 前置条件：后端 Go 服务需在 8080 运行；前端 dev 由 Playwright 自动拉起。
- 验证结果：
  - `pnpm e2e`（复用已启动 dev 服务）**2 passed (12.1s)**；停止服务后再次 `pnpm e2e`（由 Playwright 自动拉起 dev 服务）**2 passed (27.5s)**。
- 踩坑与注意事项（重要）：
  - **`dotenv` 需要 `--` 分隔符**：`dotenv -e .env.test -- next dev -p 3210`，否则 `-p` 会被 dotenv-cli 当作自身选项，导致进程立即退出。
  - **不要用 `!process.env.CI` 判断 `reuseExistingServer`**：本机/沙箱会预设 `CI=true`，会让 Playwright 拒绝复用已占用端口并报 “is already used”。当前显式设为 `reuseExistingServer: true`。
  - **网络**：官方 CDN（`cdn.playwright.dev`）在本机被限速到几乎不可用（下载长时间停在 0%）；改用 `PLAYWRIGHT_DOWNLOAD_HOST=https://cdn.npmmirror.com/binaries/playwright` 后正常，速度很快。该镜像地址已封装进 `pnpm e2e:install`。
- 当前判断：
  - 浏览器侧 e2e 骨架已跑通，可作为后续 UI 保存/还原、入口切换、导入导出等页面级验收的基座。
  - 当前仅 2 条冒烟用例，尚未覆盖 M2 的写链路页面交互，可按需继续补用例。

### 2026-12-15 17. 接入 Playwright MCP（让 IDE 内的 AI 直接操作浏览器）

- 目的：补上“不写测试脚本、由 AI 直接开浏览器验收”的能力，与上一节的确定性 Playwright 套件互补。
- 配置位置（**机器级，不在仓库内**）：`~/Library/Application Support/Trae/User/mcp.json`
  ```json
  "playwright": {
    "command": "npx",
    "args": ["-y", "@playwright/mcp@latest", "--browser", "chrome"]
  }
  ```
- 为何用 `--browser chrome`：直接复用本机已安装的 Google Chrome，避免 MCP 自带 Playwright 版本要求另一份 Chromium 而触发下载。
- 验证结果：`@playwright/mcp` 版本 `0.0.87`；以真实 MCP `initialize` 报文握手成功，返回 `serverInfo.name=Playwright`。
- 注意事项：
  - 该配置为**用户级**，其他机器/新人需要自行配置；仓库内不包含。
  - 全局 `npm i -g @playwright/mcp` 在本机会被沙箱拦截（写 `~/.npm-global` 受限），故采用 `npx` 方式。
  - 修改 `mcp.json` 后需在 Trae 里重载 MCP 服务（或重启 Trae）才会生效。
- 当前判断：Playwright MCP 与 Playwright 测试套件是两类工具——前者用于探索式/AI 驱动的验收，后者用于可重复的回归基线，二者共存。

### 2026-12-16 18. 完成步骤 18 的普通文件签名、直传与读取

- 对应实施步骤：18
- 实现策略：
  - 当前未接外部对象存储，先用 **本地文件系统** 提供最小可联调闭环：
    - `POST /file/upload2` 返回 `{ id, presignedUrl, url }`
    - 浏览器随后对 `presignedUrl` 执行 `PUT`
    - 服务端把文件落到 `server/.local/uploads/`
    - 再通过 `GET /file/content/{resourceID}/{name}` 读取文件
  - `upload2` 阶段只生成资源 ID 与一次性上传票据，不提前落库；真正收到 `PUT` 后才写入 `editor_resources`，避免生成“拿到 id 但文件其实没上传成功”的脏数据。
- HTTP 层变更：
  - 新增路由与 handler：
    - `POST /file/upload2`
    - `PUT /file/upload/{ticket}`
    - `GET /file/content/{resourceID}/{name}`
  - CORS 放行方法扩展为：
    - `GET, POST, PUT, DELETE, OPTIONS`
- 存储层变更：
  - `server/internal/storage/store.go` 新增：
    - `UploadedResource`
    - `SaveUploadedResource`
  - `server/internal/storage/memory/store.go` 与 `server/internal/storage/mysql/store.go` 均已接通：
    - 上传成功后默认先写入 `default` 目录
    - 资源详情可立即被 `resource/getImageInfo` 读取
    - 兼容 `spineId` 的索引回填
- 运行时约定：
  - 本地上传文件目录：`server/.local/uploads/`
  - `.gitignore` 已忽略 `server/.local/`
- 测试补充：
  - `server/internal/httpapi/server_test.go` 新增覆盖：
    - `upload2 -> PUT -> resource/getImageInfo -> 文件 GET` 的最小闭环
- 验证结果：
  - `"/Users/mengdongpeng/.local/toolchains/go-1.27.5/bin/go" test ./...` 已通过
  - 已在隔离端口 `127.0.0.1:18080` 对真实服务执行：
    - `POST /file/upload2`
    - `PUT presignedUrl`
    - `GET /resource/getImageInfo`
    - `GET /file/content/...`
  - 实测结果：
    - 返回新资源 ID 成功
    - 资源详情能读回 `name/url/size`
    - 文件正文 `hello-step18` 能正确读回
- 当前判断：
  - 步骤 18 的“签名 -> 直传 -> 读取”最小链路已闭环。
  - 但页面上传弹窗在 `upload2` 成功后还会继续调用 `resource/move`，因此**素材上传页面级闭环仍依赖步骤 20**，这一点需要在后续验收时单独注意。

### 2026-12-16 19. 完成步骤 19 的素材目录与多语言建组

- 对应实施步骤：19
- 数据结构变更：
  - 新增迁移：
    - `server/migrations/0006_step19_resource_catalogs.sql`
  - 新增表：
    - `editor_resource_catalogs`
  - 设计目的：
    - 不再只靠 `editor_resources.catalog_name` 反推目录，改为显式保存素材目录，支持**空目录**创建、重命名和删除。
  - 迁移脚本会把已有 `editor_resources` 中的目录回填到新表，兼容旧样本直接升级。
- 存储层变更：
  - `server/internal/storage/store.go` 扩展：
    - `CreateResourceCatalogs`
    - `RenameResourceCatalog`
    - `DeleteResourceCatalog`
  - `server/internal/storage/memory/store.go` 与 `server/internal/storage/mysql/store.go` 均已接通：
    - 普通目录新增
    - 多语言目录一次传入 `ja-JP;ko-KR` 之类的分号串时拆分创建
    - 空目录可被 `resource/query` 正常读回
- HTTP 接口变更：
  - 新增路由与 handler：
    - `POST /resource/createCatalog`
    - `POST /resource/renameCatalog`
    - `POST /resource/delCatalog`
- 契约实现要点：
  - `createCatalog` 接收 `{ gameId, type, catalog }`
  - 多语言目录创建兼容一个字符串内多个分组名，按 `;` 拆分
  - `delCatalog` 当前按前端文案执行：**删除目录时一并删除目录中的素材**
- 验证结果：
  - `"/Users/mengdongpeng/.local/toolchains/go-1.27.5/bin/go" test ./...` 已通过
  - 已在本地 MySQL 执行 `0006_step19_resource_catalogs.sql`
  - 已对真实服务（隔离端口 `127.0.0.1:18081`）实测：
    - `POST /resource/createCatalog` 成功
    - `POST /resource/renameCatalog` 成功
    - `POST /resource/delCatalog` 成功
- 当前判断：
  - 步骤 19 已闭环；素材目录不再依赖“先有文件才能看见目录”。

### 2026-12-16 20. 完成步骤 20 的素材改名、移动与删除

- 对应实施步骤：20
- 存储层变更：
  - `server/internal/storage/store.go` 扩展：
    - `MoveResources`
    - `DeleteResources`
    - `RenameResource`
  - `server/internal/storage/memory/store.go` 与 `server/internal/storage/mysql/store.go` 均已接通：
    - 支持按 `resource_id` 或 `spine_id` 匹配资源
    - 文件重命名仅更新展示名称，**URL 保持不变**，兼容旧引用
    - `SaveUploadedResource` 会确保目标目录存在，避免新上传素材落库后目录缺失
- HTTP 接口变更：
  - 新增路由与 handler：
    - `POST /resource/move`
    - `POST /resource/delFile`
    - `POST /resource/batchRemove`
    - `POST /resource/renameFile`
- 契约实现要点：
  - `move` 接收 `{ gameId, type, imageIds, catalog }`
  - `delFile` 接收 `{ gameId, type, imageId }`
  - `batchRemove` 接收 `{ gameId, type, imageIds }`
  - `renameFile` 接收 `{ gameId, type, id, toName }`
  - `imageIds` 和 `id` 均兼容普通资源 ID 与 `spineId`
- 测试补充：
  - `server/internal/httpapi/server_test.go` 新增覆盖：
    - 素材目录创建/重命名/删除
    - 多语言目录批量创建
    - 上传后移动到新目录
    - 文件重命名
    - 单个删除与批量删除
- 验证结果：
  - `"/Users/mengdongpeng/.local/toolchains/go-1.27.5/bin/go" test ./...` 已通过
  - 已对真实服务（隔离端口 `127.0.0.1:18081`）实测：
    - `upload2 -> PUT -> resource/move -> resource/renameFile -> resource/getImageInfo -> resource/delFile`
    - 实测中 `resource/query` 能读到新目录和改名后的素材，删除后 `resource/getImageInfo` 返回空数组
- 当前判断：
  - 步骤 20 已闭环。
  - 至此普通素材页面上传所依赖的后端写接口已基本齐备，后续可直接补页面级验收；Spine 相关写链路仍留在步骤 21。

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
