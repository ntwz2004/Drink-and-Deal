import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  timeout: 30_000,
  expect: {
    timeout: 7_000,
  },
  fullyParallel: true,
  workers: 4,
  retries: 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'http://localhost:8080',
    channel: 'chrome',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'desktop-1280',
      testMatch: /tabletop-ux\.spec\.ts/,
      use: {
        viewport: { width: 1280, height: 800 },
      },
    },
    {
      name: 'ipad-portrait',
      testMatch: /tabletop-ux\.spec\.ts/,
      use: {
        viewport: { width: 768, height: 1024 },
        hasTouch: true,
      },
    },
    {
      name: 'ipad-landscape',
      testMatch: /tabletop-ux\.spec\.ts/,
      use: {
        viewport: { width: 1024, height: 768 },
        hasTouch: true,
      },
    },
    {
      name: 'ipad-air-portrait',
      testMatch: /tabletop-ux\.spec\.ts/,
      use: {
        viewport: { width: 820, height: 1180 },
        hasTouch: true,
      },
    },
    {
      name: 'ipad-air-landscape',
      testMatch: /tabletop-ux\.spec\.ts/,
      use: {
        viewport: { width: 1180, height: 820 },
        hasTouch: true,
      },
    },
    {
      name: 'ipad-pro-11-portrait',
      testMatch: /tabletop-ux\.spec\.ts/,
      use: {
        viewport: { width: 834, height: 1194 },
        hasTouch: true,
      },
    },
    {
      name: 'ipad-pro-11-landscape',
      testMatch: /tabletop-ux\.spec\.ts/,
      use: {
        viewport: { width: 1194, height: 834 },
        hasTouch: true,
      },
    },
    {
      name: 'ipad-pro-13-portrait',
      testMatch: /tabletop-ux\.spec\.ts/,
      use: {
        viewport: { width: 1024, height: 1366 },
        hasTouch: true,
      },
    },
    {
      name: 'ipad-pro-13-landscape',
      testMatch: /tabletop-ux\.spec\.ts/,
      use: {
        viewport: { width: 1366, height: 1024 },
        hasTouch: true,
      },
    },
    {
      name: 'ipad-orientation-switch',
      testMatch: /ipad-orientation\.spec\.ts/,
      use: {
        viewport: { width: 820, height: 1180 },
        hasTouch: true,
      },
    },
    {
      name: 'mobile-390',
      testMatch: /tabletop-ux\.spec\.ts/,
      use: {
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      },
    },
    {
      name: 'mobile-375',
      testMatch: /tabletop-ux\.spec\.ts/,
      use: {
        viewport: { width: 375, height: 667 },
        isMobile: true,
        hasTouch: true,
      },
    },
  ],
  webServer: {
    command: 'node ./node_modules/vite/bin/vite.js',
    url: 'http://localhost:8080',
    reuseExistingServer: true,
    timeout: 20_000,
  },
});
