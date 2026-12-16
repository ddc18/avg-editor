package httpapi

import (
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"strings"
	"time"

	"avg-editor-html/server/internal/storage"
)

const (
	uploadTicketTTL = 2 * time.Hour // 本地直传票据保留两小时，覆盖大文件上传窗口。
)

// uploadTicket 缓存一次 upload2 握手返回的直传上下文。
type uploadTicket struct {
	ResourceID   string    // 本次上传对应的资源 ID
	GameID       string    // 资源所属作品 ID
	FileName     string    // 经过清洗的文件名
	ResourceType int       // 素材类型，普通上传来自 params.type
	Size         int64     // 客户端声明的文件大小
	Width        int       // 图片宽度
	Height       int       // 图片高度
	SpineID      string    // Spine 子文件场景透传的组 ID
	URL          string    // 上传成功后供前端读取的资源地址
	ExpiresAt    time.Time // 上传票据过期时间
}

// fileUploadParams 对齐前端 formData.params 中的最小字段集合。
type fileUploadParams struct {
	Size    int64  `json:"size"`    // 文件大小
	Width   int    `json:"width"`   // 图片宽度
	Height  int    `json:"height"`  // 图片高度
	Type    int    `json:"type"`    // 素材类型，普通素材上传由 LocalUpload 透传
	SpineID string `json:"spineId"` // Spine 子文件场景使用的组 ID
}

// fileUploadGrant 是 upload2 返回给前端的直传授权信息。
type fileUploadGrant struct {
	ID           string `json:"id"`           // 新生成的资源 ID
	PresignedURL string `json:"presignedUrl"` // 浏览器随后执行 PUT 的绝对地址
	URL          string `json:"url"`          // 上传成功后资源读取地址
}

// handleFileUpload2 生成本地直传票据，并返回前端后续 PUT 所需的地址。
func (s *Server) handleFileUpload2(w http.ResponseWriter, r *http.Request) {
	if err := r.ParseMultipartForm(32 << 10); err != nil { // 这里只解析文本字段，不接收真正的文件字节。
		http.Error(w, "invalid multipart form", http.StatusBadRequest)
		return
	}

	gameID := strings.TrimSpace(r.FormValue("gameId")) // 作品 ID
	fileName, err := sanitizeUploadName(r.FormValue("file"))
	if err != nil {
		http.Error(w, "invalid file", http.StatusBadRequest)
		return
	}
	if gameID == "" {
		http.Error(w, "missing gameId", http.StatusBadRequest)
		return
	}
	if _, err := s.store.GetGameInfo(r.Context(), gameID); mapStoreError(w, err, s.logger) {
		return
	}

	params, err := parseUploadParams(r.FormValue("params")) // 前端把尺寸、类型等元数据塞在 params 里。
	if err != nil {
		http.Error(w, "invalid params", http.StatusBadRequest)
		return
	}
	resourceType := params.Type // 普通素材上传仍沿用 params.type
	if strings.TrimSpace(r.FormValue("type")) == "2" {
		resourceType = 2 // Spine 子文件上传实际依赖 multipart 里的 type=2，而不是 params.type。
	}

	resourceID, err := newUploadID()
	if err != nil {
		s.logger.Printf("generate resource id failed: %v", err)
		http.Error(w, http.StatusText(http.StatusInternalServerError), http.StatusInternalServerError)
		return
	}
	ticketID, err := newUploadID()
	if err != nil {
		s.logger.Printf("generate upload ticket failed: %v", err)
		http.Error(w, http.StatusText(http.StatusInternalServerError), http.StatusInternalServerError)
		return
	}

	baseURL := currentServerBaseURL(r) // 生成绝对地址，直接复用当前服务域名。
	resourceURL := fmt.Sprintf("%s/file/content/%s/%s", baseURL, resourceID, url.PathEscape(fileName))
	presignedURL := fmt.Sprintf("%s/file/upload/%s", baseURL, ticketID)

	s.uploadMu.Lock()
	s.uploadTickets[ticketID] = uploadTicket{
		ResourceID:   resourceID,                        // 本次上传对应的资源 ID
		GameID:       gameID,                            // 资源归属的作品 ID
		FileName:     fileName,                          // 清洗后的文件名
		ResourceType: resourceType,                      // 兼容普通上传与 Spine 子文件上传两种来源
		Size:         params.Size,                       // 前端上报的文件大小
		Width:        params.Width,                      // 图片宽度
		Height:       params.Height,                     // 图片高度
		SpineID:      strings.TrimSpace(params.SpineID), // Spine 组 ID
		URL:          resourceURL,                       // 上传成功后可直接访问的地址
		ExpiresAt:    time.Now().Add(uploadTicketTTL),   // 票据过期时间
	}
	s.uploadMu.Unlock()

	writeSuccess(w, fileUploadGrant{
		ID:           resourceID,
		PresignedURL: presignedURL,
		URL:          resourceURL,
	})
}

// handleFileUpload 接收浏览器根据 upload2 返回地址执行的文件 PUT 请求。
func (s *Server) handleFileUpload(w http.ResponseWriter, r *http.Request) {
	ticketID := strings.TrimSpace(r.PathValue("ticket")) // 路由中的上传票据 ID
	if ticketID == "" {
		http.Error(w, "missing upload ticket", http.StatusBadRequest)
		return
	}

	s.uploadMu.Lock()
	ticket, ok := s.uploadTickets[ticketID]
	s.uploadMu.Unlock()
	if !ok {
		http.Error(w, "upload ticket not found", http.StatusBadRequest)
		return
	}
	if time.Now().After(ticket.ExpiresAt) {
		http.Error(w, "upload ticket expired", http.StatusGone)
		return
	}

	if err := os.MkdirAll(s.uploadDir, 0o755); err != nil { // 目录不存在时按需创建，避免启动阶段引入额外副作用。
		s.logger.Printf("create upload dir failed: %v", err)
		http.Error(w, http.StatusText(http.StatusInternalServerError), http.StatusInternalServerError)
		return
	}

	finalPath := filepath.Join(s.uploadDir, uploadStorageName(ticket.ResourceID, ticket.FileName)) // 最终资源文件路径
	tempPath := finalPath + ".tmp"                                                                 // 先写临时文件，成功后再原子替换。
	file, err := os.Create(tempPath)
	if err != nil {
		s.logger.Printf("create temp upload file failed: %v", err)
		http.Error(w, http.StatusText(http.StatusInternalServerError), http.StatusInternalServerError)
		return
	}

	writtenSize, copyErr := io.Copy(file, r.Body) // 直接透传浏览器上传的原始字节流。
	closeErr := file.Close()                      // 先关闭文件句柄，保证 rename 前内容已刷入磁盘。
	if copyErr != nil {
		_ = os.Remove(tempPath)
		s.logger.Printf("write upload body failed: %v", copyErr)
		http.Error(w, http.StatusText(http.StatusInternalServerError), http.StatusInternalServerError)
		return
	}
	if closeErr != nil {
		_ = os.Remove(tempPath)
		s.logger.Printf("close temp upload file failed: %v", closeErr)
		http.Error(w, http.StatusText(http.StatusInternalServerError), http.StatusInternalServerError)
		return
	}
	if ticket.Size > 0 && writtenSize != ticket.Size {
		_ = os.Remove(tempPath)
		http.Error(w, "uploaded size mismatch", http.StatusBadRequest)
		return
	}
	if err := os.Rename(tempPath, finalPath); err != nil {
		_ = os.Remove(tempPath)
		s.logger.Printf("persist uploaded file failed: %v", err)
		http.Error(w, http.StatusText(http.StatusInternalServerError), http.StatusInternalServerError)
		return
	}

	if err := s.store.SaveUploadedResource(r.Context(), storage.UploadedResource{
		GameID:       ticket.GameID,       // 资源归属的作品 ID
		ResourceID:   ticket.ResourceID,   // upload2 生成的资源 ID
		ResourceType: ticket.ResourceType, // 前端透传的素材类型
		CatalogName:  "default",           // 步骤 18 先落到默认目录，目录移动留给步骤 20
		Name:         ticket.FileName,     // 清洗后的文件名
		URL:          ticket.URL,          // 可直接读回的绝对地址
		Size:         writtenSize,         // 实际落盘后的文件大小
		UploadedAt:   time.Now().Unix(),   // 上传完成时间戳
		Width:        ticket.Width,        // 图片宽度
		Height:       ticket.Height,       // 图片高度
		SpineID:      ticket.SpineID,      // Spine 组 ID
	}); err != nil {
		s.logger.Printf("save uploaded resource failed: %v", err)
		http.Error(w, http.StatusText(http.StatusInternalServerError), http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusOK)
}

// handleFileContent 按资源 ID 和文件名读取本地落盘文件。
func (s *Server) handleFileContent(w http.ResponseWriter, r *http.Request) {
	resourceID := strings.TrimSpace(r.PathValue("resourceID")) // 路由中的资源 ID
	if resourceID == "" {
		http.Error(w, "missing resource id", http.StatusBadRequest)
		return
	}

	fileName, err := sanitizeUploadName(r.PathValue("name"))
	if err != nil {
		http.Error(w, "invalid file name", http.StatusBadRequest)
		return
	}

	http.ServeFile(w, r, filepath.Join(s.uploadDir, uploadStorageName(resourceID, fileName)))
}

// currentServerBaseURL 推断当前请求对应的服务基址。
func currentServerBaseURL(r *http.Request) string {
	scheme := "http" // 本地联调默认走明文 HTTP。
	if r.TLS != nil {
		scheme = "https"
	}
	if forwardedProto := strings.TrimSpace(r.Header.Get("X-Forwarded-Proto")); forwardedProto != "" {
		scheme = forwardedProto // 兼容反向代理后透传的协议头。
	}

	return scheme + "://" + r.Host
}

// parseUploadParams 解析 upload2 表单里的 params JSON。
func parseUploadParams(raw string) (fileUploadParams, error) {
	if strings.TrimSpace(raw) == "" {
		return fileUploadParams{}, nil
	}

	var params fileUploadParams // 解析后的素材元数据
	if err := json.Unmarshal([]byte(raw), &params); err != nil {
		return fileUploadParams{}, err
	}
	if params.Size < 0 || params.Width < 0 || params.Height < 0 {
		return fileUploadParams{}, fmt.Errorf("negative upload params")
	}

	return params, nil
}

// newUploadID 生成一段用于资源或票据的随机十六进制 ID。
func newUploadID() (string, error) {
	bytes := make([]byte, 8) // 16 位十六进制长度，足够当前本地联调使用。
	if _, err := rand.Read(bytes); err != nil {
		return "", err
	}

	return hex.EncodeToString(bytes), nil
}

// sanitizeUploadName 清洗并校验客户端透传的文件名。
func sanitizeUploadName(raw string) (string, error) {
	fileName := strings.TrimSpace(filepath.Base(raw)) // 只保留文件名本身，避免路径穿越。
	if fileName == "" || fileName == "." || fileName == string(filepath.Separator) {
		return "", fmt.Errorf("invalid file name")
	}

	return fileName, nil
}

// uploadStorageName 将资源 ID 和文件名拼成磁盘文件名。
func uploadStorageName(resourceID string, fileName string) string {
	return resourceID + "__" + fileName
}
