package config

import (
	"os"
	"path/filepath"
	"testing"
)

// TestLoadReadsLocalEnvFile 验证 Config 会优先读取当前目录下的 .env.local。
func TestLoadReadsLocalEnvFile(t *testing.T) {
	tempDir := t.TempDir() // 独立临时目录，避免污染真实工作区

	oldWD, err := os.Getwd()
	if err != nil {
		t.Fatalf("get working directory failed: %v", err)
	}
	t.Cleanup(func() {
		if chdirErr := os.Chdir(oldWD); chdirErr != nil {
			t.Fatalf("restore working directory failed: %v", chdirErr)
		}
	})

	if err := os.Chdir(tempDir); err != nil {
		t.Fatalf("change working directory failed: %v", err)
	}

	unsetEnv(t, "AVG_ADDR")
	unsetEnv(t, "AVG_MYSQL_DSN")

	envFile := filepath.Join(tempDir, ".env.local") // 本地配置文件路径
	content := "AVG_ADDR=127.0.0.1:18080\nAVG_MYSQL_DSN=root:secret@tcp(127.0.0.1:3306)/avg_editor?parseTime=true\n"
	if err := os.WriteFile(envFile, []byte(content), 0o600); err != nil {
		t.Fatalf("write env file failed: %v", err)
	}

	cfg, err := Load()
	if err != nil {
		t.Fatalf("load config failed: %v", err)
	}

	if cfg.Addr != "127.0.0.1:18080" {
		t.Fatalf("unexpected addr: got %q want %q", cfg.Addr, "127.0.0.1:18080")
	}
	if cfg.MySQLDSN != "root:secret@tcp(127.0.0.1:3306)/avg_editor?parseTime=true" {
		t.Fatalf("unexpected dsn: got %q", cfg.MySQLDSN)
	}
}

// TestLoadKeepsExplicitEnvironment 验证显式环境变量优先级高于本地文件。
func TestLoadKeepsExplicitEnvironment(t *testing.T) {
	tempDir := t.TempDir() // 独立临时目录，避免污染真实工作区

	oldWD, err := os.Getwd()
	if err != nil {
		t.Fatalf("get working directory failed: %v", err)
	}
	t.Cleanup(func() {
		if chdirErr := os.Chdir(oldWD); chdirErr != nil {
			t.Fatalf("restore working directory failed: %v", chdirErr)
		}
	})

	if err := os.Chdir(tempDir); err != nil {
		t.Fatalf("change working directory failed: %v", err)
	}

	unsetEnv(t, "AVG_ADDR")
	unsetEnv(t, "AVG_MYSQL_DSN")

	if err := os.WriteFile(".env.local", []byte("AVG_MYSQL_DSN=file-dsn\n"), 0o600); err != nil {
		t.Fatalf("write env file failed: %v", err)
	}
	if err := os.Setenv("AVG_MYSQL_DSN", "env-dsn"); err != nil {
		t.Fatalf("set env failed: %v", err)
	}
	t.Cleanup(func() {
		unsetEnv(t, "AVG_MYSQL_DSN")
	})

	cfg, err := Load()
	if err != nil {
		t.Fatalf("load config failed: %v", err)
	}

	if cfg.MySQLDSN != "env-dsn" {
		t.Fatalf("unexpected dsn: got %q want %q", cfg.MySQLDSN, "env-dsn")
	}
}

// unsetEnv 清理单个环境变量，避免测试间串扰。
func unsetEnv(t *testing.T, key string) {
	t.Helper()

	if err := os.Unsetenv(key); err != nil {
		t.Fatalf("unset env %s failed: %v", key, err)
	}
}
