// Accordion study at e606a2a. See accordion.md.
// Usage: node research/interactions/accordion.cjs [screenshot directory]
// Reads the guide and stylesheet from git at REV, changes them only in memory and serves them through
// Playwright routes with page scripting disabled. Prints JSON. Writes PNGs only when given a directory.
const { execFileSync } = require('node:child_process')
const { mkdtempSync, realpathSync, writeFileSync, existsSync, mkdirSync } = require('node:fs')
const { join, dirname, basename } = require('node:path')
const { tmpdir } = require('node:os')
const { chromium, firefox, webkit } = require('playwright')

const REV = 'e606a2a'
const root = join(__dirname, '../..')
const show = file => execFileSync('git', ['show', `${REV}:${file}`], { cwd: root, encoding: 'utf8' })
const baseGuide = show('styleguide.html')
const baseCSS = show('alma.css')
const shots = process.argv[2]
// Only write into a fresh directory, so a rerun cannot replace earlier screenshots.
if (shots) mkdirSync(shots)

// The opt-in group under a placeholder class. Nothing here is a proposed name.
const candidate = `
  :where(.accordion > details) { border-block-start: 1px solid var(--alma-border) }
  :where(.accordion > details:last-of-type) { border-block-end: 1px solid var(--alma-border) }
  :where(.accordion > details > summary) { padding-block: 0.5em; cursor: pointer }
  :where(.accordion > details[open]) { padding-block-end: 1em }
  :where(.accordion > details[open] > summary) { margin-block-end: 0.5em }`
const candidateCSS = baseCSS + `\n@layer alma.components {${candidate}\n}\n`
const OPTIONS = { plain: '', stack: 'stack', group: 'accordion', both: 'stack accordion' }

function group(option, { name = '', p = 'q' } = {}) {
  const n = name ? ` name="${name}"` : ''
  const cls = OPTIONS[option] ? ` class="${OPTIONS[option]}"` : ''
  return `<section${cls} aria-labelledby="${p}-title">
  <h4 id="${p}-title">Before you board</h4>
  <details${n}><summary>Can I bring a bicycle on the ferry?</summary>
    <p>Yes, outside the morning and evening rush. Folding bicycles travel at any time. Read the <a id="${p}-link" href="#${p}-rules">bicycle rules</a> first.</p></details>
  <details${n} lang="pt"><summary>Posso levar a bicicleta no barco para Cacilhas durante a hora de ponta?</summary>
    <p>Não. Entre as 7:00 e as 9:30 só são permitidas bicicletas dobráveis.</p></details>
  <details${n} lang="de"><summary>Wo finde ich die Fahrradabstellplätze an Bord der Fähre?</summary>
    <p id="${p}-rules">Auf dem Unterdeck, neben dem Eingang.</p>
    <p>Die Fahrradmitnahmebestimmungen stehen am <a href="#${p}-title">Anfang dieser Fragen</a>.</p></details>
  <details${n} lang="ar" dir="rtl"><summary>هل يمكنني اصطحاب دراجتي على متن العبّارة؟</summary>
    <p>نعم، خارج ساعات الذروة.</p></details>
</section>`
}

const big = '<style>:root { font-size: 200% }</style>'
function inGuide(option, large) {
  const chapter = `<section class="chapter" id="study"><h2>Accordion study</h2>
  <div class="example"><div class="preview">${group(option)}</div></div></section>\n      `
  return baseGuide.replace('<section class="chapter" id="page">', chapter + '<section class="chapter" id="page">')
    .replace('</head>', (large ? big : '') + '</head>')
}
const bare = (body, large) => `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>Copy</title>
<link rel="stylesheet" href="alma.css">${large ? big : ''}</head><body class="page">${body}</body></html>`

async function open(browser, html, css, { width = 320, large = true, touch = false } = {}) {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width, height: 640 }, hasTouch: touch })
  await context.route('http://alma.test/**', route => {
    const css$ = route.request().url().endsWith('.css')
    route.fulfill({ contentType: css$ ? 'text/css' : 'text/html', body: css$ ? css : html })
  })
  const page = await context.newPage()
  await page.goto('http://alma.test/page.html')
  return page
}

// Page-side helpers, passed as strings so they work in every engine with scripting disabled.
const LABEL = `e => { if (!e || e === document.body) return 'body'
  const d = e.closest('details'), g = e.closest('section[aria-labelledby]')
  const p = g ? g.id || g.getAttribute('aria-labelledby').split('-')[0] : ''
  const i = d ? [...d.parentElement.querySelectorAll(':scope > details')].indexOf(d) + 1 : 0
  return p + (e.localName === 'summary' ? 'S' : e.localName === 'a' ? 'L' : e.localName) + i }`
const active = page => page.evaluate(`(${LABEL})(document.activeElement)`)
const states = (page, sel = 'section') => page.$$eval(`${sel} > details`, ds => ds.map(d => d.open ? 1 : 0).join(''))

async function measure(page, sel) {
  return page.$eval(sel, g => {
    const px = n => Math.round(n * 10) / 10
    const items = [...g.querySelectorAll(':scope > details')].map(d => {
      const s = d.firstElementChild, b = s.getBoundingClientRect(), cs = getComputedStyle(s)
      const range = document.createRange(); range.selectNodeContents(s)
      const rects = [...range.getClientRects()], rtl = cs.direction === 'rtl'
      const lines = new Set(rects.map(r => Math.round(r.top))).size
      const marker = rtl ? b.right - Math.max(...rects.filter(r => Math.round(r.top) === Math.round(rects[0].top)).map(r => r.right))
        : Math.min(...rects.filter(r => Math.round(r.top) === Math.round(rects[0].top)).map(r => r.left)) - b.left
      return { h: px(b.height), w: px(b.width), marker: px(marker), lines, display: cs.display, list: cs.listStyleType, cursor: cs.cursor }
    })
    const doc = document.documentElement
    return { items, height: px(g.getBoundingClientRect().height), overflow: doc.scrollWidth - doc.clientWidth }
  })
}

// Keyboard focus on the first summary: the indicator's box and how far it reaches into the next row.
async function ring(page, sel) {
  const s = await page.$(`${sel} > details > summary`)
  await page.keyboard.press('Shift')
  await s.focus()
  return s.evaluate(s => {
    const cs = getComputedStyle(s), b = s.getBoundingClientRect()
    const reach = parseFloat(cs.outlineWidth) + parseFloat(cs.outlineOffset)
    // Positive when the indicator covers the next summary's first line of text.
    const next = s.parentElement.nextElementSibling?.firstElementChild
    const text = next && next.getBoundingClientRect().top + parseFloat(getComputedStyle(next).paddingTop)
    return { visible: s.matches(':focus-visible'), style: cs.outlineStyle, color: cs.outlineColor, reach,
      left: Math.round(b.left - reach), right: Math.round(innerWidth - b.right - reach),
      intoNextText: next ? Math.round(b.bottom + reach - text) : null }
  })
}

// Text and rule contrast against the page, with colours resolved through a canvas.
async function colours(page, sel) {
  return page.$eval(sel, g => {
    const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
    const rgba = v => { c.clearRect(0, 0, 1, 1); c.fillStyle = v; c.fillRect(0, 0, 1, 1); return [...c.getImageData(0, 0, 1, 1).data] }
    const lum = v => rgba(v).slice(0, 3).map(v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0)
    const ratio = (x, y) => { const [a, b] = [lum(x), lum(y)].sort((m, n) => n - m); return Math.round((a + 0.05) / (b + 0.05) * 100) / 100 }
    // The nearest opaque background behind the group.
    let bg = 'white'
    for (let e = g; e; e = e.parentElement) { const v = getComputedStyle(e).backgroundColor; if (rgba(v)[3] === 255) { bg = v; break } }
    const d = g.querySelector(':scope > details'), s = d.firstElementChild
    const border = getComputedStyle(d).borderTopStyle === 'none' ? null : ratio(getComputedStyle(d).borderTopColor, bg)
    return { text: ratio(getComputedStyle(s).color, bg), rule: border }
  })
}

async function shoot(page, sel, file) {
  if (shots) await page.locator(sel).screenshot({ path: join(shots, file + '.png') })
}

async function engine(name, browser) {
  const out = { guide: {}, copy: {}, names: {} }
  const ex = '#study .preview > section'
  for (const option of Object.keys(OPTIONS)) {
    const css = OPTIONS[option].includes('accordion') ? candidateCSS : baseCSS
    const r = out.guide[option] = {}
    // Narrow with a doubled root, light.
    let page = await open(browser, inGuide(option, true), css)
    r.narrow = await measure(page, ex)
    r.ring = await ring(page, ex)
    r.light = await colours(page, ex)
    await shoot(page, '#study .example', `${name}-${option}-320-light`)
    await page.context().close()
    // Wide, dark, reduced motion: open by pointer and compare the height at once and after 350ms.
    page = await open(browser, inGuide(option, false), css, { width: 1280, large: false })
    await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' })
    r.wide = await measure(page, ex)
    r.wideRing = await ring(page, ex)
    // Open the focused item with Enter. Positive when the indicator covers the answer's first line.
    await page.keyboard.press('Enter')
    r.intoAnswer = await page.$eval(`${ex} > details`, d => {
      const s = d.firstElementChild, cs = getComputedStyle(s)
      return Math.round(s.getBoundingClientRect().bottom + parseFloat(cs.outlineWidth) + parseFloat(cs.outlineOffset) - d.children[1].getBoundingClientRect().top)
    })
    r.dark = await colours(page, ex)
    // The second item by pointer, so the screenshot shows two open answers.
    await page.locator(`${ex} > details > summary`).nth(1).click()
    const height = () => page.$eval(`${ex} > details:nth-of-type(2)`, d => d.getBoundingClientRect().height)
    const h0 = await height()
    await page.waitForTimeout(350)
    const h1 = await height()
    r.motion = { instant: Math.abs(h1 - h0) < 0.5, transition: await page.$eval(`${ex} > details > summary`, s => getComputedStyle(s).transitionDuration) }
    await shoot(page, '#study .example', `${name}-${option}-1280-dark`)
    // The guide's own disclosure computes the same with either stylesheet.
    r.guideSummary = await page.$eval('#html > details > summary', s => { const c = getComputedStyle(s); return [c.paddingTop, c.cursor, c.borderTopWidth, c.display].join(' ') })
    await page.context().close()
    // Forced colours on a fresh page, since a pointer press changes when focus is shown. WebKit does not emulate them.
    if (name !== 'webkit') {
      page = await open(browser, inGuide(option, false), css, { width: 1280, large: false })
      await page.emulateMedia({ forcedColors: 'active' })
      r.forced = await ring(page, ex)
      await shoot(page, '#study .example', `${name}-${option}-1280-forced-focus`)
      await page.context().close()
    }

    // The copied HTML on a page with only Alma: keyboard, then touch.
    page = await open(browser, bare(group(option), true), css)
    const k = out.copy[option] = { tab: [] }
    const copy = await measure(page, 'section')
    Object.assign(k, { overflow: copy.overflow, heights: copy.items.map(i => i.h), group: copy.height })
    await page.keyboard.press('Tab'); k.tab.push(await active(page))
    await page.keyboard.press('Enter'); k.enter = await states(page)
    for (let i = 0; i < 2; i++) { await page.keyboard.press('Tab'); k.tab.push(await active(page)) }
    const y = await page.evaluate('scrollY')
    await page.keyboard.press(' '); k.space = await states(page)
    k.spaceScroll = (await page.evaluate('scrollY')) - y
    k.shiftTab = []
    for (let i = 0; i < 3; i++) { await page.keyboard.press('Shift+Tab'); k.shiftTab.push(await active(page)) }
    await page.context().close()
    if (name === 'webkit' && process.platform === 'darwin') {
      page = await open(browser, bare(group(option), true), css)
      await page.keyboard.press('Alt+Tab')
      await page.keyboard.press('Enter')
      await page.keyboard.press('Alt+Tab')
      k.answerLink = await active(page)
      await page.keyboard.press('Alt+Shift+Tab')
      k.backToQuestion = await active(page)
      await page.context().close()
    }
    page = await open(browser, bare(group(option), true), css, { touch: true })
    await page.tap('summary'); k.tap = await states(page)
    await page.tap('#q-link'); k.tapLink = { hash: new URL(page.url()).hash, states: await states(page) }
    await page.context().close()
  }

  // Two copies of the group on one page, with no name, one shared name and a name per copy.
  for (const mode of ['none', 'shared', 'distinct']) {
    const nm = p => mode === 'none' ? '' : mode === 'shared' ? 'ferry' : p + '-ferry'
    const html = bare(group('group', { p: 'a', name: nm('a') }) + group('group', { p: 'b', name: nm('b') }), true)
    const r = out.names[mode] = {}
    let page = await open(browser, html, candidateCSS)
    const S = (p, i) => page.locator(`#${p}-title ~ details:nth-of-type(${i}) > summary`)
    // Open the first item in copy a, then the second in copy b.
    await S('a', 1).click(); await S('b', 2).click()
    r.afterOtherCopy = { a: await states(page, '[aria-labelledby=a-title]'), b: await states(page, '[aria-labelledby=b-title]') }
    await page.context().close()
    // Focus a link inside copy a's open item, then open an item in copy b by pointer.
    page = await open(browser, html, candidateCSS)
    await S('a', 1).click(); await page.focus('#a-link'); await S('b', 1).click()
    r.focusAfterClick = await page.evaluate(`(() => { const e = document.activeElement
      return { at: (${LABEL})(e), hidden: !e.getClientRects().length } })()`)
    await page.keyboard.press('Tab'); r.nextTab = await active(page)
    await page.context().close()
    // Follow the link in the open item to a paragraph inside a closed item of the same copy.
    page = await open(browser, html, candidateCSS)
    await S('a', 1).click(); await page.click('#a-link')
    r.fragment = { hash: new URL(page.url()).hash, a: await states(page, '[aria-labelledby=a-title]'),
      focus: await page.evaluate(`(() => { const e = document.activeElement
        return (${LABEL})(e) + (e.closest('details:not([open])') ? ' in a closed item' : '') })()`),
      targetInView: await page.$eval('#a-rules', e => { const b = e.getBoundingClientRect(); return b.height > 0 && b.top >= 0 && b.bottom <= innerHeight }) }
    await page.context().close()
    // Within copy a: where the second summary moves when it opens while the first item is open.
    page = await open(browser, html, candidateCSS)
    // Scrolled into view first, so the press itself does not scroll. Reports the move in the window and the scroll.
    await S('a', 1).click()
    await S('a', 2).scrollIntoViewIfNeeded()
    const at = () => S('a', 2).evaluate(s => [s.getBoundingClientRect().top, scrollY])
    const [top, y] = await at()
    const box = await S('a', 2).boundingBox()
    await page.mouse.click(box.x + box.width / 2, box.y + Math.min(box.height / 2, 20))
    const [top2, y2] = await at()
    r.shift = { from: Math.round(top), to: Math.round(top2), inWindow: Math.round(top2 - top), scrolled: Math.round(y2 - y), states: await states(page, '[aria-labelledby=a-title]') }
    await page.context().close()
  }
  return out
}

// Firefox 162 cannot open its default profile on some Macs. Same workaround as tests/fixture.cjs.
async function withFirefox(run) {
  if (process.platform !== 'darwin') return run(await firefox.launch())
  const parent = realpathSync(tmpdir())
  const profile = mkdtempSync(join(parent, 'agent-alma-firefox.'))
  const marker = join(profile, '.agent-task-temp')
  writeFileSync(marker, '')
  try {
    return await run(await firefox.launch({ env: { ...process.env, CFFIXED_USER_HOME: profile } }))
  } finally {
    if (realpathSync(profile) !== profile || dirname(profile) !== parent ||
        !/^agent-alma-firefox\.[a-zA-Z0-9]{6}$/.test(basename(profile)) || !existsSync(marker)) {
      throw new Error('Unrecognised Firefox profile left at ' + profile)
    }
    execFileSync('/usr/bin/trash', ['--stopOnError', profile])
  }
}

;(async () => {
  const result = { rev: REV, candidateBytes: candidate.replace(/\s+/g, ' ').replace(/ ?([{}:;,>]) ?/g, '$1').trim().length }
  for (const [name, type] of [['chromium', chromium], ['firefox', firefox], ['webkit', webkit]]) {
    const run = async browser => {
      try { result[name] = { version: browser.version(), ...(await engine(name, browser)) } } finally { await browser.close() }
    }
    if (name === 'firefox') await withFirefox(run)
    else await run(await type.launch())
  }
  console.log(JSON.stringify(result, null, 1))
})().catch(e => { console.error(e); process.exit(1) })
