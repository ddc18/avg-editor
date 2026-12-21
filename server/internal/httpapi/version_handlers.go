package httpapi

import (
	"encoding/json"
	"net/http"
	"strconv"
	"strings"

	"avg-editor-html/server/internal/storage"
)

type versionBackupRequest struct {
	GameID string `json:"gameId"` // 当前作品 ID
	Name   string `json:"name"`   // 备份名称
}

type versionRenameRequest struct {
	GameID  string `json:"gameId"`  // 当前作品 ID
	Name    string `json:"name"`    // 新的备份名称
	Version string `json:"version"` // 待改名的版本号
}

type versionRecoverRequest struct {
	GameID  string `json:"gameId"`  // 当前作品 ID
	Version string `json:"version"` // 待恢复的版本号
}

// / <summary>
// / 返回作品的全部版本；前端按 type 自行拆分手工备份与历史版本。
// / </summary>
// / <param name="w">HTTP 响应写入器</param>
// / <param name="r">当前请求对象</param>
func (s *Server) handleVersionQueryList(w http.ResponseWriter, r *http.Request) {
	gameID := strings.TrimSpace(r.URL.Query().Get("gameId")) // 读取接口通过 query 透传作品 ID
	if gameID == "" {
		http.Error(w, "missing gameId", http.StatusBadRequest)
		return
	}

	versions, err := s.store.ListVersions(r.Context(), gameID)
	if mapStoreError(w, err, s.logger) {
		return
	}

	writeSuccess(w, versions)
}

// / <summary>
// / 新增一条手工备份，并返回新版本号。
// / </summary>
// / <param name="w">HTTP 响应写入器</param>
// / <param name="r">当前请求对象</param>
func (s *Server) handleVersionBackup(w http.ResponseWriter, r *http.Request) {
	var req versionBackupRequest // 请求体中的备份参数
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

	version, err := s.store.CreateVersion(r.Context(), req.GameID, req.Name, storage.VersionTypeBackup)
	if mapStoreError(w, err, s.logger) {
		return
	}

	writeSuccess(w, version)
}

// / <summary>
// / 重命名一条手工备份。
// / </summary>
// / <param name="w">HTTP 响应写入器</param>
// / <param name="r">当前请求对象</param>
func (s *Server) handleVersionRename(w http.ResponseWriter, r *http.Request) {
	var req versionRenameRequest // 请求体中的改名参数
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "invalid json body", http.StatusBadRequest)
		return
	}

	req.GameID = strings.TrimSpace(req.GameID)
	req.Name = strings.TrimSpace(req.Name)
	req.Version = strings.TrimSpace(req.Version)
	if req.GameID == "" {
		http.Error(w, "missing gameId", http.StatusBadRequest)
		return
	}
	if req.Version == "" {
		http.Error(w, "missing version", http.StatusBadRequest)
		return
	}
	if req.Name == "" {
		http.Error(w, "missing name", http.StatusBadRequest)
		return
	}

	if err := s.store.RenameVersion(r.Context(), req.GameID, req.Version, req.Name); mapStoreError(w, err, s.logger) {
		return
	}

	writeSuccess(w, true)
}

// / <summary>
// / 删除一条版本记录；删除接口的 gameId、version、type 都走 query。
// / </summary>
// / <param name="w">HTTP 响应写入器</param>
// / <param name="r">当前请求对象</param>
func (s *Server) handleVersionDelete(w http.ResponseWriter, r *http.Request) {
	query := r.URL.Query()
	gameID := strings.TrimSpace(query.Get("gameId"))   // 作品 ID
	version := strings.TrimSpace(query.Get("version")) // 待删除的版本号
	if gameID == "" {
		http.Error(w, "missing gameId", http.StatusBadRequest)
		return
	}
	if version == "" {
		http.Error(w, "missing version", http.StatusBadRequest)
		return
	}

	versionType := 0 // 0 表示不限制类型，仅删指定版本号
	if raw := strings.TrimSpace(query.Get("type")); raw != "" {
		parsed, err := strconv.Atoi(raw)
		if err != nil {
			http.Error(w, "invalid type", http.StatusBadRequest)
			return
		}
		versionType = parsed
	}

	if err := s.store.DeleteVersion(r.Context(), gameID, version, versionType); mapStoreError(w, err, s.logger) {
		return
	}

	writeSuccess(w, true)
}

// / <summary>
// / 原子恢复指定版本：先校验快照完整性，再单事务整体回写作品内容。
// / 恢复成功后前端会自行 reload 页面读取最新数据。
// / </summary>
// / <param name="w">HTTP 响应写入器</param>
// / <param name="r">当前请求对象</param>
func (s *Server) handleVersionRecover(w http.ResponseWriter, r *http.Request) {
	var req versionRecoverRequest // 请求体中的恢复参数
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "invalid json body", http.StatusBadRequest)
		return
	}

	req.GameID = strings.TrimSpace(req.GameID)
	req.Version = strings.TrimSpace(req.Version)
	if req.GameID == "" {
		http.Error(w, "missing gameId", http.StatusBadRequest)
		return
	}
	if req.Version == "" {
		http.Error(w, "missing version", http.StatusBadRequest)
		return
	}

	if err := s.store.RecoverVersion(r.Context(), req.GameID, req.Version); mapStoreError(w, err, s.logger) {
		return
	}

	// TODO（步骤 30）：恢复成功后向协作者广播 load_version，通知其余编辑器刷新；
	// 当前步骤 30 整体后置，广播暂不发送，发起页依赖前端自行 reload。
	writeSuccess(w, true)
}
