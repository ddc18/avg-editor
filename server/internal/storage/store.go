package storage

import (
	"context"
	"errors"
)

var (
	// ErrGameNotFound 表示请求的作品不存在或当前上下文不可见。
	ErrGameNotFound = errors.New("game not found")
)

// GameInfo 对应编辑器首屏读取的作品基础信息。
type GameInfo struct {
	ID                  int64  // 作品外部 ID
	Resolution          string // 分辨率枚举
	GameName            string // 简体名称
	GameTraditionalName string // 繁体名称
	GameEnglishName     string // 英文名称
	GameLang            string // 默认语言
}

// TeamLogin 表示当前用户进入作品后的团队身份。
type TeamLogin struct {
	Authority int  // 团队权限，0 为所有者或非团队态
	Team      bool // 是否按团队成员流程进入
}

// Font 代表前端可加载的一条字体资源。
type Font struct {
	Name string // 字体文件名
	URL  string // 字体资源地址
}

// BootstrapStore 只包含当前首批接口所需的最小读能力。
type BootstrapStore interface {
	GetGameInfo(ctx context.Context, gameID string) (GameInfo, error)
	GetTeamLogin(ctx context.Context, gameID string, userID string) (TeamLogin, error)
	ListFonts(ctx context.Context) ([]Font, error)
}
