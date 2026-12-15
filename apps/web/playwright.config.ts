import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e',
  // Set PW_CHANNEL=chrome to use an installed Chrome instead of `npx playwright install`.
  use: { baseURL: 'http://localhost:4173', channel: process.env.PW_CHANNEL },
  webServer: { command: 'pnpm build && pnpm preview --port 4173', port: 4173, reuseExistingServer: true },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1366, height: 900 } } },
    { name: 'mobile', use: { viewport: { width: 375, height: 812 } } },
  ],
})
