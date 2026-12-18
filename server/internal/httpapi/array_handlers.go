package httpapi

import (
	"encoding/json"
	"net/http"
	"strings"

	"avg-editor-html/server/internal/storage"
)

type arrayCreateRequest struct {
	GameID string `json:"gameId"` // 当前作品 ID
	Type   string `json:"type"`   // 数组类型，前端通过字符串传递
	Name   string `json:"name"`   // 数组名称
}

type arrayModifyRequest struct {
	CatalogID string `json:"catalogId"` // 数组 ID
	ValueType int    `json:"valueType"` // 数组配置类型，1 数值、2 字符串
	MaxCount  int    `json:"maxCount"`  // 数组最大行数
}

type arrayItemCreateRequest struct {
	Type        string `json:"type"`        // 数组类型，前端通过字符串传递
	CatalogID   string `json:"catalogId"`   // 所属数组 ID
	NumberValue int    `json:"numberValue"` // 固定数值
	RandMax     int    `json:"randMax"`     // 随机最大值
	RandMin     int    `json:"randMin"`     // 随机最小值
	StringValue string `json:"stringValue"` // 字符串值
	Comment     string `json:"comment"`     // 备注
	ValueType   int    `json:"valueType"`   // 1 数值、2 字符串
	Flag        int    `json:"flag"`        // 0 固定、1 随机
}

type arrayItemEditRequest struct {
	ID          string `json:"id"`          // 数组项 ID
	CatalogID   string `json:"catalogId"`   // 所属数组 ID
	NumberValue int    `json:"numberValue"` // 固定数值
	RandMax     int    `json:"randMax"`     // 随机最大值
	RandMin     int    `json:"randMin"`     // 随机最小值
	StringValue string `json:"stringValue"` // 字符串值
	Comment     string `json:"comment"`     // 备注
	ValueType   int    `json:"valueType"`   // 1 数值、2 字符串
	Flag        int    `json:"flag"`        // 0 固定、1 随机
}

// / <summary>
// / 返回数组定义列表，并沿用前端约定的 JSON 字符串包装格式。
// / </summary>
// / <param name="w">HTTP 响应写入器</param>
// / <param name="r">当前请求对象</param>
func (s *Server) handleArrayQueryList(w http.ResponseWriter, r *http.Request) {
	gameID := strings.TrimSpace(r.URL.Query().Get("gameId")) // 前端通过 query 传 gameId
	if gameID == "" {
		http.Error(w, "missing gameId", http.StatusBadRequest)
		return
	}

	arrayType, err := parseArrayType(r.URL.Query().Get("type")) // query 场景只允许普通数组和永久数组
	if err != nil {
		http.Error(w, "invalid type", http.StatusBadRequest)
		return
	}

	// 步骤29：读取数组主题即视为开始编辑，自动登记当前用户的占用。
	if userID := currentUserID(r); userID != "" {
		if err := s.store.LockTeamTopic(r.Context(), gameID, storage.TeamTopicArray, userID); mapStoreError(w, err, s.logger) {
			return
		}
		s.publishTeamAction(r.Context(), gameID, userID) // 步骤30：占用变更后广播最新锁列表
	}

	data, err := s.store.ListArrayGroups(r.Context(), gameID, arrayType)
	if mapStoreError(w, err, s.logger) {
		return
	}

	payload, err := json.Marshal(data) // 查询接口沿用 JSON 字符串协议
	if err != nil {
		s.logger.Printf("marshal array groups failed: %v", err)
		http.Error(w, http.StatusText(http.StatusInternalServerError), http.StatusInternalServerError)
		return
	}

	writeSuccess(w, string(payload))
}

// / <summary>
// / 新建一个数组定义。
// / </summary>
// / <param name="w">HTTP 响应写入器</param>
// / <param name="r">当前请求对象</param>
func (s *Server) handleArrayCreate(w http.ResponseWriter, r *http.Request) {
	var req arrayCreateRequest // 请求体中的数组创建参数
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

	arrayType, err := parseArrayType(req.Type) // 写接口只允许普通数组和永久数组
	if err != nil {
		http.Error(w, "invalid type", http.StatusBadRequest)
		return
	}

	if err := s.store.CreateArrayGroup(r.Context(), req.GameID, arrayType, req.Name); mapStoreError(w, err, s.logger) {
		return
	}

	writeSuccess(w, true)
}

// / <summary>
// / 修改数组配置，并在缩容时裁剪尾部数组项。
// / </summary>
// / <param name="w">HTTP 响应写入器</param>
// / <param name="r">当前请求对象</param>
func (s *Server) handleArrayModify(w http.ResponseWriter, r *http.Request) {
	var req arrayModifyRequest // 请求体中的数组配置参数
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "invalid json body", http.StatusBadRequest)
		return
	}

	req.CatalogID = strings.TrimSpace(req.CatalogID)
	if req.CatalogID == "" {
		http.Error(w, "missing catalogId", http.StatusBadRequest)
		return
	}
	if req.MaxCount < 1 || req.MaxCount > 50 {
		http.Error(w, "invalid maxCount", http.StatusBadRequest)
		return
	}
	if req.ValueType != 1 && req.ValueType != 2 {
		http.Error(w, "invalid valueType", http.StatusBadRequest)
		return
	}

	if err := s.store.ModifyArrayGroup(r.Context(), req.CatalogID, req.ValueType, req.MaxCount); err != nil {
		s.logger.Printf("modify array failed: %v", err)
		http.Error(w, http.StatusText(http.StatusInternalServerError), http.StatusInternalServerError)
		return
	}

	writeSuccess(w, true)
}

// / <summary>
// / 删除整个数组定义及其项。
// / </summary>
// / <param name="w">HTTP 响应写入器</param>
// / <param name="r">当前请求对象</param>
func (s *Server) handleArrayDelete(w http.ResponseWriter, r *http.Request) {
	arrayID := strings.TrimSpace(r.URL.Query().Get("id")) // 删除接口只透传数组 ID
	if arrayID == "" {
		http.Error(w, "missing id", http.StatusBadRequest)
		return
	}

	if err := s.store.DeleteArrayGroup(r.Context(), arrayID); err != nil {
		s.logger.Printf("delete array failed: %v", err)
		http.Error(w, http.StatusText(http.StatusInternalServerError), http.StatusInternalServerError)
		return
	}

	writeSuccess(w, true)
}

// / <summary>
// / 新增一条数组项记录。
// / </summary>
// / <param name="w">HTTP 响应写入器</param>
// / <param name="r">当前请求对象</param>
func (s *Server) handleArrayItemCreate(w http.ResponseWriter, r *http.Request) {
	var req arrayItemCreateRequest // 请求体中的数组项创建参数
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "invalid json body", http.StatusBadRequest)
		return
	}

	req.CatalogID = strings.TrimSpace(req.CatalogID)
	if req.CatalogID == "" {
		http.Error(w, "missing catalogId", http.StatusBadRequest)
		return
	}

	arrayType, err := parseArrayType(req.Type) // 创建时沿用前端 body 中的字符串类型
	if err != nil {
		http.Error(w, "invalid type", http.StatusBadRequest)
		return
	}

	item := storage.ArrayItem{
		CatalogID:   req.CatalogID,
		ID:          "",
		NumberValue: req.NumberValue,
		RandMax:     req.RandMax,
		RandMin:     req.RandMin,
		StringValue: req.StringValue,
		Comment:     req.Comment,
		ValueType:   req.ValueType,
		Flag:        req.Flag,
	}
	if _, err := s.store.CreateArrayItem(r.Context(), arrayType, item); err != nil {
		s.logger.Printf("create array item failed: %v", err)
		http.Error(w, http.StatusText(http.StatusInternalServerError), http.StatusInternalServerError)
		return
	}

	writeSuccess(w, true)
}

// / <summary>
// / 更新一条数组项记录。
// / </summary>
// / <param name="w">HTTP 响应写入器</param>
// / <param name="r">当前请求对象</param>
func (s *Server) handleArrayItemEdit(w http.ResponseWriter, r *http.Request) {
	var req arrayItemEditRequest // 请求体中的数组项更新参数
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "invalid json body", http.StatusBadRequest)
		return
	}

	req.ID = strings.TrimSpace(req.ID)
	req.CatalogID = strings.TrimSpace(req.CatalogID)
	if req.ID == "" {
		http.Error(w, "missing id", http.StatusBadRequest)
		return
	}

	item := storage.ArrayItem{
		CatalogID:   req.CatalogID,
		ID:          req.ID,
		NumberValue: req.NumberValue,
		RandMax:     req.RandMax,
		RandMin:     req.RandMin,
		StringValue: req.StringValue,
		Comment:     req.Comment,
		ValueType:   req.ValueType,
		Flag:        req.Flag,
	}
	if err := s.store.UpdateArrayItem(r.Context(), item); err != nil {
		s.logger.Printf("edit array item failed: %v", err)
		http.Error(w, http.StatusText(http.StatusInternalServerError), http.StatusInternalServerError)
		return
	}

	writeSuccess(w, true)
}

// / <summary>
// / 删除一条数组项记录。
// / </summary>
// / <param name="w">HTTP 响应写入器</param>
// / <param name="r">当前请求对象</param>
func (s *Server) handleArrayItemDelete(w http.ResponseWriter, r *http.Request) {
	itemID := strings.TrimSpace(r.URL.Query().Get("id")) // 删除接口只透传数组项 ID
	if itemID == "" {
		http.Error(w, "missing id", http.StatusBadRequest)
		return
	}

	if err := s.store.DeleteArrayItem(r.Context(), itemID); err != nil {
		s.logger.Printf("delete array item failed: %v", err)
		http.Error(w, http.StatusText(http.StatusInternalServerError), http.StatusInternalServerError)
		return
	}

	writeSuccess(w, true)
}

// / <summary>
// / 解析数组类型，只接受普通数组和永久数组。
// / </summary>
// / <param name="raw">前端透传的字符串类型值</param>
// / <returns>解析后的数组类型</returns>
func parseArrayType(raw string) (int, error) {
	value, err := parseVariableType(raw, false) // 数组当前与变量共用 1、2 两种类型编码
	if err != nil {
		return 0, err
	}

	return value, nil
}
