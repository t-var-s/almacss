// Prefer the locked project dependency. On managed machines the global
// Playwright CLI can already contain the exact same runner and browser builds.
const { execFileSync, spawnSync } = require('node:child_process')
const { dirname, join } = require('node:path')
const { existsSync } = require('node:fs')
const { devDependencies } = require('../package.json')

let modules = join(__dirname, '../node_modules')
if (!existsSync(join(modules, 'playwright/package.json'))) {
  const root = execFileSync('npm', ['root', '-g'], { encoding: 'utf8' }).trim()
  modules = join(root, '@playwright/cli/node_modules')
}
const manifest = join(modules, 'playwright/package.json')
if (!existsSync(manifest) || require(manifest).version !== devDependencies.playwright) {
  throw Error('Alma tests require Playwright ' + devDependencies.playwright + ' and its matching browser builds.')
}
const result = spawnSync(process.execPath, [join(dirname(manifest), 'cli.js'), 'test', ...process.argv.slice(2)], {
  stdio: 'inherit',
  env: { ...process.env, NODE_PATH: modules },
})
if (result.error) throw result.error
process.exitCode = result.status ?? 1
