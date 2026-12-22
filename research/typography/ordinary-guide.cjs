// See ordinary.md for the shared guide revision.
const { execFileSync } = require('node:child_process')
const { createHash } = require('node:crypto')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')

const REV = 'fb39752'
const GUIDE_BLOB = '39b1df8ec4afc09a0a73019c22fa5fc53c75989a'
const CSS_BLOB = '341e7f71d4a7204362ec0b2877b503d18a6265f0'
const root = join(__dirname, '../..')
const LINK = '<link rel="stylesheet" href="alma.css">'

const blob = bytes => createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex')
function check(bytes, expected, what) {
  const found = blob(bytes)
  if (found !== expected) throw new Error(`${what} is blob ${found}, not ${expected}. The historical studies need the exact file.`)
  return bytes.toString('utf8')
}

const css = check(readFileSync(join(__dirname, 'ordinary-base.css')), CSS_BLOB, 'research/typography/ordinary-base.css')
let source
try {
  source = execFileSync('git', ['show', `${REV}:styleguide.html`], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] })
} catch (error) {
  throw new Error(`Cannot read styleguide.html at ${REV} (blob ${GUIDE_BLOB}) from git. The historical studies need a checkout ` +
    `with that commit, not a shallow clone or an exported copy.\n${error.stderr || error.message}`)
}
const original = check(source, GUIDE_BLOB, `styleguide.html at ${REV}`)
if (original.split(LINK).length !== 2) throw new Error(`styleguide.html at ${REV} does not have exactly one ${LINK}`)
const html = original.replace(LINK, () => `<style data-historical>${css}</style>`)

async function openGuide(page) {
  await page.goto('about:blank')
  await page.setContent(html)
}

module.exports = { css, openGuide }
