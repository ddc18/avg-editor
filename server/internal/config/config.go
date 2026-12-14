package config

import (
	"bufio"
	"fmt"
	"os"
	"path/filepath"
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

// Load 优先从本地 .env 文件读取配置，再回退到进程环境变量。
func Load() (Config, error) {
	// 先尝试加载本地文件，便于把敏感配置保留在未提交文件中。
	if err := loadLocalEnvFiles(); err != nil {
		return Config{}, err
	}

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

// loadLocalEnvFiles 按优先级读取当前目录下的本地环境文件。
func loadLocalEnvFiles() error {
	for _, name := range []string{".env.local", ".env"} {
		path := filepath.Clean(name) // 只允许读取当前工作目录下的约定文件
		if err := loadEnvFile(path); err != nil {
			return err
		}
	}

	return nil
}

// loadEnvFile 读取简单的 KEY=VALUE 文件，并且不覆盖已存在的环境变量。
func loadEnvFile(path string) error {
	file, err := os.Open(path)
	if err != nil {
		if os.IsNotExist(err) {
			return nil
		}
		return fmt.Errorf("open env file %s failed: %w", path, err)
	}
	defer file.Close()

	scanner := bufio.NewScanner(file) // 逐行读取，避免为简单配置引入额外依赖
	for scanner.Scan() {
		line := strings.TrimSpace(scanner.Text()) // 去掉首尾空白，兼容手工编辑
		if line == "" || strings.HasPrefix(line, "#") {
			continue
		}

		key, value, ok := strings.Cut(line, "=")
		if !ok {
			return fmt.Errorf("invalid env line in %s: %q", path, line)
		}

		key = strings.TrimSpace(key)                          // 环境变量名
		value = strings.TrimSpace(strings.Trim(value, `"'`)) // 兼容带引号的值
		if key == "" {
			return fmt.Errorf("empty env key in %s", path)
		}
		if _, exists := os.LookupEnv(key); exists {
			continue
		}
		if err := os.Setenv(key, value); err != nil {
			return fmt.Errorf("set env %s from %s failed: %w", key, path, err)
		}
	}

	if err := scanner.Err(); err != nil {
		return fmt.Errorf("scan env file %s failed: %w", path, err)
	}

	return nil
}
