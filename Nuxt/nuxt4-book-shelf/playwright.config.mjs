import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.browser.spec.mjs',
  workers: 1,
  timeout: 60000,
  expect: { timeout: 12000 },
  use: {
    baseURL: process.env.TEST_ORIGIN || 'http://localhost:3000',
    launchOptions: { executablePath: process.env.TEST_BROWSER || undefined }
  }
})
