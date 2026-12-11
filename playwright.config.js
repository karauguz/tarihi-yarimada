// Duman testi: oyunu gerçek bir Chromium'da açıp temel eylemleri dener (tests/duman.spec.js).
const { defineConfig } = require('@playwright/test');
// TEST_PORT: aynı makinede iki çalışma klasörü (ör. git worktree) aynı anda test koşarken biri başka port seçer; yoksa
// reuseExistingServer ötekinin sunucusuna bağlanıp yanlış klasörü sınayabilir. Varsayılan 8799.
const PORT = +process.env.TEST_PORT || 8799;
module.exports = defineConfig({
  testDir: 'tests',
  timeout: 300000,                 // oyun büyüdükçe CI makinesinde yükleme 2 dakikayı aşabiliyor (beforeAll da bu sınırı kullanır)
  expect: { timeout: 60000 },
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: {
    baseURL: `http://127.0.0.1:${PORT}/`,
    viewport: { width: 1280, height: 720 },
    launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] },
    trace: 'retain-on-failure',
  },
  webServer: {
    command: `node tools/test/sunucu.js . ${PORT}`,
    url: `http://127.0.0.1:${PORT}/index.html`,
    reuseExistingServer: !process.env.CI,
    timeout: 30000,
  },
});
