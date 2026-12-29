import { defineConfig } from '@playwright/test';

const PORT = 5199;

export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.spec.ts',
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    viewport: { width: 1200, height: 900 },
    deviceScaleFactor: 1,
  },
  webServer: {
    // --bypass-lock: o `npm run dev` pode estar aberto na 5173 sem travar o teste
    command: `npx vite --host 127.0.0.1 --port ${PORT} --strictPort --bypass-lock`,
    url: `http://127.0.0.1:${PORT}/tests/harness/engine.html`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
