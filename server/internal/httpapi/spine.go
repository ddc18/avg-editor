package httpapi

import (
	"encoding/json"
	"net/http"
	"strings"

	"avg-editor-html/server/internal/storage"
)

type spineCreateRequest struct {
	GameID string `json:"gameId"` // 当前作品 ID
}

type spineEditRequest struct {
	ID     string `json:"id"`     // Spine 组 ID
	Cover  string `json:"cover"`  // 封面资源 ID
	Atlas  string `json:"atlas"`  // atlas 资源 ID
	JSON   string `json:"json"`   // json 资源 ID
	Pics   string `json:"pics"`   // 分号分隔的 png 图集资源 ID
	Width  int    `json:"width"`  // json skeleton.width
	Height int    `json:"height"` // json skeleton.height
}

// handleSpineCreate 创建一个新的 Spine 组 ID。
func (s *Server) handleSpineCreate(w http.ResponseWriter, r *http.Request) {
	var req spineCreateRequest // 请求体中的最小 Spine 新建参数
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "invalid json body", http.StatusBadRequest)
		return
	}

	req.GameID = strings.TrimSpace(req.GameID)
	if req.GameID == "" {
		http.Error(w, "missing gameId", http.StatusBadRequest)
		return
	}

	spineID, err := s.store.CreateSpine(r.Context(), req.GameID)
	if mapStoreError(w, err, s.logger) {
		return
	}

	writeSuccess(w, spineID)
}

// handleSpineEdit 保存一组 Spine 资源映射；gameId 来自 query，文件 ID 来自 body。
func (s *Server) handleSpineEdit(w http.ResponseWriter, r *http.Request) {
	gameID := strings.TrimSpace(r.URL.Query().Get("gameId")) // 前端把 gameId 放在 query，而不是 body。
	if gameID == "" {
		http.Error(w, "missing gameId", http.StatusBadRequest)
		return
	}

	var req spineEditRequest // 请求体中的 Spine 组装参数
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "invalid json body", http.StatusBadRequest)
		return
	}

	req.ID = strings.TrimSpace(req.ID)
	req.Cover = strings.TrimSpace(req.Cover)
	req.Atlas = strings.TrimSpace(req.Atlas)
	req.JSON = strings.TrimSpace(req.JSON)
	if req.ID == "" || req.Cover == "" || req.Atlas == "" || req.JSON == "" {
		http.Error(w, "missing spine fields", http.StatusBadRequest)
		return
	}

	if err := s.store.SaveSpine(r.Context(), storage.SpineBundle{
		ID:     req.ID,                   // 当前编辑的 Spine 组 ID
		GameID: gameID,                   // 所属作品 ID
		Cover:  req.Cover,                // 封面资源 ID
		Atlas:  req.Atlas,                // atlas 资源 ID
		JSON:   req.JSON,                 // json 资源 ID
		Pics:   parseSpinePics(req.Pics), // 分号串拆成保持顺序的资源 ID 列表
		Width:  req.Width,                // json skeleton.width
		Height: req.Height,               // json skeleton.height
	}); mapStoreError(w, err, s.logger) {
		return
	}

	writeSuccess(w, true)
}

// handleSpineQuery 返回前端骨骼预览、下载和编辑弹窗所需的 Spine 详情。
func (s *Server) handleSpineQuery(w http.ResponseWriter, r *http.Request) {
	spineID := strings.TrimSpace(r.URL.Query().Get("id")) // 前端通过 query 传 Spine 组 ID
	if spineID == "" {
		http.Error(w, "missing id", http.StatusBadRequest)
		return
	}

	data, err := s.store.GetSpine(r.Context(), spineID)
	if mapStoreError(w, err, s.logger) {
		return
	}

	writeSuccess(w, data)
}

// parseSpinePics 把前端分号分隔的 pics 字符串拆成有序数组。
func parseSpinePics(raw string) []string {
	parts := strings.Split(raw, ";")        // pics 在前端固定用分号串传输
	result := make([]string, 0, len(parts)) // 清洗后的图片资源 ID 列表
	for _, part := range parts {
		id := strings.TrimSpace(part)
		if id == "" {
			continue
		}
		result = append(result, id)
	}

	return result
}
