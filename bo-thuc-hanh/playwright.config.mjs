import { defineConfig } from '@playwright/test';
import { docTestbed, fileTestbed } from './cong-cu/bo-chay.mjs';

const { baseUrl } = docTestbed(fileTestbed());
const webDemo = 'http://localhost:3000';

export default defineConfig({
  testDir: 'tests',
  testMatch: '*.spec.mjs',
  workers: 1,
  retries: 0,
  use: {
    channel: 'chrome',
    locale: 'vi-VN',
    timezoneId: 'Asia/Ho_Chi_Minh',
    // Trace, video và ảnh tự động có thể làm lộ dữ liệu đã nhập. Ảnh lỗi do tests/testbed.spec.mjs chụp.
    trace: 'off',
    video: 'off',
    screenshot: 'off',
  },
  reporter: [
    ['list'],
    ['html', { open: 'never' }],
    ['junit', { outputFile: 'test-results/junit.xml' }],
    ['./cong-cu/bao-cao.mjs'],
  ],
  webServer: new URL(baseUrl).origin === webDemo
    ? { command: 'node web-demo/server.mjs', url: webDemo, reuseExistingServer: true }
    : undefined,
});