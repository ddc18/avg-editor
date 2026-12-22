package httpapi

import (
	"encoding/json"
	"net/http"
	"strconv"
	"strings"

	"avg-editor-html/server/internal/storage"
)

type gamePublishRequest struct {
	GameID  string `json:"game_id"` // 当前作品 ID
	Type    int    `json:"type"`    // 0 预览，1 测试发布
	EnterID string `json:"enterId"` // 指定剧情预览时透传的入口节点 ID
}

// / <summary>
// / 生成预览或测试发布状态；type=0 只需成功壳子，type=1 返回邀请信息 JSON 文本。
// / </summary>
// / <param name="w">HTTP 响应写入器</param>
// / <param name="r">当前请求对象</param>
func (s *Server) handleGamePublish(w http.ResponseWriter, r *http.Request) {
	var req gamePublishRequest // 请求体中的发布参数
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "invalid json body", http.StatusBadRequest)
		return
	}

	req.GameID = strings.TrimSpace(req.GameID)
	req.EnterID = strings.TrimSpace(req.EnterID)
	if req.GameID == "" {
		http.Error(w, "missing game_id", http.StatusBadRequest)
		return
	}
	if req.Type != storage.PublishTypePreview && req.Type != storage.PublishTypeTest {
		http.Error(w, "invalid type", http.StatusBadRequest)
		return
	}

	status, err := s.store.PublishGame(r.Context(), req.GameID, req.Type, req.EnterID)
	if mapStoreError(w, err, s.logger) {
		return
	}

	if req.Type == storage.PublishTypePreview {
		writeSuccess(w, true)
		return
	}

	payload, err := storage.MarshalPublishStatus(status) // type=1 仍返回 JSON 文本，兼容前端二次 JSON.parse
	if err != nil {
		s.logger.Printf("marshal publish status failed: %v", err)
		http.Error(w, http.StatusText(http.StatusInternalServerError), http.StatusInternalServerError)
		return
	}
	writeSuccess(w, payload)
}

// / <summary>
// / 查询当前发布状态；前端当前只在 type=1 的测试发布弹窗中调用。
// / </summary>
// / <param name="w">HTTP 响应写入器</param>
// / <param name="r">当前请求对象</param>
func (s *Server) handleGameQueryStatus(w http.ResponseWriter, r *http.Request) {
	query := r.URL.Query()
	gameID := strings.TrimSpace(query.Get("game_id")) // 发布相关接口沿用旧端 game_id 命名
	if gameID == "" {
		http.Error(w, "missing game_id", http.StatusBadRequest)
		return
	}

	rawType := strings.TrimSpace(query.Get("type"))
	if rawType == "" {
		http.Error(w, "missing type", http.StatusBadRequest)
		return
	}
	publishType, err := strconv.Atoi(rawType)
	if err != nil {
		http.Error(w, "invalid type", http.StatusBadRequest)
		return
	}
	if publishType != storage.PublishTypePreview && publishType != storage.PublishTypeTest {
		http.Error(w, "invalid type", http.StatusBadRequest)
		return
	}

	status, err := s.store.GetPublishStatus(r.Context(), gameID, publishType)
	if mapStoreError(w, err, s.logger) {
		return
	}

	payload, err := storage.MarshalPublishStatus(status) // 查询接口也返回 JSON 文本，兼容前端二次 JSON.parse
	if err != nil {
		s.logger.Printf("marshal publish status failed: %v", err)
		http.Error(w, http.StatusText(http.StatusInternalServerError), http.StatusInternalServerError)
		return
	}
	writeSuccess(w, payload)
}
