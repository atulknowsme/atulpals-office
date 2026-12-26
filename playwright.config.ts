import { defineConfig, devices } from '@playwright/test';

// Tests run against the built site inside the real Worker. Run `npm run build` first.
export default defineConfig({
  testDir: 'tests/e2e',
  // Machines without a graphics card draw the room at about one picture a second
  timeout: process.env.CI ? 240_000 : 60_000,
  expect: { timeout: process.env.CI ? 25_000 : 10_000 },
  fullyParallel: true,
  // One at a time on GitHub: two pages drawing in software starve each other
  workers: process.env.CI ? 1 : 3,
  retries: process.env.CI ? 1 : 0,
  // On GitHub, failures are also named on the run's page
  reporter: process.env.CI ? [['list'], ['github']] : [['list']],
  use: { baseURL: 'http://127.0.0.1:8787', trace: 'retain-on-failure' },
  projects: [
    // --use-angle picks real or software graphics; without it headless Chrome may have no WebGL
    { name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 810 }, launchOptions: { args: process.env.CI ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--use-angle=d3d11'] } } }
  ],
  webServer: { command: 'npx wrangler dev --port 8787 --ip 127.0.0.1', url: 'http://127.0.0.1:8787', reuseExistingServer: !process.env.CI, timeout: 60_000 }
});
