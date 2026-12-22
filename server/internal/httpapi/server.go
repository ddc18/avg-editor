package httpapi

import (
	"encoding/json"
	"errors"
	"log"
	"net/http"
	"os"
	"path/filepath"
	"sync"

	"avg-editor-html/server/internal/realtime"
	"avg-editor-html/server/internal/storage"
)

const (
	messageNotOwner          = 1006             // 前端已消费的“非作品所有者”业务码
	messageCommodityInBundle = 2001             // 商品已被礼包引用的业务码
	messageVersionLimit      = 2005             // 手工备份数量达上限的业务码
	messageVersionNotFound   = 2006             // 待恢复版本不存在的业务码
	messageSnapshotInvalid   = 2007             // 版本快照残缺、无法恢复的业务码
	defaultUploadDir         = ".local/uploads" // 本地联调时保存直传文件的默认目录
)

// Server 聚合首批接口所需的最小依赖。
type Server struct {
	store         storage.BootstrapStore  // 数据读取入口
	logger        *log.Logger             // 诊断日志
	uploadDir     string                  // 本地直传文件保存目录
	uploadTickets map[string]uploadTicket // 一次性上传票据缓存
	uploadMu      sync.Mutex              // 保护上传票据并发读写
	hub           *realtime.Hub           // 实时消息连接注册表与广播入口
}

// Envelope 对齐前端 axios 拦截器约定的统一响应外壳。
type Envelope struct {
	Success bool `json:"success"`           // 业务成功标记
	Data    any  `json:"data,omitempty"`    // 业务负载
	Message int  `json:"message,omitempty"` // 业务错误码
}

// New 创建一个最小 API Server。
func New(store storage.BootstrapStore, logger *log.Logger) *Server {
	return &Server{
		store:         store,
		logger:        logger,
		uploadDir:     resolveDefaultUploadDir(),
		uploadTickets: make(map[string]uploadTicket),
		hub:           realtime.NewHub(),
	}
}

// resolveDefaultUploadDir 将默认上传目录固定到 server 模块根目录下。
func resolveDefaultUploadDir() string {
	workingDir, err := os.Getwd()
	if err != nil {
		return filepath.Clean(defaultUploadDir) // 获取工作目录失败时回退到相对路径。
	}

	rootDir := workingDir // 从当前目录开始向上寻找 server 模块根目录
	for {
		if _, err := os.Stat(filepath.Join(rootDir, "go.mod")); err == nil {
			return filepath.Join(rootDir, defaultUploadDir)
		}

		parentDir := filepath.Dir(rootDir) // 继续向上查找包含 go.mod 的目录
		if parentDir == rootDir {
			return filepath.Join(workingDir, defaultUploadDir)
		}
		rootDir = parentDir
	}
}

// Handler 返回注册完成的 HTTP 路由。
func (s *Server) Handler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /game/getInfo", s.handleGameGetInfo)
	mux.HandleFunc("POST /game/publish", s.handleGamePublish)
	mux.HandleFunc("GET /game/queryStatus", s.handleGameQueryStatus)
	mux.HandleFunc("POST /player/resetAll", s.handlePlayerResetAll)
	mux.HandleFunc("POST /team/login", s.handleTeamLogin)
	mux.HandleFunc("GET /font/queryList", s.handleFontQueryList)
	mux.HandleFunc("GET /team/action", s.handleTeamAction)
	mux.HandleFunc("POST /team/unlock", s.handleTeamUnlock)
	mux.HandleFunc("GET /team/info", s.handleTeamInfo)
	mux.HandleFunc("GET /team/search", s.handleTeamSearch)
	mux.HandleFunc("POST /team/add", s.handleTeamAdd)
	mux.HandleFunc("POST /team/edit", s.handleTeamEdit)
	mux.HandleFunc("POST /team/quit", s.handleTeamQuit)
	mux.HandleFunc("GET /ui/queryList", s.handleUIQueryList)
	mux.HandleFunc("GET /code/queryList", s.handleCodeQueryList)
	mux.HandleFunc("GET /story/queryList", s.handleStoryQueryList)
	mux.HandleFunc("GET /ui/query", s.handleUIQuery)
	mux.HandleFunc("GET /code/query", s.handleCodeQuery)
	mux.HandleFunc("GET /story/query", s.handleStoryQuery)
	mux.HandleFunc("GET /ui/batchQuery", s.handleUIBatchQuery)
	mux.HandleFunc("POST /ui/create", s.handleUICreate)
	mux.HandleFunc("POST /ui/copy", s.handleUICopy)
	mux.HandleFunc("POST /ui/editList", s.handleUIEditList)
	mux.HandleFunc("POST /ui/edit", s.handleUIEdit)
	mux.HandleFunc("POST /ui/recover", s.handleUIRecover)
	mux.HandleFunc("POST /ui/setMallEntrance", s.handleUISetMallEntrance)
	mux.HandleFunc("DELETE /ui/del", s.handleUIDelete)
	mux.HandleFunc("POST /game/selectEnterType", s.handleGameSelectEnterType)
	mux.HandleFunc("GET /setting/query", s.handleSettingQuery)
	mux.HandleFunc("POST /setting/edit", s.handleSettingEdit)
	mux.HandleFunc("GET /favor/queryList", s.handleFavorQueryList)
	mux.HandleFunc("POST /favor/add", s.handleFavorAdd)
	mux.HandleFunc("DELETE /favor/del", s.handleFavorDelete)
	mux.HandleFunc("GET /cheat/query", s.handleCheatQuery)
	mux.HandleFunc("POST /cheat/edit", s.handleCheatEdit)
	mux.HandleFunc("GET /i18n/query", s.handleI18nQuery)
	mux.HandleFunc("POST /i18n/edit", s.handleI18nEdit)
	mux.HandleFunc("GET /resource/query", s.handleResourceQuery)
	mux.HandleFunc("GET /resource/getImageInfo", s.handleResourceGetImageInfo)
	mux.HandleFunc("GET /var/queryList", s.handleVariableQueryList)
	mux.HandleFunc("POST /var/createCatalog", s.handleVariableCreateCatalog)
	mux.HandleFunc("POST /var/renameCatalog", s.handleVariableRenameCatalog)
	mux.HandleFunc("DELETE /var/delCatalog", s.handleVariableDeleteCatalog)
	mux.HandleFunc("POST /var/createVar", s.handleVariableCreate)
	mux.HandleFunc("POST /var/editVar", s.handleVariableEdit)
	mux.HandleFunc("POST /var/moveVar", s.handleVariableMove)
	mux.HandleFunc("DELETE /var/delVar", s.handleVariableDelete)
	mux.HandleFunc("GET /array/queryList", s.handleArrayQueryList)
	mux.HandleFunc("POST /array/createArray", s.handleArrayCreate)
	mux.HandleFunc("POST /array/modifyArray", s.handleArrayModify)
	mux.HandleFunc("DELETE /array/delArray", s.handleArrayDelete)
	mux.HandleFunc("POST /array/createItem", s.handleArrayItemCreate)
	mux.HandleFunc("POST /array/editVar", s.handleArrayItemEdit)
	mux.HandleFunc("DELETE /array/delVar", s.handleArrayItemDelete)
	mux.HandleFunc("POST /resource/createCatalog", s.handleResourceCreateCatalog)
	mux.HandleFunc("POST /resource/renameCatalog", s.handleResourceRenameCatalog)
	mux.HandleFunc("POST /resource/delCatalog", s.handleResourceDeleteCatalog)
	mux.HandleFunc("POST /resource/move", s.handleResourceMove)
	mux.HandleFunc("POST /resource/delFile", s.handleResourceDeleteFile)
	mux.HandleFunc("POST /resource/batchRemove", s.handleResourceBatchRemove)
	mux.HandleFunc("POST /resource/renameFile", s.handleResourceRenameFile)
	mux.HandleFunc("POST /spine/create", s.handleSpineCreate)
	mux.HandleFunc("POST /spine/edit", s.handleSpineEdit)
	mux.HandleFunc("GET /spine/query", s.handleSpineQuery)
	mux.HandleFunc("POST /file/upload2", s.handleFileUpload2)
	mux.HandleFunc("PUT /file/upload/{ticket}", s.handleFileUpload)
	mux.HandleFunc("GET /file/content/{resourceID}/{name}", s.handleFileContent)
	mux.HandleFunc("GET /commodity/queryList", s.handleCommodityQueryList)
	mux.HandleFunc("POST /commodity/create", s.handleCommodityCreate)
	mux.HandleFunc("POST /commodity/edit", s.handleCommodityEdit)
	mux.HandleFunc("DELETE /commodity/del", s.handleCommodityDelete)
	mux.HandleFunc("POST /code/create", s.handleCodeCreate)
	mux.HandleFunc("POST /code/editList", s.handleCodeEditList)
	mux.HandleFunc("POST /code/edit", s.handleCodeEdit)
	mux.HandleFunc("DELETE /code/del", s.handleCodeDelete)
	mux.HandleFunc("POST /story/create", s.handleStoryCreate)
	mux.HandleFunc("POST /story/editList", s.handleStoryEditList)
	mux.HandleFunc("POST /story/edit", s.handleStoryEdit)
	mux.HandleFunc("GET /story/words", s.handleStoryWords)
	mux.HandleFunc("DELETE /story/del", s.handleStoryDelete)
	mux.HandleFunc("GET /story/batchQuery", s.handleStoryBatchQuery)
	mux.HandleFunc("GET /edit/findAll", s.handleEditFindAll)
	mux.HandleFunc("POST /edit/replaceAll", s.handleEditReplaceAll)
	mux.HandleFunc("GET /version/queryList", s.handleVersionQueryList)
	mux.HandleFunc("POST /version/backup", s.handleVersionBackup)
	mux.HandleFunc("POST /version/rename", s.handleVersionRename)
	mux.HandleFunc("DELETE /version/delete", s.handleVersionDelete)
	mux.HandleFunc("POST /version/recover", s.handleVersionRecover)
	mux.HandleFunc("POST /template/create", s.handleTemplateCreate)

	s.mountWebSocket(mux) // 步骤30：挂载 /ws 的 SockJS 实时通道

	return s.withCORS(mux)
}

// withCORS 为本地联调补充跨域响应头和预检处理。
func (s *Server) withCORS(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		origin := r.Header.Get("Origin") // 浏览器跨域联调时带来的来源
		if origin != "" {
			w.Header().Set("Access-Control-Allow-Origin", origin)
			w.Header().Set("Vary", "Origin")
		} else {
			w.Header().Set("Access-Control-Allow-Origin", "*")
		}
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type, userid, token")

		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent) // 预检请求不进入业务路由
			return
		}

		next.ServeHTTP(w, r)
	})
}

// writeSuccess 输出成功外壳。
func writeSuccess(w http.ResponseWriter, data any) {
	writeJSON(w, http.StatusOK, Envelope{
		Success: true, // 前端成功分支依赖此字段
		Data:    data,
	})
}

// writeBusinessError 输出前端可识别的业务错误。
func writeBusinessError(w http.ResponseWriter, message int) {
	writeJSON(w, http.StatusOK, Envelope{
		Success: false, // 保持与现有拦截器约定一致
		Message: message,
	})
}

// writeJSON 统一写出 JSON 响应。
func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)

	if err := json.NewEncoder(w).Encode(payload); err != nil {
		http.Error(w, http.StatusText(http.StatusInternalServerError), http.StatusInternalServerError)
	}
}

// mapStoreError 将仓储层错误折叠为当前阶段可识别的业务响应。
func mapStoreError(w http.ResponseWriter, err error, logger *log.Logger) bool {
	if err == nil {
		return false
	}
	if errors.Is(err, storage.ErrGameNotFound) {
		writeBusinessError(w, messageNotOwner)
		return true
	}
	if errors.Is(err, storage.ErrCommodityReferenced) {
		writeBusinessError(w, messageCommodityInBundle)
		return true
	}
	if errors.Is(err, storage.ErrVersionLimitReached) {
		writeBusinessError(w, messageVersionLimit)
		return true
	}
	if errors.Is(err, storage.ErrVersionNotFound) {
		writeBusinessError(w, messageVersionNotFound)
		return true
	}
	if errors.Is(err, storage.ErrSnapshotInvalid) {
		writeBusinessError(w, messageSnapshotInvalid)
		return true
	}

	logger.Printf("internal server error: %v", err)
	http.Error(w, http.StatusText(http.StatusInternalServerError), http.StatusInternalServerError)
	return true
}
