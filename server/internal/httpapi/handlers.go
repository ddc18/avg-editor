package httpapi

import (
	"encoding/json"
	"net/http"
	"strings"
)

type teamLoginRequest struct {
	GameID string `json:"gameId"` // 前端 POST body 中的作品 ID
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
