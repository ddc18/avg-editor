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

// newTestServer 构造一份只服务当前 3 个接口的测试实例。
func newTestServer() *Server {
	store := memory.NewStore(memory.Seed{
		Games: map[string]storage.GameInfo{
			"1001": {
				ID:                  1001,         // 作品外部 ID
				Resolution:          "horizontal", // 默认横屏样本
				GameName:            "演示作品 A",   // 简体标题
				GameTraditionalName: "演示作品 A",   // 繁体标题
				GameEnglishName:     "Demo A",     // 英文标题
				GameLang:            "zh-CN",      // 默认语言
			},
		},
		TeamLogins: map[string]map[string]storage.TeamLogin{
			"1001": {
				"user-editor": {
					Authority: 2,   // 可编辑成员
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
