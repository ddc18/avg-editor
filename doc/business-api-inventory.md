# AVG 编辑器业务 API 清单

扫描基线为 2026-12-14 的仓库源码，Git 基线 `0394113`。按 HTTP 方法与相对 API 基址的路径去重，得到 **87 个 HTTP 接口**，含 27 个 GET、50 个 POST、10 个 DELETE，共 20 个路径前缀。每行的 M1–M6 对应实施阶段。[Go 服务端重建计划](go-server-rebuild-plan.md)

扫描覆盖 `src/` 的 246 个 TS、TSX、JS 源文件（含类型声明）。15 个 API 封装文件内有 75 处业务请求表达式，页面与组件另有 21 处。96 处表达式中有 4 处使用动态 URL，沿页签和选择器展开后，81 个字面量路由增加到 87 个。展开后的 API 封装覆盖 77 个，其余 10 个只在页面或组件直接请求。上传控件、直接 Axios、配置获取和实时连接另行核对。此口径描述前端调用能力，真实流量及其他客户端的路由需另取证。

GET 和 DELETE 的所列字段放在 query，POST 默认放在 JSON body。`file/upload2` 和 `spine/edit` 的传输方式写在对应行。“JSON 文本”指外层 `data` 是字符串，调用者还会解析一层。“调用处依赖成功”表示调用者未使用具体的返回字段，该字段的线上值仍待采样。最后一列可追溯封装、动态分支或页面消费者。

变量表单含 catalogId、id、key、numberValue、randMax、randMin、stringValue、comment、valueType、flag，数组项表单见同文件。具体操作只取适用字段，保留创建时的空 ID 与旧值类型。商品的 effect 在单品表示变量操作，在礼包表示商品 ID 与数量。[表单字段](../src/types/modalType.ts#L136) · [商品字段](../src/types/goodType.ts#L2)

## 作品、字体与设置（7）

| 阶段 | 方法与路径 | 用途和实际传参 | 前端使用的 data 或行为 | 源码 |
| --- | --- | --- | --- | --- |
| M1 | `GET /game/getInfo` | 打开作品 · gameId | JSON 文本，含 id、resolution、gameName 等。dev 分支本地构造 | [game.ts:10](../src/app/api/game.ts#L10) · [reducers.ts:8](../src/lib/features/info/reducers.ts#L8) |
| M2 | `POST /game/selectEnterType` | 设置封面 · gameId、enterType，设为 1 时有 enterId，取消时为 0 | 成功后前端更新目录标记 | [UI.ts:21](../src/app/api/UI.ts#L21) · [UIView.tsx:144](../src/app/components/editorContent/right/UIView.tsx#L144) |
| M6 | `POST /game/publish` | 生成预览或测试发布 · game_id、type，从选中剧情预览时 type=0 且附 enterId | type=0 成功后打开 Cocos，type=1 解析 JSON 文本，消费 invitation、expiration | [tree.ts:19](../src/app/api/tree.ts#L19) · [TabsTree.tsx:1269](../src/app/components/editorContent/left/TabsTree.tsx#L1269) · [Head.tsx:97](../src/app/components/head/Head.tsx#L97) · [ReleaseResModal.tsx:53](../src/app/components/modulePopup/ReleaseResModal.tsx#L53) |
| M6 | `GET /game/queryStatus` | 打开发布弹窗时查询 · game_id、type=1 | JSON 文本，status 与数值 0 严格比较，非 0 时显示已有 invitation | [ReleaseModal.tsx:25](../src/app/components/modulePopup/ReleaseModal.tsx#L25) |
| M1 | `GET /font/queryList` | 加载编辑器字体 · 无业务参数 | JSON 文本数组，元素含 name、url | [page.tsx:34](../src/app/page.tsx#L34) |
| M1 | `GET /setting/query` | 读取作品设置 · gameId | JSON 文本，含 data、menuSetData、videoSetData 等配置分区 | [ConfigModal.tsx:103](../src/app/components/editorContent/top/ConfigModal.tsx#L103) |
| M2 | `POST /setting/edit` | 保存全局设置 · gameId、data（配置的 JSON 文本） | 调用处依赖成功 | [Top.tsx:151](../src/app/components/editorContent/top/Top.tsx#L151) |

## 团队与编辑占用（8）

| 阶段 | 方法与路径 | 用途和实际传参 | 前端使用的 data 或行为 | 源码 |
| --- | --- | --- | --- | --- |
| M1 | `POST /team/login` | 进入作品并取得团队身份 · gameId | 原生对象，前端使用 team、authority | [userGroup.ts:7](../src/app/api/userGroup.ts#L7) · [page.tsx:75](../src/app/page.tsx#L75) |
| M5 | `GET /team/info` | 成员列表 · gameId | 原生数组，含 userId、authority 等成员字段 | [userGroup.ts:9](../src/app/api/userGroup.ts#L9) · [UserGroupModal.tsx:30](../src/app/components/head/UserGroupModal.tsx#L30) |
| M5 | `GET /team/search` | 搜索可添加用户 · user（搜索框内容） | 原生数组，使用 userId、name、authority 等字段 | [userGroup.ts:11](../src/app/api/userGroup.ts#L11) · [AddUserModal.tsx:50](../src/app/components/head/AddUserModal.tsx#L50) |
| M5 | `POST /team/add` | 添加成员 · gameId、userIds（[{userId, authority}] 的 JSON 文本） | 调用处依赖成功 | [userGroup.ts:13](../src/app/api/userGroup.ts#L13) · [AddUserModal.tsx:74](../src/app/components/head/AddUserModal.tsx#L74) |
| M5 | `POST /team/edit` | 改权限或移除成员 · gameId、userId、authority，移除传 -1 | 调用处依赖成功 | [userGroup.ts:15](../src/app/api/userGroup.ts#L15) · [UserGroupModal.tsx:84](../src/app/components/head/UserGroupModal.tsx#L84) · [UserGroupModal.tsx:97](../src/app/components/head/UserGroupModal.tsx#L97) |
| M5 | `POST /team/quit` | 退出作品团队 · gameId | 成功后跳转创作者端 | [userGroup.ts:17](../src/app/api/userGroup.ts#L17) · [UserGroupModal.tsx:105](../src/app/components/head/UserGroupModal.tsx#L105) |
| M1 | `POST /team/unlock` | 释放占用 · gameId、target、topic，默认 target 取 u_id、topic 为空串，另见 var、array、commodity | 调用处依赖成功，团队锁与强制解锁规则在 M5 联测 | [userGroup.ts:19](../src/app/api/userGroup.ts#L19) · [page.tsx:87](../src/app/page.tsx#L87) · [Top.tsx:174](../src/app/components/editorContent/top/Top.tsx#L174) |
| M5 | `GET /team/action` | 读取当前占用 · gameId | 原生锁记录数组，前端按 userId 过滤 | [userGroup.ts:21](../src/app/api/userGroup.ts#L21) · [page.tsx:62](../src/app/page.tsx#L62) |

## 剧情、函数与 UI（24）

树中空文件夹带 `children: []`，叶子省略 children。函数和剧情文件夹的 key 拼接父 key 与时间戳，UI 文件夹在同级已有 key 中递增取号。树上的删除操作先把节点 key 作为 id 提交，成功后另发整树保存。不同作品可有相同 UI 文件夹 key，须取样确认归属与子项删除规则。[文件与目录判别](../src/common/index.ts#L1315) · [函数](../src/app/components/editorContent/left/TabsTree.tsx#L844) · [剧情](../src/app/components/editorContent/left/TabsTree.tsx#L1004) · [UI](../src/app/components/editorContent/left/TabsTree.tsx#L623) · [删除顺序](../src/app/components/editorContent/left/TabsTree.tsx#L1086)

| 阶段 | 方法与路径 | 用途和实际传参 | 前端使用的 data 或行为 | 源码 |
| --- | --- | --- | --- | --- |
| M1 | `GET /story/queryList` | 读剧情树 · gameId | JSON 文本树，节点含 key、title，可含 children，空值和字符串 null 有单独处理 | [story.ts:6](../src/app/api/story.ts#L6) · [Cover.tsx:110](../src/app/components/editorContent/right/UIEditor/Cover.tsx#L110) · [tree.ts:12](../src/app/api/tree.ts#L12) · [TabsTree.tsx:243](../src/app/components/editorContent/left/TabsTree.tsx#L243) |
| M1 | `POST /story/editList` | 保存整棵剧情树 · gameId、data（JSON 文本） | 调用处依赖成功 | [tree.ts:13](../src/app/api/tree.ts#L13) · [TabsTree.tsx:462](../src/app/components/editorContent/left/TabsTree.tsx#L462) |
| M1 | `POST /story/create` | 新建剧情正文 · gameId，标题在另一次写树时保存 | 新节点 ID，直接用作树的 key | [tree.ts:16](../src/app/api/tree.ts#L16) · [TabsTree.tsx:968](../src/app/components/editorContent/left/TabsTree.tsx#L968) |
| M1 | `GET /story/query` | 打开剧情 · id | 脚本原文，交给前端语法解析器 | [code.ts:10](../src/app/api/code.ts#L10) · [Code.tsx:1343](../src/app/components/editorContent/right/Code.tsx#L1343) |
| M1 | `POST /story/edit` | 保存剧情 · id、data（脚本原文）、total（前端计算字数） | 调用处依赖成功 | [code.ts:11](../src/app/api/code.ts#L11) · [Code.tsx:823](../src/app/components/editorContent/right/Code.tsx#L823) |
| M1 | `DELETE /story/del` | 删除剧情或文件夹 · id（节点 key） | 调用处依赖成功，再写剧情树 | [tree.ts:18](../src/app/api/tree.ts#L18) · [TabsTree.tsx:1082](../src/app/components/editorContent/left/TabsTree.tsx#L1082) |
| M1 | `GET /story/words` | 各剧情字数 · gameId | 原生映射，键为剧情 ID，值为数值字数。10 秒超时，关闭重试和超时提示 | [index.tsx:19](../src/app/components/editorContent/right/codeInfo/index.tsx#L19) |
| M2 | `GET /story/batchQuery` | 导出剧本用的批量正文 · gameId | 原生映射，按树节点 key 取脚本文本 | [story.ts:9](../src/app/api/story.ts#L9) · [playbookModal.tsx:357](../src/app/components/editorContent/top/playbookModal.tsx#L357) |
| M1 | `GET /code/queryList` | 读函数树 · gameId | JSON 文本树，空值分支使用默认根 | [tree.ts:9](../src/app/api/tree.ts#L9) · [TabsTree.tsx:231](../src/app/components/editorContent/left/TabsTree.tsx#L231) |
| M2 | `POST /code/editList` | 保存整棵函数树 · gameId、data（JSON 文本） | 调用处依赖成功 | [tree.ts:10](../src/app/api/tree.ts#L10) · [TabsTree.tsx:451](../src/app/components/editorContent/left/TabsTree.tsx#L451) |
| M2 | `POST /code/create` | 新建函数 · gameId、name | 新节点 ID | [tree.ts:15](../src/app/api/tree.ts#L15) · [TabsTree.tsx:812](../src/app/components/editorContent/left/TabsTree.tsx#L812) |
| M1 | `GET /code/query` | 打开函数 · id | 脚本原文 | [code.ts:10](../src/app/api/code.ts#L10) · [Code.tsx:1340](../src/app/components/editorContent/right/Code.tsx#L1340) |
| M2 | `POST /code/edit` | 保存函数 · id、data（脚本原文）、total（此分支传 0） | 调用处依赖成功 | [code.ts:11](../src/app/api/code.ts#L11) · [Code.tsx:819](../src/app/components/editorContent/right/Code.tsx#L819) |
| M2 | `DELETE /code/del` | 删除函数或文件夹 · id（节点 key） | 调用处依赖成功，再写函数树 | [tree.ts:18](../src/app/api/tree.ts#L18) · [TabsTree.tsx:1079](../src/app/components/editorContent/left/TabsTree.tsx#L1079) |
| M1 | `GET /ui/queryList` | 读 UI 树 · gameId | JSON 文本树，空值可回退至前端内置节点 | [tree.ts:6](../src/app/api/tree.ts#L6) · [TabsTree.tsx:214](../src/app/components/editorContent/left/TabsTree.tsx#L214) · [UIModal.tsx:64](../src/app/components/editorContent/top/UIModal.tsx#L64) · [OpenDialogModal.tsx:238](../src/app/components/modulePopup/resources/chart/OpenDialogModal.tsx#L238) |
| M2 | `POST /ui/editList` | 保存整棵 UI 树 · gameId、data（JSON 文本） | 调用处依赖成功 | [tree.ts:7](../src/app/api/tree.ts#L7) · [Editor.tsx:26](../src/app/components/editorContent/Editor.tsx#L26) |
| M2 | `POST /ui/create` | 新建 UI · gameId，部分对话框附 type、data（JSON 文本） | 新节点 ID | [UI.ts:15](../src/app/api/UI.ts#L15) · [TabsTree.tsx:629](../src/app/components/editorContent/left/TabsTree.tsx#L629) |
| M1 | `GET /ui/query` | 打开指定 UI · id | 随节点用途取脚本原文或 JSON 文本，表单编辑器读取其中的 data | [UI.ts:6](../src/app/api/UI.ts#L6) · [index.tsx:135](../src/app/components/editorContent/right/VedioBranchEdit/index.tsx#L135) · [code.ts:10](../src/app/api/code.ts#L10) · [Code.tsx:1337](../src/app/components/editorContent/right/Code.tsx#L1337) · [Menu.tsx:123](../src/app/components/editorContent/right/UIEditor/Menu.tsx#L123) |
| M2 | `POST /ui/edit` | 保存 UI · 脚本模式传 id、data、total，表单传 id、data、type，部分附 uiType | 表单 data 可同时封装编辑数据和生成的 code，视频分支含节点、连线、百分比等配置 | [UI.ts:9](../src/app/api/UI.ts#L9) · [index.tsx:228](../src/app/components/editorContent/right/VedioBranchEdit/index.tsx#L228) · [视频数据](../src/app/components/editorContent/right/VedioBranchEdit/index.tsx#L459) · [code.ts:11](../src/app/api/code.ts#L11) · [Code.tsx:816](../src/app/components/editorContent/right/Code.tsx#L816) · [Menu.tsx:139](../src/app/components/editorContent/right/UIEditor/Menu.tsx#L139) · [Menu.tsx:503](../src/app/components/editorContent/right/UIEditor/Menu.tsx#L503) |
| M2 | `POST /ui/copy` | 复制 UI · id | 新节点 ID，前端另写目录 | [UI.ts:12](../src/app/api/UI.ts#L12) · [TabsTree.tsx:728](../src/app/components/editorContent/left/TabsTree.tsx#L728) · [UISenior.tsx:127](../src/app/components/editorContent/right/UISenior.tsx#L127) |
| M2 | `DELETE /ui/del` | 删除 UI 或文件夹 · id（节点 key） | 调用处依赖成功，再写 UI 树 | [UI.ts:18](../src/app/api/UI.ts#L18) · [UISenior.tsx:90](../src/app/components/editorContent/right/UISenior.tsx#L90) · [tree.ts:18](../src/app/api/tree.ts#L18) · [TabsTree.tsx:1076](../src/app/components/editorContent/left/TabsTree.tsx#L1076) |
| M1 | `GET /ui/batchQuery` | 批量读取 UI · gameId，可选 ids（逗号串），导入剧本时可省略 | 原生映射，对话框消费者对各 ID 对应的值再做 JSON.parse | [UI.ts:30](../src/app/api/UI.ts#L30) · [reducers.ts:32](../src/lib/features/resource/reducers.ts#L32) · [playbookModal.tsx:233](../src/app/components/editorContent/top/playbookModal.tsx#L233) |
| M2 | `POST /ui/recover` | 取得 UI 的还原数据 · id | JSON 文本，读取其中的 data 回填后再保存 | [UI.ts:27](../src/app/api/UI.ts#L27) · [Menu.tsx:158](../src/app/components/editorContent/right/UIEditor/Menu.tsx#L158) |
| M2 | `POST /ui/setMallEntrance` | 设置商城主界面 · id | 成功后更新 isHostMall 标记 | [UI.ts:24](../src/app/api/UI.ts#L24) · [UISenior.tsx:172](../src/app/components/editorContent/right/UISenior.tsx#L172) |

## 查找替换与常用组件（5）

| 阶段 | 方法与路径 | 用途和实际传参 | 前端使用的 data 或行为 | 源码 |
| --- | --- | --- | --- | --- |
| M2 | `GET /edit/findAll` | 搜索剧情 · gameId、source | 原生剧情 ID 数组，目录路径由前端计算 | [index.tsx:357](../src/app/components/codeMirror/index.tsx#L357) |
| M2 | `POST /edit/replaceAll` | 跨剧情替换 · gameId、source、target、ids（逗号串，可为空串） | 调用处依赖成功，空串作用域须用样本确定 | [index.tsx:528](../src/app/components/codeMirror/index.tsx#L528) |
| M1 | `GET /favor/queryList` | 常用组件列表 · gameId | 原生名称数组 | [code.ts:6](../src/app/api/code.ts#L6) · [Code.tsx:515](../src/app/components/editorContent/right/Code.tsx#L515) |
| M2 | `POST /favor/add` | 收藏组件 · gameId、name | 调用处依赖成功 | [code.ts:7](../src/app/api/code.ts#L7) · [Code.tsx:1586](../src/app/components/editorContent/right/Code.tsx#L1586) |
| M2 | `DELETE /favor/del` | 取消收藏 · gameId、name | 调用处依赖成功 | [code.ts:8](../src/app/api/code.ts#L8) · [Code.tsx:1600](../src/app/components/editorContent/right/Code.tsx#L1600) |

## 素材、上传与 Spine（13）

普通素材批量并发上传后，浏览器将成功的 ID 一起传给 `/resource/move`，即使同批有失败项也会移动。多语言图片使用 type=9，语言目录可批建、删除，页面隐藏改名，上传提示要求不同语言的图片同名。Spine 的封面按普通文件上传，atlas、JSON 和 PNG 在表单外层传 type=2，params 内带 spineId，新组保存后按 type=8 移动组 ID。[批量上传](../src/app/components/editorContent/top/LocalUpload.tsx#L182) · [语言目录](../src/app/components/editorContent/top/commonComponents/UITabs.tsx#L181) · [同名关联](../src/app/language/locales/zh-CN.js#L632) · [Spine 上传](../src/app/components/editorContent/top/SpineUpload.tsx#L144) · [Spine 移组](../src/app/components/editorContent/top/SpineUpload.tsx#L218)

| 阶段 | 方法与路径 | 用途和实际传参 | 前端使用的 data 或行为 | 源码 |
| --- | --- | --- | --- | --- |
| M3 | `POST /file/upload2` | 申请上传地址 · multipart 的 file 为文件名，另传 gameId、params（size、width、height、可选 type、spineId 的 JSON 文本），可另有表单字段 type | 原生对象 {id, presignedUrl, url}，文件字节由浏览器另行 PUT | [file.ts:54](../src/app/api/file.ts#L54) · [LocalUpload.tsx:190](../src/app/components/editorContent/top/LocalUpload.tsx#L190) |
| M1 | `GET /resource/query` | 读素材分组 · gameId、type | JSON 文本数组，按 label、children 渲染 | [resource.ts:12](../src/app/api/resource.ts#L12) · [MultiControlResourceModal.tsx:66](../src/app/components/editorContent/top/MultiControlResourceModal.tsx#L66) |
| M1 | `GET /resource/getImageInfo` | 按素材 ID 取信息 · gameId、ids（过滤空值后逗号拼接） | JSON 文本数组，前端按 id 或 spineId 建索引 | [resource.ts:6](../src/app/api/resource.ts#L6) · [reducers.ts:20](../src/lib/features/resource/reducers.ts#L20) |
| M3 | `POST /resource/move` | 移动一个或多个素材 · gameId、type、catalog、imageIds（单 ID 或逗号串） | 调用处依赖成功 | [resource.ts:9](../src/app/api/resource.ts#L9) · [MultiControlResourceModal.tsx:94](../src/app/components/editorContent/top/MultiControlResourceModal.tsx#L94) · [UIImageList.tsx:50](../src/app/components/editorContent/top/commonComponents/UIImageList.tsx#L50) |
| M3 | `POST /resource/batchRemove` | 批量删除素材 · gameId、type、imageIds（逗号串） | 调用处依赖成功 | [resource.ts:15](../src/app/api/resource.ts#L15) · [MultiControlResourceModal.tsx:110](../src/app/components/editorContent/top/MultiControlResourceModal.tsx#L110) |
| M3 | `POST /resource/createCatalog` | 新增分组 · gameId、type、catalog，语言分组可用分号拼多个名称 | 调用处依赖成功 | [resource.ts:18](../src/app/api/resource.ts#L18) · [UITabs.tsx:69](../src/app/components/editorContent/top/commonComponents/UITabs.tsx#L69) · [UITabs.tsx:181](../src/app/components/editorContent/top/commonComponents/UITabs.tsx#L181) |
| M3 | `POST /resource/renameCatalog` | 重命名分组 · gameId、type、fromName、toName | 调用处依赖成功 | [resource.ts:21](../src/app/api/resource.ts#L21) · [UITabs.tsx:81](../src/app/components/editorContent/top/commonComponents/UITabs.tsx#L81) |
| M3 | `POST /resource/delCatalog` | 删除分组 · gameId、type、name | 调用处依赖成功，组内素材去向待取样 | [resource.ts:24](../src/app/api/resource.ts#L24) · [UITabs.tsx:137](../src/app/components/editorContent/top/commonComponents/UITabs.tsx#L137) |
| M3 | `POST /resource/delFile` | 单个删除 · gameId、type、imageId（优先取 spineId） | 调用处依赖成功 | [UIImageList.tsx:218](../src/app/components/editorContent/top/commonComponents/UIImageList.tsx#L218) |
| M3 | `POST /resource/renameFile` | 重命名素材 · gameId、id、toName、type | 调用处依赖成功 | [UIImageList.tsx:274](../src/app/components/editorContent/top/commonComponents/UIImageList.tsx#L274) |
| M3 | `POST /spine/create` | 创建骨骼组 · gameId | 新组 ID，用于后续上传及编辑 | [spine.ts:7](../src/app/api/spine.ts#L7) · [SpineUpload.tsx:140](../src/app/components/editorContent/top/SpineUpload.tsx#L140) |
| M3 | `POST /spine/edit` | query 传 gameId，JSON body 传 id、cover、atlas、json、pics（分号串）、width、height | 调用处依赖成功 | [spine.ts:10](../src/app/api/spine.ts#L10) · [SpineUpload.tsx:218](../src/app/components/editorContent/top/SpineUpload.tsx#L218) |
| M3 | `GET /spine/query` | 读取骨骼组 · id | 原生对象，含 cover、atlas、json、pics 及 coverUrl、atlasUrl、jsonUrl、picUrls、宽高，图片 ID 和 URL 按位置配对 | [spine.ts:13](../src/app/api/spine.ts#L13) · [index.tsx:123](../src/app/components/spineOptionsModal/index.tsx#L123) |

## 变量、数组、商品与防作弊条件（21）

脚本能按组名和变量名或数组下标访问数据，单品表单也保存 varGroup 和 varName。分组改名、变量移动、数组缩容后，要复查已保存的剧情与商品效果。[脚本寻址](../src/common/index.ts#L505) · [单品选用变量](../src/app/components/editorContent/top/goods-table/single-goods-table.tsx#L462)

| 阶段 | 方法与路径 | 用途和实际传参 | 前端使用的 data 或行为 | 源码 |
| --- | --- | --- | --- | --- |
| M4 | `GET /var/queryList` | 查询分类变量 · gameId、type，不同入口传字符串或数值 | JSON 文本分组数组，含 label、children 等字段 | [var.ts:7](../src/app/api/var.ts#L7) · [DataVarModal.tsx:79](../src/app/components/editorContent/top/DataVarModal.tsx#L79) · [SelectArrModal.tsx:67](../src/app/components/modulePopup/commonModal/SelectArrModal.tsx#L67) · [SelectVarModal.tsx:44](../src/app/components/modulePopup/commonModal/SelectVarModal.tsx#L44) · [SelectVarOrArrModal.tsx:96](../src/app/components/modulePopup/commonModal/SelectVarOrArrModal.tsx#L96) · [SelectVarOrArrModal.tsx:88](../src/app/components/modulePopup/commonModal/SelectVarOrArrModal.tsx#L88) |
| M4 | `POST /var/createCatalog` | 新增变量分组 · gameId、type、name | 调用处依赖成功，再查询 | [var.ts:10](../src/app/api/var.ts#L10) · [DataVarModal.tsx:142](../src/app/components/editorContent/top/DataVarModal.tsx#L142) |
| M4 | `POST /var/renameCatalog` | 重命名变量分组 · id、name | 调用处依赖成功，再查询 | [var.ts:13](../src/app/api/var.ts#L13) · [DataVarModal.tsx:175](../src/app/components/editorContent/top/DataVarModal.tsx#L175) |
| M4 | `DELETE /var/delCatalog` | 删除变量分组 · id | 调用处依赖成功，再查询 | [var.ts:16](../src/app/api/var.ts#L16) · [DataVarModal.tsx:158](../src/app/components/editorContent/top/DataVarModal.tsx#L158) |
| M4 | `POST /var/createVar` | 新增变量 · gameId、type、变量表单（含 catalogId、key） | 调用处依赖成功，再查询 | [var.ts:19](../src/app/api/var.ts#L19) · [DataVarModal.tsx:193](../src/app/components/editorContent/top/DataVarModal.tsx#L193) |
| M4 | `POST /var/editVar` | 修改变量 · 变量表单（含 id）、toCatalogId | 调用处依赖成功，再查询 | [var.ts:25](../src/app/api/var.ts#L25) · [DataVarModal.tsx:195](../src/app/components/editorContent/top/DataVarModal.tsx#L195) |
| M4 | `POST /var/moveVar` | 移动变量 · id、toCatalogId | 调用处依赖成功，再查询 | [var.ts:28](../src/app/api/var.ts#L28) · [DataVarModal.tsx:231](../src/app/components/editorContent/top/DataVarModal.tsx#L231) |
| M4 | `DELETE /var/delVar` | 删除变量 · id | 调用处依赖成功，再查询 | [var.ts:22](../src/app/api/var.ts#L22) · [DataVarModal.tsx:211](../src/app/components/editorContent/top/DataVarModal.tsx#L211) |
| M4 | `GET /array/queryList` | 查询数组分组 · gameId、type | JSON 文本分组数组，元素含 label、children 等字段 | [arr.ts:8](../src/app/api/arr.ts#L8) · [DataArrModal.tsx:176](../src/app/components/editorContent/top/DataArrModal.tsx#L176) · [SelectArrModal.tsx:111](../src/app/components/modulePopup/commonModal/SelectArrModal.tsx#L111) · [SelectVarOrArrModal.tsx:96](../src/app/components/modulePopup/commonModal/SelectVarOrArrModal.tsx#L96) · [SelectVarOrArrModal.tsx:92](../src/app/components/modulePopup/commonModal/SelectVarOrArrModal.tsx#L92) |
| M4 | `POST /array/createArray` | 新建数组分组 · gameId、type、name | 调用处依赖成功，再查询 | [arr.ts:11](../src/app/api/arr.ts#L11) · [DataArrModal.tsx:85](../src/app/components/editorContent/top/DataArrModal.tsx#L85) |
| M4 | `DELETE /array/delArray` | 删除数组分组 · id | 调用处依赖成功，再查询 | [arr.ts:14](../src/app/api/arr.ts#L14) · [DataArrModal.tsx:101](../src/app/components/editorContent/top/DataArrModal.tsx#L101) |
| M4 | `POST /array/createItem` | 新增数组项 · type、数组项表单（含 catalogId） | 调用处依赖成功，再查询 | [arr.ts:20](../src/app/api/arr.ts#L20) · [DataArrModal.tsx:134](../src/app/components/editorContent/top/DataArrModal.tsx#L134) |
| M4 | `POST /array/editVar` | 修改数组项 · 数组项表单（含 id） | 调用处依赖成功，再查询 | [arr.ts:23](../src/app/api/arr.ts#L23) · [DataArrModal.tsx:136](../src/app/components/editorContent/top/DataArrModal.tsx#L136) |
| M4 | `DELETE /array/delVar` | 删除数组项 · id | 调用处依赖成功，再查询 | [arr.ts:17](../src/app/api/arr.ts#L17) · [DataArrModal.tsx:116](../src/app/components/editorContent/top/DataArrModal.tsx#L116) |
| M4 | `POST /array/modifyArray` | 调整数组行数与类型 · catalogId、valueType、maxCount | 调用处依赖成功，再查询 | [arr.ts:26](../src/app/api/arr.ts#L26) · [DataArrModal.tsx:152](../src/app/components/editorContent/top/DataArrModal.tsx#L152) |
| M1 | `GET /commodity/queryList` | 读商品 · gameId、type，现有调用可取 0 | JSON 文本数组，商品管理页还会对每项的 effect 再做 JSON.parse | [goods.ts:9](../src/app/api/goods.ts#L9) · [EventList.tsx:150](../src/app/components/editorContent/right/EventList.tsx#L150) · [OptionsGroupModal.tsx:158](../src/app/components/modulePopup/control/common/OptionsGroupModal.tsx#L158) · [LogicalLockModal.tsx:28](../src/app/components/modulePopup/logical/logical/LogicalLockModal.tsx#L28) · [BuyGoodsModal.tsx:53](../src/app/components/modulePopup/shoppingMall/BuyGoodsModal.tsx#L53) · [GoodsModal.tsx:28](../src/app/components/editorContent/top/GoodsModal.tsx#L28) |
| M4 | `POST /commodity/create` | 创建单品或礼包 · gameId、productType（1 或 2）、name、priceCoins、priceCoupons、effect（JSON 文本），单品另有 type、buyNum | 新商品 ID | [goods.ts:12](../src/app/api/goods.ts#L12) · [single-goods-table.tsx:211](../src/app/components/editorContent/top/goods-table/single-goods-table.tsx#L211) · [multi-goods-table.tsx:162](../src/app/components/editorContent/top/goods-table/multi-goods-table.tsx#L162) |
| M4 | `POST /commodity/edit` | 编辑商品 · id、priceCoins、priceCoupons、effect（JSON 文本），单品还传 buyNum | 调用处依赖成功 | [goods.ts:15](../src/app/api/goods.ts#L15) · [single-goods-table.tsx:199](../src/app/components/editorContent/top/goods-table/single-goods-table.tsx#L199) · [multi-goods-table.tsx:158](../src/app/components/editorContent/top/goods-table/multi-goods-table.tsx#L158) |
| M4 | `DELETE /commodity/del` | 删除商品 · id、gameId | 调用处依赖成功，前端有商品被礼包引用的错误文案 | [goods.ts:6](../src/app/api/goods.ts#L6) · [GoodsModal.tsx:53](../src/app/components/editorContent/top/GoodsModal.tsx#L53) |
| M1 | `GET /cheat/query` | 读取防作弊条件 · gameId | JSON 文本条件数组，前端兼容空值 | [cheat.ts:7](../src/app/api/cheat.ts#L7) · [CheatConditionModal.tsx:45](../src/app/components/editorContent/top/CheatConditionModal.tsx#L45) |
| M4 | `POST /cheat/edit` | 保存整组条件 · gameId、data（含 id、name、condition 的数组 JSON 文本） | 调用处依赖成功，再查询 | [cheat.ts:10](../src/app/api/cheat.ts#L10) · [CheatConditionModal.tsx:152](../src/app/components/editorContent/top/CheatConditionModal.tsx#L152) |

## 游戏多语言（2）

| 阶段 | 方法与路径 | 用途和实际传参 | 前端使用的 data 或行为 | 源码 |
| --- | --- | --- | --- | --- |
| M1 | `GET /i18n/query` | 读取游戏文案 · gameId | JSON 文本数组，空串有单独分支 | [i18n.ts:6](../src/app/api/i18n.ts#L6) · [I18n.tsx:207](../src/app/components/editorContent/top/commonComponents/I18n.tsx#L207) |
| M2 | `POST /i18n/edit` | 保存整张文案表 · gameId、data（JSON 文本，含 id、key 及五种语言列） | 文案表和富文本两个入口均按整表提交 | [i18n.ts:7](../src/app/api/i18n.ts#L7) · [I18n.tsx:196](../src/app/components/editorContent/top/commonComponents/I18n.tsx#L196) · [RichText.tsx:487](../src/app/components/modulePopup/commonComponent/RichText.tsx#L487) |

## 版本、模板与测试存档（7）

| 阶段 | 方法与路径 | 用途和实际传参 | 前端使用的 data 或行为 | 源码 |
| --- | --- | --- | --- | --- |
| M6 | `GET /version/queryList` | 读取备份与历史 · gameId | 原生数组，消费 version、name、type、time | [version.ts:6](../src/app/api/version.ts#L6) · [OpenModal.tsx:169](../src/app/components/editorContent/top/OpenModal.tsx#L169) |
| M6 | `POST /version/backup` | 新增备份 · gameId、name | 成功后重查列表 | [version.ts:18](../src/app/api/version.ts#L18) · [OpenModal.tsx:225](../src/app/components/editorContent/top/OpenModal.tsx#L225) |
| M6 | `POST /version/rename` | 重命名备份 · gameId、name、version | 成功后重查列表 | [version.ts:9](../src/app/api/version.ts#L9) · [OpenModal.tsx:211](../src/app/components/editorContent/top/OpenModal.tsx#L211) |
| M6 | `POST /version/recover` | 恢复版本 · gameId、version | 成功后页面立即 reload | [version.ts:12](../src/app/api/version.ts#L12) · [OpenModal.tsx:252](../src/app/components/editorContent/top/OpenModal.tsx#L252) |
| M6 | `DELETE /version/delete` | 删除版本 · gameId、version、type | 成功后重查列表 | [version.ts:15](../src/app/api/version.ts#L15) · [OpenModal.tsx:238](../src/app/components/editorContent/top/OpenModal.tsx#L238) |
| M6 | `POST /template/create` | 作品存为模板 · gameId、name | 模板 ID，在成功弹窗中显示 | [game.ts:13](../src/app/api/game.ts#L13) · [SaveUITemplate.tsx:35](../src/app/components/editorContent/top/commonComponents/SaveUITemplate.tsx#L35) |
| M6 | `POST /player/resetAll` | 执行测试清档入口 · gameId，成功后客户端再发 type=0 的发布请求 | 调用处依赖成功，实际玩家与存档范围待运行端核实 | [Head.tsx:126](../src/app/components/head/Head.tsx#L126) |

## 另行验收的协议和外部依赖

| 入口 | 已看到的行为 | 对重建的影响 |
| --- | --- | --- |
| SockJS `/ws?userId=…&token=…`，STOMP 订阅 `/topic/edits/{gameId}` | 团队成员连接，消息体按 JSON 解析后分发。前端消费 action、load_version、story、code、ui、resource、i18n | M5 实现握手、订阅授权、消息与重连。SockJS 的传输子路径不占业务路由数。[连接](../src/common/stompService.ts#L39) · [订阅前缀](../src/common/variable.ts#L12) · [树消息](../src/app/components/editorContent/left/TabsTree.tsx#L268) |
| 存储服务 PUT、资源 GET | 取得 presignedUrl 后浏览器携带文件 MIME 直传，图片、音视频、字体和 Spine 的 JSON、atlas、PNG 通过返回的 URL 读取 | M3 对接对象存储与资源域名，验证 PUT/GET 权限、CORS 与 URL 生命周期。[上传](../src/app/api/file.ts#L54) · [素材读取](../src/app/components/editorContent/top/commonComponents/UIImageList.tsx#L80) |
| CloudFront 配置 GET | 非 dev 依次尝试两个配置地址，使用 editor_server_url，失败回落到 NEXT_PUBLIC_API_URL | 切换时同时核对动态配置、编译时后备地址及加载过旧配置的页面。[配置读取](../src/common/request/index.ts#L39) |
| Cocos、创作者端、平台页面 | 编辑器打开 Cocos 预览，拼出平台 /gameTest 链接，正式发布入口跳转创作者端作品详情 | M6 需要消费者验证产物、邀请与清档范围，外部应用自己的 API 要从相应应用或网关补录。[测试链接](../src/app/components/head/Head.tsx#L88) · [正式发布入口](../src/app/components/head/Head.tsx#L178) |
| 历史控件声明 `POST /file/upload` | Upload.action 仍保留该路径，有效文件在 beforeUpload 中返回 false，确认时调用 uploadApi | 当前页面走 /file/upload2。查旧客户端流量后决定是否另做兼容。[阻止自动上传](../src/app/components/editorContent/top/LocalUpload.tsx#L143) · [手动提交](../src/app/components/editorContent/top/LocalUpload.tsx#L190) · [控件声明](../src/app/components/editorContent/top/LocalUpload.tsx#L313) |

剧本 Excel、部分素材 ZIP 的组装发生在浏览器。`win.*` 是生成给游戏引擎的指令。重建涉及为这些流程提供已有的批量正文与资源地址。[剧本导出](../src/app/components/editorContent/top/playbookModal.tsx#L357) · [Spine 下载](../src/app/components/editorContent/top/commonComponents/UIImageList.tsx#L80) · [UI 生成的脚本](../src/app/components/editorContent/right/UIEditor/Menu.tsx#L503)
