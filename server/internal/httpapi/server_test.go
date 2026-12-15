package httpapi

import (
	"bytes"
	"encoding/json"
	"io"
	"log"
	"net/http"
	"net/http/httptest"
	"testing"

	"avg-editor-html/server/internal/storage"
	"avg-editor-html/server/internal/storage/memory"
)

type responseEnvelope struct {
	Success bool            `json:"success"` // 响应成功标记
	Data    json.RawMessage `json:"data"`    // 保留原始 data 便于断言字符串或对象
	Message int             `json:"message"` // 业务错误码
}

// TestGameGetInfoReturnsJSONString 验证作品信息以 JSON 字符串返回。
func TestGameGetInfoReturnsJSONString(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	req := httptest.NewRequest(http.MethodGet, "/game/getInfo?gameId=1001", nil)
	recorder := httptest.NewRecorder()

	server.Handler().ServeHTTP(recorder, req)

	if recorder.Code != http.StatusOK {
		t.Fatalf("unexpected status code: got %d want %d", recorder.Code, http.StatusOK)
	}

	var envelope responseEnvelope // 统一响应外壳
	mustDecodeJSON(t, recorder.Body.Bytes(), &envelope)
	if !envelope.Success {
		t.Fatalf("expected success response, got message=%d", envelope.Message)
	}

	var dataString string // 被二次包装的 JSON 文本
	mustDecodeJSON(t, envelope.Data, &dataString)

	var raw map[string]any // 原始 JSON 键值
	mustDecodeJSON(t, []byte(dataString), &raw)
	if _, ok := raw["id"]; !ok {
		t.Fatalf("expected json key %q in game info payload", "id")
	}
	if _, ok := raw["resolution"]; !ok {
		t.Fatalf("expected json key %q in game info payload", "resolution")
	}

	var game storage.GameInfo // 作品基础信息
	mustDecodeJSON(t, []byte(dataString), &game)
	if game.ID != 1001 {
		t.Fatalf("unexpected game id: got %d want %d", game.ID, 1001)
	}
	if game.Resolution != "horizontal" {
		t.Fatalf("unexpected resolution: got %q want %q", game.Resolution, "horizontal")
	}
	if game.GameName != "演示作品 A" {
		t.Fatalf("unexpected game name: got %q want %q", game.GameName, "演示作品 A")
	}
}

// TestFontQueryListReturnsJSONString 验证字体列表仍按字符串协议返回。
func TestFontQueryListReturnsJSONString(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	req := httptest.NewRequest(http.MethodGet, "/font/queryList", nil)
	recorder := httptest.NewRecorder()

	server.Handler().ServeHTTP(recorder, req)

	if recorder.Code != http.StatusOK {
		t.Fatalf("unexpected status code: got %d want %d", recorder.Code, http.StatusOK)
	}

	var envelope responseEnvelope // 统一响应外壳
	mustDecodeJSON(t, recorder.Body.Bytes(), &envelope)
	if !envelope.Success {
		t.Fatalf("expected success response, got message=%d", envelope.Message)
	}

	var dataString string // 被二次包装的 JSON 文本
	mustDecodeJSON(t, envelope.Data, &dataString)

	var raw []map[string]any // 原始 JSON 键值
	mustDecodeJSON(t, []byte(dataString), &raw)
	if len(raw) == 0 || raw[0]["name"] == nil || raw[0]["url"] == nil {
		t.Fatalf("expected lowercase json keys in font payload")
	}

	var fonts []storage.Font // 字体列表
	mustDecodeJSON(t, []byte(dataString), &fonts)
	if len(fonts) != 2 {
		t.Fatalf("unexpected font count: got %d want %d", len(fonts), 2)
	}
	if fonts[0].Name != "SourceHanSansCN-Regular.ttf" {
		t.Fatalf("unexpected first font name: got %q", fonts[0].Name)
	}
}

// TestTeamLoginReturnsObject 验证团队登录直接返回对象而不是字符串。
func TestTeamLoginReturnsObject(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	body := bytes.NewBufferString(`{"gameId":"1001"}`)
	req := httptest.NewRequest(http.MethodPost, "/team/login", body)
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("userid", "user-editor")
	recorder := httptest.NewRecorder()

	server.Handler().ServeHTTP(recorder, req)

	if recorder.Code != http.StatusOK {
		t.Fatalf("unexpected status code: got %d want %d", recorder.Code, http.StatusOK)
	}

	var envelope responseEnvelope // 统一响应外壳
	mustDecodeJSON(t, recorder.Body.Bytes(), &envelope)
	if !envelope.Success {
		t.Fatalf("expected success response, got message=%d", envelope.Message)
	}

	var raw map[string]any // 原始 JSON 键值
	mustDecodeJSON(t, envelope.Data, &raw)
	if _, ok := raw["authority"]; !ok {
		t.Fatalf("expected json key %q in team login payload", "authority")
	}
	if _, ok := raw["team"]; !ok {
		t.Fatalf("expected json key %q in team login payload", "team")
	}

	var teamLogin storage.TeamLogin // 团队登录态
	mustDecodeJSON(t, envelope.Data, &teamLogin)
	if !teamLogin.Team {
		t.Fatalf("expected team login to be true")
	}
	if teamLogin.Authority != 2 {
		t.Fatalf("unexpected authority: got %d want %d", teamLogin.Authority, 2)
	}
}

// TestGameGetInfoMapsMissingGameToBusinessError 验证缺失作品映射为前端已识别的业务码。
func TestGameGetInfoMapsMissingGameToBusinessError(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	req := httptest.NewRequest(http.MethodGet, "/game/getInfo?gameId=9999", nil)
	recorder := httptest.NewRecorder()

	server.Handler().ServeHTTP(recorder, req)

	if recorder.Code != http.StatusOK {
		t.Fatalf("unexpected status code: got %d want %d", recorder.Code, http.StatusOK)
	}

	var envelope responseEnvelope // 统一响应外壳
	mustDecodeJSON(t, recorder.Body.Bytes(), &envelope)
	if envelope.Success {
		t.Fatalf("expected business error response")
	}
	if envelope.Message != messageNotOwner {
		t.Fatalf("unexpected business code: got %d want %d", envelope.Message, messageNotOwner)
	}
}

// TestTeamUnlockReturnsSuccessEnvelope 验证解锁接口返回成功壳子。
func TestTeamUnlockReturnsSuccessEnvelope(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	body := bytes.NewBufferString(`{"gameId":"1001","target":"local-user","topic":"var"}`)
	req := httptest.NewRequest(http.MethodPost, "/team/unlock", body)
	req.Header.Set("Content-Type", "application/json")
	recorder := httptest.NewRecorder()

	server.Handler().ServeHTTP(recorder, req)

	if recorder.Code != http.StatusOK {
		t.Fatalf("unexpected status code: got %d want %d", recorder.Code, http.StatusOK)
	}

	var envelope responseEnvelope // 统一响应外壳
	mustDecodeJSON(t, recorder.Body.Bytes(), &envelope)
	if !envelope.Success {
		t.Fatalf("expected success response, got message=%d", envelope.Message)
	}

	var unlockData string // 当前阶段用空字符串表示无额外业务负载
	mustDecodeJSON(t, envelope.Data, &unlockData)
	if unlockData != "" {
		t.Fatalf("unexpected unlock data: got %q want empty string", unlockData)
	}
}

// TestTeamActionReturnsArray 验证占用查询在当前阶段返回空数组。
func TestTeamActionReturnsArray(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	req := httptest.NewRequest(http.MethodGet, "/team/action?gameId=1001", nil)
	recorder := httptest.NewRecorder()

	server.Handler().ServeHTTP(recorder, req)

	if recorder.Code != http.StatusOK {
		t.Fatalf("unexpected status code: got %d want %d", recorder.Code, http.StatusOK)
	}

	var envelope responseEnvelope // 统一响应外壳
	mustDecodeJSON(t, recorder.Body.Bytes(), &envelope)
	if !envelope.Success {
		t.Fatalf("expected success response, got message=%d", envelope.Message)
	}

	var actions []map[string]any // 当前阶段用空数组表示无锁定项
	mustDecodeJSON(t, envelope.Data, &actions)
	if len(actions) != 0 {
		t.Fatalf("expected empty team action list, got %#v", actions)
	}
}

// TestCORSPreflightReturnsNoContent 验证浏览器预检能拿到跨域允许头。
func TestCORSPreflightReturnsNoContent(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	req := httptest.NewRequest(http.MethodOptions, "/story/edit", nil)
	req.Header.Set("Origin", "http://localhost:3000")
	req.Header.Set("Access-Control-Request-Method", "POST")
	req.Header.Set("Access-Control-Request-Headers", "content-type,userid,token")
	recorder := httptest.NewRecorder()

	server.Handler().ServeHTTP(recorder, req)

	if recorder.Code != http.StatusNoContent {
		t.Fatalf("unexpected status code: got %d want %d", recorder.Code, http.StatusNoContent)
	}
	if recorder.Header().Get("Access-Control-Allow-Origin") != "http://localhost:3000" {
		t.Fatalf("unexpected allow origin: got %q", recorder.Header().Get("Access-Control-Allow-Origin"))
	}
	if recorder.Header().Get("Access-Control-Allow-Headers") == "" {
		t.Fatalf("expected allow headers to be present")
	}
}

// TestStoryQueryListReturnsJSONString 验证剧情树按 JSON 字符串返回。
func TestStoryQueryListReturnsJSONString(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	req := httptest.NewRequest(http.MethodGet, "/story/queryList?gameId=1001", nil)
	recorder := httptest.NewRecorder()

	server.Handler().ServeHTTP(recorder, req)

	if recorder.Code != http.StatusOK {
		t.Fatalf("unexpected status code: got %d want %d", recorder.Code, http.StatusOK)
	}

	var envelope responseEnvelope // 统一响应外壳
	mustDecodeJSON(t, recorder.Body.Bytes(), &envelope)
	if !envelope.Success {
		t.Fatalf("expected success response, got message=%d", envelope.Message)
	}

	var dataString string // 被二次包装的 JSON 文本
	mustDecodeJSON(t, envelope.Data, &dataString)

	var raw []map[string]any // 原始剧情树
	mustDecodeJSON(t, []byte(dataString), &raw)
	if len(raw) == 0 || raw[0]["key"] != "0-0" {
		t.Fatalf("unexpected story tree payload: %s", dataString)
	}
}

// TestUIQueryReturnsJSONString 验证单个 UI 详情按 JSON 字符串返回。
func TestUIQueryReturnsJSONString(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	req := httptest.NewRequest(http.MethodGet, "/ui/query?id=ui-cover-1001", nil)
	recorder := httptest.NewRecorder()

	server.Handler().ServeHTTP(recorder, req)

	if recorder.Code != http.StatusOK {
		t.Fatalf("unexpected status code: got %d want %d", recorder.Code, http.StatusOK)
	}

	var envelope responseEnvelope // 统一响应外壳
	mustDecodeJSON(t, recorder.Body.Bytes(), &envelope)
	if !envelope.Success {
		t.Fatalf("expected success response, got message=%d", envelope.Message)
	}

	var dataString string // 被二次包装的 JSON 文本
	mustDecodeJSON(t, envelope.Data, &dataString)

	var raw map[string]any // 原始 UI 详情对象
	mustDecodeJSON(t, []byte(dataString), &raw)
	if raw["data"] == nil {
		t.Fatalf("expected ui payload to contain data field")
	}
}

// TestCodeQueryReturnsPlainString 验证函数详情返回原文字符串。
func TestCodeQueryReturnsPlainString(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	req := httptest.NewRequest(http.MethodGet, "/code/query?id=code-1001", nil)
	recorder := httptest.NewRecorder()

	server.Handler().ServeHTTP(recorder, req)

	if recorder.Code != http.StatusOK {
		t.Fatalf("unexpected status code: got %d want %d", recorder.Code, http.StatusOK)
	}

	var envelope responseEnvelope // 统一响应外壳
	mustDecodeJSON(t, recorder.Body.Bytes(), &envelope)
	if !envelope.Success {
		t.Fatalf("expected success response, got message=%d", envelope.Message)
	}

	var codeText string // 函数原文
	mustDecodeJSON(t, envelope.Data, &codeText)
	if codeText == "" {
		t.Fatalf("expected non-empty code payload")
	}
}

// TestUIBatchQueryReturnsObject 验证 UI 批量查询返回按 id 索引的对象。
func TestUIBatchQueryReturnsObject(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	req := httptest.NewRequest(http.MethodGet, "/ui/batchQuery?gameId=1001&ids=ui-cover-1001,ui-missing", nil)
	recorder := httptest.NewRecorder()

	server.Handler().ServeHTTP(recorder, req)

	if recorder.Code != http.StatusOK {
		t.Fatalf("unexpected status code: got %d want %d", recorder.Code, http.StatusOK)
	}

	var envelope responseEnvelope // 统一响应外壳
	mustDecodeJSON(t, recorder.Body.Bytes(), &envelope)
	if !envelope.Success {
		t.Fatalf("expected success response, got message=%d", envelope.Message)
	}

	var data map[string]string // UI 批量映射
	mustDecodeJSON(t, envelope.Data, &data)
	if data["ui-cover-1001"] == "" {
		t.Fatalf("expected batch query to contain ui-cover-1001")
	}
	if _, ok := data["ui-missing"]; ok {
		t.Fatalf("expected batch query to skip missing id")
	}
}

// TestSettingQueryReturnsJSONString 验证作品设置按 JSON 字符串返回。
func TestSettingQueryReturnsJSONString(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	req := httptest.NewRequest(http.MethodGet, "/setting/query?gameId=1001", nil)
	recorder := httptest.NewRecorder()

	server.Handler().ServeHTTP(recorder, req)

	if recorder.Code != http.StatusOK {
		t.Fatalf("unexpected status code: got %d want %d", recorder.Code, http.StatusOK)
	}

	var envelope responseEnvelope // 统一响应外壳
	mustDecodeJSON(t, recorder.Body.Bytes(), &envelope)
	if !envelope.Success {
		t.Fatalf("expected success response, got message=%d", envelope.Message)
	}

	var dataString string // 被二次包装的 JSON 文本
	mustDecodeJSON(t, envelope.Data, &dataString)

	var raw map[string]any // 设置文档对象
	mustDecodeJSON(t, []byte(dataString), &raw)
	if raw["data"] == nil {
		t.Fatalf("expected setting payload to contain data field")
	}
}

// TestSettingEditPersistsDocument 验证设置保存后，查询能读到新文档。
func TestSettingEditPersistsDocument(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	editBody := bytes.NewBufferString(`{"gameId":"1001","data":"{\"data\":{\"option\":{\"show_name\":false}}}"}`)
	editReq := httptest.NewRequest(http.MethodPost, "/setting/edit", editBody)
	editReq.Header.Set("Content-Type", "application/json")
	editRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(editRecorder, editReq)

	if editRecorder.Code != http.StatusOK {
		t.Fatalf("unexpected edit status code: got %d want %d", editRecorder.Code, http.StatusOK)
	}

	queryReq := httptest.NewRequest(http.MethodGet, "/setting/query?gameId=1001", nil)
	queryRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(queryRecorder, queryReq)

	var envelope responseEnvelope // 统一响应外壳
	mustDecodeJSON(t, queryRecorder.Body.Bytes(), &envelope)
	if !envelope.Success {
		t.Fatalf("expected success response, got message=%d", envelope.Message)
	}

	var dataString string // 保存后的设置文档
	mustDecodeJSON(t, envelope.Data, &dataString)
	if dataString != `{"data":{"option":{"show_name":false}}}` {
		t.Fatalf("unexpected setting payload after edit: %s", dataString)
	}
}

// TestFavorQueryListReturnsArray 验证常用组件列表直接返回数组。
func TestFavorQueryListReturnsArray(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	req := httptest.NewRequest(http.MethodGet, "/favor/queryList?gameId=1001", nil)
	recorder := httptest.NewRecorder()

	server.Handler().ServeHTTP(recorder, req)

	if recorder.Code != http.StatusOK {
		t.Fatalf("unexpected status code: got %d want %d", recorder.Code, http.StatusOK)
	}

	var envelope responseEnvelope // 统一响应外壳
	mustDecodeJSON(t, recorder.Body.Bytes(), &envelope)
	if !envelope.Success {
		t.Fatalf("expected success response, got message=%d", envelope.Message)
	}

	var data []string // 常用组件数组
	mustDecodeJSON(t, envelope.Data, &data)
	if len(data) != 2 || data[0] != "InsertPlot$as_display" {
		t.Fatalf("unexpected favor payload: %#v", data)
	}
}

// TestFavorAddPersistsArray 验证新增常用组件后，查询能读到新项。
func TestFavorAddPersistsArray(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	addBody := bytes.NewBufferString(`{"gameId":"1001","name":"InsertPlot$as_choice"}`)
	addReq := httptest.NewRequest(http.MethodPost, "/favor/add", addBody)
	addReq.Header.Set("Content-Type", "application/json")
	addRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(addRecorder, addReq)

	if addRecorder.Code != http.StatusOK {
		t.Fatalf("unexpected add status code: got %d want %d", addRecorder.Code, http.StatusOK)
	}

	queryReq := httptest.NewRequest(http.MethodGet, "/favor/queryList?gameId=1001", nil)
	queryRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(queryRecorder, queryReq)

	var envelope responseEnvelope // 统一响应外壳
	mustDecodeJSON(t, queryRecorder.Body.Bytes(), &envelope)
	if !envelope.Success {
		t.Fatalf("expected success response, got message=%d", envelope.Message)
	}

	var data []string // 常用组件数组
	mustDecodeJSON(t, envelope.Data, &data)
	if len(data) != 3 || data[2] != "InsertPlot$as_choice" {
		t.Fatalf("unexpected favor payload after add: %#v", data)
	}
}

// TestFavorDeleteRemovesArrayItem 验证删除常用组件后，查询结果不再包含目标项。
func TestFavorDeleteRemovesArrayItem(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	deleteReq := httptest.NewRequest(http.MethodDelete, "/favor/del?gameId=1001&name=InsertPlot$as_display", nil)
	deleteRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(deleteRecorder, deleteReq)

	if deleteRecorder.Code != http.StatusOK {
		t.Fatalf("unexpected delete status code: got %d want %d", deleteRecorder.Code, http.StatusOK)
	}

	queryReq := httptest.NewRequest(http.MethodGet, "/favor/queryList?gameId=1001", nil)
	queryRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(queryRecorder, queryReq)

	var envelope responseEnvelope // 统一响应外壳
	mustDecodeJSON(t, queryRecorder.Body.Bytes(), &envelope)
	if !envelope.Success {
		t.Fatalf("expected success response, got message=%d", envelope.Message)
	}

	var data []string // 删除后的常用组件数组
	mustDecodeJSON(t, envelope.Data, &data)
	if len(data) != 1 || data[0] != "InsertPlot$as_jump" {
		t.Fatalf("unexpected favor payload after delete: %#v", data)
	}
}

// TestCheatQueryReturnsJSONString 验证防作弊条件按 JSON 字符串返回。
func TestCheatQueryReturnsJSONString(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	req := httptest.NewRequest(http.MethodGet, "/cheat/query?gameId=1001", nil)
	recorder := httptest.NewRecorder()

	server.Handler().ServeHTTP(recorder, req)

	if recorder.Code != http.StatusOK {
		t.Fatalf("unexpected status code: got %d want %d", recorder.Code, http.StatusOK)
	}

	var envelope responseEnvelope // 统一响应外壳
	mustDecodeJSON(t, recorder.Body.Bytes(), &envelope)
	if !envelope.Success {
		t.Fatalf("expected success response, got message=%d", envelope.Message)
	}

	var dataString string // 被二次包装的 JSON 文本
	mustDecodeJSON(t, envelope.Data, &dataString)

	var raw []map[string]any // 防作弊条件数组
	mustDecodeJSON(t, []byte(dataString), &raw)
	if len(raw) != 1 || raw[0]["name"] != "默认防作弊" {
		t.Fatalf("unexpected cheat payload: %s", dataString)
	}
}

// TestI18nQueryReturnsJSONString 验证多语言文档按 JSON 字符串返回。
func TestI18nQueryReturnsJSONString(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	req := httptest.NewRequest(http.MethodGet, "/i18n/query?gameId=1001", nil)
	recorder := httptest.NewRecorder()

	server.Handler().ServeHTTP(recorder, req)

	if recorder.Code != http.StatusOK {
		t.Fatalf("unexpected status code: got %d want %d", recorder.Code, http.StatusOK)
	}

	var envelope responseEnvelope // 统一响应外壳
	mustDecodeJSON(t, recorder.Body.Bytes(), &envelope)
	if !envelope.Success {
		t.Fatalf("expected success response, got message=%d", envelope.Message)
	}

	var dataString string // 被二次包装的 JSON 文本
	mustDecodeJSON(t, envelope.Data, &dataString)

	var raw []map[string]any // 多语言数组
	mustDecodeJSON(t, []byte(dataString), &raw)
	if len(raw) != 1 || raw[0]["id"] != "text1" {
		t.Fatalf("unexpected i18n payload: %s", dataString)
	}
}

// TestI18nEditPersistsDocument 验证多语言保存后，查询能读到新文档。
func TestI18nEditPersistsDocument(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	editBody := bytes.NewBufferString(`{"gameId":"1001","data":"[{\"id\":\"text2\",\"zh-CN\":\"新的文案\",\"en-US\":\"New Copy\"}]"}`)
	editReq := httptest.NewRequest(http.MethodPost, "/i18n/edit", editBody)
	editReq.Header.Set("Content-Type", "application/json")
	editRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(editRecorder, editReq)

	if editRecorder.Code != http.StatusOK {
		t.Fatalf("unexpected edit status code: got %d want %d", editRecorder.Code, http.StatusOK)
	}

	queryReq := httptest.NewRequest(http.MethodGet, "/i18n/query?gameId=1001", nil)
	queryRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(queryRecorder, queryReq)

	var envelope responseEnvelope // 统一响应外壳
	mustDecodeJSON(t, queryRecorder.Body.Bytes(), &envelope)
	if !envelope.Success {
		t.Fatalf("expected success response, got message=%d", envelope.Message)
	}

	var dataString string // 保存后的多语言文档
	mustDecodeJSON(t, envelope.Data, &dataString)
	if dataString != `[{"id":"text2","zh-CN":"新的文案","en-US":"New Copy"}]` {
		t.Fatalf("unexpected i18n payload after edit: %s", dataString)
	}
}

// TestResourceQueryReturnsJSONString 验证素材列表按 JSON 字符串返回。
func TestResourceQueryReturnsJSONString(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	req := httptest.NewRequest(http.MethodGet, "/resource/query?gameId=1001&type=1", nil)
	recorder := httptest.NewRecorder()

	server.Handler().ServeHTTP(recorder, req)

	if recorder.Code != http.StatusOK {
		t.Fatalf("unexpected status code: got %d want %d", recorder.Code, http.StatusOK)
	}

	var envelope responseEnvelope // 统一响应外壳
	mustDecodeJSON(t, recorder.Body.Bytes(), &envelope)
	if !envelope.Success {
		t.Fatalf("expected success response, got message=%d", envelope.Message)
	}

	var dataString string // 被二次包装的 JSON 文本
	mustDecodeJSON(t, envelope.Data, &dataString)

	var raw []map[string]any // 素材分组数组
	mustDecodeJSON(t, []byte(dataString), &raw)
	if len(raw) != 1 || raw[0]["label"] != "default" {
		t.Fatalf("unexpected resource groups payload: %s", dataString)
	}
}

// TestResourceGetImageInfoReturnsJSONString 验证资源详情按 JSON 字符串返回。
func TestResourceGetImageInfoReturnsJSONString(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	req := httptest.NewRequest(http.MethodGet, "/resource/getImageInfo?gameId=1001&ids=res-bg-1001,spine-group-1001", nil)
	recorder := httptest.NewRecorder()

	server.Handler().ServeHTTP(recorder, req)

	if recorder.Code != http.StatusOK {
		t.Fatalf("unexpected status code: got %d want %d", recorder.Code, http.StatusOK)
	}

	var envelope responseEnvelope // 统一响应外壳
	mustDecodeJSON(t, recorder.Body.Bytes(), &envelope)
	if !envelope.Success {
		t.Fatalf("expected success response, got message=%d", envelope.Message)
	}

	var dataString string // 被二次包装的 JSON 文本
	mustDecodeJSON(t, envelope.Data, &dataString)

	var raw []map[string]any // 资源详情数组
	mustDecodeJSON(t, []byte(dataString), &raw)
	if len(raw) != 2 {
		t.Fatalf("unexpected resource info length: got %d want %d", len(raw), 2)
	}
}

// TestCommodityQueryListReturnsJSONString 验证商品列表按 JSON 字符串返回。
func TestCommodityQueryListReturnsJSONString(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	req := httptest.NewRequest(http.MethodGet, "/commodity/queryList?gameId=1001&type=0", nil)
	recorder := httptest.NewRecorder()

	server.Handler().ServeHTTP(recorder, req)

	if recorder.Code != http.StatusOK {
		t.Fatalf("unexpected status code: got %d want %d", recorder.Code, http.StatusOK)
	}

	var envelope responseEnvelope // 统一响应外壳
	mustDecodeJSON(t, recorder.Body.Bytes(), &envelope)
	if !envelope.Success {
		t.Fatalf("expected success response, got message=%d", envelope.Message)
	}

	var dataString string // 被二次包装的 JSON 文本
	mustDecodeJSON(t, envelope.Data, &dataString)

	var raw []map[string]any // 商品数组
	mustDecodeJSON(t, []byte(dataString), &raw)
	if len(raw) != 2 || raw[0]["effect"] == nil {
		t.Fatalf("unexpected commodity payload: %s", dataString)
	}
}

// TestStoryCreateReturnsNewID 验证剧情创建返回新的节点 ID。
func TestStoryCreateReturnsNewID(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	body := bytes.NewBufferString(`{"gameId":"1001"}`)
	req := httptest.NewRequest(http.MethodPost, "/story/create", body)
	req.Header.Set("Content-Type", "application/json")
	recorder := httptest.NewRecorder()

	server.Handler().ServeHTTP(recorder, req)

	if recorder.Code != http.StatusOK {
		t.Fatalf("unexpected status code: got %d want %d", recorder.Code, http.StatusOK)
	}

	var envelope responseEnvelope // 统一响应外壳
	mustDecodeJSON(t, recorder.Body.Bytes(), &envelope)
	if !envelope.Success {
		t.Fatalf("expected success response, got message=%d", envelope.Message)
	}

	var nodeID string // 新创建的剧情节点 ID
	mustDecodeJSON(t, envelope.Data, &nodeID)
	if nodeID != "2001" {
		t.Fatalf("unexpected node id: got %q want %q", nodeID, "2001")
	}
}

// TestCodeCreateReturnsNewID 验证函数创建返回新的节点 ID。
func TestCodeCreateReturnsNewID(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	body := bytes.NewBufferString(`{"gameId":"1001","name":"function2"}`)
	req := httptest.NewRequest(http.MethodPost, "/code/create", body)
	req.Header.Set("Content-Type", "application/json")
	recorder := httptest.NewRecorder()

	server.Handler().ServeHTTP(recorder, req)

	if recorder.Code != http.StatusOK {
		t.Fatalf("unexpected status code: got %d want %d", recorder.Code, http.StatusOK)
	}

	var envelope responseEnvelope // 统一响应外壳
	mustDecodeJSON(t, recorder.Body.Bytes(), &envelope)
	if !envelope.Success {
		t.Fatalf("expected success response, got message=%d", envelope.Message)
	}

	var nodeID string // 新创建的函数节点 ID
	mustDecodeJSON(t, envelope.Data, &nodeID)
	if nodeID != "2001" {
		t.Fatalf("unexpected node id: got %q want %q", nodeID, "2001")
	}
}

// TestCodeEditPersistsContent 验证函数正文保存后，查询能读到新值。
func TestCodeEditPersistsContent(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	editBody := bytes.NewBufferString(`{"id":"code-1001","data":"// updated code\nreturn false","total":0}`)
	editReq := httptest.NewRequest(http.MethodPost, "/code/edit", editBody)
	editReq.Header.Set("Content-Type", "application/json")
	editRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(editRecorder, editReq)

	if editRecorder.Code != http.StatusOK {
		t.Fatalf("unexpected edit status code: got %d want %d", editRecorder.Code, http.StatusOK)
	}

	queryReq := httptest.NewRequest(http.MethodGet, "/code/query?id=code-1001", nil)
	queryRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(queryRecorder, queryReq)

	if queryRecorder.Code != http.StatusOK {
		t.Fatalf("unexpected query status code: got %d want %d", queryRecorder.Code, http.StatusOK)
	}

	var envelope responseEnvelope // 统一响应外壳
	mustDecodeJSON(t, queryRecorder.Body.Bytes(), &envelope)
	if !envelope.Success {
		t.Fatalf("expected success response, got message=%d", envelope.Message)
	}

	var codeText string // 保存后的函数正文
	mustDecodeJSON(t, envelope.Data, &codeText)
	if codeText != "// updated code\nreturn false" {
		t.Fatalf("unexpected code content: got %q want %q", codeText, "// updated code\nreturn false")
	}
}

// TestCodeEditListPersistsTree 验证函数树保存后，查询能读到新树结构。
func TestCodeEditListPersistsTree(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	body := bytes.NewBufferString(`{"gameId":"1001","data":"[{\"key\":\"0-0\",\"title\":\"函数\",\"children\":[{\"key\":\"code-1002\",\"title\":\"function2\"}]}]"}`)
	req := httptest.NewRequest(http.MethodPost, "/code/editList", body)
	req.Header.Set("Content-Type", "application/json")
	recorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(recorder, req)

	if recorder.Code != http.StatusOK {
		t.Fatalf("unexpected status code: got %d want %d", recorder.Code, http.StatusOK)
	}

	queryReq := httptest.NewRequest(http.MethodGet, "/code/queryList?gameId=1001", nil)
	queryRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(queryRecorder, queryReq)

	var envelope responseEnvelope // 统一响应外壳
	mustDecodeJSON(t, queryRecorder.Body.Bytes(), &envelope)
	if !envelope.Success {
		t.Fatalf("expected success response, got message=%d", envelope.Message)
	}

	var dataString string // 被二次包装的 JSON 文本
	mustDecodeJSON(t, envelope.Data, &dataString)
	if !bytes.Contains([]byte(dataString), []byte(`"code-1002"`)) {
		t.Fatalf("expected updated code tree, got %s", dataString)
	}
}

// TestCodeDeleteRemovesContent 验证删除函数正文后，查询返回空串。
func TestCodeDeleteRemovesContent(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	deleteReq := httptest.NewRequest(http.MethodDelete, "/code/del?id=code-1001", nil)
	deleteRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(deleteRecorder, deleteReq)

	if deleteRecorder.Code != http.StatusOK {
		t.Fatalf("unexpected delete status code: got %d want %d", deleteRecorder.Code, http.StatusOK)
	}

	queryReq := httptest.NewRequest(http.MethodGet, "/code/query?id=code-1001", nil)
	queryRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(queryRecorder, queryReq)

	var envelope responseEnvelope // 统一响应外壳
	mustDecodeJSON(t, queryRecorder.Body.Bytes(), &envelope)
	if !envelope.Success {
		t.Fatalf("expected success response, got message=%d", envelope.Message)
	}

	var codeText string // 删除后的函数正文
	mustDecodeJSON(t, envelope.Data, &codeText)
	if codeText != "" {
		t.Fatalf("expected empty code content after delete, got %q", codeText)
	}
}

// TestStoryEditAndWords 验证剧情正文保存后，字数查询能读到新值。
func TestStoryEditAndWords(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	editBody := bytes.NewBufferString(`{"id":"story-1001","data":"// updated story","total":21}`)
	editReq := httptest.NewRequest(http.MethodPost, "/story/edit", editBody)
	editReq.Header.Set("Content-Type", "application/json")
	editRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(editRecorder, editReq)

	if editRecorder.Code != http.StatusOK {
		t.Fatalf("unexpected edit status code: got %d want %d", editRecorder.Code, http.StatusOK)
	}

	wordsReq := httptest.NewRequest(http.MethodGet, "/story/words?gameId=1001", nil)
	wordsRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(wordsRecorder, wordsReq)

	if wordsRecorder.Code != http.StatusOK {
		t.Fatalf("unexpected words status code: got %d want %d", wordsRecorder.Code, http.StatusOK)
	}

	var envelope responseEnvelope // 统一响应外壳
	mustDecodeJSON(t, wordsRecorder.Body.Bytes(), &envelope)
	if !envelope.Success {
		t.Fatalf("expected success response, got message=%d", envelope.Message)
	}

	var wordMap map[string]int // 剧情字数字典
	mustDecodeJSON(t, envelope.Data, &wordMap)
	if wordMap["story-1001"] != 21 {
		t.Fatalf("unexpected story words: got %d want %d", wordMap["story-1001"], 21)
	}
}

// TestStoryEditListPersistsTree 验证剧情树保存后，查询能读到新树结构。
func TestStoryEditListPersistsTree(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	body := bytes.NewBufferString(`{"gameId":"1001","data":"[{\"key\":\"0-0\",\"title\":\"剧情\",\"children\":[{\"key\":\"story-1002\",\"title\":\"剧情2\"}]}]"}`)
	req := httptest.NewRequest(http.MethodPost, "/story/editList", body)
	req.Header.Set("Content-Type", "application/json")
	recorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(recorder, req)

	if recorder.Code != http.StatusOK {
		t.Fatalf("unexpected status code: got %d want %d", recorder.Code, http.StatusOK)
	}

	queryReq := httptest.NewRequest(http.MethodGet, "/story/queryList?gameId=1001", nil)
	queryRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(queryRecorder, queryReq)

	var envelope responseEnvelope // 统一响应外壳
	mustDecodeJSON(t, queryRecorder.Body.Bytes(), &envelope)
	if !envelope.Success {
		t.Fatalf("expected success response, got message=%d", envelope.Message)
	}

	var dataString string // 被二次包装的 JSON 文本
	mustDecodeJSON(t, envelope.Data, &dataString)
	if !bytes.Contains([]byte(dataString), []byte(`"story-1002"`)) {
		t.Fatalf("expected updated story tree, got %s", dataString)
	}
}

// TestStoryDeleteRemovesContent 验证删除剧情正文后，查询返回空串。
func TestStoryDeleteRemovesContent(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	deleteReq := httptest.NewRequest(http.MethodDelete, "/story/del?id=story-1001", nil)
	deleteRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(deleteRecorder, deleteReq)

	if deleteRecorder.Code != http.StatusOK {
		t.Fatalf("unexpected delete status code: got %d want %d", deleteRecorder.Code, http.StatusOK)
	}

	queryReq := httptest.NewRequest(http.MethodGet, "/story/query?id=story-1001", nil)
	queryRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(queryRecorder, queryReq)

	var envelope responseEnvelope // 统一响应外壳
	mustDecodeJSON(t, queryRecorder.Body.Bytes(), &envelope)
	if !envelope.Success {
		t.Fatalf("expected success response, got message=%d", envelope.Message)
	}

	var storyText string // 删除后的剧情正文
	mustDecodeJSON(t, envelope.Data, &storyText)
	if storyText != "" {
		t.Fatalf("expected empty story content after delete, got %q", storyText)
	}
}

// newTestServer 构造一份只服务当前 3 个接口的测试实例。
func newTestServer() *Server {
	store := memory.NewStore(memory.Seed{
		Games: map[string]storage.GameInfo{
			"1001": {
				ID:                  1001,         // 作品外部 ID
				Resolution:          "horizontal", // 默认横屏样本
				GameName:            "演示作品 A",     // 简体标题
				GameTraditionalName: "演示作品 A",     // 繁体标题
				GameEnglishName:     "Demo A",     // 英文标题
				GameLang:            "zh-CN",      // 默认语言
			},
		},
		TeamLogins: map[string]map[string]storage.TeamLogin{
			"1001": {
				"user-editor": {
					Authority: 2,    // 可编辑成员
					Team:      true, // 团队成员会继续走协作初始化
				},
			},
		},
		Fonts: []storage.Font{
			{
				Name: "SourceHanSansCN-Regular.ttf", // 常用中文字体
				URL:  "https://example.com/fonts/SourceHanSansCN-Regular.ttf",
			},
			{
				Name: "FZLanTingHei.ttf", // 第二条样本字体
				URL:  "https://example.com/fonts/FZLanTingHei.ttf",
			},
		},
		Trees: map[string]map[string]string{
			"1001": {
				storage.TreeKindUI:    `[{"key":"0-0","title":"基础UI","children":[{"key":"0-0-0","title":"基础界面","children":[{"key":"ui-cover-1001","title":"封面"},{"key":"ui-record-1001","title":"存档"},{"key":"ui-review-1001","title":"回顾"},{"key":"ui-setup-1001","title":"设置"},{"key":"ui-menu-1001","title":"菜单"}]}]},{"key":"0-1","title":"高级UI","children":[]},{"key":"0-2","title":"对话框","children":[]},{"key":"0-3","title":"视频分支界面","children":[]}]`,
				storage.TreeKindCode:  `[{"key":"0-0","title":"函数","children":[{"key":"code-1001","title":"function1"}]}]`,
				storage.TreeKindStory: `[{"key":"0-0","title":"剧情","children":[{"key":"story-1001","title":"剧情1"}]}]`,
			},
		},
		Contents: map[string]memory.SeedContent{
			"ui-cover-1001": {
				GameID: "1001", // 所属作品
				Kind:   storage.TreeKindUI,
				Data:   `{"data":{"bgImg":{"height":720,"width":1280,"name":"","url":"","id":"","x":0,"y":0,"h":720,"w":1280}}}`,
			},
			"code-1001": {
				GameID: "1001", // 所属作品
				Kind:   storage.TreeKindCode,
				Data:   "// demo code\nreturn true",
			},
			"story-1001": {
				GameID:    "1001", // 所属作品
				Kind:      storage.TreeKindStory,
				Data:      "// demo story\nshowDialog(\"hello\")",
				WordCount: 13,
			},
		},
		Documents: map[string]map[string]string{
			"1001": {
				storage.DocumentKindSetting: `{"data":{"option":{"show_name":true},"btn":{"showHistoryBtn":true}},"menuSetData":{"gameMenu":{},"platformMenu":{}},"videoSetData":{"common":{"duration":1000,"autoHideSeconds":3000}},"preferenceData":{},"cursorData":{"pageChange":{},"waitClick":{}}}`,
				storage.DocumentKindFavor:   `["InsertPlot$as_display","InsertPlot$as_jump"]`,
				storage.DocumentKindCheat:   `[{"id":"cheat-1001","name":"默认防作弊","condition":"player.gold > 100"}]`,
				storage.DocumentKindI18n:    `[{"key":"i18n-1001","id":"text1","zh-CN":"你好","zh-TW":"你好","en-US":"Hello","ja-JP":"こんにちは","ko-KR":"안녕하세요"}]`,
			},
		},
		Resources: map[string][]memory.SeedResourceGroup{
			"1001": {
				{
					Type:  1,
					Label: "default",
					Children: []memory.SeedResourceInfo{
						{ID: "res-bg-1001", Name: "background-demo.png", URL: "https://example.com/background-demo.png", Size: 245760, Time: 1734163200, Width: 1280, Height: 720},
					},
				},
				{
					Type:  8,
					Label: "default",
					Children: []memory.SeedResourceInfo{
						{ID: "res-spine-cover-1001", Name: "spine-cover-demo.png", URL: "https://example.com/spine-cover-demo.png", Size: 210944, Time: 1734163203, Width: 720, Height: 1280, SpineID: "spine-group-1001"},
					},
				},
			},
		},
		Lookup: map[string]memory.SeedResourceInfo{
			"res-bg-1001":          {ID: "res-bg-1001", Name: "background-demo.png", URL: "https://example.com/background-demo.png", Size: 245760, Time: 1734163200, Width: 1280, Height: 720},
			"res-spine-cover-1001": {ID: "res-spine-cover-1001", Name: "spine-cover-demo.png", URL: "https://example.com/spine-cover-demo.png", Size: 210944, Time: 1734163203, Width: 720, Height: 1280, SpineID: "spine-group-1001"},
			"spine-group-1001":     {ID: "res-spine-cover-1001", Name: "spine-cover-demo.png", URL: "https://example.com/spine-cover-demo.png", Size: 210944, Time: 1734163203, Width: 720, Height: 1280, SpineID: "spine-group-1001"},
		},
		Commodities: map[string][]storage.Commodity{
			"1001": {
				{ID: "goods-single-1001", Name: "金币礼包", ProductType: 1, Type: 2, PriceCoins: 10, PriceCoupons: 0, BuyNum: 1, Effect: `[{"varName":"gold","value":100,"operation":"ADD"}]`},
				{ID: "goods-multi-1001", Name: "新手组合包", ProductType: 2, Type: 0, PriceCoins: 18, PriceCoupons: 2, BuyNum: 1, Effect: `[{"name":"金币礼包","id":"goods-single-1001","count":2}]`},
			},
		},
	})

	return New(store, log.New(io.Discard, "", 0))
}

// mustDecodeJSON 统一处理测试里的 JSON 解码错误。
func mustDecodeJSON(t *testing.T, payload []byte, out any) {
	t.Helper()

	if err := json.Unmarshal(payload, out); err != nil {
		t.Fatalf("decode json failed: %v; payload=%s", err, string(payload))
	}
}
