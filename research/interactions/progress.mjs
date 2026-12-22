// Progress and loader probe against alma.css as it was at e1a5e0f. See progress.md.
// Usage, from the project root: node research/interactions/progress.mjs [--json] [--shots /absolute/new/dir/outside/repo]
// Needs the locked Playwright and its browser builds and the commit e1a5e0f in the local history. No server, no downloads.
import { createHash } from 'node:crypto'
import { createRequire } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { existsSync, mkdirSync, mkdtempSync, realpathSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { execFileSync } from 'node:child_process'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '../..')
const require = createRequire(join(root, 'package.json'))
const pw = require('playwright')
const url = pathToFileURL(join(here, 'progress.html')).href

// The fixture links the working copy's alma.css, so opening it directly shows today's Alma.
// The script replaces that link with the stylesheet as it was at e1a5e0f, checked by digest,
// so a later change to alma.css, such as progress joining the reset, cannot become the baseline.
const PINNED = { commit: 'e1a5e0f', sha256: '9d4d18df10450ff63f34ef651995a76961b8732c5545a50c1ec767ff9aaa47b6' }
let pinnedCss
try {
  pinnedCss = execFileSync('git', ['-C', root, 'show', `${PINNED.commit}:alma.css`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
} catch {
  throw Error(`alma.css at ${PINNED.commit} is not in this repository's history. Fetch that commit, then run again.`)
}
const digest = createHash('sha256').update(pinnedCss, 'utf8').digest('hex')
if (digest !== PINNED.sha256) throw Error(`alma.css at ${PINNED.commit} has digest ${digest}, expected ${PINNED.sha256}`)

const args = process.argv.slice(2)
const json = args.includes('--json')
const shotsAt = args.indexOf('--shots')
let shots = null
if (shotsAt >= 0) shots = freshShotsDir(args[shotsAt + 1])

// Screenshots go only to a new directory whose parent resolves outside the repository.
function freshShotsDir (target) {
  if (!target || !isAbsolute(target)) throw Error('--shots needs an absolute path')
  if (!existsSync(dirname(resolve(target)))) throw Error('--shots needs an existing parent directory: ' + dirname(resolve(target)))
  const parent = realpathSync(dirname(resolve(target)))
  const rel = relative(realpathSync(root), parent)
  const inside = rel === '' || (!isAbsolute(rel) && rel !== '..' && !rel.startsWith('..' + sep))
  if (inside) throw Error('--shots must be outside the repository: ' + parent)
  const dir = join(parent, basename(resolve(target)))
  if (existsSync(dir)) throw Error('--shots must name a directory that does not exist yet: ' + dir)
  mkdirSync(dir)
  return dir
}
function shotPath (file) {
  const path = join(shots, file)
  if (existsSync(path)) throw Error('Refusing to overwrite ' + path)
  return path
}

// The candidates exactly as they would be written, each in Alma's layers.
const candidates = {
  native: '',
  fix: '@layer alma.reset { :where(progress) { max-inline-size: 100% } }',
  // Not a candidate: of the rules tried, the only one that stopped the native motion. It leaves the native appearance.
  flat: '@media (prefers-reduced-motion: reduce) { :where(progress:indeterminate) { appearance: none } }',
  // A single accent for both schemes, the light value of --alma-focus.
  fixed: '@layer alma.reset { :where(progress) { max-inline-size: 100% } } @layer alma.components { :where(progress) { accent-color: #3453ce } }',
  accent: '@layer alma.reset { :where(progress) { max-inline-size: 100% } } @layer alma.components { :where(progress) { accent-color: var(--_accent, var(--alma-focus)) } }',
}
const bars = ['p30', 'p0', 'pind', 'p70', 'pgrid', 'pwarn', 'pnest', 'pinline']
const engines = ['chromium', 'firefox', 'webkit']
const out = []
const log = (...a) => { if (!json) console.log(...a) }

// Decode a PNG in the page and describe its middle row as runs of similar colour.
async function runs (page, buf) {
  return page.evaluate(async b64 => {
    const img = new Image()
    img.src = 'data:image/png;base64,' + b64
    await img.decode()
    const c = document.createElement('canvas')
    c.width = img.width; c.height = img.height
    const g = c.getContext('2d')
    g.drawImage(img, 0, 0)
    const y = Math.floor(img.height / 2)
    const d = g.getImageData(0, y, img.width, 1).data
    const list = []
    for (let x = 0; x < img.width; x++) {
      const p = [d[x * 4], d[x * 4 + 1], d[x * 4 + 2]]
      const last = list[list.length - 1]
      if (last && Math.max(...p.map((v, i) => Math.abs(v - last.rgb[i]))) <= 24) last.n++
      else list.push({ rgb: p, n: 1 })
    }
    // Painted thickness: rows in one column that differ from the surround above the bar.
    const col = g.getImageData(Math.floor(img.width / 4), 0, 1, img.height).data
    const top = [col[0], col[1], col[2]]
    let thick = 0
    for (let i = 0; i < img.height; i++) if (Math.abs(col[i * 4] - top[0]) + Math.abs(col[i * 4 + 1] - top[1]) + Math.abs(col[i * 4 + 2] - top[2]) > 12) thick++
    return { w: img.width, h: img.height, thick, runs: list.filter(r => r.n > 2) }
  }, buf.toString('base64'))
}

// Pixels in a clip that differ from its corner, to compare how much of the spinner is drawn.
async function ink (page, buf) {
  return page.evaluate(async b64 => {
    const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode()
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height
    const g = c.getContext('2d'); g.drawImage(img, 0, 0)
    const d = g.getImageData(0, 0, img.width, img.height).data
    let n = 0
    for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - d[0]) + Math.abs(d[i + 1] - d[1]) + Math.abs(d[i + 2] - d[2]) > 60) n++
    return n
  }, buf.toString('base64'))
}

async function diff (page, a, b) {
  return page.evaluate(async ([a, b]) => {
    const px = async s => {
      const img = new Image(); img.src = 'data:image/png;base64,' + s; await img.decode()
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height
      const g = c.getContext('2d'); g.drawImage(img, 0, 0)
      return g.getImageData(0, 0, img.width, img.height).data
    }
    const [x, y] = await Promise.all([px(a), px(b)])
    let n = 0
    for (let i = 0; i < Math.min(x.length, y.length); i += 4) if (Math.abs(x[i] - y[i]) + Math.abs(x[i + 1] - y[i + 1]) + Math.abs(x[i + 2] - y[i + 2]) > 30) n++
    return n
  }, [a.toString('base64'), b.toString('base64')])
}

const lum = ([r, g, b]) => {
  const f = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)
}
const ratio = (a, b) => { const [h, l] = [lum(a), lum(b)].sort((x, y) => y - x); return +((h + 0.05) / (l + 0.05)).toFixed(2) }
const hex = rgb => '#' + rgb.map(v => v.toString(16).padStart(2, '0')).join('')

async function open (browser, { width, root: rootSize = '100%', scheme = 'light', motion = 'no-preference', forced = 'none', variant = 'native' }) {
  const ctx = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: scheme, reducedMotion: motion, forcedColors: forced, deviceScaleFactor: 1 })
  const page = await ctx.newPage()
  await page.goto(url)
  // Swap the live link for the pinned bytes in the same place, before the fixture's own style.
  const swapped = await page.evaluate(css => {
    const link = document.querySelector('link[rel="stylesheet"][href$="alma.css"]')
    if (!link) return false
    const style = document.createElement('style')
    style.dataset.alma = 'pinned'
    style.textContent = css
    link.replaceWith(style)
    return [...document.styleSheets].every(s => !s.href) && style.sheet.cssRules.length > 0
  }, pinnedCss)
  if (!swapped) throw Error('Could not replace the fixture\'s alma.css link with the pinned stylesheet')
  if (candidates[variant]) await page.addStyleTag({ content: candidates[variant] })
  await page.evaluate(r => { document.documentElement.style.fontSize = r }, rootSize)
  await page.evaluate(() => document.fonts.ready)
  return { ctx, page }
}

// A viewport clip around an element, without waiting for it to stop moving.
async function clipOf (page, id, pad = 0) {
  return page.evaluate(([id, pad]) => {
    const el = document.getElementById(id)
    el.scrollIntoView({ block: 'center' })
    const b = el.getBoundingClientRect()
    const x = Math.max(0, b.x - pad)
    const y = Math.max(0, b.y - pad)
    return { x, y, width: Math.min(innerWidth, b.right + pad) - x, height: Math.min(innerHeight, b.bottom + pad) - y }
  }, [id, pad])
}

// Geometry, overflow and paint of every bar.
async function measure (page, label) {
  const geo = await page.evaluate(ids => {
    const rows = {}
    for (const id of ids) {
      const el = document.getElementById(id)
      const r = el.getBoundingClientRect()
      const box = el.parentElement.getBoundingClientRect()
      const cs = getComputedStyle(el.parentElement)
      const inner = box.right - parseFloat(cs.paddingRight) - (box.left + parseFloat(cs.paddingLeft))
      const s = getComputedStyle(el)
      rows[id] = {
        w: +r.width.toFixed(1), h: +r.height.toFixed(1), em: +(r.width / parseFloat(s.fontSize)).toFixed(2),
        room: +inner.toFixed(1), over: +Math.max(0, r.right - (box.right - parseFloat(cs.paddingRight)), (box.left + parseFloat(cs.paddingLeft)) - r.left).toFixed(1),
        appearance: s.appearance, accent: s.accentColor,
      }
    }
    return { rows, scroll: document.documentElement.scrollWidth - innerWidth }
  }, bars)
  const paint = {}
  for (const id of Object.keys(painted)) {
    const r = await runs(page, await page.screenshot({ clip: await clipOf(page, id, 6) }))
    paint[id] = r
  }
  return { label, ...geo, paint }
}

// How to read each painted bar. Runs are physical, left to right, so the value of a
// right-to-left bar is the last part. The indeterminate bar has no stable value.
const painted = {
  p30: 'value-left',
  p70: 'value-right',
  pwarn: 'value-left',
  p0: 'track',
  pind: 'moving',
}

// Summarise a run list: the surround (page or card), then the bar's parts from left to right.
function parts (r) {
  const inner = r.runs.slice(1, -1)
  const outer = r.runs[0]?.rgb
  return { outer: outer && hex(outer), parts: inner.map(x => `${hex(x.rgb)}×${x.n}`).join(' '), list: inner, outerRgb: outer }
}

// Contrast only where the parts are known: value against track and track against its surround.
function describe (id, r) {
  const p = parts(r)
  const kind = painted[id]
  const fmt = `${id}[${p.parts}]`
  if (kind === 'moving') return `${fmt} one moving frame, no ratio`
  if (kind === 'track') return p.list.length ? `${fmt} track/surround ${ratio(p.list[0].rgb, p.outerRgb)}` : fmt
  if (p.list.length < 2) return `${fmt} parts not separated`
  const [value, track] = kind === 'value-left' ? [p.list[0], p.list.at(-1)] : [p.list.at(-1), p.list[0]]
  return `${fmt} value/track ${ratio(value.rgb, track.rgb)}, track/surround ${ratio(track.rgb, p.outerRgb)}`
}

async function animation (page, id) {
  const clip = await clipOf(page, id)
  const a = await page.screenshot({ clip })
  await page.waitForTimeout(220)
  const b = await page.screenshot({ clip })
  await page.waitForTimeout(370)
  const c = await page.screenshot({ clip })
  return (await diff(page, a, b)) + (await diff(page, b, c))
}

// Firefox 162 cannot open its default profile on some Macs. Same workaround as tests/fixture.cjs:
// a fresh CFFIXED_USER_HOME for Firefox only, validated and moved to Trash afterwards.
function firefoxHome () {
  if (process.platform !== 'darwin') return null
  const parent = realpathSync(tmpdir())
  const dir = mkdtempSync(join(parent, 'agent-alma-progress.'))
  writeFileSync(join(dir, '.agent-task-temp'), '')
  return dir
}
function dropHome (dir) {
  if (!dir) return
  if (realpathSync(dir) !== dir || dirname(dir) !== realpathSync(tmpdir()) ||
      !/^agent-alma-progress\.[a-zA-Z0-9]{6}$/.test(basename(dir)) || !existsSync(join(dir, '.agent-task-temp'))) {
    throw Error('Unrecognised Firefox home left at ' + dir)
  }
  execFileSync('/usr/bin/trash', ['--stopOnError', dir])
}

for (const name of engines) {
  const home = name === 'firefox' ? firefoxHome() : null
  const rec = { engine: name, version: null, layouts: [], motion: {}, forced: {}, a11y: {}, keys: [], widgets: {}, specificity: null }
  let browser
  try {
    browser = await pw[name].launch(home ? { env: { ...process.env, CFFIXED_USER_HOME: home } } : {})
    rec.version = browser.version()
    log(`\n## ${name} ${rec.version}, alma.css ${PINNED.commit} sha256 ${digest.slice(0, 12)}…`)

    // 1. Layouts: three variants, narrow doubled root and wide, both schemes.
    for (const variant of ['native', 'fix', 'accent', 'fixed']) {
      for (const [lw, lr] of [[320, '200%'], [1280, '100%']]) {
        for (const scheme of ['light', 'dark']) {
          const { ctx, page } = await open(browser, { width: lw, root: lr, scheme, variant })
          const m = await measure(page, `${variant} ${lw}px root ${lr} ${scheme}`)
          rec.layouts.push({ variant, width: lw, root: lr, scheme, ...m })
          // Does the engine give other native widgets a dark look? Compare with the bar's track.
          if (variant === 'native' && lw === 1280) rec.widgets[scheme] = await page.evaluate(() => {
            const s = document.createElement('select'); s.innerHTML = '<option>x'; document.body.append(s)
            const v = getComputedStyle(s).backgroundColor; s.remove(); return v
          })
          if (shots) await page.screenshot({ path: shotPath(`${name}-${variant}-${lw}-${scheme}.png`), fullPage: true })
          await ctx.close()
        }
      }
    }

    // 2. Motion: does the native indeterminate bar or the spinner change between frames?
    for (const motion of ['no-preference', 'reduce']) {
      for (const variant of ['native', 'accent', 'flat']) {
        const { ctx, page } = await open(browser, { width: 1280, motion, variant })
        const flat = (await runs(page, await page.screenshot({ clip: await clipOf(page, 'pind') }))).runs.map(r => `${hex(r.rgb)}×${r.n}`).join(' ')
        rec.motion[`${variant} ${motion}`] = { pind: await animation(page, 'pind'), p0: await animation(page, 'p0'), spin: await animation(page, 'spin'), look: flat }
        await ctx.close()
      }
    }

    // 3. Forced colours, emulated. WebKit accepts the option but does not paint it.
    for (const scheme of ['light', 'dark']) {
      for (const variant of ['native', 'accent']) {
        const { ctx, page } = await open(browser, { width: 1280, scheme, forced: 'active', variant })
        const m = await measure(page, `forced ${scheme} ${variant}`)
        const matches = await page.evaluate(() => matchMedia('(forced-colors: active)').matches)
        const spin = await ink(page, await page.screenshot({ clip: await clipOf(page, 'spin', 2) }))
        rec.forced[`${scheme} ${variant}`] = { matches, paint: m.paint, spin }
        if (shots) await page.screenshot({ path: shotPath(`${name}-forced-${scheme}-${variant}.png`), fullPage: true })
        await ctx.close()
      }
    }

    // 4. Names, roles and values, keyboard order and selector specificity.
    {
      const { ctx, page } = await open(browser, { width: 1280, variant: 'accent' })
      await page.emulateMedia({ reducedMotion: 'reduce' })
      rec.spinInk = await ink(page, await page.screenshot({ clip: await clipOf(page, 'spin', 2) }))
      for (const id of ['p30', 'pind', 'p70', 'pinline']) rec.a11y[id] = await page.locator('#' + id).ariaSnapshot()
      rec.a11y.spin = await page.locator('#case-spin').ariaSnapshot()
      rec.a11y.status = await page.locator('#pind-status').ariaSnapshot()
      if (name === 'chromium') {
        const cdp = await ctx.newCDPSession(page)
        const { nodes } = await cdp.send('Accessibility.getFullAXTree')
        rec.a11y.cdp = nodes.filter(n => n.role?.value === 'progressbar').map(n => ({
          name: n.name?.value, value: n.value?.value, description: n.description?.value,
          props: Object.fromEntries((n.properties || []).filter(p => /value|busy/i.test(p.name)).map(p => [p.name, p.value.value])),
        }))
      }
      await page.locator('body').click({ position: { x: 1, y: 1 } })
      for (let i = 0; i < 4; i++) {
        // WebKit on macOS reaches buttons and links with Option+Tab only.
        await page.keyboard.press(name === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab')
        rec.keys.push(await page.evaluate(() => document.activeElement.id || document.activeElement.tagName))
      }
      rec.specificity = await page.evaluate(() => {
        const sheet = [...document.styleSheets].at(-1)
        const sel = []
        const walk = rules => { for (const r of rules) { if (r.selectorText) sel.push(r.selectorText); if (r.cssRules) walk(r.cssRules) } }
        walk(sheet.cssRules)
        return sel
      })
      await ctx.close()
    }
  } finally {
    // Close the browser and remove Firefox's temporary home even when a step fails.
    try { await browser?.close() } finally { dropHome(home) }
  }
  out.push(rec)

  // Report.
  const L = (v, w, s) => rec.layouts.find(l => l.variant === v && l.width === w && l.scheme === s)
  for (const v of ['native', 'fix', 'accent']) {
    const wide = L(v, 1280, 'light')
    const wo = Object.entries(wide.rows).filter(([, r]) => r.over > 0.5).map(([id, r]) => `${id} +${r.over}px`)
    log(`${v.padEnd(6)} 1280px/100%: bars past their box: ${wo.join(', ') || 'none'}; widths ${Object.entries(wide.rows).map(([id, r]) => id + ' ' + r.w).join(', ')}`)
    const n = L(v, 320, 'light')
    const over = Object.entries(n.rows).filter(([, r]) => r.over > 0.5).map(([id, r]) => `${id} +${r.over}px`)
    log(`${v.padEnd(6)} 320px/200%: page scroll ${n.scroll}px, bars past their box: ${over.join(', ') || 'none'}`)
  }
  const w = L('native', 1280, 'light').rows
  log(`native size at 16px: ${w.p30.w}×${w.p30.h}px (${w.p30.em}em), appearance ${w.p30.appearance}`)
  log(`native size at 32px root, 320px: ${L('native', 320, 'light').rows.p30.w}×${L('native', 320, 'light').rows.p30.h}px`)
  for (const v of ['native', 'accent', 'fixed']) {
    for (const s of ['light', 'dark']) {
      const lay = L(v, 1280, s)
      const desc = Object.keys(painted).map(id => describe(id, lay.paint[id]))
      log(`${v} ${s}: page ${parts(lay.paint.p30).outer}, painted thickness ${lay.paint.p30.thick}px of ${lay.rows.p30.h}px; ${desc.join('; ')}`)
    }
  }
  for (const [k, m] of Object.entries(rec.motion)) log(`motion ${k}: changed pixels indeterminate ${m.pind}, 0% bar ${m.p0}, spinner ${m.spin}; one indeterminate frame ${m.look}`)
  for (const [k, f] of Object.entries(rec.forced)) {
    log(`forced ${k}: matches ${f.matches}; page ${parts(f.paint.p30).outer}; parts left to right ` + ['p30', 'p70', 'pind'].map(id => `${id}[${parts(f.paint[id]).parts}]`).join(' ') + `; spinner ink ${f.spin}px against ${rec.spinInk}px without forced colours`)
  }
  for (const [k, a] of Object.entries(rec.a11y)) log(`a11y ${k}: ${typeof a === 'string' ? a.replace(/\n/g, ' | ') : JSON.stringify(a)}`)
  log(`tab order: ${rec.keys.join(' → ')}`)
  log(`native select background: light ${rec.widgets.light}, dark ${rec.widgets.dark}`)
  log(`candidate selectors: ${rec.specificity.join(' , ')}`)
}

if (json) console.log(JSON.stringify(out, null, 1))
