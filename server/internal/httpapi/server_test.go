package httpapi

import (
	"bytes"
	"encoding/json"
	"io"
	"log"
	"mime/multipart"
	"net/http"
	"net/http/httptest"
	"net/url"
	"strings"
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

// TestTeamActionReturnsArray 验证无占用时占用查询返回空数组。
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

	var actions []map[string]any // 无占用时返回空数组
	mustDecodeJSON(t, envelope.Data, &actions)
	if len(actions) != 0 {
		t.Fatalf("expected empty team action list, got %#v", actions)
	}
}

// TestTeamInfoListsOwnerAndMembers 验证成员列表按所有者优先返回，并带出目录昵称。
func TestTeamInfoListsOwnerAndMembers(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	req := httptest.NewRequest(http.MethodGet, "/team/info?gameId=1001", nil)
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

	var members []storage.TeamMember // 成员列表原生数组
	mustDecodeJSON(t, envelope.Data, &members)
	if len(members) != 3 {
		t.Fatalf("unexpected member count: got %d want %d", len(members), 3)
	}
	if members[0].UserID != "user-owner" || members[0].Authority != storage.AuthorityOwner {
		t.Fatalf("expected owner on first row, got %#v", members[0])
	}
	if members[0].Name != "所有者" {
		t.Fatalf("expected owner display name from directory, got %q", members[0].Name)
	}
}

// TestTeamSearchMatchesKeyword 验证用户搜索按关键词命中目录记录。
func TestTeamSearchMatchesKeyword(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	req := httptest.NewRequest(http.MethodGet, "/team/search?user=user-new", nil)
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

	var members []storage.TeamMember // 搜索结果原生数组
	mustDecodeJSON(t, envelope.Data, &members)
	if len(members) != 1 || members[0].UserID != "user-new" {
		t.Fatalf("unexpected search result: %#v", members)
	}
}

// TestTeamAddEditAndQuit 验证添加、改权、移除与退出的完整闭环。
func TestTeamAddEditAndQuit(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	// 添加一名新协作者，authority 由前端一并提交。
	addRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(addRecorder, newJSONRequest(t, http.MethodPost, "/team/add", map[string]string{
		"gameId":  "1001",
		"userIds": `[{"userId":"user-new","authority":2}]`,
	}))
	assertSuccessEnvelope(t, addRecorder, "team add")

	// 把该协作者改为可查看。
	editRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(editRecorder, newJSONRequest(t, http.MethodPost, "/team/edit", map[string]any{
		"gameId":    "1001",
		"userId":    "user-new",
		"authority": storage.AuthorityView,
	}))
	assertSuccessEnvelope(t, editRecorder, "team edit")

	if got := findTeamMember(teamInfoMembers(t, server), "user-new"); got == nil || got.Authority != storage.AuthorityView {
		t.Fatalf("expected user-new authority to be view, got %#v", got)
	}

	// authority = -1 表示移除成员。
	removeRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(removeRecorder, newJSONRequest(t, http.MethodPost, "/team/edit", map[string]any{
		"gameId":    "1001",
		"userId":    "user-new",
		"authority": -1,
	}))
	assertSuccessEnvelope(t, removeRecorder, "team remove")

	if got := findTeamMember(teamInfoMembers(t, server), "user-new"); got != nil {
		t.Fatalf("expected user-new to be removed, got %#v", got)
	}

	// 当前编辑同学主动退出，身份取自 userid header。
	quitReq := newJSONRequest(t, http.MethodPost, "/team/quit", map[string]string{"gameId": "1001"})
	quitReq.Header.Set("userid", "user-editor")
	quitRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(quitRecorder, quitReq)
	assertSuccessEnvelope(t, quitRecorder, "team quit")

	if got := findTeamMember(teamInfoMembers(t, server), "user-editor"); got != nil {
		t.Fatalf("expected user-editor to quit, got %#v", got)
	}

	// 所有者不允许退出自己的作品。
	ownerQuitReq := newJSONRequest(t, http.MethodPost, "/team/quit", map[string]string{"gameId": "1001"})
	ownerQuitReq.Header.Set("userid", "user-owner")
	ownerQuitRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(ownerQuitRecorder, ownerQuitReq)
	assertSuccessEnvelope(t, ownerQuitRecorder, "team owner quit")

	if got := findTeamMember(teamInfoMembers(t, server), "user-owner"); got == nil {
		t.Fatalf("expected owner to remain in team")
	}
}

// TestTeamTopicLockKeepsFirstHolderAndUnlockReleases 验证步骤29的占用先到先得与解锁规则。
func TestTeamTopicLockKeepsFirstHolderAndUnlockReleases(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	// 编辑同学先打开变量弹窗，读取变量主题即取得占用。
	openTopicAs(t, server, "/var/queryList?gameId=1001&type=1", "user-editor")

	locks := teamActionLocks(t, server)
	if len(locks) != 1 || locks[0].UserID != "user-editor" || locks[0].Topic != storage.TeamTopicVariable {
		t.Fatalf("expected var held by user-editor, got %#v", locks)
	}
	if locks[0].NickName != "编辑同学" {
		t.Fatalf("expected holder nickname from directory, got %q", locks[0].NickName)
	}

	// 查看同学随后打开同一主题，占用仍归先到者。
	openTopicAs(t, server, "/var/queryList?gameId=1001&type=1", "user-viewer")

	locks = teamActionLocks(t, server)
	if len(locks) != 1 || locks[0].UserID != "user-editor" {
		t.Fatalf("expected first holder to keep the lock, got %#v", locks)
	}

	// 编辑同学关闭弹窗，释放 var 主题占用。
	unlockReq := newJSONRequest(t, http.MethodPost, "/team/unlock", map[string]string{
		"gameId": "1001",
		"topic":  storage.TeamTopicVariable,
	})
	unlockReq.Header.Set("userid", "user-editor")
	unlockRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(unlockRecorder, unlockReq)
	assertSuccessEnvelope(t, unlockRecorder, "team unlock")

	if locks = teamActionLocks(t, server); len(locks) != 0 {
		t.Fatalf("expected locks to be released, got %#v", locks)
	}

	// 查看同学再次打开，此时才取得占用。
	openTopicAs(t, server, "/var/queryList?gameId=1001&type=1", "user-viewer")

	locks = teamActionLocks(t, server)
	if len(locks) != 1 || locks[0].UserID != "user-viewer" {
		t.Fatalf("expected user-viewer to acquire the lock, got %#v", locks)
	}
}

// openTopicAs 以指定用户身份读取一个数据主题接口，触发步骤29的自动加锁。
func openTopicAs(t *testing.T, server *Server, target string, userID string) {
	t.Helper()

	req := httptest.NewRequest(http.MethodGet, target, nil)
	req.Header.Set("userid", userID)
	recorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(recorder, req)
	assertSuccessEnvelope(t, recorder, "open team topic")
}

// teamInfoMembers 读取成员列表原生数组。
func teamInfoMembers(t *testing.T, server *Server) []storage.TeamMember {
	t.Helper()

	req := httptest.NewRequest(http.MethodGet, "/team/info?gameId=1001", nil)
	recorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(recorder, req)
	assertSuccessEnvelope(t, recorder, "team info")

	var envelope responseEnvelope // 统一响应外壳
	mustDecodeJSON(t, recorder.Body.Bytes(), &envelope)

	var members []storage.TeamMember // 成员列表原生数组
	mustDecodeJSON(t, envelope.Data, &members)
	return members
}

// teamActionLocks 读取占用列表原生数组。
func teamActionLocks(t *testing.T, server *Server) []storage.TeamLock {
	t.Helper()

	req := httptest.NewRequest(http.MethodGet, "/team/action?gameId=1001", nil)
	recorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(recorder, req)
	assertSuccessEnvelope(t, recorder, "team action")

	var envelope responseEnvelope // 统一响应外壳
	mustDecodeJSON(t, recorder.Body.Bytes(), &envelope)

	var locks []storage.TeamLock // 占用记录原生数组
	mustDecodeJSON(t, envelope.Data, &locks)
	return locks
}

// findTeamMember 按用户 ID 在成员列表中查找，未命中返回 nil。
func findTeamMember(members []storage.TeamMember, userID string) *storage.TeamMember {
	for index := range members {
		if members[index].UserID == userID {
			return &members[index]
		}
	}
	return nil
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

// TestUICreateReturnsNewID 验证 UI 创建返回新的节点 ID，且默认正文保持为字符串 "null"。
func TestUICreateReturnsNewID(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	body := bytes.NewBufferString(`{"gameId":"1001"}`)
	req := httptest.NewRequest(http.MethodPost, "/ui/create", body)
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

	var nodeID string // 新创建的 UI 节点 ID
	mustDecodeJSON(t, envelope.Data, &nodeID)
	if nodeID != "2001" {
		t.Fatalf("unexpected node id: got %q want %q", nodeID, "2001")
	}

	queryReq := httptest.NewRequest(http.MethodGet, "/ui/query?id="+nodeID, nil)
	queryRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(queryRecorder, queryReq)

	mustDecodeJSON(t, queryRecorder.Body.Bytes(), &envelope)
	if !envelope.Success {
		t.Fatalf("expected query success response, got message=%d", envelope.Message)
	}

	var dataString string // 新建 UI 的默认正文
	mustDecodeJSON(t, envelope.Data, &dataString)
	if dataString != "null" {
		t.Fatalf("unexpected default ui payload: got %q want %q", dataString, "null")
	}
}

// TestUICopyReturnsNewIDAndContent 验证 UI 复制后，新节点能读到原始正文。
func TestUICopyReturnsNewIDAndContent(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	body := bytes.NewBufferString(`{"id":"ui-cover-1001"}`)
	req := httptest.NewRequest(http.MethodPost, "/ui/copy", body)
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

	var nodeID string // 复制后返回的新节点 ID
	mustDecodeJSON(t, envelope.Data, &nodeID)
	if nodeID != "2001" {
		t.Fatalf("unexpected copied node id: got %q want %q", nodeID, "2001")
	}

	queryReq := httptest.NewRequest(http.MethodGet, "/ui/query?id="+nodeID, nil)
	queryRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(queryRecorder, queryReq)

	mustDecodeJSON(t, queryRecorder.Body.Bytes(), &envelope)
	if !envelope.Success {
		t.Fatalf("expected query success response, got message=%d", envelope.Message)
	}

	var dataString string // 复制后的 UI 正文
	mustDecodeJSON(t, envelope.Data, &dataString)
	if !bytes.Contains([]byte(dataString), []byte(`"bgImg"`)) {
		t.Fatalf("expected copied ui payload, got %s", dataString)
	}
}

// TestUIEditListPersistsTree 验证 UI 树保存后，查询能读到新树结构。
func TestUIEditListPersistsTree(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	body := bytes.NewBufferString(`{"gameId":"1001","data":"[{\"key\":\"0-0\",\"title\":\"基础UI\",\"children\":[{\"key\":\"ui-cover-1001\",\"title\":\"封面\"},{\"key\":\"2002\",\"title\":\"新建界面\"}]}]"}`)
	req := httptest.NewRequest(http.MethodPost, "/ui/editList", body)
	req.Header.Set("Content-Type", "application/json")
	recorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(recorder, req)

	if recorder.Code != http.StatusOK {
		t.Fatalf("unexpected status code: got %d want %d", recorder.Code, http.StatusOK)
	}

	queryReq := httptest.NewRequest(http.MethodGet, "/ui/queryList?gameId=1001", nil)
	queryRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(queryRecorder, queryReq)

	var envelope responseEnvelope // 统一响应外壳
	mustDecodeJSON(t, queryRecorder.Body.Bytes(), &envelope)
	if !envelope.Success {
		t.Fatalf("expected success response, got message=%d", envelope.Message)
	}

	var dataString string // 被二次包装的 JSON 文本
	mustDecodeJSON(t, envelope.Data, &dataString)
	if !bytes.Contains([]byte(dataString), []byte(`"2002"`)) {
		t.Fatalf("expected updated ui tree, got %s", dataString)
	}
}

// TestUIEditPersistsContentAndMetadata 验证 UI 保存后，recover 所需的 uiType 元信息会一并落库。
func TestUIEditPersistsContentAndMetadata(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	editBody := bytes.NewBufferString(`{"id":"ui-cover-1001","data":"{\"data\":{\"bgImg\":{\"url\":\"https://example.com/cover.png\"}},\"code\":\"demo\"}","type":2,"uiType":"ui_cover"}`)
	editReq := httptest.NewRequest(http.MethodPost, "/ui/edit", editBody)
	editReq.Header.Set("Content-Type", "application/json")
	editRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(editRecorder, editReq)

	if editRecorder.Code != http.StatusOK {
		t.Fatalf("unexpected edit status code: got %d want %d", editRecorder.Code, http.StatusOK)
	}

	queryReq := httptest.NewRequest(http.MethodGet, "/ui/query?id=ui-cover-1001", nil)
	queryRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(queryRecorder, queryReq)

	var envelope responseEnvelope // 统一响应外壳
	mustDecodeJSON(t, queryRecorder.Body.Bytes(), &envelope)
	if !envelope.Success {
		t.Fatalf("expected query success response, got message=%d", envelope.Message)
	}

	var dataString string // 保存后的 UI JSON 文本
	mustDecodeJSON(t, envelope.Data, &dataString)
	if !bytes.Contains([]byte(dataString), []byte(`"uiType":"ui_cover"`)) {
		t.Fatalf("expected uiType metadata in payload, got %s", dataString)
	}
	if !bytes.Contains([]byte(dataString), []byte(`"url":"https://example.com/cover.png"`)) {
		t.Fatalf("expected updated ui payload, got %s", dataString)
	}
}

// TestUIRecoverReturnsDefaultPayload 验证 UI 还原会返回模板默认表单，而不是当前已保存内容。
func TestUIRecoverReturnsDefaultPayload(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	editBody := bytes.NewBufferString(`{"id":"ui-cover-1001","data":"{\"data\":{\"bgImg\":{\"url\":\"https://example.com/custom.png\"}},\"code\":\"demo\"}","type":2,"uiType":"ui_cover"}`)
	editReq := httptest.NewRequest(http.MethodPost, "/ui/edit", editBody)
	editReq.Header.Set("Content-Type", "application/json")
	editRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(editRecorder, editReq)

	if editRecorder.Code != http.StatusOK {
		t.Fatalf("unexpected edit status code: got %d want %d", editRecorder.Code, http.StatusOK)
	}

	recoverBody := bytes.NewBufferString(`{"id":"ui-cover-1001"}`)
	recoverReq := httptest.NewRequest(http.MethodPost, "/ui/recover", recoverBody)
	recoverReq.Header.Set("Content-Type", "application/json")
	recoverRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(recoverRecorder, recoverReq)

	if recoverRecorder.Code != http.StatusOK {
		t.Fatalf("unexpected recover status code: got %d want %d", recoverRecorder.Code, http.StatusOK)
	}

	var envelope responseEnvelope // 统一响应外壳
	mustDecodeJSON(t, recoverRecorder.Body.Bytes(), &envelope)
	if !envelope.Success {
		t.Fatalf("expected recover success response, got message=%d", envelope.Message)
	}

	var dataString string // recover 返回的默认 UI JSON 文本
	mustDecodeJSON(t, envelope.Data, &dataString)
	if bytes.Contains([]byte(dataString), []byte(`custom.png`)) {
		t.Fatalf("expected recover payload to drop custom value, got %s", dataString)
	}
	if !bytes.Contains([]byte(dataString), []byte(`"startBtn"`)) {
		t.Fatalf("expected cover recover payload to contain default fields, got %s", dataString)
	}
}

// TestUIDeleteRemovesContent 验证删除 UI 正文后，查询返回字符串 "null"。
func TestUIDeleteRemovesContent(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	deleteReq := httptest.NewRequest(http.MethodDelete, "/ui/del?id=ui-cover-1001", nil)
	deleteRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(deleteRecorder, deleteReq)

	if deleteRecorder.Code != http.StatusOK {
		t.Fatalf("unexpected delete status code: got %d want %d", deleteRecorder.Code, http.StatusOK)
	}

	queryReq := httptest.NewRequest(http.MethodGet, "/ui/query?id=ui-cover-1001", nil)
	queryRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(queryRecorder, queryReq)

	var envelope responseEnvelope // 统一响应外壳
	mustDecodeJSON(t, queryRecorder.Body.Bytes(), &envelope)
	if !envelope.Success {
		t.Fatalf("expected query success response, got message=%d", envelope.Message)
	}

	var dataString string // 删除后的 UI 正文
	mustDecodeJSON(t, envelope.Data, &dataString)
	if dataString != "null" {
		t.Fatalf("expected null ui content after delete, got %q", dataString)
	}
}

// TestUISetMallEntranceUpdatesTree 验证设置商城入口会把 isHostMall 标记写回 UI 树。
func TestUISetMallEntranceUpdatesTree(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	body := bytes.NewBufferString(`{"id":"ui-menu-1001"}`)
	req := httptest.NewRequest(http.MethodPost, "/ui/setMallEntrance", body)
	req.Header.Set("Content-Type", "application/json")
	recorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(recorder, req)

	if recorder.Code != http.StatusOK {
		t.Fatalf("unexpected status code: got %d want %d", recorder.Code, http.StatusOK)
	}

	queryReq := httptest.NewRequest(http.MethodGet, "/ui/queryList?gameId=1001", nil)
	queryRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(queryRecorder, queryReq)

	var envelope responseEnvelope // 统一响应外壳
	mustDecodeJSON(t, queryRecorder.Body.Bytes(), &envelope)
	if !envelope.Success {
		t.Fatalf("expected query success response, got message=%d", envelope.Message)
	}

	var dataString string // 写回后的 UI 树
	mustDecodeJSON(t, envelope.Data, &dataString)
	if !bytes.Contains([]byte(dataString), []byte(`"ui-menu-1001"`)) || !bytes.Contains([]byte(dataString), []byte(`"isHostMall":true`)) {
		t.Fatalf("expected mall entrance flag in ui tree, got %s", dataString)
	}
}

// TestGameSelectEnterTypeUpdatesCoverFlag 验证封面入口切换会清掉旧 isCover，并把新标记写到目标节点。
func TestGameSelectEnterTypeUpdatesCoverFlag(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	body := bytes.NewBufferString(`{"gameId":"1001","enterId":"ui-record-1001","enterType":1}`)
	req := httptest.NewRequest(http.MethodPost, "/game/selectEnterType", body)
	req.Header.Set("Content-Type", "application/json")
	recorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(recorder, req)

	if recorder.Code != http.StatusOK {
		t.Fatalf("unexpected status code: got %d want %d", recorder.Code, http.StatusOK)
	}

	queryReq := httptest.NewRequest(http.MethodGet, "/ui/queryList?gameId=1001", nil)
	queryRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(queryRecorder, queryReq)

	var envelope responseEnvelope // 统一响应外壳
	mustDecodeJSON(t, queryRecorder.Body.Bytes(), &envelope)
	if !envelope.Success {
		t.Fatalf("expected query success response, got message=%d", envelope.Message)
	}

	var dataString string // 更新后的 UI 树
	mustDecodeJSON(t, envelope.Data, &dataString)
	if !bytes.Contains([]byte(dataString), []byte(`"ui-record-1001"`)) || !bytes.Contains([]byte(dataString), []byte(`"isCover":true`)) {
		t.Fatalf("expected cover flag to move to target node, got %s", dataString)
	}
	if bytes.Count([]byte(dataString), []byte(`"isCover":true`)) != 1 {
		t.Fatalf("expected old cover flag to be cleared, got %s", dataString)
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

// TestCheatEditPersistsJSONString 验证防作弊条件整组保存后可按原顺序读回。
func TestCheatEditPersistsJSONString(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	updated := `[{"id":"cheat-1","name":"条件一","condition":"player.gold > 10"},{"id":"cheat-2","name":"条件二","condition":"player.hp < 1"}]`
	editReq := newJSONRequest(t, http.MethodPost, "/cheat/edit", map[string]any{
		"gameId": "1001",
		"data":   updated,
	})
	editRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(editRecorder, editReq)
	assertSuccessEnvelope(t, editRecorder, "edit cheat conditions")

	queryRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(queryRecorder, httptest.NewRequest(http.MethodGet, "/cheat/query?gameId=1001", nil))

	var envelope responseEnvelope // 当前防作弊查询响应
	mustDecodeJSON(t, queryRecorder.Body.Bytes(), &envelope)
	if !envelope.Success {
		t.Fatalf("expected success response, got message=%d", envelope.Message)
	}

	var dataString string // 被二次包装的防作弊 JSON 文本
	mustDecodeJSON(t, envelope.Data, &dataString)
	if dataString != updated {
		t.Fatalf("unexpected cheat payload after edit: got %q want %q", dataString, updated)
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

// TestVariableQueryListReturnsJSONString 验证变量分组按 JSON 字符串返回。
func TestVariableQueryListReturnsJSONString(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	req := httptest.NewRequest(http.MethodGet, "/var/queryList?gameId=1001&type=1", nil)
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

	var dataString string // 变量分组 JSON 文本
	mustDecodeJSON(t, envelope.Data, &dataString)
	var groups []storage.VariableGroup // 变量分组数组
	mustDecodeJSON(t, []byte(dataString), &groups)
	if len(groups) != 2 {
		t.Fatalf("unexpected variable group count: got %d want %d", len(groups), 2)
	}
	if groups[0].Label != "default" || groups[0].Children[0].Key != "gold" {
		t.Fatalf("unexpected variable payload: %#v", groups)
	}
}

// TestSystemVariableQueryListReturnsBuiltInGroup 验证系统变量通过同一路由返回只读分组。
func TestSystemVariableQueryListReturnsBuiltInGroup(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	req := httptest.NewRequest(http.MethodGet, "/var/queryList?gameId=1001&type=3", nil)
	recorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(recorder, req)

	var envelope responseEnvelope // 统一响应外壳
	mustDecodeJSON(t, recorder.Body.Bytes(), &envelope)
	if !envelope.Success {
		t.Fatalf("expected success response, got message=%d", envelope.Message)
	}

	var dataString string // 系统变量分组 JSON 文本
	mustDecodeJSON(t, envelope.Data, &dataString)
	var groups []storage.VariableGroup // 系统变量分组数组
	mustDecodeJSON(t, []byte(dataString), &groups)
	if len(groups) != 1 || len(groups[0].Children) != 2 {
		t.Fatalf("unexpected system variable groups: %#v", groups)
	}
	if groups[0].Children[0].Key != "system_is_bought" || groups[0].Children[1].Key != "system_language" {
		t.Fatalf("unexpected system variable payload: %#v", groups)
	}
}

// TestVariableCatalogAndItemLifecycle 验证步骤 22 和 23 的变量分组与变量写链路。
func TestVariableCatalogAndItemLifecycle(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	createCatalogReq := newJSONRequest(t, http.MethodPost, "/var/createCatalog", map[string]any{
		"gameId": "1001",
		"type":   "1",
		"name":   "battle",
	})
	createCatalogRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(createCatalogRecorder, createCatalogReq)
	assertSuccessEnvelope(t, createCatalogRecorder, "create variable catalog")

	queryRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(queryRecorder, httptest.NewRequest(http.MethodGet, "/var/queryList?gameId=1001&type=1", nil))
	groupMap := mustVariableGroupMap(t, queryRecorder.Body.Bytes())
	battleGroup, ok := groupMap["battle"]
	if !ok || battleGroup.ID == "" {
		t.Fatalf("expected battle group to be created: %#v", groupMap)
	}

	createVarReq := newJSONRequest(t, http.MethodPost, "/var/createVar", map[string]any{
		"gameId":      "1001",
		"type":        "1",
		"catalogId":   battleGroup.ID,
		"key":         "hp",
		"numberValue": 10,
		"randMax":     0,
		"randMin":     0,
		"stringValue": "",
		"comment":     "生命值",
		"valueType":   1,
		"flag":        0,
	})
	createVarRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(createVarRecorder, createVarReq)
	assertSuccessEnvelope(t, createVarRecorder, "create variable")

	queryAfterCreate := httptest.NewRecorder()
	server.Handler().ServeHTTP(queryAfterCreate, httptest.NewRequest(http.MethodGet, "/var/queryList?gameId=1001&type=1", nil))
	groupMap = mustVariableGroupMap(t, queryAfterCreate.Body.Bytes())
	hpVar := findVariableByKey(groupMap["battle"].Children, "hp")
	if hpVar.ID == "" || hpVar.NumberValue != 10 {
		t.Fatalf("expected hp variable in battle group, got %#v", groupMap["battle"].Children)
	}

	editVarReq := newJSONRequest(t, http.MethodPost, "/var/editVar", map[string]any{
		"id":          hpVar.ID,
		"catalogId":   battleGroup.ID,
		"toCatalogId": "var-cat-story-1001",
		"key":         "hp",
		"numberValue": 25,
		"randMax":     0,
		"randMin":     0,
		"stringValue": "",
		"comment":     "战斗生命值",
		"valueType":   1,
		"flag":        0,
	})
	editVarRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(editVarRecorder, editVarReq)
	assertSuccessEnvelope(t, editVarRecorder, "edit variable")

	queryAfterEdit := httptest.NewRecorder()
	server.Handler().ServeHTTP(queryAfterEdit, httptest.NewRequest(http.MethodGet, "/var/queryList?gameId=1001&type=1", nil))
	groupMap = mustVariableGroupMap(t, queryAfterEdit.Body.Bytes())
	if findVariableByKey(groupMap["battle"].Children, "hp").ID != "" {
		t.Fatalf("expected hp variable to leave battle group after edit move")
	}
	hpVar = findVariableByKey(groupMap["storyFlags"].Children, "hp")
	if hpVar.ID == "" || hpVar.NumberValue != 25 || hpVar.Comment != "战斗生命值" {
		t.Fatalf("expected edited hp variable in storyFlags group, got %#v", groupMap["storyFlags"].Children)
	}

	moveVarReq := newJSONRequest(t, http.MethodPost, "/var/moveVar", map[string]any{
		"id":          hpVar.ID,
		"toCatalogId": "var-cat-default-1001",
	})
	moveVarRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(moveVarRecorder, moveVarReq)
	assertSuccessEnvelope(t, moveVarRecorder, "move variable")

	renameCatalogReq := newJSONRequest(t, http.MethodPost, "/var/renameCatalog", map[string]any{
		"id":   battleGroup.ID,
		"name": "battleFinal",
	})
	renameCatalogRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(renameCatalogRecorder, renameCatalogReq)
	assertSuccessEnvelope(t, renameCatalogRecorder, "rename variable catalog")

	deleteVarRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(deleteVarRecorder, httptest.NewRequest(http.MethodDelete, "/var/delVar?id="+url.QueryEscape(hpVar.ID), nil))
	assertSuccessEnvelope(t, deleteVarRecorder, "delete variable")

	deleteCatalogRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(deleteCatalogRecorder, httptest.NewRequest(http.MethodDelete, "/var/delCatalog?id="+url.QueryEscape(battleGroup.ID), nil))
	assertSuccessEnvelope(t, deleteCatalogRecorder, "delete variable catalog")

	finalQueryRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(finalQueryRecorder, httptest.NewRequest(http.MethodGet, "/var/queryList?gameId=1001&type=1", nil))
	groupMap = mustVariableGroupMap(t, finalQueryRecorder.Body.Bytes())
	if _, ok := groupMap["battle"]; ok {
		t.Fatalf("expected old battle group name to disappear after rename: %#v", groupMap)
	}
	if _, ok := groupMap["battleFinal"]; ok {
		t.Fatalf("expected renamed battleFinal group to be deleted: %#v", groupMap)
	}
	if findVariableByKey(groupMap["default"].Children, "hp").ID != "" {
		t.Fatalf("expected deleted hp variable to disappear from default group")
	}
	if findVariableByKey(groupMap["default"].Children, "enemyHp").ID != "" {
		t.Fatalf("expected game 2002 variable not to leak into game 1001 payload")
	}
}

// TestArrayQueryListReturnsJSONString 验证数组定义按 JSON 字符串返回。
func TestArrayQueryListReturnsJSONString(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	req := httptest.NewRequest(http.MethodGet, "/array/queryList?gameId=1001&type=1", nil)
	recorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(recorder, req)

	if recorder.Code != http.StatusOK {
		t.Fatalf("unexpected status code: got %d want %d", recorder.Code, http.StatusOK)
	}

	groupMap := mustArrayGroupMap(t, recorder.Body.Bytes())
	if len(groupMap) != 2 {
		t.Fatalf("unexpected array group count: got %d want %d", len(groupMap), 2)
	}
	if groupMap["scores"].MaxCount != 3 || len(groupMap["scores"].Children) != 2 {
		t.Fatalf("unexpected scores array payload: %#v", groupMap["scores"])
	}
}

// TestArrayGroupAndItemLifecycle 验证步骤 24 和 25 的数组定义与数组项写链路。
func TestArrayGroupAndItemLifecycle(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	createArrayReq := newJSONRequest(t, http.MethodPost, "/array/createArray", map[string]any{
		"gameId": "1001",
		"type":   "1",
		"name":   "battleLog",
	})
	createArrayRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(createArrayRecorder, createArrayReq)
	assertSuccessEnvelope(t, createArrayRecorder, "create array")

	queryRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(queryRecorder, httptest.NewRequest(http.MethodGet, "/array/queryList?gameId=1001&type=1", nil))
	groupMap := mustArrayGroupMap(t, queryRecorder.Body.Bytes())
	battleLog, ok := groupMap["battleLog"]
	if !ok || battleLog.ID == "" {
		t.Fatalf("expected battleLog array to be created: %#v", groupMap)
	}

	createItemReq1 := newJSONRequest(t, http.MethodPost, "/array/createItem", map[string]any{
		"type":        "1",
		"catalogId":   battleLog.ID,
		"numberValue": 12,
		"randMax":     0,
		"randMin":     0,
		"stringValue": "",
		"comment":     "首条战斗记录",
		"valueType":   1,
		"flag":        0,
	})
	createItemRecorder1 := httptest.NewRecorder()
	server.Handler().ServeHTTP(createItemRecorder1, createItemReq1)
	assertSuccessEnvelope(t, createItemRecorder1, "create first array item")

	modifyReqExpand := newJSONRequest(t, http.MethodPost, "/array/modifyArray", map[string]any{
		"catalogId": battleLog.ID,
		"valueType": 2,
		"maxCount":  3,
	})
	modifyRecorderExpand := httptest.NewRecorder()
	server.Handler().ServeHTTP(modifyRecorderExpand, modifyReqExpand)
	assertSuccessEnvelope(t, modifyRecorderExpand, "expand array maxCount")

	createItemReq2 := newJSONRequest(t, http.MethodPost, "/array/createItem", map[string]any{
		"type":        "1",
		"catalogId":   battleLog.ID,
		"numberValue": 0,
		"randMax":     0,
		"randMin":     0,
		"stringValue": "第二条",
		"comment":     "第二条战斗记录",
		"valueType":   2,
		"flag":        0,
	})
	createItemRecorder2 := httptest.NewRecorder()
	server.Handler().ServeHTTP(createItemRecorder2, createItemReq2)
	assertSuccessEnvelope(t, createItemRecorder2, "create second array item")

	queryAfterCreate := httptest.NewRecorder()
	server.Handler().ServeHTTP(queryAfterCreate, httptest.NewRequest(http.MethodGet, "/array/queryList?gameId=1001&type=1", nil))
	groupMap = mustArrayGroupMap(t, queryAfterCreate.Body.Bytes())
	battleLog = groupMap["battleLog"]
	if battleLog.ValueType != 2 || battleLog.MaxCount != 3 || len(battleLog.Children) != 2 {
		t.Fatalf("unexpected battleLog config after create: %#v", battleLog)
	}

	secondItem := battleLog.Children[1] // 待编辑和删除的数组项
	editItemReq := newJSONRequest(t, http.MethodPost, "/array/editVar", map[string]any{
		"id":          secondItem.ID,
		"catalogId":   battleLog.ID,
		"numberValue": 0,
		"randMax":     0,
		"randMin":     0,
		"stringValue": "已修改第二条",
		"comment":     "更新后的战斗记录",
		"valueType":   2,
		"flag":        0,
	})
	editItemRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(editItemRecorder, editItemReq)
	assertSuccessEnvelope(t, editItemRecorder, "edit array item")

	deleteFirstItemRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(deleteFirstItemRecorder, httptest.NewRequest(http.MethodDelete, "/array/delVar?id="+url.QueryEscape(battleLog.Children[0].ID), nil))
	assertSuccessEnvelope(t, deleteFirstItemRecorder, "delete first array item")

	modifyReqShrink := newJSONRequest(t, http.MethodPost, "/array/modifyArray", map[string]any{
		"catalogId": battleLog.ID,
		"valueType": 2,
		"maxCount":  1,
	})
	modifyRecorderShrink := httptest.NewRecorder()
	server.Handler().ServeHTTP(modifyRecorderShrink, modifyReqShrink)
	assertSuccessEnvelope(t, modifyRecorderShrink, "shrink array maxCount")

	finalQueryRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(finalQueryRecorder, httptest.NewRequest(http.MethodGet, "/array/queryList?gameId=1001&type=1", nil))
	groupMap = mustArrayGroupMap(t, finalQueryRecorder.Body.Bytes())
	battleLog = groupMap["battleLog"]
	if battleLog.MaxCount != 1 || len(battleLog.Children) != 1 {
		t.Fatalf("expected battleLog to keep one item after shrink: %#v", battleLog)
	}
	if battleLog.Children[0].StringValue != "已修改第二条" || battleLog.Children[0].Comment != "更新后的战斗记录" {
		t.Fatalf("unexpected remaining array item after shrink: %#v", battleLog.Children[0])
	}
	if _, ok := groupMap["enemyDrops"]; ok {
		t.Fatalf("expected game 2002 array not to leak into game 1001 payload")
	}

	deleteArrayRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(deleteArrayRecorder, httptest.NewRequest(http.MethodDelete, "/array/delArray?id="+url.QueryEscape(battleLog.ID), nil))
	assertSuccessEnvelope(t, deleteArrayRecorder, "delete array")

	queryAfterDelete := httptest.NewRecorder()
	server.Handler().ServeHTTP(queryAfterDelete, httptest.NewRequest(http.MethodGet, "/array/queryList?gameId=1001&type=1", nil))
	groupMap = mustArrayGroupMap(t, queryAfterDelete.Body.Bytes())
	if _, ok := groupMap["battleLog"]; ok {
		t.Fatalf("expected deleted battleLog array to disappear: %#v", groupMap)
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

// TestFileUpload2AndDirectPutPersistResource 验证 upload2 -> PUT -> 读回资源详情与文件内容的最小闭环。
func TestFileUpload2AndDirectPutPersistResource(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	body := &bytes.Buffer{}             // multipart 表单缓冲区
	writer := multipart.NewWriter(body) // 只写入 upload2 所需的文本字段
	if err := writer.WriteField("file", "cover-demo.png"); err != nil {
		t.Fatalf("write multipart file field failed: %v", err)
	}
	if err := writer.WriteField("gameId", "1001"); err != nil {
		t.Fatalf("write multipart gameId field failed: %v", err)
	}
	if err := writer.WriteField("params", `{"size":14,"width":1280,"height":720,"type":1}`); err != nil {
		t.Fatalf("write multipart params field failed: %v", err)
	}
	if err := writer.Close(); err != nil {
		t.Fatalf("close multipart writer failed: %v", err)
	}

	grantReq := httptest.NewRequest(http.MethodPost, "/file/upload2", body)
	grantReq.Header.Set("Content-Type", writer.FormDataContentType())
	grantReq.Host = "127.0.0.1:8080"
	grantRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(grantRecorder, grantReq)

	if grantRecorder.Code != http.StatusOK {
		t.Fatalf("unexpected upload2 status code: got %d want %d", grantRecorder.Code, http.StatusOK)
	}

	var envelope responseEnvelope // upload2 返回的统一响应外壳
	mustDecodeJSON(t, grantRecorder.Body.Bytes(), &envelope)
	if !envelope.Success {
		t.Fatalf("expected upload2 success response, got message=%d", envelope.Message)
	}

	var grant fileUploadGrant // upload2 返回的资源授权信息
	mustDecodeJSON(t, envelope.Data, &grant)
	if grant.ID == "" || grant.PresignedURL == "" || grant.URL == "" {
		t.Fatalf("unexpected upload grant: %#v", grant)
	}

	putURL, err := url.Parse(grant.PresignedURL) // 从绝对地址中取出当前服务需要处理的 path
	if err != nil {
		t.Fatalf("parse presigned url failed: %v", err)
	}
	putReq := httptest.NewRequest(http.MethodPut, putURL.RequestURI(), bytes.NewReader([]byte("fake-image-000")))
	putReq.Host = "127.0.0.1:8080"
	putReq.Header.Set("Content-Type", "image/png")
	putRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(putRecorder, putReq)

	if putRecorder.Code != http.StatusOK {
		t.Fatalf("unexpected put status code: got %d want %d", putRecorder.Code, http.StatusOK)
	}

	queryReq := httptest.NewRequest(http.MethodGet, "/resource/getImageInfo?gameId=1001&ids="+grant.ID, nil)
	queryRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(queryRecorder, queryReq)

	mustDecodeJSON(t, queryRecorder.Body.Bytes(), &envelope)
	if !envelope.Success {
		t.Fatalf("expected image info success response, got message=%d", envelope.Message)
	}

	var dataString string // 资源详情接口返回的 JSON 文本
	mustDecodeJSON(t, envelope.Data, &dataString)
	var raw []map[string]any // 资源详情数组
	mustDecodeJSON(t, []byte(dataString), &raw)
	if len(raw) != 1 {
		t.Fatalf("unexpected uploaded resource count: got %d want %d", len(raw), 1)
	}
	if raw[0]["name"] != "cover-demo.png" {
		t.Fatalf("unexpected uploaded resource name: %#v", raw[0])
	}

	contentURL, err := url.Parse(grant.URL) // 再按资源读取地址回读文件字节
	if err != nil {
		t.Fatalf("parse resource url failed: %v", err)
	}
	contentReq := httptest.NewRequest(http.MethodGet, contentURL.RequestURI(), nil)
	contentReq.Host = "127.0.0.1:8080"
	contentRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(contentRecorder, contentReq)

	if contentRecorder.Code != http.StatusOK {
		t.Fatalf("unexpected file content status code: got %d want %d", contentRecorder.Code, http.StatusOK)
	}
	if string(contentRecorder.Body.Bytes()) != "fake-image-000" {
		t.Fatalf("unexpected file content: got %q want %q", contentRecorder.Body.String(), "fake-image-000")
	}
}

// TestResourceCatalogLifecycle 验证步骤 19 的素材分组创建、重命名、删除和多语言批量创建。
func TestResourceCatalogLifecycle(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	createReq := newJSONRequest(t, http.MethodPost, "/resource/createCatalog", map[string]any{
		"gameId":  "1001",
		"type":    1,
		"catalog": "chapter-two",
	})
	createRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(createRecorder, createReq)
	assertSuccessEnvelope(t, createRecorder, "create catalog")

	renameReq := newJSONRequest(t, http.MethodPost, "/resource/renameCatalog", map[string]any{
		"gameId":   "1001",
		"type":     1,
		"fromName": "chapter-two",
		"toName":   "chapter-final",
	})
	renameRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(renameRecorder, renameReq)
	assertSuccessEnvelope(t, renameRecorder, "rename catalog")

	multiLangReq := newJSONRequest(t, http.MethodPost, "/resource/createCatalog", map[string]any{
		"gameId":  "1001",
		"type":    9,
		"catalog": "ja-JP;ko-KR",
	})
	multiLangRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(multiLangRecorder, multiLangReq)
	assertSuccessEnvelope(t, multiLangRecorder, "create multi language catalog")

	queryRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(queryRecorder, httptest.NewRequest(http.MethodGet, "/resource/query?gameId=1001&type=1", nil))
	labels := mustResourceGroupLabels(t, queryRecorder.Body.Bytes())
	if len(labels) != 2 || labels[0] != "default" || labels[1] != "chapter-final" {
		t.Fatalf("unexpected type 1 catalog labels: %#v", labels)
	}

	langQueryRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(langQueryRecorder, httptest.NewRequest(http.MethodGet, "/resource/query?gameId=1001&type=9", nil))
	langLabels := mustResourceGroupLabels(t, langQueryRecorder.Body.Bytes())
	if !containsString(langLabels, "ja-JP") || !containsString(langLabels, "ko-KR") {
		t.Fatalf("unexpected type 9 catalog labels: %#v", langLabels)
	}

	deleteReq := newJSONRequest(t, http.MethodPost, "/resource/delCatalog", map[string]any{
		"gameId": "1001",
		"type":   1,
		"name":   "chapter-final",
	})
	deleteRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(deleteRecorder, deleteReq)
	assertSuccessEnvelope(t, deleteRecorder, "delete catalog")

	queryAfterDelete := httptest.NewRecorder()
	server.Handler().ServeHTTP(queryAfterDelete, httptest.NewRequest(http.MethodGet, "/resource/query?gameId=1001&type=1", nil))
	labelsAfterDelete := mustResourceGroupLabels(t, queryAfterDelete.Body.Bytes())
	if len(labelsAfterDelete) != 1 || labelsAfterDelete[0] != "default" {
		t.Fatalf("unexpected labels after delete catalog: %#v", labelsAfterDelete)
	}
}

// TestResourceMoveRenameAndDeleteFlow 验证步骤 20 的移动、改名、单删与批量删除。
func TestResourceMoveRenameAndDeleteFlow(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	createCatalogReq := newJSONRequest(t, http.MethodPost, "/resource/createCatalog", map[string]any{
		"gameId":  "1001",
		"type":    1,
		"catalog": "folder-a",
	})
	createCatalogRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(createCatalogRecorder, createCatalogReq)
	assertSuccessEnvelope(t, createCatalogRecorder, "prepare catalog for move")

	resourceID1 := uploadTestResource(t, server, "move-target.png", []byte("move-resource-1"), 1) // 用于移动与改名的素材
	resourceID2 := uploadTestResource(t, server, "batch-a.png", []byte("batch-remove-a"), 1)      // 用于批量删除的素材 A
	resourceID3 := uploadTestResource(t, server, "batch-b.png", []byte("batch-remove-b"), 1)      // 用于批量删除的素材 B

	moveReq := newJSONRequest(t, http.MethodPost, "/resource/move", map[string]any{
		"gameId":   "1001",
		"type":     1,
		"imageIds": resourceID1,
		"catalog":  "folder-a",
	})
	moveRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(moveRecorder, moveReq)
	assertSuccessEnvelope(t, moveRecorder, "move resource")

	renameFileReq := newJSONRequest(t, http.MethodPost, "/resource/renameFile", map[string]any{
		"gameId": "1001",
		"type":   1,
		"id":     resourceID1,
		"toName": "renamed-target.png",
	})
	renameFileRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(renameFileRecorder, renameFileReq)
	assertSuccessEnvelope(t, renameFileRecorder, "rename resource")

	queryRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(queryRecorder, httptest.NewRequest(http.MethodGet, "/resource/query?gameId=1001&type=1", nil))
	groupMap := mustResourceGroupMap(t, queryRecorder.Body.Bytes())
	if !containsResourceName(groupMap["folder-a"], "renamed-target.png") {
		t.Fatalf("moved group missing renamed resource: %#v", groupMap["folder-a"])
	}

	batchDeleteReq := newJSONRequest(t, http.MethodPost, "/resource/batchRemove", map[string]any{
		"gameId":   "1001",
		"type":     1,
		"imageIds": resourceID2 + "," + resourceID3,
	})
	batchDeleteRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(batchDeleteRecorder, batchDeleteReq)
	assertSuccessEnvelope(t, batchDeleteRecorder, "batch remove resources")

	batchInfoRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(batchInfoRecorder, httptest.NewRequest(http.MethodGet, "/resource/getImageInfo?gameId=1001&ids="+resourceID2+","+resourceID3, nil))
	if len(mustResourceInfoList(t, batchInfoRecorder.Body.Bytes())) != 0 {
		t.Fatalf("expected batch removed resources to disappear")
	}

	deleteFileReq := newJSONRequest(t, http.MethodPost, "/resource/delFile", map[string]any{
		"gameId":  "1001",
		"type":    1,
		"imageId": resourceID1,
	})
	deleteFileRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(deleteFileRecorder, deleteFileReq)
	assertSuccessEnvelope(t, deleteFileRecorder, "delete single resource")

	singleInfoRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(singleInfoRecorder, httptest.NewRequest(http.MethodGet, "/resource/getImageInfo?gameId=1001&ids="+resourceID1, nil))
	if len(mustResourceInfoList(t, singleInfoRecorder.Body.Bytes())) != 0 {
		t.Fatalf("expected deleted resource to disappear")
	}
}

// TestSpineCreateEditQueryAndDeleteFlow 验证步骤 21 的 Spine 创建、组装、回读和级联删除闭环。
func TestSpineCreateEditQueryAndDeleteFlow(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	createReq := newJSONRequest(t, http.MethodPost, "/spine/create", map[string]any{
		"gameId": "1001",
	})
	createRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(createRecorder, createReq)
	assertSuccessEnvelope(t, createRecorder, "create spine")

	var envelope responseEnvelope // spine/create 返回的统一响应
	mustDecodeJSON(t, createRecorder.Body.Bytes(), &envelope)
	var spineID string // 新建的 Spine 组 ID
	mustDecodeJSON(t, envelope.Data, &spineID)
	if spineID == "" {
		t.Fatalf("expected non-empty spine id")
	}

	coverID := uploadTestResource(t, server, "spine-cover.png", []byte("spine-cover-bytes"), 0) // 封面按普通上传路径保存
	atlasID := uploadTestResourceWithOptions(t, server, uploadTestResourceOptions{
		FileName:   "hero.atlas",
		Data:       []byte("page-a.png\npage-b.png\n"),
		ParamsType: 0,
		FormType:   "2",
		SpineID:    spineID,
	})
	jsonID := uploadTestResourceWithOptions(t, server, uploadTestResourceOptions{
		FileName:   "hero.json",
		Data:       []byte(`{"skeleton":{"width":640,"height":360}}`),
		ParamsType: 0,
		FormType:   "2",
		SpineID:    spineID,
	})
	picID1 := uploadTestResourceWithOptions(t, server, uploadTestResourceOptions{
		FileName:   "page-a.png",
		Data:       []byte("page-a-bytes"),
		ParamsType: 0,
		FormType:   "2",
		SpineID:    spineID,
	})
	picID2 := uploadTestResourceWithOptions(t, server, uploadTestResourceOptions{
		FileName:   "page-b.png",
		Data:       []byte("page-b-bytes"),
		ParamsType: 0,
		FormType:   "2",
		SpineID:    spineID,
	})

	type2QueryRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(type2QueryRecorder, httptest.NewRequest(http.MethodGet, "/resource/query?gameId=1001&type=2", nil))
	type2Groups := mustResourceGroupMap(t, type2QueryRecorder.Body.Bytes())
	if !containsResourceName(type2Groups["default"], "hero.atlas") || !containsResourceName(type2Groups["default"], "hero.json") {
		t.Fatalf("expected spine child files to be stored as type 2 resources: %#v", type2Groups["default"])
	}

	editReq := newJSONRequest(t, http.MethodPost, "/spine/edit?gameId=1001", map[string]any{
		"id":     spineID,
		"cover":  coverID,
		"atlas":  atlasID,
		"json":   jsonID,
		"pics":   picID1 + ";" + picID2,
		"width":  640,
		"height": 360,
	})
	editRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(editRecorder, editReq)
	assertSuccessEnvelope(t, editRecorder, "edit spine")

	querySpineRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(querySpineRecorder, httptest.NewRequest(http.MethodGet, "/spine/query?id="+spineID, nil))
	mustDecodeJSON(t, querySpineRecorder.Body.Bytes(), &envelope)
	if !envelope.Success {
		t.Fatalf("expected query spine success response, got message=%d", envelope.Message)
	}

	var detail storage.SpineBundleDetail // spine/query 返回的完整组装结果
	mustDecodeJSON(t, envelope.Data, &detail)
	if detail.Cover != coverID || detail.Atlas != atlasID || detail.JSON != jsonID {
		t.Fatalf("unexpected spine detail ids: %#v", detail)
	}
	if len(detail.Pics) != 2 || detail.Pics[0] != picID1 || detail.Pics[1] != picID2 {
		t.Fatalf("unexpected spine pics order: %#v", detail.Pics)
	}
	if len(detail.PicURLs) != 2 || detail.CoverURL == "" || detail.AtlasURL == "" || detail.JSONURL == "" {
		t.Fatalf("expected query spine to return all file urls: %#v", detail)
	}

	infoRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(infoRecorder, httptest.NewRequest(http.MethodGet, "/resource/getImageInfo?gameId=1001&ids="+spineID, nil))
	infoList := mustResourceInfoList(t, infoRecorder.Body.Bytes())
	if len(infoList) != 1 {
		t.Fatalf("expected one group-level spine resource, got %#v", infoList)
	}
	if infoList[0]["id"] != spineID || infoList[0]["spineId"] != spineID {
		t.Fatalf("unexpected spine resource info: %#v", infoList[0])
	}

	moveReq := newJSONRequest(t, http.MethodPost, "/resource/move", map[string]any{
		"gameId":   "1001",
		"type":     8,
		"imageIds": spineID,
		"catalog":  "role-bundles",
	})
	moveRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(moveRecorder, moveReq)
	assertSuccessEnvelope(t, moveRecorder, "move spine resource")

	groupRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(groupRecorder, httptest.NewRequest(http.MethodGet, "/resource/query?gameId=1001&type=8", nil))
	groupMap := mustResourceGroupMap(t, groupRecorder.Body.Bytes())
	if !containsResourceName(groupMap["role-bundles"], "spine-cover.png") {
		t.Fatalf("expected moved spine group to appear in target catalog: %#v", groupMap["role-bundles"])
	}

	deleteRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(deleteRecorder, newJSONRequest(t, http.MethodPost, "/resource/delFile", map[string]any{
		"gameId":  "1001",
		"type":    8,
		"imageId": spineID,
	}))
	assertSuccessEnvelope(t, deleteRecorder, "delete spine resource")

	cascadeRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(cascadeRecorder, httptest.NewRequest(http.MethodGet, "/resource/getImageInfo?gameId=1001&ids="+strings.Join([]string{spineID, coverID, atlasID, jsonID, picID1, picID2}, ","), nil))
	if len(mustResourceInfoList(t, cascadeRecorder.Body.Bytes())) != 0 {
		t.Fatalf("expected spine group and child files to disappear after type 8 delete")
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

// TestCommodityLifecycleAndReferenceRule 验证步骤 26 的商品创建、编辑、删除与礼包引用校验。
func TestCommodityLifecycleAndReferenceRule(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	createReq := newJSONRequest(t, http.MethodPost, "/commodity/create", map[string]any{
		"gameId":       "1001",
		"productType":  1,
		"name":         "体力药剂",
		"type":         2,
		"priceCoins":   20,
		"priceCoupons": 5,
		"buyNum":       0,
		"effect":       `[{"varGroup":"default","varName":"gold","operation":"ADD","value":5}]`,
	})
	createRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(createRecorder, createReq)
	assertSuccessEnvelope(t, createRecorder, "create commodity")

	var createEnvelope responseEnvelope // 创建商品返回外壳
	mustDecodeJSON(t, createRecorder.Body.Bytes(), &createEnvelope)
	var createdID string // 新建商品 ID
	mustDecodeJSON(t, createEnvelope.Data, &createdID)
	if createdID == "" {
		t.Fatalf("expected commodity create to return id")
	}

	editReq := newJSONRequest(t, http.MethodPost, "/commodity/edit", map[string]any{
		"id":           createdID,
		"priceCoins":   30,
		"priceCoupons": 6,
		"buyNum":       1,
		"effect":       `[{"varGroup":"default","varName":"gold","operation":"EQUALS","value":99}]`,
	})
	editRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(editRecorder, editReq)
	assertSuccessEnvelope(t, editRecorder, "edit commodity")

	queryRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(queryRecorder, httptest.NewRequest(http.MethodGet, "/commodity/queryList?gameId=1001&type=1", nil))
	commodities := mustCommodityMap(t, queryRecorder.Body.Bytes())
	if commodities[createdID].PriceCoins != 30 || commodities[createdID].BuyNum != 1 {
		t.Fatalf("unexpected commodity payload after edit: %#v", commodities[createdID])
	}
	if commodities[createdID].Effect != `[{"varGroup":"default","varName":"gold","operation":"EQUALS","value":99}]` {
		t.Fatalf("unexpected commodity effect after edit: %#v", commodities[createdID])
	}

	deleteReferencedRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(deleteReferencedRecorder, httptest.NewRequest(http.MethodDelete, "/commodity/del?gameId=1001&id=goods-single-1001", nil))
	assertBusinessErrorEnvelope(t, deleteReferencedRecorder, messageCommodityInBundle, "delete referenced commodity")

	editBundleReq := newJSONRequest(t, http.MethodPost, "/commodity/edit", map[string]any{
		"id":           "goods-multi-1001",
		"priceCoins":   18,
		"priceCoupons": 2,
		"effect":       `[]`,
	})
	editBundleRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(editBundleRecorder, editBundleReq)
	assertSuccessEnvelope(t, editBundleRecorder, "unlink bundle commodity")

	deleteRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(deleteRecorder, httptest.NewRequest(http.MethodDelete, "/commodity/del?gameId=1001&id=goods-single-1001", nil))
	assertSuccessEnvelope(t, deleteRecorder, "delete single commodity")

	queryAfterDeleteRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(queryAfterDeleteRecorder, httptest.NewRequest(http.MethodGet, "/commodity/queryList?gameId=1001&type=0", nil))
	commodities = mustCommodityMap(t, queryAfterDeleteRecorder.Body.Bytes())
	if _, ok := commodities["goods-single-1001"]; ok {
		t.Fatalf("expected deleted commodity to disappear: %#v", commodities)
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

// TestStoryBatchQueryReturnsScopedStoryMap 验证导出剧本时按作品返回剧情正文映射。
func TestStoryBatchQueryReturnsScopedStoryMap(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	req := httptest.NewRequest(http.MethodGet, "/story/batchQuery?gameId=1001", nil)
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

	var storyMap map[string]string // 按节点 ID 索引的剧情正文
	mustDecodeJSON(t, envelope.Data, &storyMap)
	if len(storyMap) != 2 {
		t.Fatalf("unexpected story count: got %d want %d", len(storyMap), 2)
	}
	if storyMap["story-1001"] == "" || storyMap["story-1002"] == "" {
		t.Fatalf("expected both story nodes in payload, got %#v", storyMap)
	}
	if _, leaked := storyMap["story-2002"]; leaked {
		t.Fatalf("expected story batch query to be scoped to the given game")
	}
}

// TestStoryBatchQueryWithIDsReturnsSubset 验证传入 ids 时只回传指定剧情节点。
func TestStoryBatchQueryWithIDsReturnsSubset(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	req := httptest.NewRequest(http.MethodGet, "/story/batchQuery?gameId=1001&ids=story-1001", nil)
	recorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(recorder, req)

	var envelope responseEnvelope // 统一响应外壳
	mustDecodeJSON(t, recorder.Body.Bytes(), &envelope)
	if !envelope.Success {
		t.Fatalf("expected success response, got message=%d", envelope.Message)
	}

	var storyMap map[string]string // 按节点 ID 索引的剧情正文
	mustDecodeJSON(t, envelope.Data, &storyMap)
	if len(storyMap) != 1 || storyMap["story-1001"] == "" {
		t.Fatalf("expected only story-1001 in payload, got %#v", storyMap)
	}
}

// TestStoryBatchQueryMapsMissingGameToBusinessError 验证跨作品访问时落回业务错误码。
func TestStoryBatchQueryMapsMissingGameToBusinessError(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	req := httptest.NewRequest(http.MethodGet, "/story/batchQuery?gameId=9999", nil)
	recorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(recorder, req)

	var envelope responseEnvelope // 统一响应外壳
	mustDecodeJSON(t, recorder.Body.Bytes(), &envelope)
	if envelope.Success {
		t.Fatalf("expected business error response")
	}
	if envelope.Message != messageNotOwner {
		t.Fatalf("unexpected business code: got %d want %d", envelope.Message, messageNotOwner)
	}
}

// TestEditFindAllReturnsSortedMatchedIDs 验证查找返回命中的剧情节点 ID 列表。
func TestEditFindAllReturnsSortedMatchedIDs(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	req := httptest.NewRequest(http.MethodGet, "/edit/findAll?gameId=1001&source=showDialog", nil)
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

	var matched []string // 命中的剧情节点 ID
	mustDecodeJSON(t, envelope.Data, &matched)
	if len(matched) != 2 || matched[0] != "story-1001" || matched[1] != "story-1002" {
		t.Fatalf("unexpected matched ids: got %#v", matched)
	}
}

// TestEditFindAllEmptySourceReturnsEmptyArray 验证空关键词返回空数组而不是全量命中。
func TestEditFindAllEmptySourceReturnsEmptyArray(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	req := httptest.NewRequest(http.MethodGet, "/edit/findAll?gameId=1001", nil)
	recorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(recorder, req)

	var envelope responseEnvelope // 统一响应外壳
	mustDecodeJSON(t, recorder.Body.Bytes(), &envelope)
	if !envelope.Success {
		t.Fatalf("expected success response, got message=%d", envelope.Message)
	}

	var matched []string // 空命中结果
	mustDecodeJSON(t, envelope.Data, &matched)
	if len(matched) != 0 {
		t.Fatalf("expected no matched ids for empty source, got %#v", matched)
	}
}

// TestEditFindAllDoesNotLeakAcrossGames 验证查找只在指定作品范围内命中。
func TestEditFindAllDoesNotLeakAcrossGames(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	req := httptest.NewRequest(http.MethodGet, "/edit/findAll?gameId=2002&source=hello", nil)
	recorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(recorder, req)

	var envelope responseEnvelope // 统一响应外壳
	mustDecodeJSON(t, recorder.Body.Bytes(), &envelope)
	if !envelope.Success {
		t.Fatalf("expected success response, got message=%d", envelope.Message)
	}

	var matched []string // 命中的剧情节点 ID
	mustDecodeJSON(t, envelope.Data, &matched)
	if len(matched) != 1 || matched[0] != "story-2002" {
		t.Fatalf("expected only story-2002 for game 2002, got %#v", matched)
	}
}

// TestEditReplaceAllReplacesWholeGame 验证不传 ids 时替换整部作品内命中的剧情。
func TestEditReplaceAllReplacesWholeGame(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	body := bytes.NewBufferString(`{"gameId":"1001","source":"showDialog","target":"openDialog"}`)
	req := httptest.NewRequest(http.MethodPost, "/edit/replaceAll", body)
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

	var replaced bool // 替换结果标记
	mustDecodeJSON(t, envelope.Data, &replaced)
	if !replaced {
		t.Fatalf("expected replaceAll to return true")
	}

	storyMap := mustFetchStoryMap(t, server, "/story/batchQuery?gameId=1001")
	if !bytes.Contains([]byte(storyMap["story-1001"]), []byte("openDialog")) {
		t.Fatalf("expected story-1001 to be replaced, got %q", storyMap["story-1001"])
	}
	if !bytes.Contains([]byte(storyMap["story-1002"]), []byte("openDialog")) {
		t.Fatalf("expected story-1002 to be replaced, got %q", storyMap["story-1002"])
	}

	otherMap := mustFetchStoryMap(t, server, "/story/batchQuery?gameId=2002")
	if bytes.Contains([]byte(otherMap["story-2002"]), []byte("openDialog")) {
		t.Fatalf("expected cross-game story to stay untouched, got %q", otherMap["story-2002"])
	}
}

// TestEditReplaceAllWithIDsReplacesSubset 验证传入 ids 时只替换指定的剧情节点。
func TestEditReplaceAllWithIDsReplacesSubset(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	body := bytes.NewBufferString(`{"gameId":"1001","source":"showDialog","target":"openDialog","ids":"story-1001"}`)
	req := httptest.NewRequest(http.MethodPost, "/edit/replaceAll", body)
	req.Header.Set("Content-Type", "application/json")
	recorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(recorder, req)

	var envelope responseEnvelope // 统一响应外壳
	mustDecodeJSON(t, recorder.Body.Bytes(), &envelope)
	if !envelope.Success {
		t.Fatalf("expected success response, got message=%d", envelope.Message)
	}

	storyMap := mustFetchStoryMap(t, server, "/story/batchQuery?gameId=1001")
	if !bytes.Contains([]byte(storyMap["story-1001"]), []byte("openDialog")) {
		t.Fatalf("expected story-1001 to be replaced, got %q", storyMap["story-1001"])
	}
	if bytes.Contains([]byte(storyMap["story-1002"]), []byte("openDialog")) {
		t.Fatalf("expected story-1002 to stay untouched, got %q", storyMap["story-1002"])
	}
}

// TestEditReplaceAllPreservesWordCount 验证替换后沿用前端已保存的字数。
func TestEditReplaceAllPreservesWordCount(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	body := bytes.NewBufferString(`{"gameId":"1001","source":"showDialog","target":"openDialog"}`)
	req := httptest.NewRequest(http.MethodPost, "/edit/replaceAll", body)
	req.Header.Set("Content-Type", "application/json")
	recorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(recorder, req)

	wordsReq := httptest.NewRequest(http.MethodGet, "/story/words?gameId=1001", nil)
	wordsRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(wordsRecorder, wordsReq)

	var envelope responseEnvelope // 统一响应外壳
	mustDecodeJSON(t, wordsRecorder.Body.Bytes(), &envelope)
	if !envelope.Success {
		t.Fatalf("expected success response, got message=%d", envelope.Message)
	}

	var wordMap map[string]int // 替换后的剧情字数字典
	mustDecodeJSON(t, envelope.Data, &wordMap)
	if wordMap["story-1001"] != 13 || wordMap["story-1002"] != 14 {
		t.Fatalf("expected original word counts to be preserved, got %#v", wordMap)
	}
}

// TestEditReplaceAllRejectsMissingSource 验证缺失关键词时拒绝请求。
func TestEditReplaceAllRejectsMissingSource(t *testing.T) {
	server := newTestServer() // 使用固定样本构造测试服务

	body := bytes.NewBufferString(`{"gameId":"1001","target":"openDialog"}`)
	req := httptest.NewRequest(http.MethodPost, "/edit/replaceAll", body)
	req.Header.Set("Content-Type", "application/json")
	recorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(recorder, req)

	if recorder.Code != http.StatusBadRequest {
		t.Fatalf("unexpected status code: got %d want %d", recorder.Code, http.StatusBadRequest)
	}
}

// mustFetchStoryMap 读取指定路径返回的剧情正文映射，供替换类测试复用。
func mustFetchStoryMap(t *testing.T, server *Server, path string) map[string]string {
	t.Helper()

	req := httptest.NewRequest(http.MethodGet, path, nil)
	recorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(recorder, req)

	var envelope responseEnvelope // 统一响应外壳
	mustDecodeJSON(t, recorder.Body.Bytes(), &envelope)
	if !envelope.Success {
		t.Fatalf("expected success response, got message=%d", envelope.Message)
	}

	var storyMap map[string]string // 按节点 ID 索引的剧情正文
	mustDecodeJSON(t, envelope.Data, &storyMap)
	return storyMap
}

// newTestServer 构造一份覆盖当前已接通接口的测试实例。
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
				OwnerUserID:         "user-owner", // 作品所有者，供团队接口补充 authority=0 的首行
			},
			"2002": {
				ID:                  2002,       // 第二部作品，用于验证跨作品的剧情隔离
				Resolution:          "vertical", // 竖屏样本
				GameName:            "演示作品 B",   // 简体标题
				GameTraditionalName: "演示作品 B",   // 繁体标题
				GameEnglishName:     "Demo B",   // 英文标题
				GameLang:            "zh-CN",    // 默认语言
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
		TeamUsers: []storage.TeamMember{
			{UserID: "user-owner", Name: "所有者", Avatar: "https://example.com/avatar-owner.png"},
			{UserID: "user-editor", Name: "编辑同学", Avatar: "https://example.com/avatar-editor.png"},
			{UserID: "user-viewer", Name: "查看同学", Avatar: "https://example.com/avatar-viewer.png"},
			{UserID: "user-new", Name: "新同学", Avatar: "https://example.com/avatar-new.png"},
		},
		TeamMembers: map[string][]storage.TeamMember{
			"1001": {
				{UserID: "user-editor", Authority: 2}, // 可编辑协作者
				{UserID: "user-viewer", Authority: 3}, // 可查看协作者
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
				storage.TreeKindUI:    `[{"key":"0-0","title":"基础UI","children":[{"key":"0-0-0","title":"基础界面","children":[{"key":"ui-cover-1001","title":"封面","isCover":true},{"key":"ui-record-1001","title":"存档"},{"key":"ui-review-1001","title":"回顾"},{"key":"ui-setup-1001","title":"设置"},{"key":"ui-menu-1001","title":"菜单"}]}]},{"key":"0-1","title":"高级UI","children":[]},{"key":"0-2","title":"对话框","children":[]},{"key":"0-3","title":"视频分支界面","children":[]}]`,
				storage.TreeKindCode:  `[{"key":"0-0","title":"函数","children":[{"key":"code-1001","title":"function1"}]}]`,
				storage.TreeKindStory: `[{"key":"0-0","title":"剧情","children":[{"key":"story-1001","title":"剧情1"}]}]`,
			},
		},
		Contents: map[string]memory.SeedContent{
			"ui-cover-1001": {
				GameID: "1001", // 所属作品
				Kind:   storage.TreeKindUI,
				Data:   `{"data":{"bgImg":{"height":720,"width":1280,"name":"","url":"","id":"","x":0,"y":0,"h":720,"w":1280}},"uiType":"ui_cover","type":2}`,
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
			"story-1002": {
				GameID:    "1001", // 同作品第二段剧情，用于验证按 ids 子集替换
				Kind:      storage.TreeKindStory,
				Data:      "// second story\nshowDialog(\"world\")",
				WordCount: 14,
			},
			"story-2002": {
				GameID:    "2002", // 属于另一部作品，用于验证查找替换的跨作品隔离
				Kind:      storage.TreeKindStory,
				Data:      "// other story\nshowDialog(\"hello\")",
				WordCount: 12,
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
		Variables: map[string]map[int][]storage.VariableGroup{
			"1001": {
				storage.VariableTypeNormal: {
					{
						ID:    "var-cat-default-1001",
						Label: "default",
						Children: []storage.Variable{
							{CatalogID: "var-cat-default-1001", ID: "var-normal-gold-1001", Key: "gold", NumberValue: 100, RandMax: 0, RandMin: 0, StringValue: "", Comment: "金币数量", ValueType: 1, Flag: 0},
						},
					},
					{
						ID:    "var-cat-story-1001",
						Label: "storyFlags",
						Children: []storage.Variable{
							{CatalogID: "var-cat-story-1001", ID: "var-normal-route-1001", Key: "routeFlag", NumberValue: 0, RandMax: 3, RandMin: 1, StringValue: "", Comment: "剧情分线", ValueType: 1, Flag: 1},
						},
					},
				},
				storage.VariableTypePermanent: {
					{
						ID:    "var-cat-perm-default-1001",
						Label: "default",
						Children: []storage.Variable{
							{CatalogID: "var-cat-perm-default-1001", ID: "var-perm-name-1001", Key: "playerName", NumberValue: 0, RandMax: 0, RandMin: 0, StringValue: "Alice", Comment: "玩家名称", ValueType: 2, Flag: 0},
						},
					},
				},
			},
			"2002": {
				storage.VariableTypeNormal: {
					{
						ID:    "var-cat-default-2002",
						Label: "default",
						Children: []storage.Variable{
							{CatalogID: "var-cat-default-2002", ID: "var-normal-other-2002", Key: "enemyHp", NumberValue: 50, RandMax: 0, RandMin: 0, StringValue: "", Comment: "另一作品变量", ValueType: 1, Flag: 0},
						},
					},
				},
			},
		},
		Arrays: map[string]map[int][]storage.ArrayGroup{
			"1001": {
				1: {
					{
						ID:        "array-normal-scores-1001",
						Label:     "scores",
						ValueType: 1,
						MaxCount:  3,
						Children: []storage.ArrayItem{
							{CatalogID: "array-normal-scores-1001", ID: "array-item-scores-1", NumberValue: 10, RandMax: 0, RandMin: 0, StringValue: "", Comment: "第一关分数", ValueType: 1, Flag: 0},
							{CatalogID: "array-normal-scores-1001", ID: "array-item-scores-2", NumberValue: 0, RandMax: 20, RandMin: 5, StringValue: "", Comment: "第二关随机分数", ValueType: 1, Flag: 1},
						},
					},
					{
						ID:        "array-normal-lines-1001",
						Label:     "dialogLines",
						ValueType: 2,
						MaxCount:  2,
						Children: []storage.ArrayItem{
							{CatalogID: "array-normal-lines-1001", ID: "array-item-lines-1", NumberValue: 0, RandMax: 0, RandMin: 0, StringValue: "你好", Comment: "第一句台词", ValueType: 2, Flag: 0},
						},
					},
				},
				2: {
					{
						ID:        "array-perm-badges-1001",
						Label:     "badges",
						ValueType: 1,
						MaxCount:  2,
						Children: []storage.ArrayItem{
							{CatalogID: "array-perm-badges-1001", ID: "array-item-badges-1", NumberValue: 1, RandMax: 0, RandMin: 0, StringValue: "", Comment: "永久徽章", ValueType: 1, Flag: 0},
						},
					},
				},
			},
			"2002": {
				1: {
					{
						ID:        "array-normal-other-2002",
						Label:     "enemyDrops",
						ValueType: 1,
						MaxCount:  1,
						Children: []storage.ArrayItem{
							{CatalogID: "array-normal-other-2002", ID: "array-item-other-2002", NumberValue: 99, RandMax: 0, RandMin: 0, StringValue: "", Comment: "另一作品数组", ValueType: 1, Flag: 0},
						},
					},
				},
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
		Spines: map[string]storage.SpineBundle{
			"spine-group-1001": {
				ID:     "spine-group-1001",             // 已存在的 Spine 组 ID
				GameID: "1001",                         // 所属作品 ID
				Cover:  "res-spine-cover-1001",         // 当前样本的封面资源 ID
				Atlas:  "res-spine-atlas-1001-missing", // 旧样本不参与查询，仅保持数据形态完整
				JSON:   "res-spine-json-1001-missing",  // 旧样本不参与查询，仅保持数据形态完整
				Pics:   []string{},                     // 当前基础样本不依赖 png 详情
				Width:  720,                            // 样本逻辑宽度
				Height: 1280,                           // 样本逻辑高度
			},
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

// newJSONRequest 构造一条 JSON 请求，减少资源写接口测试里的重复样板。
func newJSONRequest(t *testing.T, method string, target string, payload any) *http.Request {
	t.Helper()

	body, err := json.Marshal(payload) // 序列化测试请求体
	if err != nil {
		t.Fatalf("marshal json payload failed: %v", err)
	}

	req := httptest.NewRequest(method, target, bytes.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	return req
}

// assertSuccessEnvelope 断言写接口返回成功外壳。
func assertSuccessEnvelope(t *testing.T, recorder *httptest.ResponseRecorder, action string) {
	t.Helper()
	if recorder.Code != http.StatusOK {
		t.Fatalf("%s returned unexpected status code: got %d want %d", action, recorder.Code, http.StatusOK)
	}

	var envelope responseEnvelope // 当前接口返回的统一响应
	mustDecodeJSON(t, recorder.Body.Bytes(), &envelope)
	if !envelope.Success {
		t.Fatalf("%s expected success envelope, got message=%d", action, envelope.Message)
	}
}

// assertBusinessErrorEnvelope 断言接口返回指定业务码。
func assertBusinessErrorEnvelope(t *testing.T, recorder *httptest.ResponseRecorder, message int, action string) {
	t.Helper()
	if recorder.Code != http.StatusOK {
		t.Fatalf("%s returned unexpected status code: got %d want %d", action, recorder.Code, http.StatusOK)
	}

	var envelope responseEnvelope // 当前接口返回的统一响应
	mustDecodeJSON(t, recorder.Body.Bytes(), &envelope)
	if envelope.Success || envelope.Message != message {
		t.Fatalf("%s expected business error %d, got success=%v message=%d", action, message, envelope.Success, envelope.Message)
	}
}

// uploadTestResource 走一遍 upload2 和 PUT，把测试素材写进当前服务实例。
func uploadTestResource(t *testing.T, server *Server, fileName string, data []byte, resourceType int) string {
	return uploadTestResourceWithOptions(t, server, uploadTestResourceOptions{
		FileName:   fileName,
		Data:       data,
		ParamsType: resourceType,
	})
}

type uploadTestResourceOptions struct {
	FileName   string // 上传文件名
	Data       []byte // 上传文件内容
	ParamsType int    // 写入 params.type 的素材类型
	FormType   string // 额外 multipart type 字段，Spine 子文件上传时为 2
	SpineID    string // Spine 子文件所属的 Spine 组 ID
}

// uploadTestResourceWithOptions 复用 upload2 + PUT 真实流程，覆盖 Spine 子文件上传参数。
func uploadTestResourceWithOptions(t *testing.T, server *Server, options uploadTestResourceOptions) string {
	t.Helper()

	body := &bytes.Buffer{}             // multipart 表单缓冲区
	writer := multipart.NewWriter(body) // 复用 upload2 的真实请求形态
	if err := writer.WriteField("file", options.FileName); err != nil {
		t.Fatalf("write test upload file field failed: %v", err)
	}
	if err := writer.WriteField("gameId", "1001"); err != nil {
		t.Fatalf("write test upload gameId field failed: %v", err)
	}
	params := map[string]any{
		"size":   len(options.Data),
		"width":  0,
		"height": 0,
		"type":   options.ParamsType,
	}
	if options.SpineID != "" {
		params["spineId"] = options.SpineID // Spine 子文件上传时需要把组 ID 透传给后端。
	}
	paramsJSON, err := json.Marshal(params) // upload2 的 params JSON
	if err != nil {
		t.Fatalf("marshal upload params failed: %v", err)
	}
	if err := writer.WriteField("params", string(paramsJSON)); err != nil {
		t.Fatalf("write test upload params field failed: %v", err)
	}
	if options.FormType != "" {
		if err := writer.WriteField("type", options.FormType); err != nil {
			t.Fatalf("write test upload multipart type field failed: %v", err)
		}
	}
	if err := writer.Close(); err != nil {
		t.Fatalf("close test upload multipart writer failed: %v", err)
	}

	grantReq := httptest.NewRequest(http.MethodPost, "/file/upload2", body)
	grantReq.Header.Set("Content-Type", writer.FormDataContentType())
	grantReq.Host = "127.0.0.1:8080"
	grantRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(grantRecorder, grantReq)
	assertSuccessEnvelope(t, grantRecorder, "grant upload resource")

	var envelope responseEnvelope // upload2 返回的统一响应
	mustDecodeJSON(t, grantRecorder.Body.Bytes(), &envelope)
	var grant fileUploadGrant // upload2 返回的直传授权信息
	mustDecodeJSON(t, envelope.Data, &grant)

	putURL, err := url.Parse(grant.PresignedURL) // 从绝对地址中取出当前服务 path
	if err != nil {
		t.Fatalf("parse test upload presigned url failed: %v", err)
	}
	putReq := httptest.NewRequest(http.MethodPut, putURL.RequestURI(), bytes.NewReader(options.Data))
	putReq.Host = "127.0.0.1:8080"
	putRecorder := httptest.NewRecorder()
	server.Handler().ServeHTTP(putRecorder, putReq)
	if putRecorder.Code != http.StatusOK {
		t.Fatalf("upload test resource returned unexpected status code: got %d want %d", putRecorder.Code, http.StatusOK)
	}

	return grant.ID
}

// mustResourceGroupLabels 把素材分组响应解析为仅含 label 的切片。
func mustResourceGroupLabels(t *testing.T, payload []byte) []string {
	t.Helper()

	var envelope responseEnvelope // 当前素材分组响应
	mustDecodeJSON(t, payload, &envelope)
	if !envelope.Success {
		t.Fatalf("expected success resource group envelope, got message=%d", envelope.Message)
	}

	var dataString string // 被字符串包裹的素材分组 JSON
	mustDecodeJSON(t, envelope.Data, &dataString)
	var groups []map[string]any // 素材分组数组
	mustDecodeJSON(t, []byte(dataString), &groups)

	labels := make([]string, 0, len(groups)) // 分组名称列表
	for _, group := range groups {
		labels = append(labels, group["label"].(string))
	}

	return labels
}

// mustResourceGroupMap 把素材分组响应解析为按 label 索引的子项列表。
func mustResourceGroupMap(t *testing.T, payload []byte) map[string][]map[string]any {
	t.Helper()

	var envelope responseEnvelope // 当前素材分组响应
	mustDecodeJSON(t, payload, &envelope)
	if !envelope.Success {
		t.Fatalf("expected success resource group envelope, got message=%d", envelope.Message)
	}

	var dataString string // 被字符串包裹的素材分组 JSON
	mustDecodeJSON(t, envelope.Data, &dataString)
	var groups []map[string]any // 素材分组数组
	mustDecodeJSON(t, []byte(dataString), &groups)

	result := make(map[string][]map[string]any, len(groups)) // 按分组名索引的资源列表
	for _, group := range groups {
		childrenAny, _ := group["children"].([]any) // 当前分组子项
		children := make([]map[string]any, 0, len(childrenAny))
		for _, child := range childrenAny {
			children = append(children, child.(map[string]any))
		}
		result[group["label"].(string)] = children
	}

	return result
}

// mustVariableGroupMap 把变量分组响应解析为按 label 索引的分组对象。
func mustVariableGroupMap(t *testing.T, payload []byte) map[string]storage.VariableGroup {
	t.Helper()

	var envelope responseEnvelope // 当前变量分组响应
	mustDecodeJSON(t, payload, &envelope)
	if !envelope.Success {
		t.Fatalf("expected success variable group envelope, got message=%d", envelope.Message)
	}

	var dataString string // 被字符串包裹的变量分组 JSON
	mustDecodeJSON(t, envelope.Data, &dataString)
	var groups []storage.VariableGroup // 变量分组数组
	mustDecodeJSON(t, []byte(dataString), &groups)

	result := make(map[string]storage.VariableGroup, len(groups)) // 按分组名索引的变量分组
	for _, group := range groups {
		result[group.Label] = group
	}

	return result
}

// mustArrayGroupMap 把数组定义响应解析为按 label 索引的数组对象。
func mustArrayGroupMap(t *testing.T, payload []byte) map[string]storage.ArrayGroup {
	t.Helper()

	var envelope responseEnvelope // 当前数组定义响应
	mustDecodeJSON(t, payload, &envelope)
	if !envelope.Success {
		t.Fatalf("expected success array group envelope, got message=%d", envelope.Message)
	}

	var dataString string // 被字符串包裹的数组定义 JSON
	mustDecodeJSON(t, envelope.Data, &dataString)
	var groups []storage.ArrayGroup // 数组定义数组
	mustDecodeJSON(t, []byte(dataString), &groups)

	result := make(map[string]storage.ArrayGroup, len(groups)) // 按数组名索引的数组定义
	for _, group := range groups {
		result[group.Label] = group
	}

	return result
}

// mustCommodityMap 把商品响应解析为按商品 ID 索引的对象。
func mustCommodityMap(t *testing.T, payload []byte) map[string]storage.Commodity {
	t.Helper()

	var envelope responseEnvelope // 当前商品查询响应
	mustDecodeJSON(t, payload, &envelope)
	if !envelope.Success {
		t.Fatalf("expected success commodity envelope, got message=%d", envelope.Message)
	}

	var dataString string // 被字符串包裹的商品 JSON
	mustDecodeJSON(t, envelope.Data, &dataString)
	var items []storage.Commodity // 商品数组
	mustDecodeJSON(t, []byte(dataString), &items)

	result := make(map[string]storage.Commodity, len(items)) // 按商品 ID 索引的商品对象
	for _, item := range items {
		result[item.ID] = item
	}

	return result
}

// mustResourceInfoList 把资源详情响应解析为对象数组。
func mustResourceInfoList(t *testing.T, payload []byte) []map[string]any {
	t.Helper()

	var envelope responseEnvelope // 当前资源详情响应
	mustDecodeJSON(t, payload, &envelope)
	if !envelope.Success {
		t.Fatalf("expected success resource info envelope, got message=%d", envelope.Message)
	}

	var dataString string // 资源详情接口返回的 JSON 文本
	mustDecodeJSON(t, envelope.Data, &dataString)
	var resources []map[string]any // 资源详情数组
	mustDecodeJSON(t, []byte(dataString), &resources)
	return resources
}

// containsString 判断字符串切片中是否包含目标值。
func containsString(values []string, target string) bool {
	for _, value := range values {
		if value == target {
			return true
		}
	}

	return false
}

// containsResourceName 判断资源列表中是否存在指定名称。
func containsResourceName(resources []map[string]any, targetName string) bool {
	for _, resource := range resources {
		if resource["name"] == targetName {
			return true
		}
	}

	return false
}

// findVariableByKey 在变量列表中查找指定变量名的记录。
func findVariableByKey(items []storage.Variable, key string) storage.Variable {
	for _, item := range items {
		if item.Key == key {
			return item
		}
	}

	return storage.Variable{}
}

// mustDecodeJSON 统一处理测试里的 JSON 解码错误。
func mustDecodeJSON(t *testing.T, payload []byte, out any) {
	t.Helper()

	if err := json.Unmarshal(payload, out); err != nil {
		t.Fatalf("decode json failed: %v; payload=%s", err, string(payload))
	}
}
