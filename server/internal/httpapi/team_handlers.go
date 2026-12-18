package httpapi

import (
	"encoding/json"
	"net/http"
	"strings"

	"avg-editor-html/server/internal/storage"
)

type teamAddRequest struct {
	GameID  string `json:"gameId"`  // 前端 POST body 中的作品 ID
	UserIDs string `json:"userIds"` // 前端提交的成员 JSON 字符串，形如 [{"userId":"u1","authority":2}]
}

type teamAddItem struct {
	UserID    string `json:"userId"`    // 待添加成员的用户 ID
	Authority int    `json:"authority"` // 待添加成员的权限，1 可管理、2 可编辑、3 可查看
}

type teamEditRequest struct {
	GameID    string `json:"gameId"`    // 前端 POST body 中的作品 ID
	UserID    string `json:"userId"`    // 目标成员的用户 ID
	Authority int    `json:"authority"` // 新权限，-1 表示移除该成员
}

type teamQuitRequest struct {
	GameID string `json:"gameId"` // 前端 POST body 中的作品 ID
}

// currentUserID 读取前端统一透传的当前用户 ID。
func currentUserID(r *http.Request) string {
	return strings.TrimSpace(r.Header.Get("userid"))
}

// normalizeAuthority 把前端权限值收敛到成员可用的档位，避免写入非法的所有者权限。
func normalizeAuthority(authority int) int {
	switch authority {
	case storage.AuthorityManage, storage.AuthorityEdit, storage.AuthorityView:
		return authority
	default:
		return storage.AuthorityView // 缺失或非法时按最小权限处理
	}
}

// handleTeamInfo 返回作品所有者与全部协作者列表，前端直接消费原生数组。
func (s *Server) handleTeamInfo(w http.ResponseWriter, r *http.Request) {
	gameID := strings.TrimSpace(r.URL.Query().Get("gameId")) // 前端通过 query 传 gameId
	if gameID == "" {
		http.Error(w, "missing gameId", http.StatusBadRequest)
		return
	}

	members, err := s.store.ListTeamMembers(r.Context(), gameID)
	if mapStoreError(w, err, s.logger) {
		return
	}

	writeSuccess(w, members)
}

// handleTeamSearch 按关键词搜索可添加的用户目录，前端直接消费原生数组。
func (s *Server) handleTeamSearch(w http.ResponseWriter, r *http.Request) {
	keyword := strings.TrimSpace(r.URL.Query().Get("user")) // 前端通过 user query 传关键词

	members, err := s.store.SearchTeamUsers(r.Context(), keyword)
	if mapStoreError(w, err, s.logger) {
		return
	}

	writeSuccess(w, members)
}

// handleTeamAdd 批量添加协作者，重复添加时覆盖其权限。
func (s *Server) handleTeamAdd(w http.ResponseWriter, r *http.Request) {
	var req teamAddRequest // 请求体中的最小字段集合
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "invalid json body", http.StatusBadRequest)
		return
	}

	req.GameID = strings.TrimSpace(req.GameID)
	if req.GameID == "" {
		http.Error(w, "missing gameId", http.StatusBadRequest)
		return
	}

	items := make([]teamAddItem, 0, 4) // 前端提交的成员数组
	if err := json.Unmarshal([]byte(req.UserIDs), &items); err != nil {
		http.Error(w, "invalid userIds", http.StatusBadRequest)
		return
	}

	members := make([]storage.TeamMember, 0, len(items)) // 转换后的待写成员列表
	for _, item := range items {
		userID := strings.TrimSpace(item.UserID) // 前端批量提交时可能带上空项
		if userID == "" {
			continue
		}
		members = append(members, storage.TeamMember{
			UserID:    userID,
			Authority: normalizeAuthority(item.Authority),
		})
	}

	if err := s.store.AddTeamMembers(r.Context(), req.GameID, members); mapStoreError(w, err, s.logger) {
		return
	}

	writeSuccess(w, true)
}

// handleTeamEdit 修改协作者权限；authority 为 -1 时表示移除成员。
func (s *Server) handleTeamEdit(w http.ResponseWriter, r *http.Request) {
	var req teamEditRequest // 请求体中的最小字段集合
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "invalid json body", http.StatusBadRequest)
		return
	}

	req.GameID = strings.TrimSpace(req.GameID)
	req.UserID = strings.TrimSpace(req.UserID)
	if req.GameID == "" {
		http.Error(w, "missing gameId", http.StatusBadRequest)
		return
	}
	if req.UserID == "" {
		http.Error(w, "missing userId", http.StatusBadRequest)
		return
	}
	if req.Authority != -1 && normalizeAuthority(req.Authority) != req.Authority {
		http.Error(w, "invalid authority", http.StatusBadRequest)
		return
	}

	if err := s.store.UpdateTeamMember(r.Context(), req.GameID, req.UserID, req.Authority); mapStoreError(w, err, s.logger) {
		return
	}

	if req.Authority == -1 {
		// 步骤30：成员离场后同步释放其遗留占用，避免锁列表残留已移除成员。
		if err := s.store.UnlockTeamTopic(r.Context(), req.GameID, "", req.UserID); mapStoreError(w, err, s.logger) {
			return
		}
		s.publishTeamAction(r.Context(), req.GameID, currentUserID(r))
	}

	writeSuccess(w, true)
}

// handleTeamQuit 让当前用户退出作品团队。
func (s *Server) handleTeamQuit(w http.ResponseWriter, r *http.Request) {
	var req teamQuitRequest // 请求体中的最小字段集合
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "invalid json body", http.StatusBadRequest)
		return
	}

	req.GameID = strings.TrimSpace(req.GameID)
	if req.GameID == "" {
		http.Error(w, "missing gameId", http.StatusBadRequest)
		return
	}

	userID := currentUserID(r) // 退出主体始终取当前登录用户
	if userID == "" {
		http.Error(w, "missing userid", http.StatusBadRequest)
		return
	}

	if err := s.store.QuitTeam(r.Context(), req.GameID, userID); mapStoreError(w, err, s.logger) {
		return
	}
	s.publishTeamAction(r.Context(), req.GameID, userID) // 步骤30：退出后广播最新锁列表

	writeSuccess(w, true)
}
