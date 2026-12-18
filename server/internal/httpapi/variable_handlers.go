package httpapi

import (
	"encoding/json"
	"net/http"
	"strconv"
	"strings"

	"avg-editor-html/server/internal/storage"
)

type variableCatalogCreateRequest struct {
	GameID string `json:"gameId"` // 当前作品 ID
	Type   string `json:"type"`   // 变量类型，前端通过字符串传递
	Name   string `json:"name"`   // 分组名称
}

type variableCatalogRenameRequest struct {
	ID   string `json:"id"`   // 分组 ID
	Name string `json:"name"` // 新分组名称
}

type variableCreateRequest struct {
	GameID      string `json:"gameId"`      // 当前作品 ID
	Type        string `json:"type"`        // 变量类型，前端通过字符串传递
	CatalogID   string `json:"catalogId"`   // 所属分组 ID
	Key         string `json:"key"`         // 变量名
	NumberValue int    `json:"numberValue"` // 固定数值
	RandMax     int    `json:"randMax"`     // 随机最大值
	RandMin     int    `json:"randMin"`     // 随机最小值
	StringValue string `json:"stringValue"` // 字符串值
	Comment     string `json:"comment"`     // 备注
	ValueType   int    `json:"valueType"`   // 1 数值、2 字符串
	Flag        int    `json:"flag"`        // 0 固定、1 随机
}

type variableEditRequest struct {
	ID          string `json:"id"`          // 变量 ID
	CatalogID   string `json:"catalogId"`   // 原分组 ID
	ToCatalogID string `json:"toCatalogId"` // 目标分组 ID
	Key         string `json:"key"`         // 变量名
	NumberValue int    `json:"numberValue"` // 固定数值
	RandMax     int    `json:"randMax"`     // 随机最大值
	RandMin     int    `json:"randMin"`     // 随机最小值
	StringValue string `json:"stringValue"` // 字符串值
	Comment     string `json:"comment"`     // 备注
	ValueType   int    `json:"valueType"`   // 1 数值、2 字符串
	Flag        int    `json:"flag"`        // 0 固定、1 随机
}

type variableMoveRequest struct {
	ID          string `json:"id"`          // 变量 ID
	ToCatalogID string `json:"toCatalogId"` // 目标分组 ID
}

// handleVariableQueryList 返回变量分组 JSON 字符串。
func (s *Server) handleVariableQueryList(w http.ResponseWriter, r *http.Request) {
	gameID := strings.TrimSpace(r.URL.Query().Get("gameId")) // 前端通过 query 传 gameId
	if gameID == "" {
		http.Error(w, "missing gameId", http.StatusBadRequest)
		return
	}

	variableType, err := parseVariableType(r.URL.Query().Get("type"), true) // query 场景允许读取系统变量
	if err != nil {
		http.Error(w, "invalid type", http.StatusBadRequest)
		return
	}

	// 步骤29：读取变量主题即视为开始编辑，自动登记当前用户的占用。
	if userID := currentUserID(r); userID != "" {
		if err := s.store.LockTeamTopic(r.Context(), gameID, storage.TeamTopicVariable, userID); mapStoreError(w, err, s.logger) {
			return
		}
		s.publishTeamAction(r.Context(), gameID, userID) // 步骤30：占用变更后广播最新锁列表
	}

	data, err := s.store.ListVariableGroups(r.Context(), gameID, variableType)
	if mapStoreError(w, err, s.logger) {
		return
	}

	payload, err := json.Marshal(data) // 查询接口沿用 JSON 字符串协议
	if err != nil {
		s.logger.Printf("marshal variable groups failed: %v", err)
		http.Error(w, http.StatusText(http.StatusInternalServerError), http.StatusInternalServerError)
		return
	}

	writeSuccess(w, string(payload))
}

// handleVariableCreateCatalog 创建一个变量分组。
func (s *Server) handleVariableCreateCatalog(w http.ResponseWriter, r *http.Request) {
	var req variableCatalogCreateRequest // 请求体中的分组创建参数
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

	variableType, err := parseVariableType(req.Type, false) // 写接口只允许普通变量和永久变量
	if err != nil {
		http.Error(w, "invalid type", http.StatusBadRequest)
		return
	}

	if err := s.store.CreateVariableCatalog(r.Context(), req.GameID, variableType, req.Name); mapStoreError(w, err, s.logger) {
		return
	}

	writeSuccess(w, true)
}

// handleVariableRenameCatalog 重命名一个变量分组。
func (s *Server) handleVariableRenameCatalog(w http.ResponseWriter, r *http.Request) {
	var req variableCatalogRenameRequest // 请求体中的分组重命名参数
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "invalid json body", http.StatusBadRequest)
		return
	}

	req.ID = strings.TrimSpace(req.ID)
	req.Name = strings.TrimSpace(req.Name)
	if req.ID == "" || req.Name == "" {
		http.Error(w, "missing variable catalog fields", http.StatusBadRequest)
		return
	}

	if err := s.store.RenameVariableCatalog(r.Context(), req.ID, req.Name); err != nil {
		s.logger.Printf("rename variable catalog failed: %v", err)
		http.Error(w, http.StatusText(http.StatusInternalServerError), http.StatusInternalServerError)
		return
	}

	writeSuccess(w, true)
}

// handleVariableDeleteCatalog 删除一个变量分组。
func (s *Server) handleVariableDeleteCatalog(w http.ResponseWriter, r *http.Request) {
	catalogID := strings.TrimSpace(r.URL.Query().Get("id")) // 删除接口只透传分组 ID
	if catalogID == "" {
		http.Error(w, "missing id", http.StatusBadRequest)
		return
	}

	if err := s.store.DeleteVariableCatalog(r.Context(), catalogID); err != nil {
		s.logger.Printf("delete variable catalog failed: %v", err)
		http.Error(w, http.StatusText(http.StatusInternalServerError), http.StatusInternalServerError)
		return
	}

	writeSuccess(w, true)
}

// handleVariableCreate 创建一条变量记录。
func (s *Server) handleVariableCreate(w http.ResponseWriter, r *http.Request) {
	var req variableCreateRequest // 请求体中的变量创建参数
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "invalid json body", http.StatusBadRequest)
		return
	}

	req.GameID = strings.TrimSpace(req.GameID)
	req.CatalogID = strings.TrimSpace(req.CatalogID)
	req.Key = strings.TrimSpace(req.Key)
	if req.GameID == "" {
		http.Error(w, "missing gameId", http.StatusBadRequest)
		return
	}
	if req.CatalogID == "" || req.Key == "" {
		http.Error(w, "missing variable fields", http.StatusBadRequest)
		return
	}

	variableType, err := parseVariableType(req.Type, false) // 写接口只允许普通变量和永久变量
	if err != nil {
		http.Error(w, "invalid type", http.StatusBadRequest)
		return
	}

	item := storage.Variable{
		CatalogID:   req.CatalogID,
		ID:          "",
		Key:         req.Key,
		NumberValue: req.NumberValue,
		RandMax:     req.RandMax,
		RandMin:     req.RandMin,
		StringValue: req.StringValue,
		Comment:     req.Comment,
		ValueType:   req.ValueType,
		Flag:        req.Flag,
	}
	if _, err := s.store.CreateVariable(r.Context(), req.GameID, variableType, item); mapStoreError(w, err, s.logger) {
		return
	}

	writeSuccess(w, true)
}

// handleVariableEdit 更新一条变量记录。
func (s *Server) handleVariableEdit(w http.ResponseWriter, r *http.Request) {
	var req variableEditRequest // 请求体中的变量更新参数
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "invalid json body", http.StatusBadRequest)
		return
	}

	req.ID = strings.TrimSpace(req.ID)
	req.CatalogID = strings.TrimSpace(req.CatalogID)
	req.ToCatalogID = strings.TrimSpace(req.ToCatalogID)
	req.Key = strings.TrimSpace(req.Key)
	if req.ID == "" || req.Key == "" {
		http.Error(w, "missing variable fields", http.StatusBadRequest)
		return
	}

	item := storage.Variable{
		CatalogID:   req.CatalogID,
		ID:          req.ID,
		Key:         req.Key,
		NumberValue: req.NumberValue,
		RandMax:     req.RandMax,
		RandMin:     req.RandMin,
		StringValue: req.StringValue,
		Comment:     req.Comment,
		ValueType:   req.ValueType,
		Flag:        req.Flag,
	}
	if err := s.store.UpdateVariable(r.Context(), item, req.ToCatalogID); err != nil {
		s.logger.Printf("edit variable failed: %v", err)
		http.Error(w, http.StatusText(http.StatusInternalServerError), http.StatusInternalServerError)
		return
	}

	writeSuccess(w, true)
}

// handleVariableMove 把一条变量移动到新的分组。
func (s *Server) handleVariableMove(w http.ResponseWriter, r *http.Request) {
	var req variableMoveRequest // 请求体中的变量移动参数
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "invalid json body", http.StatusBadRequest)
		return
	}

	req.ID = strings.TrimSpace(req.ID)
	req.ToCatalogID = strings.TrimSpace(req.ToCatalogID)
	if req.ID == "" || req.ToCatalogID == "" {
		http.Error(w, "missing variable move fields", http.StatusBadRequest)
		return
	}

	if err := s.store.MoveVariable(r.Context(), req.ID, req.ToCatalogID); err != nil {
		s.logger.Printf("move variable failed: %v", err)
		http.Error(w, http.StatusText(http.StatusInternalServerError), http.StatusInternalServerError)
		return
	}

	writeSuccess(w, true)
}

// handleVariableDelete 删除一条变量记录。
func (s *Server) handleVariableDelete(w http.ResponseWriter, r *http.Request) {
	variableID := strings.TrimSpace(r.URL.Query().Get("id")) // 删除接口只透传变量 ID
	if variableID == "" {
		http.Error(w, "missing id", http.StatusBadRequest)
		return
	}

	if err := s.store.DeleteVariable(r.Context(), variableID); err != nil {
		s.logger.Printf("delete variable failed: %v", err)
		http.Error(w, http.StatusText(http.StatusInternalServerError), http.StatusInternalServerError)
		return
	}

	writeSuccess(w, true)
}

// parseVariableType 解析变量类型，写接口默认只接受 1 和 2。
func parseVariableType(raw string, allowSystem bool) (int, error) {
	value, err := strconv.Atoi(strings.TrimSpace(raw)) // 前端通过字符串透传变量类型
	if err != nil {
		return 0, err
	}
	if value == storage.VariableTypeNormal || value == storage.VariableTypePermanent {
		return value, nil
	}
	if allowSystem && value == storage.VariableTypeSystem {
		return value, nil
	}

	return 0, strconv.ErrSyntax
}
