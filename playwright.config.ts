import { defineConfig, devices } from '@playwright/test';

/**
 * 本地端到端（e2e）测试配置。
 *
 * 前置条件：
 *  1. 后端 Go 服务已在本机 8080 运行（在 server 目录执行 `go run ./cmd/editor-api`），且 MySQL 已导入联调数据。
 *  2. 前端 dev 服务由本配置自动拉起：使用 `.env.test`（NEXT_PUBLIC_API_URL 指向本机 Go）。
 *  3. 首次运行需安装浏览器：`pnpm e2e:install`（走镜像；官方 CDN 在部分网络下会被限速）。
 *
 * 端口固定为 3210，避免与日常 dev（3000）冲突。
 *
 * 常用命令：
 *  - `pnpm e2e:install` 安装 Chromium 浏览器（仅首次）
 *  - `pnpm e2e`         无头运行
 *  - `pnpm e2e:headed`  有头运行，便于观察
 *  - `pnpm e2e:report`  查看上轮的 HTML 报告
 */
const E2E_PORT = 3210; // e2e 专用前端端口，与 dev 隔离
const BASE_URL = `http://127.0.0.1:${E2E_PORT}`;

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000, // 单个用例上限；Next 首次编译较慢，留足余量
  expect: { timeout: 15_000 },
  fullyParallel: true,
  forbidOnly: !!process.env.CI, // CI 下禁止 test.only 误提交
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: BASE_URL,
    trace: 'on-first-retry', // 失败重试时保留追踪
    screenshot: 'only-on-failure', // 失败自动截图
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  // 自动拉起前端 dev 服务；本地已在跑时直接复用，避免重复启动。
  // 注意：不要用 !process.env.CI 判断——部分本地/沙箱环境会预设 CI=true。
  webServer: {
    command: 'pnpm dev:e2e',
    url: `${BASE_URL}/?game_id=1001`,
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
