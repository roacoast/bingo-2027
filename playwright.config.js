import { defineConfig, devices } from '@playwright/test';
export default defineConfig({
  testDir: 'e2e',
  timeout: 20_000,
  use: { baseURL: 'http://localhost:4173/' },
  webServer: [
    { command: 'node scripts/serve.js 4173', port: 4173, reuseExistingServer: true },
    { command: 'BASE=/bingo-2027/ ZADANIA=e2e/fixtures/zadania-test.txt node scripts/serve.js 4174', port: 4174, reuseExistingServer: true },
  ],
  projects: [
    { name: 'iphone', use: { ...devices['iPhone 13'] }, testIgnore: /offline/ },
    { name: 'chromium-offline', use: { ...devices['Pixel 7'] }, testMatch: /offline/ },
  ],
});
