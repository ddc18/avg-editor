package httpapi

import (
	"encoding/json"
	"net/http"
	"strings"
)

type templateCreateRequest struct {
	GameID string `json:"gameId"` // 当前作品 ID
	Name   string `json:"name"`   // 模板名称
}

// / <summary>
// / 把当前作品保存为模板快照，并返回模板 ID。
// / </summary>
// / <param name="w">HTTP 响应写入器</param>
// / <param name="r">当前请求对象</param>
func (s *Server) handleTemplateCreate(w http.ResponseWriter, r *http.Request) {
	var req templateCreateRequest // 请求体中的模板创建参数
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

	templateID, err := s.store.CreateTemplate(r.Context(), req.GameID, req.Name)
	if mapStoreError(w, err, s.logger) {
		return
	}

	writeSuccess(w, templateID)
}
