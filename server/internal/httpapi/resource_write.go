package httpapi

import (
	"encoding/json"
	"net/http"
	"strings"
)

type resourceCatalogRequest struct {
	GameID  string `json:"gameId"`  // 当前作品 ID
	Type    int    `json:"type"`    // 当前素材类型
	Catalog string `json:"catalog"` // 新分组名；多语言批量创建时可传分号分隔
}

type resourceRenameCatalogRequest struct {
	GameID   string `json:"gameId"`   // 当前作品 ID
	Type     int    `json:"type"`     // 当前素材类型
	FromName string `json:"fromName"` // 原分组名
	ToName   string `json:"toName"`   // 新分组名
}

type resourceDeleteCatalogRequest struct {
	GameID string `json:"gameId"` // 当前作品 ID
	Type   int    `json:"type"`   // 当前素材类型
	Name   string `json:"name"`   // 待删除分组名
}

type resourceMoveRequest struct {
	GameID   string `json:"gameId"`   // 当前作品 ID
	Type     int    `json:"type"`     // 当前素材类型
	ImageIDs string `json:"imageIds"` // 逗号分隔的 resourceId 或 spineId
	Catalog  string `json:"catalog"`  // 目标分组名
}

type resourceDeleteFileRequest struct {
	GameID  string `json:"gameId"`  // 当前作品 ID
	Type    int    `json:"type"`    // 当前素材类型
	ImageID string `json:"imageId"` // 单个 resourceId 或 spineId
}

type resourceBatchRemoveRequest struct {
	GameID   string `json:"gameId"`   // 当前作品 ID
	Type     int    `json:"type"`     // 当前素材类型
	ImageIDs string `json:"imageIds"` // 逗号分隔的 resourceId 或 spineId
}

type resourceRenameFileRequest struct {
	GameID string `json:"gameId"` // 当前作品 ID
	Type   int    `json:"type"`   // 当前素材类型
	ID     string `json:"id"`     // resourceId 或 spineId
	ToName string `json:"toName"` // 新展示名称
}

// handleResourceCreateCatalog 创建一个或多个素材分组。
func (s *Server) handleResourceCreateCatalog(w http.ResponseWriter, r *http.Request) {
	var req resourceCatalogRequest // 请求体中的目录创建参数
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "invalid json body", http.StatusBadRequest)
		return
	}

	req.GameID = strings.TrimSpace(req.GameID)
	req.Catalog = strings.TrimSpace(req.Catalog)
	if req.GameID == "" {
		http.Error(w, "missing gameId", http.StatusBadRequest)
		return
	}
	if req.Catalog == "" {
		http.Error(w, "missing catalog", http.StatusBadRequest)
		return
	}

	if err := s.store.CreateResourceCatalogs(r.Context(), req.GameID, req.Type, []string{req.Catalog}); mapStoreError(w, err, s.logger) {
		return
	}

	writeSuccess(w, true)
}

// handleResourceRenameCatalog 重命名一个素材分组。
func (s *Server) handleResourceRenameCatalog(w http.ResponseWriter, r *http.Request) {
	var req resourceRenameCatalogRequest // 请求体中的目录重命名参数
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "invalid json body", http.StatusBadRequest)
		return
	}

	req.GameID = strings.TrimSpace(req.GameID)
	req.FromName = strings.TrimSpace(req.FromName)
	req.ToName = strings.TrimSpace(req.ToName)
	if req.GameID == "" {
		http.Error(w, "missing gameId", http.StatusBadRequest)
		return
	}
	if req.FromName == "" || req.ToName == "" {
		http.Error(w, "missing catalog name", http.StatusBadRequest)
		return
	}

	if err := s.store.RenameResourceCatalog(r.Context(), req.GameID, req.Type, req.FromName, req.ToName); mapStoreError(w, err, s.logger) {
		return
	}

	writeSuccess(w, true)
}

// handleResourceDeleteCatalog 删除一个素材分组，并同步删除组内素材。
func (s *Server) handleResourceDeleteCatalog(w http.ResponseWriter, r *http.Request) {
	var req resourceDeleteCatalogRequest // 请求体中的目录删除参数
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

	if err := s.store.DeleteResourceCatalog(r.Context(), req.GameID, req.Type, req.Name); mapStoreError(w, err, s.logger) {
		return
	}

	writeSuccess(w, true)
}

// handleResourceMove 把一批资源移动到目标分组。
func (s *Server) handleResourceMove(w http.ResponseWriter, r *http.Request) {
	var req resourceMoveRequest // 请求体中的资源移动参数
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "invalid json body", http.StatusBadRequest)
		return
	}

	req.GameID = strings.TrimSpace(req.GameID)
	req.Catalog = strings.TrimSpace(req.Catalog)
	if req.GameID == "" {
		http.Error(w, "missing gameId", http.StatusBadRequest)
		return
	}
	if req.Catalog == "" {
		http.Error(w, "missing catalog", http.StatusBadRequest)
		return
	}

	ids := parseIDs(req.ImageIDs) // 批量弹窗和右键菜单都走逗号分隔资源 ID
	if len(ids) == 0 {
		http.Error(w, "missing imageIds", http.StatusBadRequest)
		return
	}

	if err := s.store.MoveResources(r.Context(), req.GameID, req.Type, ids, req.Catalog); mapStoreError(w, err, s.logger) {
		return
	}

	writeSuccess(w, true)
}

// handleResourceDeleteFile 删除单个素材。
func (s *Server) handleResourceDeleteFile(w http.ResponseWriter, r *http.Request) {
	var req resourceDeleteFileRequest // 请求体中的单个资源删除参数
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "invalid json body", http.StatusBadRequest)
		return
	}

	req.GameID = strings.TrimSpace(req.GameID)
	req.ImageID = strings.TrimSpace(req.ImageID)
	if req.GameID == "" {
		http.Error(w, "missing gameId", http.StatusBadRequest)
		return
	}
	if req.ImageID == "" {
		http.Error(w, "missing imageId", http.StatusBadRequest)
		return
	}

	if err := s.store.DeleteResources(r.Context(), req.GameID, req.Type, []string{req.ImageID}); mapStoreError(w, err, s.logger) {
		return
	}

	writeSuccess(w, true)
}

// handleResourceBatchRemove 删除一批素材。
func (s *Server) handleResourceBatchRemove(w http.ResponseWriter, r *http.Request) {
	var req resourceBatchRemoveRequest // 请求体中的批量删除参数
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "invalid json body", http.StatusBadRequest)
		return
	}

	req.GameID = strings.TrimSpace(req.GameID)
	if req.GameID == "" {
		http.Error(w, "missing gameId", http.StatusBadRequest)
		return
	}

	ids := parseIDs(req.ImageIDs) // 批量删除接口沿用 imageIds 逗号串
	if len(ids) == 0 {
		http.Error(w, "missing imageIds", http.StatusBadRequest)
		return
	}

	if err := s.store.DeleteResources(r.Context(), req.GameID, req.Type, ids); mapStoreError(w, err, s.logger) {
		return
	}

	writeSuccess(w, true)
}

// handleResourceRenameFile 更新单个素材的展示名称。
func (s *Server) handleResourceRenameFile(w http.ResponseWriter, r *http.Request) {
	var req resourceRenameFileRequest // 请求体中的文件重命名参数
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "invalid json body", http.StatusBadRequest)
		return
	}

	req.GameID = strings.TrimSpace(req.GameID)
	req.ID = strings.TrimSpace(req.ID)
	req.ToName = strings.TrimSpace(req.ToName)
	if req.GameID == "" {
		http.Error(w, "missing gameId", http.StatusBadRequest)
		return
	}
	if req.ID == "" || req.ToName == "" {
		http.Error(w, "missing file rename fields", http.StatusBadRequest)
		return
	}

	if err := s.store.RenameResource(r.Context(), req.GameID, req.Type, req.ID, req.ToName); mapStoreError(w, err, s.logger) {
		return
	}

	writeSuccess(w, true)
}
