import { defineConfig, devices } from '@playwright/test';

const inCI = Boolean(process.env.CI);

export default defineConfig({
  testDir: './tests/smoke',
  timeout: inCI ? 90_000 : 30_000,
  expect: {
    timeout: 8_000,
  },
  fullyParallel: true,
  // SwiftShader shares the hosted runner's CPU with the game simulation.
  workers: inCI ? 1 : 2,
  retries: inCI ? 2 : 0,
  reporter: inCI ? 'github' : 'list',
  use: {
    baseURL: 'http://127.0.0.1:4174',
    trace: inCI ? 'on-first-retry' : 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 960, height: 640 },
        launchOptions: {
          args: ['--use-angle=swiftshader'],
        },
      },
    },
  ],
  webServer: {
    command: 'npm run build && npm run review',
    url: 'http://127.0.0.1:4174',
    reuseExistingServer: !inCI,
    timeout: 120_000,
  },
});
