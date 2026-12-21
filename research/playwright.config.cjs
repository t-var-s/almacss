// npm run research
module.exports = {
  ...require('../playwright.config.cjs'),
  testDir: __dirname,
  testMatch: '**/*.spec.cjs',
  reporter: 'line',
}
