// See popover.md for the pinned files, variants and keyboard paths.
import { createHash } from 'node:crypto'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { basename, dirname, join, resolve } from 'node:path'
import { existsSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { execFileSync } from 'node:child_process'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '../..')
const pw = createRequire(join(root, 'package.json'))('playwright')
const json = process.argv.includes('--json')
const log = (...a) => { if (!json) console.log(...a) }

const PIN = { commit: '57bc387', 'alma.css': 'fd753bf05b19caf7b31bc1aed2e313922f9e17139a5afa3d3200634a7dff95ce', 'styleguide.html': '1ffed6eddca8681858eb8b6ca3b071a7e014455877b78203e8b4b09863d67ca5' }
function pinned (file) {
  let text
  try { text = execFileSync('git', ['-C', root, 'show', `${PIN.commit}:${file}`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }) } catch {
    throw Error(`${file} at ${PIN.commit} is not in this repository's history. Fetch that commit, then run again.`)
  }
  const digest = createHash('sha256').update(text, 'utf8').digest('hex')
  if (digest !== PIN[file]) throw Error(`${file} at ${PIN.commit} has digest ${digest}, expected ${PIN[file]}`)
  return text
}
const css = pinned('alma.css')
const guide = pinned('styleguide.html')
const fixture = readFileSync(join(here, 'popover.html'), 'utf8')

const BOUND = '.pier-help { max-block-size: 100% }'
const ANCHOR = '@supports (position-area: block-end) { .pier-help:popover-open { inset: auto; margin: 0.25rem 0; position-area: block-end span-inline-end; position-try-fallbacks: flip-block, flip-inline, flip-block flip-inline } }'
const ANCHOR_BOUND = '@supports (position-area: block-end) { .pier-help:popover-open { inset: auto; margin: 0.25rem 0; position-area: block-end span-inline-end; position-try-fallbacks: flip-block; position-try-order: most-block-size } }'
const added = { bounded: BOUND, anchored: ANCHOR, 'anchored-bounded': BOUND + ' ' + ANCHOR_BOUND }

function variant (html, v) {
  for (const part of v.split('+')) {
    if (part === 'plain') html = html.replaceAll('class="card card-content pier-help"', 'class="pier-help"')
    if (part === 'autofocus') html = html.replaceAll('class="delete" type="button"', 'class="delete" type="button" autofocus')
    if (part === 'unsupported') html = html.replaceAll(' popover>', ' data-popover>').replaceAll(' popover aria-', ' data-popover aria-').replaceAll(' popovertarget', ' data-popovertarget')
    if (added[part]) html = html.replace('</head>', `<style data-candidate>${added[part]}</style>\n</head>`)
  }
  return html
}

function guideWith (v) {
  const block = fixture.match(/<div id="case-en">[\s\S]*?\n {4}<\/div>/)[0]
  const remind = '<p><label><input type="checkbox" id="remind"> Remind me before departure</label></p>'
  const before = '<p><a href="#probe-popover" id="before">Popover probe</a></p>'
  const example = `<h3 id="probe-popover">Popover probe</h3>\n<div class="example"><div class="preview">${before}${block}${remind}</div></div>\n`
  const author = fixture.match(/<style data-author>[\s\S]*?<\/style>/)[0]
  const at = guide.indexOf('<h3 id="button-states">')
  if (at < 0) throw Error('Insertion point not found in the pinned guide')
  let html = guide.slice(0, at) + example + guide.slice(at)
  html = html.replace('</head>', author + '\n</head>')
  return variant(html, v)
}

const ORIGIN = 'http://alma.test'
async function open (browser, { page: which = 'portable', v = 'card', width = 1280, height = 800, root: rootSize, scheme = 'light', js = false, touch = false, forced = 'none' }) {
  const ctx = await browser.newContext({ viewport: { width, height }, colorScheme: scheme, forcedColors: forced, javaScriptEnabled: js, hasTouch: touch, deviceScaleFactor: 1 })
  await ctx.route(ORIGIN + '/**', route => {
    const path = new URL(route.request().url()).pathname
    if (path === '/alma.css') return route.fulfill({ contentType: 'text/css', body: css })
    if (path === '/styleguide.html') return route.fulfill({ contentType: 'text/html', body: guideWith(v) })
    if (path === '/research/interactions/popover.html') return route.fulfill({ contentType: 'text/html', body: variant(fixture, v) })
    return route.fulfill({ status: 404, body: '' })
  })
  const page = await ctx.newPage()
  await page.goto(ORIGIN + (which === 'guide' ? '/styleguide.html' : '/research/interactions/popover.html'))
  if (rootSize) await page.evaluate(r => { document.documentElement.style.fontSize = r }, rootSize)
  const sheets = await page.evaluate(() => [...document.styleSheets].map(s => s.href).filter(Boolean))
  if (sheets.length !== 1 || !sheets[0].endsWith('/alma.css')) throw Error('Unexpected stylesheets ' + sheets)
  return { ctx, page }
}

const state = page => page.evaluate(() => ({
  open: [...document.querySelectorAll('[popover]')].filter(p => p.matches(':popover-open')).map(p => p.id).join(',') || '-',
  focus: document.activeElement === document.body ? 'body' : document.activeElement?.id || document.activeElement?.tagName.toLowerCase(),
  y: Math.round(scrollY),
  remind: document.getElementById('remind')?.checked,
}))
const fmt = s => `${s.hit ? `[hit ${s.hit}] ` : ''}open ${s.open}, focus ${s.focus}${s.remind ? ', checkbox ticked' : ''}`

const outside = (page, id) => page.evaluate(id => {
  const p = document.getElementById('pier-' + id).getBoundingClientRect()
  const c = document.getElementById('remind').getBoundingClientRect()
  const box = { x: c.x + c.width / 2, y: c.y + c.height / 2 }
  const empty = { x: 4, y: p.top > 8 ? 4 : innerHeight - 4 }
  const name = ({ x, y }) => { if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return 'not in view'; const e = document.elementFromPoint(x, y); return e?.closest('[popover]') ? 'panel' : e?.id || e?.tagName.toLowerCase() }
  return { box, empty, boxHit: name(box), emptyHit: name(empty) }
}, id)

const seen = page => page.evaluate(() => {
  const el = document.activeElement
  const open = [...document.querySelectorAll('[popover]')].filter(p => p.matches(':popover-open')).map(p => p.id).join(',') || '-'
  if (!el || el === document.body) return { open, focus: 'body', visible: false, why: 'body' }
  const r = el.getBoundingClientRect()
  let inside = r.top >= -0.5 && r.left >= -0.5 && r.bottom <= innerHeight + 0.5 && r.right <= innerWidth + 0.5
  const panel = el.parentElement?.closest('[popover]')
  if (panel) { const q = panel.getBoundingClientRect(); inside &&= r.top >= q.top - 0.5 && r.bottom <= q.bottom + 0.5 }
  const x = Math.min(Math.max(r.left + r.width / 2, 0), innerWidth - 1), y = Math.min(Math.max(r.top + r.height / 2, 0), innerHeight - 1)
  const hit = document.elementFromPoint(x, y)
  const onTop = !!hit && (hit === el || el.contains(hit))
  const fv = el.matches(':focus-visible')
  const why = [!inside && 'outside the window or panel', !onTop && `covered by ${hit?.closest('[popover]')?.id || hit?.id || hit?.tagName.toLowerCase()}`, !fv && 'not :focus-visible'].filter(Boolean).join(', ')
  return { open, focus: el.id || el.tagName.toLowerCase(), visible: inside && onTop && fv, why }
})
const vis = s => `${s.focus}${s.focus === 'body' ? '' : s.visible ? ' visible' : ` HIDDEN (${s.why})`}, open ${s.open}`

async function keyboard (browser, name, opts, id) {
  const tab = name === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab'
  const key = async (page, k) => { await page.keyboard.press(k); await page.waitForTimeout(120); return seen(page) }
  const start = async () => {
    const o = await open(browser, opts)
    o.load = await seen(o.page)
    await o.page.locator('#open-' + id).scrollIntoViewIfNeeded()
    await o.page.locator({ en: '#before', de: '#open-en', ar: '#open-de' }[id]).focus()
    o.trigger = await key(o.page, tab)
    if (o.trigger.focus !== 'open-' + id) throw Error(`Tab reached ${o.trigger.focus}, not the trigger`)
    o.opened = await key(o.page, 'Enter')
    return o
  }
  const res = {}
  {
    const { ctx, page, load, trigger, opened } = await start()
    const y0 = await page.evaluate(() => scrollY)
    Object.assign(res, { load, trigger, opened, forward: [] })
    for (let i = 0; i < 4; i++) {
      const s = await key(page, tab)
      res.forward.push(s)
      if (!s.focus.endsWith('-' + id) || s.focus === 'open-' + id) break
    }
    res.scrolled = Math.round(await page.evaluate(() => scrollY) - y0)
    res.forwardEscape = await key(page, 'Escape')
    await ctx.close()
  }
  {
    const { ctx, page, opened } = await start()
    res.back = opened.focus === 'open-' + id ? [await key(page, tab)] : [opened]
    for (let i = 0; i < 3; i++) {
      const s = await key(page, 'Shift+' + tab)
      res.back.push(s)
      if (!s.focus.endsWith('-' + id) || s.focus === 'open-' + id) break
    }
    res.backEscape = await key(page, 'Escape')
    await ctx.close()
  }
  {
    const { ctx, page } = await start()
    res.escape = await key(page, 'Escape')
    await ctx.close()
  }
  {
    const { ctx, page, opened } = await start()
    res.toClose = []
    let s = opened
    for (let i = 0; i < 3 && s.focus !== 'close-' + id; i++) { s = await key(page, tab); res.toClose.push(s) }
    res.close = s.focus === 'close-' + id ? await key(page, 'Space') : null
    await ctx.close()
  }
  return res
}
function logKeyboard (label, k) {
  log(`  ${label}`)
  log(`    at load ${k.load.focus}; Tab to ${vis(k.trigger)}; Enter ${vis(k.opened)}`)
  log(`    Tab onward: ${k.forward.map(vis).join(' → ')} (page moved ${k.scrolled}px); then Escape ${vis(k.forwardEscape)}`)
  log(`    inside, then Shift+Tab: ${k.back.map(vis).join(' → ')}; then Escape ${vis(k.backEscape)}`)
  log(`    Escape after opening: ${vis(k.escape)}`)
  log(`    to the close button: ${k.toClose.length ? k.toClose.map(vis).join(' → ') : 'already there'}; Space ${k.close ? vis(k.close) : 'not tried, the close button was not reached'}`)
}

const reached = p => p.then(() => true, e => { if (e?.name === 'TimeoutError') return false; throw e })

async function flows (browser, name, opts, id = 'en') {
  const res = { keyboard: await keyboard(browser, name, opts, id) }
  const fresh = async (extra = {}) => {
    const o = await open(browser, { ...opts, ...extra })
    await o.page.locator('#open-' + id).scrollIntoViewIfNeeded()
    return o
  }

  for (const touch of [false, true]) {
    const k = touch ? 'tap' : 'click'
    const press = (page, sel) => reached(touch ? page.locator(sel).tap({ timeout: 2000 }) : page.locator(sel).click({ timeout: 2000 }))
    const at = (page, { x, y }) => touch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y)
    {
      const { ctx, page } = await fresh({ touch })
      if (!await press(page, '#open-' + id)) throw Error('The trigger could not be pressed')
      res[k] = await state(page)
      res[k + 'Close'] = await press(page, '#close-' + id) ? await state(page) : { open: 'unchanged, the close button could not be reached', focus: '-' }
      if ((await state(page)).open !== '-') { await page.keyboard.press('Escape'); res[k + 'CloseEscape'] = await state(page) }
      await ctx.close()
    }
    for (const where of ['box', 'empty']) {
      const { ctx, page } = await fresh({ touch })
      if (!await press(page, '#open-' + id)) throw Error('The trigger could not be pressed')
      const o = await outside(page, id)
      const hit = o[where + 'Hit']
      if (hit === 'not in view') res[k + where] = { open: 'not tried', focus: '-', hit }
      else { await at(page, o[where]); res[k + where] = { ...await state(page), hit } }
      await ctx.close()
    }
  }
  {
    const { ctx, page } = await fresh()
    await page.locator('#open-' + id).click()
    const y0 = (await state(page)).y
    await page.mouse.move(4, 4); await page.mouse.wheel(0, 200); await page.waitForTimeout(150)
    const s = await state(page)
    res.wheel = { ...s, moved: s.y - y0 }
    await ctx.close()
  }
  return res
}

const rgbOf = (page, list) => page.evaluate(list => {
  const c = document.createElement('canvas'); c.width = c.height = 1
  const g = c.getContext('2d', { willReadFrequently: true })
  return list.map(col => { g.clearRect(0, 0, 1, 1); g.fillStyle = '#000'; g.fillStyle = col; g.fillRect(0, 0, 1, 1); return [...g.getImageData(0, 0, 1, 1).data].slice(0, 3) })
}, list)
const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b) }
const ratio = (a, b) => { const [h, l] = [lum(a), lum(b)].sort((x, y) => y - x); return +((h + 0.05) / (l + 0.05)).toFixed(2) }

async function layout (page, id, name) {
  await page.locator('#open-' + id).click()
  const g = await page.evaluate(id => {
    const p = document.getElementById('pier-' + id), t = document.getElementById('open-' + id), x = document.getElementById('close-' + id)
    const r = p.getBoundingClientRect(), tr = t.getBoundingClientRect(), xr = x.getBoundingClientRect()
    const s = getComputedStyle(p), vw = document.documentElement.clientWidth, vh = innerHeight
    const r1 = v => Math.round(v * 10) / 10
    return {
      box: [r1(r.left), r1(r.top), r1(r.width), r1(r.height)], trigger: [r1(tr.left), r1(tr.top), r1(tr.width), r1(tr.height)], view: [vw, vh],
      inView: r.left >= -0.5 && r.top >= -0.5 && r.right <= vw + 0.5 && r.bottom <= vh + 0.5,
      belowTrigger: r1(r.top - tr.bottom), aboveTrigger: r1(tr.top - r.bottom), startGap: r1(document.dir === 'rtl' || getComputedStyle(t).direction === 'rtl' ? tr.right - r.right : r.left - tr.left),
      closeInView: xr.top >= Math.max(0, r.top) - 0.5 && xr.bottom <= Math.min(vh, r.bottom) + 0.5 && xr.left >= -0.5 && xr.right <= vw + 0.5,
      scroll: [p.scrollWidth - p.clientWidth, p.scrollHeight - p.clientHeight], overflow: s.overflowY, pageScrollX: document.documentElement.scrollWidth - vw,
      border: s.borderTopWidth + ' ' + s.borderTopStyle, outline: s.outlineStyle === 'none' ? 'none' : s.outlineWidth + ' ' + s.outlineStyle, padding: s.paddingTop, radius: s.borderTopLeftRadius,
      bg: s.backgroundColor, fg: s.color, edge: s.borderTopColor, page: getComputedStyle(document.body).backgroundColor,
    }
  }, id)
  const [bg, fg, page_] = await rgbOf(page, [g.bg, g.fg, g.page])
  g.colours = { text: ratio(fg, bg), panelPage: ratio(bg, page_), bg: '#' + bg.map(v => v.toString(16).padStart(2, '0')).join(''), page: '#' + page_.map(v => v.toString(16).padStart(2, '0')).join('') }

  if (g.scroll[1] > 0) {
    const r = await page.locator('#pier-' + id).boundingBox()
    await page.mouse.move(r.x + r.width / 2, r.y + Math.min(r.height, 600) / 2)
    await page.mouse.wheel(0, 4000); await page.waitForTimeout(200)
    g.wheelReach = await page.evaluate(id => { const p = document.getElementById('pier-' + id); const v = Math.ceil(p.scrollTop) >= p.scrollHeight - p.clientHeight - 1; p.scrollTop = 0; return v }, id)

    const at = () => page.evaluate(id => Math.round(document.getElementById('pier-' + id).scrollTop), id)
    await page.locator('#close-' + id).focus()
    g.arrows = []
    for (let i = 0; i < 5; i++) { await page.keyboard.press('ArrowDown'); await page.waitForTimeout(400); g.arrows.push(await at()) }
    g.pages = []
    for (let i = 0; i < 8 && g.pages.at(-1) !== g.scroll[1]; i++) { await page.keyboard.press('PageDown'); await page.waitForTimeout(800); g.pages.push(await at()) }
    g.stillOpen = await page.evaluate(id => document.getElementById('pier-' + id).matches(':popover-open'), id)
    g.focusablePanel = await page.evaluate(id => document.getElementById('pier-' + id).tabIndex, id)
  }
  return g
}

function firefoxHome () {
  if (process.platform !== 'darwin') return null
  const dir = mkdtempSync(join(realpathSync(tmpdir()), 'agent-alma-popover.'))
  writeFileSync(join(dir, '.agent-task-temp'), '')
  return dir
}
function dropHome (dir) {
  if (!dir) return
  if (realpathSync(dir) !== dir || dirname(dir) !== realpathSync(tmpdir()) ||
      !/^agent-alma-popover\.[a-zA-Z0-9]{6}$/.test(basename(dir)) || !existsSync(join(dir, '.agent-task-temp'))) {
    throw Error('Unrecognised Firefox home left at ' + dir)
  }
  execFileSync('/usr/bin/trash', ['--stopOnError', dir])
}

const out = []
for (const name of ['chromium', 'firefox', 'webkit']) {
  const home = name === 'firefox' ? firefoxHome() : null
  const rec = { engine: name, flows: {}, layouts: [], forced: {}, a11y: {} }
  let browser
  try {
    browser = await pw[name].launch(home ? { env: { ...process.env, CFFIXED_USER_HOME: home } } : {})
    rec.version = browser.version()
    log(`\n## ${name} ${rec.version}, alma.css and styleguide.html at ${PIN.commit}`)

    for (const [label, opts] of [
      ['guide, script on, centred', { page: 'guide', js: true }],
      ['guide, script off, centred', { page: 'guide' }],
      ['guide, script on, anchored', { page: 'guide', js: true, v: 'anchored' }],
      ['portable, script off, centred', {}],
      ['portable, script off, anchored', { v: 'anchored' }],
      ['portable, script off, centred, 320px 200%', { width: 320, height: 640, root: '200%' }],
    ]) rec.flows[label] = await flows(browser, name, opts)
    for (const [label, opts] of [
      ['portable, script off, centred, 320px 200%, German', { width: 320, height: 640, root: '200%' }],
      ['portable, script off, bounded, 320px 200%, German', { width: 320, height: 640, root: '200%', v: 'bounded' }],
    ]) rec.flows[label] = await flows(browser, name, opts, 'de')

    rec.focus = {}
    for (const af of ['', '+autofocus']) {
      for (const [label, opts, id] of [
        ['short, bounded, 1280px', { v: 'bounded' + af }, 'en'],
        ['short, bounded, 320px 200%', { width: 320, height: 640, root: '200%', v: 'bounded' + af }, 'en'],
        ['scrolling, bounded, 320px 200%', { width: 320, height: 640, root: '200%', v: 'bounded' + af }, 'de'],
        ['short, bounded, 320px 200%, right to left', { width: 320, height: 640, root: '200%', v: 'bounded' + af }, 'ar'],
      ]) rec.focus[`${label}, ${af ? 'autofocus on close' : 'no autofocus'}`] = await keyboard(browser, name, opts, id)
    }

    rec.unsupported = {}
    for (const [label, opts] of [['1280px', { v: 'bounded+unsupported' }], ['320px 200%', { width: 320, height: 640, root: '200%', v: 'bounded+unsupported' }]]) {
      const { ctx, page } = await open(browser, opts)
      const before = await page.evaluate(() => { const p = document.getElementById('pier-en'); const r = p.getBoundingClientRect(); return { display: getComputedStyle(p).display, position: getComputedStyle(p).position, w: Math.round(r.width), h: Math.round(r.height), scrollX: document.documentElement.scrollWidth - innerWidth } })
      await page.locator('#open-en').click(); await page.locator('#close-en').click()
      const after = await page.evaluate(() => getComputedStyle(document.getElementById('pier-en')).display)
      rec.unsupported[label] = { ...before, afterButtons: after }
      await ctx.close()
    }

    for (const v of ['plain', 'card', 'bounded', 'anchored', 'anchored-bounded']) {
      for (const [w, h, r] of [[320, 640, '200%'], [1280, 800, null]]) {
        for (const scheme of ['light', 'dark']) {
          for (const id of ['en', 'de', 'ar']) {
            const { ctx, page } = await open(browser, { v, width: w, height: h, root: r, scheme })
            rec.layouts.push({ v, w, r: r || '100%', scheme, id, ...await layout(page, id, name) })
            await ctx.close()
          }
        }
      }
    }

    for (const v of ['card', 'bounded', 'anchored', 'anchored-bounded']) {
      const { ctx, page } = await open(browser, { page: 'guide', js: true, v, width: 320, height: 640, root: '200%' })
      rec.layouts.push({ v: v + ' in guide', w: 320, r: '200%', scheme: 'light', id: 'en', ...await layout(page, 'en', name) })
      await ctx.close()
    }

    for (const scheme of ['light', 'dark']) {
      for (const v of ['plain', 'card', 'bounded']) {
        const { ctx, page } = await open(browser, { v, scheme, forced: 'active' })
        const g = await layout(page, 'en', name)
        rec.forced[`${v} ${scheme}`] = { matches: await page.evaluate(() => matchMedia('(forced-colors: active)').matches), border: g.border, outline: g.outline, text: g.colours.text, panelPage: g.colours.panelPage, bg: g.colours.bg }
        await ctx.close()
      }
    }

    {
      const { ctx, page } = await open(browser, {})
      for (const id of ['en', 'dialog']) {
        rec.a11y[id + ' closed'] = await page.locator('#case-' + id).ariaSnapshot()
        await page.locator('#open-' + id).click()
        rec.a11y[id + ' open'] = await page.locator('#case-' + id).ariaSnapshot()
        if (name === 'chromium') {
          const cdp = await ctx.newCDPSession(page)
          const { nodes } = await cdp.send('Accessibility.getFullAXTree')
          const byBackend = Object.fromEntries(nodes.map(n => [n.backendDOMNodeId, n]))
          const pick = n => n && ({ role: n.role?.value, name: n.name?.value, props: Object.fromEntries((n.properties || []).filter(p => /expanded|details|controls|modal|haspopup/.test(p.name)).map(p => [p.name, p.value.relatedNodes ? p.value.relatedNodes.map(x => byBackend[x.backendDOMNodeId]?.role?.value || x.idref || 'node') : p.value.value])) })
          const find = async sel => { const { node } = await cdp.send('DOM.describeNode', { objectId: (await cdp.send('Runtime.evaluate', { expression: `document.querySelector('${sel}')` })).result.objectId }); return nodes.find(n => n.backendDOMNodeId === node.backendNodeId) }
          rec.a11y[id + ' chromium tree'] = { trigger: pick(await find('#open-' + id)), panel: pick(await find('#pier-' + id)) }
        }
        await page.keyboard.press('Escape')
      }
      await ctx.close()
    }
  } finally {
    try { await browser?.close() } finally { dropHome(home) }
  }
  out.push(rec)

  for (const [label, f] of Object.entries(rec.flows)) {
    log(`\n${label}`)
    logKeyboard('keyboard', f.keyboard)
    for (const k of ['click', 'tap']) log(`  ${k}: open ${fmt(f[k])}; close ${fmt(f[k + 'Close'])}${f[k + 'CloseEscape'] ? `, then Escape ${fmt(f[k + 'CloseEscape'])}` : ''}; on the background checkbox ${fmt(f[k + 'box'])}; on an empty corner ${fmt(f[k + 'empty'])}`)
    log(`  wheel outside the panel: ${fmt(f.wheel)}, page moved ${f.wheel.moved}px`)
  }
  log('\nfocus visibility on the portable copy, script off')
  for (const [label, k] of Object.entries(rec.focus)) logKeyboard(label, k)
  for (const [label, u] of Object.entries(rec.unsupported)) log(`without popover support, simulated, ${label}: panel ${u.display}, ${u.position}, ${u.w}×${u.h}px, page scrollX ${u.scrollX}; after pressing both buttons ${u.afterButtons}`)
  log('\nplacement (box left,top,width,height in a viewport; offsets from the trigger)')
  for (const l of rec.layouts) {
    const where = Math.abs(l.belowTrigger) < 20 ? `below trigger ${l.belowTrigger}px, start ${l.startGap}px` : Math.abs(l.aboveTrigger) < 20 ? `above trigger ${l.aboveTrigger}px, start ${l.startGap}px` : 'not beside trigger'
    log(`  ${l.v} ${l.w}px ${l.r} ${l.scheme} ${l.id}: [${l.box}] trigger [${l.trigger}] in [${l.view}] ${l.inView ? 'inside' : 'OUTSIDE'}, ${where}; close ${l.closeInView ? 'visible' : 'HIDDEN'}; scrolls ${l.scroll[0]}×${l.scroll[1]}px (${l.overflow})${l.scroll[1] > 0 ? `, wheel reaches end ${l.wheelReach}, ArrowDown from the close button, one at a time ${l.arrows.join(',')}, then PageDown one at a time ${l.pages.join(',')} of ${l.scroll[1]}${l.stillOpen ? '' : ' (panel closed)'}, panel tabIndex ${l.focusablePanel}` : ''}; page scrollX ${l.pageScrollX}; border ${l.border}, padding ${l.padding}, radius ${l.radius}; text ${l.colours.text}:1 on ${l.colours.bg}, panel/page ${l.colours.panelPage} (${l.colours.page})`)
  }
  for (const [k, f] of Object.entries(rec.forced)) log(`forced ${k}: matches ${f.matches}; border ${f.border}; outline ${f.outline}; text ${f.text}:1 on ${f.bg}; panel/page ${f.panelPage}`)
  for (const [k, a] of Object.entries(rec.a11y)) log(`a11y ${k}: ${typeof a === 'string' ? a.replace(/\n/g, ' | ') : JSON.stringify(a)}`)
}

if (json) console.log(JSON.stringify(out, null, 1))
