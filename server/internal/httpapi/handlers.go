package httpapi

import (
	"encoding/json"
	"net/http"
	"sort"
	"strconv"
	"strings"

	"avg-editor-html/server/internal/storage"
)

type teamLoginRequest struct {
	GameID string `json:"gameId"` // 前端 POST body 中的作品 ID
}

type teamUnlockRequest struct {
	GameID string `json:"gameId"` // 前端 POST body 中的作品 ID
	Target string `json:"target"` // 当前解锁目标，现阶段只做透传兼容
	Topic  string `json:"topic"`  // 当前解锁主题，如 var、array、commodity
}

type storyCreateRequest struct {
	GameID string `json:"gameId"` // 前端 POST body 中的作品 ID
}

type codeCreateRequest struct {
	GameID string `json:"gameId"` // 前端 POST body 中的作品 ID
	Name   string `json:"name"`   // 前端新建时携带的函数名，当前阶段由树保存负责落库
}

type treeEditRequest struct {
	GameID string `json:"gameId"` // 前端 POST body 中的作品 ID
	Data   string `json:"data"`   // 前端提交的整棵树 JSON
}

type gameDocumentEditRequest struct {
	GameID string `json:"gameId"` // 前端 POST body 中的作品 ID
	Data   string `json:"data"`   // 前端提交的作品级文档 JSON 字符串
}

type favorAddRequest struct {
	GameID string `json:"gameId"` // 前端 POST body 中的作品 ID
	Name   string `json:"name"`   // 前端提交的常用组件名
}

type codeEditRequest struct {
	ID    string `json:"id"`    // 当前函数节点 ID
	Data  string `json:"data"`  // 当前函数脚本原文
	Total int    `json:"total"` // 前端会复用统一保存结构，这里仅兼容接收
}

type storyEditRequest struct {
	ID    string `json:"id"`    // 当前剧情节点 ID
	Data  string `json:"data"`  // 当前剧情脚本原文
	Total int    `json:"total"` // 前端统计出的剧情字数
}

type editReplaceAllRequest struct {
	GameID string `json:"gameId"` // 前端 POST body 中的作品 ID
	Source string `json:"source"` // 待替换的原文关键词
	Target string `json:"target"` // 替换后的新文本
	IDs    string `json:"ids"`    // 逗号分隔的剧情节点 ID，空串表示整部作品
}

type uiCreateRequest struct {
	GameID string `json:"gameId"` // 前端 POST body 中的作品 ID
	Type   int    `json:"type"`   // UI 类型模式，当前阶段仅兼容接收
	Data   string `json:"data"`   // 对话框等节点会在创建时直接带上默认正文
}

type uiNodeRequest struct {
	ID string `json:"id"` // 当前 UI 节点 ID
}

type uiEditRequest struct {
	ID     string `json:"id"`     // 当前 UI 节点 ID
	Data   string `json:"data"`   // 当前 UI 完整 JSON 字符串
	Type   int    `json:"type"`   // UI 编辑模式，前端会原样透传
	UIType string `json:"uiType"` // UI 模板类型，供 recover 推断默认值
}

type selectEnterTypeRequest struct {
	GameID    string `json:"gameId"`    // 当前作品 ID
	EnterID   string `json:"enterId"`   // 目标入口 UI 节点 ID
	EnterType int    `json:"enterType"` // 0 取消封面入口，1 设置封面入口
}

// handleUIQueryList 返回 UI 目录树 JSON 文本。
func (s *Server) handleUIQueryList(w http.ResponseWriter, r *http.Request) {
	s.handleTreeQueryList(w, r, storage.TreeKindUI)
}

// handleCodeQueryList 返回函数目录树 JSON 文本。
func (s *Server) handleCodeQueryList(w http.ResponseWriter, r *http.Request) {
	s.handleTreeQueryList(w, r, storage.TreeKindCode)
}

// handleStoryQueryList 返回剧情目录树 JSON 文本。
func (s *Server) handleStoryQueryList(w http.ResponseWriter, r *http.Request) {
	s.handleTreeQueryList(w, r, storage.TreeKindStory)
}

// handleUIQuery 返回单个 UI 详情 JSON 文本。
func (s *Server) handleUIQuery(w http.ResponseWriter, r *http.Request) {
	s.handleNodeQuery(w, r, storage.TreeKindUI, "null")
}

// handleCodeQuery 返回单个函数脚本原文。
func (s *Server) handleCodeQuery(w http.ResponseWriter, r *http.Request) {
	s.handleNodeQuery(w, r, storage.TreeKindCode, "")
}

// handleStoryQuery 返回单个剧情脚本原文。
func (s *Server) handleStoryQuery(w http.ResponseWriter, r *http.Request) {
	s.handleNodeQuery(w, r, storage.TreeKindStory, "")
}

// handleGameGetInfo 返回首屏所需的作品基础信息 JSON 文本。
func (s *Server) handleGameGetInfo(w http.ResponseWriter, r *http.Request) {
	gameID := strings.TrimSpace(r.URL.Query().Get("gameId")) // 前端通过 query 传 gameId
	if gameID == "" {
		http.Error(w, "missing gameId", http.StatusBadRequest)
		return
	}

	game, err := s.store.GetGameInfo(r.Context(), gameID)
	if mapStoreError(w, err, s.logger) {
		return
	}

	data, err := json.Marshal(game)
	if err != nil {
		s.logger.Printf("marshal game info failed: %v", err)
		http.Error(w, http.StatusText(http.StatusInternalServerError), http.StatusInternalServerError)
		return
	}

	// 这里必须返回 JSON 字符串，前端会再执行一次 JSON.parse。
	writeSuccess(w, string(data))
}

// handleTeamLogin 返回当前用户进入作品后的团队登录态。
func (s *Server) handleTeamLogin(w http.ResponseWriter, r *http.Request) {
	var req teamLoginRequest // 请求体中的最小字段集合
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "invalid json body", http.StatusBadRequest)
		return
	}

	req.GameID = strings.TrimSpace(req.GameID)
	if req.GameID == "" {
		http.Error(w, "missing gameId", http.StatusBadRequest)
		return
	}

	userID := strings.TrimSpace(r.Header.Get("userid")) // 当前前端约定通过 header 透传用户 ID
	teamLogin, err := s.store.GetTeamLogin(r.Context(), req.GameID, userID)
	if mapStoreError(w, err, s.logger) {
		return
	}

	writeSuccess(w, teamLogin)
}

// handleTeamUnlock 接收解锁请求并返回成功壳子。
func (s *Server) handleTeamUnlock(w http.ResponseWriter, r *http.Request) {
	var req teamUnlockRequest // 请求体中的最小字段集合
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "invalid json body", http.StatusBadRequest)
		return
	}

	req.GameID = strings.TrimSpace(req.GameID)
	req.Target = strings.TrimSpace(req.Target)
	req.Topic = strings.TrimSpace(req.Topic)
	if req.GameID == "" {
		http.Error(w, "missing gameId", http.StatusBadRequest)
		return
	}

	// 占用主体优先取当前登录用户，缺失时回退到前端显式透传的 target。
	userID := currentUserID(r)
	if userID == "" {
		userID = req.Target
	}
	if userID == "" {
		http.Error(w, "missing userid", http.StatusBadRequest)
		return
	}

	// topic 为空表示释放该用户在本作品下的全部占用。
	if err := s.store.UnlockTeamTopic(r.Context(), req.GameID, req.Topic, userID); mapStoreError(w, err, s.logger) {
		return
	}
	s.publishTeamAction(r.Context(), req.GameID, userID) // 步骤30：释放占用后广播最新锁列表

	writeSuccess(w, "")
}

// handleTeamAction 返回当前作品的编辑占用列表。
func (s *Server) handleTeamAction(w http.ResponseWriter, r *http.Request) {
	gameID := strings.TrimSpace(r.URL.Query().Get("gameId")) // 前端通过 query 传 gameId
	if gameID == "" {
		http.Error(w, "missing gameId", http.StatusBadRequest)
		return
	}

	locks, err := s.store.ListTeamLocks(r.Context(), gameID)
	if mapStoreError(w, err, s.logger) {
		return
	}

	writeSuccess(w, locks)
}

// handleFontQueryList 返回首屏字体列表 JSON 文本。
func (s *Server) handleFontQueryList(w http.ResponseWriter, r *http.Request) {
	fonts, err := s.store.ListFonts(r.Context())
	if mapStoreError(w, err, s.logger) {
		return
	}

	data, err := json.Marshal(fonts)
	if err != nil {
		s.logger.Printf("marshal font list failed: %v", err)
		http.Error(w, http.StatusText(http.StatusInternalServerError), http.StatusInternalServerError)
		return
	}

	// 字体列表也必须保持字符串包裹的历史协议。
	writeSuccess(w, string(data))
}

// handleUIBatchQuery 返回指定作品下的 UI 详情映射。
func (s *Server) handleUIBatchQuery(w http.ResponseWriter, r *http.Request) {
	gameID := strings.TrimSpace(r.URL.Query().Get("gameId")) // 前端通过 query 传 gameId
	if gameID == "" {
		http.Error(w, "missing gameId", http.StatusBadRequest)
		return
	}

	ids := parseIDs(r.URL.Query().Get("ids")) // 兼容省略 ids 与逗号分隔 ids
	data, err := s.store.ListUINodeContents(r.Context(), gameID, ids)
	if mapStoreError(w, err, s.logger) {
		return
	}

	writeSuccess(w, data)
}

// handleSettingQuery 返回作品设置 JSON 文本。
func (s *Server) handleSettingQuery(w http.ResponseWriter, r *http.Request) {
	s.handleGameDocumentQuery(w, r, storage.DocumentKindSetting)
}

// handleSettingEdit 保存作品设置 JSON 文本。
func (s *Server) handleSettingEdit(w http.ResponseWriter, r *http.Request) {
	s.handleGameDocumentEdit(w, r, storage.DocumentKindSetting)
}

// handleFavorQueryList 返回常用组件列表数组。
func (s *Server) handleFavorQueryList(w http.ResponseWriter, r *http.Request) {
	gameID := strings.TrimSpace(r.URL.Query().Get("gameId")) // 前端通过 query 传 gameId
	if gameID == "" {
		http.Error(w, "missing gameId", http.StatusBadRequest)
		return
	}

	data, err := s.store.ListFavorItems(r.Context(), gameID)
	if mapStoreError(w, err, s.logger) {
		return
	}

	writeSuccess(w, data)
}

// handleFavorAdd 追加一条常用组件。
func (s *Server) handleFavorAdd(w http.ResponseWriter, r *http.Request) {
	var req favorAddRequest // 请求体中的最小字段集合
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "invalid json body", http.StatusBadRequest)
		return
	}

	req.GameID = strings.TrimSpace(req.GameID)
	req.Name = strings.TrimSpace(req.Name)
	if req.GameID == "" {
		http.Error(w, "missing gameId", http.StatusBadRequest)
		return
	}
	if req.Name == "" {
		http.Error(w, "missing name", http.StatusBadRequest)
		return
	}

	if err := s.store.AddFavorItem(r.Context(), req.GameID, req.Name); mapStoreError(w, err, s.logger) {
		return
	}

	writeSuccess(w, true)
}

// handleFavorDelete 删除一条常用组件。
func (s *Server) handleFavorDelete(w http.ResponseWriter, r *http.Request) {
	gameID := strings.TrimSpace(r.URL.Query().Get("gameId")) // 前端通过 query 传 gameId
	name := strings.TrimSpace(r.URL.Query().Get("name"))     // 前端通过 query 传组件名
	if gameID == "" {
		http.Error(w, "missing gameId", http.StatusBadRequest)
		return
	}
	if name == "" {
		http.Error(w, "missing name", http.StatusBadRequest)
		return
	}

	if err := s.store.DeleteFavorItem(r.Context(), gameID, name); mapStoreError(w, err, s.logger) {
		return
	}

	writeSuccess(w, true)
}

// handleCheatQuery 返回防作弊条件 JSON 文本。
func (s *Server) handleCheatQuery(w http.ResponseWriter, r *http.Request) {
	s.handleGameDocumentQuery(w, r, storage.DocumentKindCheat)
}

// handleI18nQuery 返回多语言文档 JSON 文本。
func (s *Server) handleI18nQuery(w http.ResponseWriter, r *http.Request) {
	s.handleGameDocumentQuery(w, r, storage.DocumentKindI18n)
}

// handleI18nEdit 保存多语言文档 JSON 文本。
func (s *Server) handleI18nEdit(w http.ResponseWriter, r *http.Request) {
	s.handleGameDocumentEdit(w, r, storage.DocumentKindI18n)
}

// handleUICreate 创建新的 UI 节点并返回新 ID。
func (s *Server) handleUICreate(w http.ResponseWriter, r *http.Request) {
	var req uiCreateRequest // 请求体中的最小字段集合
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "invalid json body", http.StatusBadRequest)
		return
	}

	req.GameID = strings.TrimSpace(req.GameID)
	if req.GameID == "" {
		http.Error(w, "missing gameId", http.StatusBadRequest)
		return
	}

	nodeID, err := s.store.CreateUINode(r.Context(), req.GameID, req.Data)
	if mapStoreError(w, err, s.logger) {
		return
	}

	writeSuccess(w, nodeID)
}

// handleUICopy 复制一个现有 UI 节点并返回新的节点 ID。
func (s *Server) handleUICopy(w http.ResponseWriter, r *http.Request) {
	var req uiNodeRequest // 请求体中的最小字段集合
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "invalid json body", http.StatusBadRequest)
		return
	}

	req.ID = strings.TrimSpace(req.ID)
	if req.ID == "" {
		http.Error(w, "missing id", http.StatusBadRequest)
		return
	}

	nodeID, err := s.store.CopyUINode(r.Context(), req.ID)
	if err != nil {
		s.logger.Printf("copy ui content failed: %v", err)
		http.Error(w, http.StatusText(http.StatusInternalServerError), http.StatusInternalServerError)
		return
	}

	writeSuccess(w, nodeID)
}

// handleUIEditList 保存整棵 UI 树 JSON。
func (s *Server) handleUIEditList(w http.ResponseWriter, r *http.Request) {
	var req treeEditRequest // 请求体中的最小字段集合
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "invalid json body", http.StatusBadRequest)
		return
	}

	req.GameID = strings.TrimSpace(req.GameID)
	if req.GameID == "" {
		http.Error(w, "missing gameId", http.StatusBadRequest)
		return
	}

	if err := s.store.SaveTreeDocument(r.Context(), req.GameID, storage.TreeKindUI, req.Data); mapStoreError(w, err, s.logger) {
		return
	}

	writeSuccess(w, true)
}

// handleUIEdit 保存单个 UI 节点详情。
func (s *Server) handleUIEdit(w http.ResponseWriter, r *http.Request) {
	var req uiEditRequest // 请求体中的最小字段集合
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "invalid json body", http.StatusBadRequest)
		return
	}

	req.ID = strings.TrimSpace(req.ID)
	if req.ID == "" {
		http.Error(w, "missing id", http.StatusBadRequest)
		return
	}

	payload := normalizeUISavePayload(req.Data, req.Type, req.UIType) // 把 recover 所需元信息并回 UI JSON 顶层
	if err := s.store.SaveUIContent(r.Context(), req.ID, payload); err != nil {
		s.logger.Printf("save ui content failed: %v", err)
		http.Error(w, http.StatusText(http.StatusInternalServerError), http.StatusInternalServerError)
		return
	}

	writeSuccess(w, true)
}

// handleUIRecover 返回当前 UI 节点对应的默认模板 JSON。
func (s *Server) handleUIRecover(w http.ResponseWriter, r *http.Request) {
	var req uiNodeRequest // 请求体中的最小字段集合
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "invalid json body", http.StatusBadRequest)
		return
	}

	req.ID = strings.TrimSpace(req.ID)
	if req.ID == "" {
		http.Error(w, "missing id", http.StatusBadRequest)
		return
	}

	data, found, err := s.store.GetNodeContent(r.Context(), req.ID, storage.TreeKindUI)
	if err != nil {
		mapStoreError(w, err, s.logger)
		return
	}
	if !found {
		data = "null" // 未初始化 UI 也允许按节点 ID 推断默认模板
	}

	writeSuccess(w, recoverUIContent(req.ID, data))
}

// handleUISetMallEntrance 把指定 UI 节点标记为商城主入口。
func (s *Server) handleUISetMallEntrance(w http.ResponseWriter, r *http.Request) {
	var req uiNodeRequest // 请求体中的最小字段集合
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "invalid json body", http.StatusBadRequest)
		return
	}

	req.ID = strings.TrimSpace(req.ID)
	if req.ID == "" {
		http.Error(w, "missing id", http.StatusBadRequest)
		return
	}

	gameID, found, err := s.store.FindUIGameID(r.Context(), req.ID)
	if err != nil {
		s.logger.Printf("find ui game id failed: %v", err)
		http.Error(w, http.StatusText(http.StatusInternalServerError), http.StatusInternalServerError)
		return
	}
	if !found {
		http.Error(w, "ui node not found", http.StatusBadRequest)
		return
	}

	if err := s.updateUITreeFlag(r.Context(), gameID, "isHostMall", req.ID); mapStoreError(w, err, s.logger) {
		return
	}

	writeSuccess(w, true)
}

// handleGameSelectEnterType 更新 UI 树上的封面入口标记。
func (s *Server) handleGameSelectEnterType(w http.ResponseWriter, r *http.Request) {
	var req selectEnterTypeRequest // 请求体中的最小字段集合
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "invalid json body", http.StatusBadRequest)
		return
	}

	req.GameID = strings.TrimSpace(req.GameID)
	req.EnterID = strings.TrimSpace(req.EnterID)
	if req.GameID == "" {
		http.Error(w, "missing gameId", http.StatusBadRequest)
		return
	}
	if req.EnterType != 0 && req.EnterType != 1 {
		http.Error(w, "invalid enterType", http.StatusBadRequest)
		return
	}
	if req.EnterType == 1 && req.EnterID == "" {
		http.Error(w, "missing enterId", http.StatusBadRequest)
		return
	}

	targetID := "" // enterType=0 时清空全部封面入口标记
	if req.EnterType == 1 {
		targetID = req.EnterID
	}

	if err := s.updateUITreeFlag(r.Context(), req.GameID, "isCover", targetID); mapStoreError(w, err, s.logger) {
		return
	}

	writeSuccess(w, true)
}

// handleResourceQuery 返回素材窗口消费的分组 JSON 字符串。
func (s *Server) handleResourceQuery(w http.ResponseWriter, r *http.Request) {
	gameID := strings.TrimSpace(r.URL.Query().Get("gameId")) // 前端通过 query 传 gameId
	if gameID == "" {
		http.Error(w, "missing gameId", http.StatusBadRequest)
		return
	}

	resourceType, err := parseIntQuery(r, "type") // 素材类型由 query 透传
	if err != nil {
		http.Error(w, "invalid type", http.StatusBadRequest)
		return
	}

	data, err := s.store.ListResourceGroups(r.Context(), gameID, resourceType)
	if mapStoreError(w, err, s.logger) {
		return
	}

	payload, err := json.Marshal(data)
	if err != nil {
		s.logger.Printf("marshal resource groups failed: %v", err)
		http.Error(w, http.StatusText(http.StatusInternalServerError), http.StatusInternalServerError)
		return
	}

	writeSuccess(w, string(payload))
}

// handleResourceGetImageInfo 返回指定资源详情 JSON 字符串。
func (s *Server) handleResourceGetImageInfo(w http.ResponseWriter, r *http.Request) {
	gameID := strings.TrimSpace(r.URL.Query().Get("gameId")) // 前端通过 query 传 gameId
	if gameID == "" {
		http.Error(w, "missing gameId", http.StatusBadRequest)
		return
	}

	ids := parseIDs(r.URL.Query().Get("ids")) // 资源 id 可为逗号串
	data, err := s.store.ListResourcesByIDs(r.Context(), gameID, ids)
	if mapStoreError(w, err, s.logger) {
		return
	}

	payload, err := json.Marshal(data)
	if err != nil {
		s.logger.Printf("marshal resource infos failed: %v", err)
		http.Error(w, http.StatusText(http.StatusInternalServerError), http.StatusInternalServerError)
		return
	}

	writeSuccess(w, string(payload))
}

// handleCommodityQueryList 返回商品列表 JSON 字符串。
func (s *Server) handleCommodityQueryList(w http.ResponseWriter, r *http.Request) {
	gameID := strings.TrimSpace(r.URL.Query().Get("gameId")) // 前端通过 query 传 gameId
	if gameID == "" {
		http.Error(w, "missing gameId", http.StatusBadRequest)
		return
	}

	// 步骤29：读取商品主题即视为开始编辑，自动登记当前用户的占用。
	if userID := currentUserID(r); userID != "" {
		if err := s.store.LockTeamTopic(r.Context(), gameID, storage.TeamTopicCommodity, userID); mapStoreError(w, err, s.logger) {
			return
		}
		s.publishTeamAction(r.Context(), gameID, userID) // 步骤30：占用变更后广播最新锁列表
	}

	productType, err := parseIntQueryWithDefault(r, "type", 0) // 商品类型缺省时返回全部
	if err != nil {
		http.Error(w, "invalid type", http.StatusBadRequest)
		return
	}

	data, err := s.store.ListCommodities(r.Context(), gameID, productType)
	if mapStoreError(w, err, s.logger) {
		return
	}

	payload, err := json.Marshal(data)
	if err != nil {
		s.logger.Printf("marshal commodity list failed: %v", err)
		http.Error(w, http.StatusText(http.StatusInternalServerError), http.StatusInternalServerError)
		return
	}

	writeSuccess(w, string(payload))
}

// handleCodeCreate 创建新的函数节点并返回新 ID。
func (s *Server) handleCodeCreate(w http.ResponseWriter, r *http.Request) {
	var req codeCreateRequest // 请求体中的最小字段集合
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "invalid json body", http.StatusBadRequest)
		return
	}

	req.GameID = strings.TrimSpace(req.GameID)
	req.Name = strings.TrimSpace(req.Name)
	if req.GameID == "" {
		http.Error(w, "missing gameId", http.StatusBadRequest)
		return
	}

	nodeID, err := s.store.CreateCodeNode(r.Context(), req.GameID)
	if mapStoreError(w, err, s.logger) {
		return
	}

	writeSuccess(w, nodeID)
}

// handleStoryCreate 创建新的剧情节点并返回新 ID。
func (s *Server) handleStoryCreate(w http.ResponseWriter, r *http.Request) {
	var req storyCreateRequest // 请求体中的最小字段集合
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "invalid json body", http.StatusBadRequest)
		return
	}

	req.GameID = strings.TrimSpace(req.GameID)
	if req.GameID == "" {
		http.Error(w, "missing gameId", http.StatusBadRequest)
		return
	}

	nodeID, err := s.store.CreateStoryNode(r.Context(), req.GameID)
	if mapStoreError(w, err, s.logger) {
		return
	}

	writeSuccess(w, nodeID)
}

// handleCodeEditList 保存整棵函数树 JSON。
func (s *Server) handleCodeEditList(w http.ResponseWriter, r *http.Request) {
	var req treeEditRequest // 请求体中的最小字段集合
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "invalid json body", http.StatusBadRequest)
		return
	}

	req.GameID = strings.TrimSpace(req.GameID)
	if req.GameID == "" {
		http.Error(w, "missing gameId", http.StatusBadRequest)
		return
	}

	if err := s.store.SaveTreeDocument(r.Context(), req.GameID, storage.TreeKindCode, req.Data); mapStoreError(w, err, s.logger) {
		return
	}

	writeSuccess(w, true)
}

// handleStoryEditList 保存整棵剧情树 JSON。
func (s *Server) handleStoryEditList(w http.ResponseWriter, r *http.Request) {
	var req treeEditRequest // 请求体中的最小字段集合
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "invalid json body", http.StatusBadRequest)
		return
	}

	req.GameID = strings.TrimSpace(req.GameID)
	if req.GameID == "" {
		http.Error(w, "missing gameId", http.StatusBadRequest)
		return
	}

	if err := s.store.SaveTreeDocument(r.Context(), req.GameID, storage.TreeKindStory, req.Data); mapStoreError(w, err, s.logger) {
		return
	}

	writeSuccess(w, true)
}

// handleCodeEdit 保存单个函数正文。
func (s *Server) handleCodeEdit(w http.ResponseWriter, r *http.Request) {
	var req codeEditRequest // 请求体中的最小字段集合
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "invalid json body", http.StatusBadRequest)
		return
	}

	req.ID = strings.TrimSpace(req.ID)
	if req.ID == "" {
		http.Error(w, "missing id", http.StatusBadRequest)
		return
	}

	if err := s.store.SaveCodeContent(r.Context(), req.ID, req.Data); err != nil {
		s.logger.Printf("save code content failed: %v", err)
		http.Error(w, http.StatusText(http.StatusInternalServerError), http.StatusInternalServerError)
		return
	}

	writeSuccess(w, true)
}

// handleStoryEdit 保存单个剧情正文和字数。
func (s *Server) handleStoryEdit(w http.ResponseWriter, r *http.Request) {
	var req storyEditRequest // 请求体中的最小字段集合
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "invalid json body", http.StatusBadRequest)
		return
	}

	req.ID = strings.TrimSpace(req.ID)
	if req.ID == "" {
		http.Error(w, "missing id", http.StatusBadRequest)
		return
	}

	if req.Total < 0 {
		http.Error(w, "invalid total", http.StatusBadRequest)
		return
	}

	if err := s.store.SaveStoryContent(r.Context(), req.ID, req.Data, req.Total); err != nil {
		s.logger.Printf("save story content failed: %v", err)
		http.Error(w, http.StatusText(http.StatusInternalServerError), http.StatusInternalServerError)
		return
	}

	writeSuccess(w, true)
}

// handleStoryWords 返回指定作品下全部剧情字数字典。
func (s *Server) handleStoryWords(w http.ResponseWriter, r *http.Request) {
	gameID := strings.TrimSpace(r.URL.Query().Get("gameId")) // 前端通过 query 传 gameId
	if gameID == "" {
		http.Error(w, "missing gameId", http.StatusBadRequest)
		return
	}

	data, err := s.store.ListStoryWordCounts(r.Context(), gameID)
	if mapStoreError(w, err, s.logger) {
		return
	}

	writeSuccess(w, data)
}

// handleStoryBatchQuery 返回指定作品下的剧情正文映射，前端导出全部剧本时消费。
func (s *Server) handleStoryBatchQuery(w http.ResponseWriter, r *http.Request) {
	gameID := strings.TrimSpace(r.URL.Query().Get("gameId")) // 前端通过 query 传 gameId
	if gameID == "" {
		http.Error(w, "missing gameId", http.StatusBadRequest)
		return
	}

	ids := parseIDs(r.URL.Query().Get("ids")) // 前端通常不传 ids，此时返回该作品全部剧情
	data, err := s.store.ListStoryContents(r.Context(), gameID, ids)
	if mapStoreError(w, err, s.logger) {
		return
	}

	writeSuccess(w, data)
}

// handleEditFindAll 返回剧情正文中包含指定关键词的节点 ID 列表。
func (s *Server) handleEditFindAll(w http.ResponseWriter, r *http.Request) {
	gameID := strings.TrimSpace(r.URL.Query().Get("gameId")) // 前端通过 query 传 gameId
	if gameID == "" {
		http.Error(w, "missing gameId", http.StatusBadRequest)
		return
	}

	source := r.URL.Query().Get("source") // 关键词原样比对，保留大小写与空白
	if source == "" {
		// 空关键词无法定义命中语义，直接返回空结果而不是全量。
		writeSuccess(w, []string{})
		return
	}

	contents, err := s.store.ListStoryContents(r.Context(), gameID, nil)
	if mapStoreError(w, err, s.logger) {
		return
	}

	matched := make([]string, 0, len(contents)) // 命中的剧情节点 ID
	for nodeID, data := range contents {
		if strings.Contains(data, source) {
			matched = append(matched, nodeID)
		}
	}
	sort.Strings(matched) // 固定顺序，便于前端展示与测试断言

	writeSuccess(w, matched)
}

// handleEditReplaceAll 批量替换指定作品下剧情节点的正文关键词。
func (s *Server) handleEditReplaceAll(w http.ResponseWriter, r *http.Request) {
	var req editReplaceAllRequest // 请求体中的最小字段集合
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "invalid json body", http.StatusBadRequest)
		return
	}

	req.GameID = strings.TrimSpace(req.GameID)
	req.IDs = strings.TrimSpace(req.IDs)
	if req.GameID == "" {
		http.Error(w, "missing gameId", http.StatusBadRequest)
		return
	}
	if req.Source == "" {
		http.Error(w, "missing source", http.StatusBadRequest)
		return
	}

	ids := parseIDs(req.IDs) // 空 ids 表示整部作品
	contents, err := s.store.ListStoryContents(r.Context(), req.GameID, ids)
	if mapStoreError(w, err, s.logger) {
		return
	}

	// 字数由前端在保存时统计，这里替换后沿用原字数，避免 Go 端复制前端解析口径。
	wordCounts, err := s.store.ListStoryWordCounts(r.Context(), req.GameID)
	if mapStoreError(w, err, s.logger) {
		return
	}

	for nodeID, data := range contents {
		if !strings.Contains(data, req.Source) {
			continue // 未命中关键词的剧情保持原样
		}

		replaced := strings.ReplaceAll(data, req.Source, req.Target) // 替换后的剧情正文
		if err := s.store.SaveStoryContent(r.Context(), nodeID, replaced, wordCounts[nodeID]); err != nil {
			s.logger.Printf("replace story content failed: %v", err)
			http.Error(w, http.StatusText(http.StatusInternalServerError), http.StatusInternalServerError)
			return
		}
	}

	writeSuccess(w, true)
}

// handleUIDelete 删除单个 UI 节点正文。
func (s *Server) handleUIDelete(w http.ResponseWriter, r *http.Request) {
	nodeID := strings.TrimSpace(r.URL.Query().Get("id")) // 删除接口只透传节点 ID
	if nodeID == "" {
		http.Error(w, "missing id", http.StatusBadRequest)
		return
	}

	if err := s.store.DeleteUIContent(r.Context(), nodeID); err != nil {
		s.logger.Printf("delete ui content failed: %v", err)
		http.Error(w, http.StatusText(http.StatusInternalServerError), http.StatusInternalServerError)
		return
	}

	writeSuccess(w, true)
}

// handleCodeDelete 删除单个函数节点正文。
func (s *Server) handleCodeDelete(w http.ResponseWriter, r *http.Request) {
	nodeID := strings.TrimSpace(r.URL.Query().Get("id")) // 删除接口只透传节点 ID
	if nodeID == "" {
		http.Error(w, "missing id", http.StatusBadRequest)
		return
	}

	if err := s.store.DeleteCodeContent(r.Context(), nodeID); err != nil {
		s.logger.Printf("delete code content failed: %v", err)
		http.Error(w, http.StatusText(http.StatusInternalServerError), http.StatusInternalServerError)
		return
	}

	writeSuccess(w, true)
}

// handleStoryDelete 删除单个剧情节点正文。
func (s *Server) handleStoryDelete(w http.ResponseWriter, r *http.Request) {
	nodeID := strings.TrimSpace(r.URL.Query().Get("id")) // 删除接口只透传节点 ID
	if nodeID == "" {
		http.Error(w, "missing id", http.StatusBadRequest)
		return
	}

	if err := s.store.DeleteStoryContent(r.Context(), nodeID); err != nil {
		s.logger.Printf("delete story content failed: %v", err)
		http.Error(w, http.StatusText(http.StatusInternalServerError), http.StatusInternalServerError)
		return
	}

	writeSuccess(w, true)
}

// handleTreeQueryList 统一返回目录树 JSON 文本。
func (s *Server) handleTreeQueryList(w http.ResponseWriter, r *http.Request, treeKind string) {
	gameID := strings.TrimSpace(r.URL.Query().Get("gameId")) // 前端通过 query 传 gameId
	if gameID == "" {
		http.Error(w, "missing gameId", http.StatusBadRequest)
		return
	}

	data, err := s.store.GetTreeDocument(r.Context(), gameID, treeKind)
	if mapStoreError(w, err, s.logger) {
		return
	}

	writeSuccess(w, data)
}

// handleNodeQuery 统一返回单个节点详情。
func (s *Server) handleNodeQuery(w http.ResponseWriter, r *http.Request, contentKind string, missingValue string) {
	nodeID := strings.TrimSpace(r.URL.Query().Get("id")) // 单个节点详情按 id 查询
	if nodeID == "" {
		http.Error(w, "missing id", http.StatusBadRequest)
		return
	}

	data, found, err := s.store.GetNodeContent(r.Context(), nodeID, contentKind)
	if err != nil {
		mapStoreError(w, err, s.logger)
		return
	}
	if !found {
		writeSuccess(w, missingValue)
		return
	}

	writeSuccess(w, data)
}

// handleGameDocumentQuery 统一返回作品级文档字符串。
func (s *Server) handleGameDocumentQuery(w http.ResponseWriter, r *http.Request, documentKind string) {
	gameID := strings.TrimSpace(r.URL.Query().Get("gameId")) // 前端通过 query 传 gameId
	if gameID == "" {
		http.Error(w, "missing gameId", http.StatusBadRequest)
		return
	}

	data, err := s.store.GetGameDocument(r.Context(), gameID, documentKind)
	if mapStoreError(w, err, s.logger) {
		return
	}

	writeSuccess(w, data)
}

// handleGameDocumentEdit 统一保存作品级文档字符串。
func (s *Server) handleGameDocumentEdit(w http.ResponseWriter, r *http.Request, documentKind string) {
	var req gameDocumentEditRequest // 请求体中的最小字段集合
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "invalid json body", http.StatusBadRequest)
		return
	}

	req.GameID = strings.TrimSpace(req.GameID)
	if req.GameID == "" {
		http.Error(w, "missing gameId", http.StatusBadRequest)
		return
	}

	if err := s.store.SaveGameDocument(r.Context(), req.GameID, documentKind, req.Data); mapStoreError(w, err, s.logger) {
		return
	}

	writeSuccess(w, true)
}

// parseIDs 将逗号分隔的 ids 参数转换为切片。
func parseIDs(raw string) []string {
	raw = strings.TrimSpace(raw) // 兼容空串和缺省值
	if raw == "" {
		return nil
	}

	parts := strings.Split(raw, ",")     // 当前前端用逗号拼接 ids
	ids := make([]string, 0, len(parts)) // 过滤空项后的 ids
	for _, item := range parts {
		id := strings.TrimSpace(item) // 去掉多余空白
		if id == "" {
			continue
		}
		ids = append(ids, id)
	}

	return ids
}

// parseIntQuery 解析必须存在的整型 query 参数。
func parseIntQuery(r *http.Request, key string) (int, error) {
	raw := strings.TrimSpace(r.URL.Query().Get(key)) // 必填整型参数
	if raw == "" {
		return 0, strconv.ErrSyntax
	}

	value, err := strconv.Atoi(raw) // 当前前端约定用十进制数值
	if err != nil {
		return 0, err
	}

	return value, nil
}

// parseIntQueryWithDefault 解析整型 query 参数，允许为空时回退默认值。
func parseIntQueryWithDefault(r *http.Request, key string, defaultValue int) (int, error) {
	raw := strings.TrimSpace(r.URL.Query().Get(key)) // 兼容空白 query 值
	if raw == "" {
		return defaultValue, nil
	}

	value, err := strconv.Atoi(raw) // 当前前端约定用十进制数值
	if err != nil {
		return 0, err
	}

	return value, nil
}
