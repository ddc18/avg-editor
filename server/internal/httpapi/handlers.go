package httpapi

import (
	"encoding/json"
	"net/http"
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

	// 当前阶段先确认作品存在，后续再把真实解锁状态落到存储层。
	if _, err := s.store.GetGameInfo(r.Context(), req.GameID); mapStoreError(w, err, s.logger) {
		return
	}

	writeSuccess(w, "")
}

// handleTeamAction 返回当前作品的锁定列表，当前阶段先返回空数组。
func (s *Server) handleTeamAction(w http.ResponseWriter, r *http.Request) {
	gameID := strings.TrimSpace(r.URL.Query().Get("gameId")) // 前端通过 query 传 gameId
	if gameID == "" {
		http.Error(w, "missing gameId", http.StatusBadRequest)
		return
	}

	// 步骤12只需要首屏初始化成功，M5 再补真实占用状态。
	if _, err := s.store.GetGameInfo(r.Context(), gameID); mapStoreError(w, err, s.logger) {
		return
	}

	writeSuccess(w, []any{})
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
