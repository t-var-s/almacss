const { execFileSync } = require('node:child_process')
const { test: base, expect } = require('playwright/test')
const { mkdtempSync, realpathSync, writeFileSync, existsSync } = require('node:fs')
const { join, dirname, basename } = require('node:path')
const { tmpdir } = require('node:os')
const { pathToFileURL } = require('node:url')

const guide = pathToFileURL(join(__dirname, '../styleguide.html')).href

// Firefox 162 cannot open its default profile on some Macs. Keep the
// workaround inside the Firefox worker and remove it after the browser exits.
const test = base.extend({
  page: async ({ page }, use) => {
    await page.goto(guide)
    await use(page)
  },
  launchOptions: [async ({ browserName }, use) => {
    if (browserName !== 'firefox' || process.platform !== 'darwin') return use({})
    const parent = realpathSync(tmpdir())
    const profile = mkdtempSync(join(parent, 'agent-alma-firefox.'))
    const marker = join(profile, '.agent-task-temp')
    writeFileSync(marker, '')
    try {
      await use({ env: { ...process.env, CFFIXED_USER_HOME: profile } })
    } finally {
      if (realpathSync(profile) !== profile || dirname(profile) !== parent ||
          !/^agent-alma-firefox\.[a-zA-Z0-9]{6}$/.test(basename(profile)) || !existsSync(marker)) {
        throw new Error('Unrecognised Firefox profile left at ' + profile)
      }
      execFileSync('/usr/bin/trash', ['--stopOnError', profile])
    }
  }, { scope: 'worker' }],
})

module.exports = { test, expect, guide }
