import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  testMatch: '*.e2e.ts',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // Half the cores is the default: one, on GitHub's machine.
  workers: process.env.CI ? '100%' : undefined,
  use: { baseURL: 'http://localhost:4447' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] }, grepInvert: /@phone/ },
    { name: 'safari', use: { ...devices['Desktop Safari'] }, grepInvert: /@phone/ },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] }, grepInvert: /@phone/ },
    { name: 'phone', use: { ...devices['Pixel 7'] }, grep: /@phone/ },
  ],
  webServer: {
    command: 'python3 -m http.server 4447',
    url: 'http://localhost:4447/e2e/page.html',
    stderr: 'ignore',
  },
});
