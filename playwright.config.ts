import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  use: { baseURL: 'http://localhost:4173/neurolens/', trace: 'retain-on-failure', launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] } },
  webServer: { command: 'npm run build && npm run preview', url: 'http://localhost:4173/neurolens/', reuseExistingServer: true, timeout: 180_000 },
  projects: [
    { name: 'desktop', testIgnore: /perf\.spec/, use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'phone', testIgnore: /perf\.spec/, use: { ...devices['Pixel 7'] } },
    // The load-time budget is measured alone, after every other test has finished, so no worker competes for CPU.
    { name: 'perf', testMatch: /perf\.spec/, dependencies: ['desktop', 'phone'], use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
  ],
})
