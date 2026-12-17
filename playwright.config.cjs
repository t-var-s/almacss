const { defineConfig } = require('playwright/test')

module.exports = defineConfig({
  globalSetup: process.env.ALMA_COMPARE === '1' ? './tests/comparison-setup.cjs' : undefined,
  testDir: './tests',
  reporter: 'list',
  workers: 3,
  projects: ['chromium', 'firefox', 'webkit'].map(browserName => ({
    name: browserName,
    use: { browserName },
  })),
})
