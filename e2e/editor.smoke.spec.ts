import { test, expect, type Response } from '@playwright/test';

// 验收目标作品与名称，与本地联调种子数据保持一致，可通过环境变量覆盖
const GAME_ID = process.env.E2E_GAME_ID ?? '1001';
const GAME_NAME = process.env.E2E_GAME_NAME ?? '本地演示作品 A';

test.beforeEach(async ({ context }) => {
  // 预置登录标识，避免编辑器请求头携带空 userid
  await context.addCookies([
    { name: 'u_id', value: '10086', url: 'http://127.0.0.1:3210' },
    { name: 'TOKEN', value: 'e2e-token', url: 'http://127.0.0.1:3210' },
  ]);
});

test.describe('编辑器首屏冒烟验收', () => {
  test('首屏能取到作品信息并渲染顶部导航', async ({ page }) => {
    // 捕捉后端返回的作品信息，确认请求真实打到 Go 服务
    const infoResponse = page.waitForResponse(
      (resp) => resp.url().includes('/game/getInfo') && resp.status() === 200,
    );

    await page.goto(`/?game_id=${GAME_ID}`);

    const resp: Response = await infoResponse;
    expect((await resp.json()).success).toBe(true); // 统一响应外壳 success=true

    // 顶部标题展示后端返回的作品名（只有 info.init 后才会渲染）
    await expect(page.locator('h1', { hasText: GAME_NAME })).toBeVisible();
    // 顶部“共享项目”按钮可见，证明编辑器主体已挂载
    await expect(page.getByRole('button', { name: '共享项目' })).toBeVisible();
  });

  test('首屏读取链路（UI / 函数 / 剧情列表）从浏览器可达', async ({ page }) => {
    const listPaths = ['/ui/queryList', '/code/queryList', '/story/queryList'];

    // 先注册监听，再进入页面，避免漏掉请求
    const listResponses = listPaths.map((path) =>
      page.waitForResponse((resp) => resp.url().includes(path) && resp.status() === 200),
    );

    await page.goto(`/?game_id=${GAME_ID}`);

    for (const pending of listResponses) {
      const resp: Response = await pending;
      expect((await resp.json()).success).toBe(true); // 列表接口业务成功
    }
  });
});
