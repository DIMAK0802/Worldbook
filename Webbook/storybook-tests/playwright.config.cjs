const { defineConfig } = require('@playwright/test');
const path = require('node:path');

const staticBuild = process.env.WORLDBOOK_STORYBOOK_STATIC === '1';
module.exports = defineConfig({
  testDir: __dirname,
  testMatch: 'storybook.spec.cjs',
  timeout: 240000,
  // The cold Vite preview, TypeScript docgen and image-heavy stories share the
  // desktop's memory with WebView2 and the other browser engines.
  expect: { timeout: 45000 },
  workers: staticBuild ? 1 : 2,
  outputDir: path.resolve(__dirname, '../../test-results', staticBuild ? 'storybook-static' : 'storybook'),
  reporter: 'list',
  use: { baseURL: 'http://127.0.0.1:6006', viewport: { width: 1280, height: 850 }, navigationTimeout: 60000, reducedMotion: 'reduce', headless: true, trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  projects: (process.env.WORLDBOOK_CROSS_BROWSER === '1' ? ['chromium', 'firefox', 'webkit'] : ['chromium']).map(browserName => ({ name: browserName, use: { browserName } })),
  webServer: {
    command: staticBuild ? 'node storybook-tests/static-server.cjs' : 'npm run storybook -- --ci',
    cwd: path.resolve(__dirname, '..'),
    url: 'http://127.0.0.1:6006/index.json',
    reuseExistingServer: false,
    timeout: 120000,
    stdout: 'ignore',
    stderr: 'pipe',
  },
});
