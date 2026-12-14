package config

import (
	"fmt"
	"os"
	"strings"
	"time"
)

const (
	defaultAddr        = "127.0.0.1:8080" // 文档约定的本地默认监听地址
	defaultPingTimeout = 3 * time.Second  // 启动时数据库探活超时
)

// Config 汇总当前服务启动所需的最小配置。
type Config struct {
	Addr        string        // HTTP 监听地址
	MySQLDSN    string        // MySQL 连接串
	PingTimeout time.Duration // 启动探活超时
}

// Load 从环境变量读取服务配置。
func Load() (Config, error) {
	addr := strings.TrimSpace(os.Getenv("AVG_ADDR")) // 服务监听地址
	if addr == "" {
		addr = defaultAddr
	}

	dsn := strings.TrimSpace(os.Getenv("AVG_MYSQL_DSN")) // MySQL 连接串
	if dsn == "" {
		return Config{}, fmt.Errorf("AVG_MYSQL_DSN is required")
	}

	return Config{
		Addr:        addr,
		MySQLDSN:    dsn,
		PingTimeout: defaultPingTimeout,
	}, nil
}
