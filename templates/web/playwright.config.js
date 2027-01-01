import { defineConfig } from '@playwright/test';

// Each working copy gets its own port, so builders can test side by side.
let hash = 0;
for (const c of process.cwd().toLowerCase()) hash = (hash * 31 + c.charCodeAt(0)) >>> 0;
const port = Number(process.env.PORT) || 20000 + (hash % 20000);
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: 'tests',
  forbidOnly: true,
  use: { baseURL, screenshot: 'only-on-failure', trace: 'retain-on-failure' },
  webServer: {
    command: `npx vite --host 127.0.0.1 --port ${port} --strictPort`,
    url: baseURL,
    reuseExistingServer: false,
    env: { APP_LOG: 'off' },
  },
});
