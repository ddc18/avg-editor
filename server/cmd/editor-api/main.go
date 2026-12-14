package main

import (
	"context"
	"database/sql"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	_ "github.com/go-sql-driver/mysql"

	"avg-editor-html/server/internal/config"
	"avg-editor-html/server/internal/httpapi"
	mysqlstore "avg-editor-html/server/internal/storage/mysql"
)

func main() {
	logger := log.New(os.Stdout, "[editor-api] ", log.LstdFlags|log.Lshortfile) // 统一日志入口

	cfg, err := config.Load()
	if err != nil {
		logger.Fatalf("load config failed: %v", err)
	}

	db, err := sql.Open("mysql", cfg.MySQLDSN)
	if err != nil {
		logger.Fatalf("open mysql failed: %v", err)
	}
	defer db.Close()

	pingCtx, pingCancel := context.WithTimeout(context.Background(), cfg.PingTimeout) // 启动时尽早暴露数据库不可用
	defer pingCancel()
	if err := db.PingContext(pingCtx); err != nil {
		logger.Fatalf("ping mysql failed: %v", err)
	}

	apiServer := httpapi.New(mysqlstore.NewStore(db), logger) // 当前阶段只挂最小首屏接口
	httpServer := &http.Server{
		Addr:              cfg.Addr,
		Handler:           apiServer.Handler(),
		ReadHeaderTimeout: 5 * time.Second, // 限制首部读取时间
	}

	shutdownDone := make(chan struct{}) // 用于等待优雅停机完成
	go func() {
		defer close(shutdownDone)

		sigCh := make(chan os.Signal, 1) // 监听退出信号
		signal.Notify(sigCh, syscall.SIGINT, syscall.SIGTERM)
		defer signal.Stop(sigCh)

		<-sigCh

		shutdownCtx, shutdownCancel := context.WithTimeout(context.Background(), 5*time.Second) // 给 in-flight 请求一个收尾窗口
		defer shutdownCancel()
		if err := httpServer.Shutdown(shutdownCtx); err != nil {
			logger.Printf("shutdown http server failed: %v", err)
		}
	}()

	logger.Printf("listen on %s", cfg.Addr)
	if err := httpServer.ListenAndServe(); err != nil && err != http.ErrServerClosed {
		logger.Fatalf("serve http failed: %v", err)
	}

	<-shutdownDone
}
