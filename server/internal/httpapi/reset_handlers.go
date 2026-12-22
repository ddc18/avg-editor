package httpapi

import (
	"encoding/json"
	"net/http"
	"strings"
)

type playerResetAllRequest struct {
	GameID string `json:"gameId"` // 当前作品 ID
}

// / <summary>
// / 记录一条测试清档请求，供前端在成功后继续发起 type=0 预览。
// / 当前仓库只承载编辑器侧契约，不直接操作运行端玩家存档。
// / </summary>
// / <param name="w">HTTP 响应写入器</param>
// / <param name="r">当前请求对象</param>
func (s *Server) handlePlayerResetAll(w http.ResponseWriter, r *http.Request) {
	var req playerResetAllRequest // 请求体中的清档参数
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "invalid json body", http.StatusBadRequest)
		return
	}

	req.GameID = strings.TrimSpace(req.GameID)
	if req.GameID == "" {
		http.Error(w, "missing gameId", http.StatusBadRequest)
		return
	}

	if err := s.store.ResetAllPlayers(r.Context(), req.GameID, currentUserID(r)); mapStoreError(w, err, s.logger) {
		return
	}

	writeSuccess(w, true)
}
