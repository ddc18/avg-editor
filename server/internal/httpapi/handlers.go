package httpapi

import (
	"encoding/json"
	"net/http"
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

// parseIDs 将逗号分隔的 ids 参数转换为切片。
func parseIDs(raw string) []string {
	raw = strings.TrimSpace(raw) // 兼容空串和缺省值
	if raw == "" {
		return nil
	}

	parts := strings.Split(raw, ",") // 当前前端用逗号拼接 ids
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
