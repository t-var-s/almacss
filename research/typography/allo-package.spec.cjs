// Optional Allo package. Exploratory checks for the release decision on the roadmap.
// Pages are served from http://alma.test through Playwright routing, so every font request is visible and can be
// delayed or blocked. The candidate @font-face stylesheets live in this file. Nothing is written to the repository.
// Offline: the core stylesheet, lazy faces, synthesis and loading use the cached Allo Friendly in dist.
// Explicit: set ALMA_ALLO_WEBFONTS to a directory outside the repository holding WOFF2 files from Allo v1.2.5
// (see allo-package.md). Their SHA-256 must match the pinned release. Without it those checks are skipped.
// Assertions hold what the report states. Everything else is logged as one JSON line per observation.
const { test, expect } = require('../../tests/fixture.cjs')
const { createHash } = require('node:crypto')
const { existsSync, readFileSync } = require('node:fs')
const { join } = require('node:path')

const root = join(__dirname, '../..')
const origin = 'http://alma.test'
const log = (browserName, topic, row) => console.log(JSON.stringify({ browserName, topic, ...row }))

// fonts/SHA256SUMS at 966975b (v1.2.5).
const pinned = {
  'AlloVariableFriendly.woff2': '4ca1c2d0ea559d193f638f3eefdad054b1eb838866eac115465556120a351ddb',
  'AlloVariable.woff2': 'd7179b8324fe9bf458bf50a6d212c58d6e0dfbb49334899526f0852eed3b76f5',
  'Allo-ThinOblique.woff2': '3dd7d77a424c776b47b3349876cd2d91ca4cbff0f77eb5de0409099901de2218',
  'Allo-ExtraLightOblique.woff2': '25beb19cad310c3bbae4ebc4b8113c16e814f90408be7f24ea7394156793f0c8',
  'Allo-LightOblique.woff2': '474c383ed9f92b7edf56bd173900dc052199134603c91749f0cfaabe282ab1ed',
  'Allo-Oblique.woff2': '92d778860c99216f46ecd866e93baf2e080df797d7ff0057c8e12bae4b673f1e',
  'Allo-MediumOblique.woff2': 'd83d6e1246012d971ee3eb077bd8483d6c29e56a2d25fce1a03e6cab1f95e282',
  'Allo-SemiBoldOblique.woff2': 'aec1f864ec06a1fbe30ad9cbea06ac66ac55a91fc47776210451a8503f40644a',
  'Allo-BoldOblique.woff2': '2205e8d2bb1067169e1df0fafb410dabeba403b07d9389f7dd2d50ce0c61d13f',
  'Allo-ExtraBoldOblique.woff2': '0aff3a4c426755fc0628224558374c439b1d2fe756c07acedee096e017a75527',
  'Allo-BlackOblique.woff2': '171fbca22f481199a04ac8d4de5548c216f2097aa6576196f694c5afbbd5bd62',
}
// Upstream's nine obliques by the weight each is drawn at.
const obliques = { 100: 'Allo-ThinOblique.woff2', 200: 'Allo-ExtraLightOblique.woff2', 300: 'Allo-LightOblique.woff2',
  400: 'Allo-Oblique.woff2', 500: 'Allo-MediumOblique.woff2', 600: 'Allo-SemiBoldOblique.woff2', 700: 'Allo-BoldOblique.woff2',
  800: 'Allo-ExtraBoldOblique.woff2', 900: 'Allo-BlackOblique.woff2' }
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const cached = join(root, 'dist/Allo.woff2')
const friendly = existsSync(cached) ? readFileSync(cached) : null
if (friendly && sha(friendly) !== pinned['AlloVariableFriendly.woff2']) throw Error('Cached Allo Friendly does not match v1.2.5')
const upstream = process.env.ALMA_ALLO_WEBFONTS
function release(file) {
  if (!upstream) return null
  const path = join(upstream, file)
  if (!existsSync(path)) throw Error(`${file} missing from ALMA_ALLO_WEBFONTS`)
  const bytes = readFileSync(path)
  if (sha(bytes) !== pinned[file]) throw Error(`${file} does not match Allo v1.2.5`)
  return bytes
}

// One @font-face per file, in the shape of upstream's allo-friendly.css.
const face = (file, weight, style, display = 'swap') =>
  `@font-face { font-family: "Allo"; src: url("fonts/${file}") format("woff2"); font-weight: ${weight}; font-style: ${style}; font-display: ${display} }`

const sample = `<p>Alma names Allo first. <em>An emphasised phrase</em> and <strong>strong <em>emphasis</em></strong>.</p>
  <h2>Heading at 650 with <em>emphasis</em></h2><button class="button">Button <em>500</em></button>
  <input class="input" placeholder="Placeholder in italic">`

// Serve a page and record every request. delay(file) returns a promise that settles the font's response.
async function open(browser, { css = '', body = sample, html, fonts = {}, hold, block = [], width = 800 }) {
  const context = await browser.newContext({ viewport: { width, height: 600 } })
  const page = await context.newPage()
  const requests = []
  await page.route(origin + '/**', async route => {
    const path = new URL(route.request().url()).pathname
    requests.push(path)
    if (path === '/') return route.fulfill({ contentType: 'text/html', body: html ??
      `<!doctype html><html lang="en"><meta charset="utf-8"><link rel="stylesheet" href="alma.css">${css ? '<link rel="stylesheet" href="allo.css">' : ''}<body class="page">${body}</body></html>` })
    if (path === '/alma.css') return route.fulfill({ contentType: 'text/css', body: readFileSync(join(root, 'alma.css')) })
    if (path === '/allo.css') return route.fulfill({ contentType: 'text/css', body: css })
    const file = path.replace('/fonts/', '')
    if (!fonts[file] || block.includes(file)) return route.abort()
    if (hold) await hold
    return route.fulfill({ contentType: 'font/woff2', body: fonts[file] }).catch(() => {})
  })
  return { context, page, requests }
}
const fontRequests = requests => requests.filter(path => path.startsWith('/fonts/') || /\.(woff2?|ttf|otf)$/.test(path))

// The core stylesheet names Allo and loads nothing, whatever the page contains.
test('the core stylesheet requests no font files', async ({ browser, browserName }) => {
  const { context, page, requests } = await open(browser, {})
  await page.goto(origin + '/')
  await page.evaluate(() => document.fonts.ready)
  const faces = await page.evaluate(() => document.fonts.size)
  const family = await page.locator('p').evaluate(p => getComputedStyle(p).fontFamily)
  log(browserName, 'core', { requests, faces, family })
  expect(fontRequests(requests)).toEqual([])
  expect(faces).toBe(0)
  expect(family).toMatch(/^Allo,/)
  await context.close()
})

// A browser downloads a face only for text that uses it. A stand-in italic face, served with the Friendly bytes,
// shows when the italic request happens without needing an uncached file.
test('each face downloads only when text uses it', async ({ browser, browserName }) => {
  test.skip(!friendly, 'Run npm run compare once to cache Allo Friendly.')
  const css = [face('AlloVariableFriendly.woff2', '100 900', 'normal'), face('stand-in-italic.woff2', 400, 'italic'), face('stand-in-bold-italic.woff2', 700, 'italic')].join('\n')
  const fonts = { 'AlloVariableFriendly.woff2': friendly, 'stand-in-italic.woff2': friendly, 'stand-in-bold-italic.woff2': friendly }
  const rows = {}
  for (const [name, body] of Object.entries({
    upright: '<h2>Heading</h2><p>Plain <strong>strong</strong> text.</p>',
    emphasis: '<p>Plain <em>emphasised</em> text.</p>',
    'strong emphasis': '<p><strong>strong <em>emphasis</em></strong></p>',
  })) {
    const { context, page, requests } = await open(browser, { css, body, fonts })
    await page.goto(origin + '/')
    await page.evaluate(() => document.fonts.ready)
    rows[name] = fontRequests(requests)
    await context.close()
  }
  log(browserName, 'lazy faces', rows)
  expect(rows.upright).toEqual(['/fonts/AlloVariableFriendly.woff2'])
  expect(rows.emphasis.sort()).toEqual(['/fonts/AlloVariableFriendly.woff2', '/fonts/stand-in-italic.woff2'])
  expect(rows['strong emphasis'].sort()).toEqual(['/fonts/AlloVariableFriendly.woff2', '/fonts/stand-in-bold-italic.woff2'])
})

// Compare an em with font-synthesis-style none against auto. If they paint the same pixels, the browser applied
// no synthetic slant. Upright text in the same box is the reference for "no slant at all".
const synthesisProbe = `<div class="probe" style="display:grid;gap:8px;font-size:32px;width:28rem">
  <div id="upright">Allo italic test 650</div>
  <div id="auto"><em>Allo italic test 650</em></div>
  <div id="none" style="font-synthesis-style:none"><em>Allo italic test 650</em></div></div>`
async function slant(page) {
  await page.evaluate(() => document.fonts.ready)
  const shot = id => page.locator('#' + id).screenshot()
  const [upright, auto, none] = [await shot('upright'), await shot('auto'), await shot('none')]
  return { autoEqualsNone: auto.equals(none), noneEqualsUpright: none.equals(upright), autoEqualsUpright: auto.equals(upright) }
}

test('a face declared italic stops the browser synthesising a slant', async ({ browser, browserName }) => {
  test.skip(!friendly, 'Run npm run compare once to cache Allo Friendly.')
  const roman = face('AlloVariableFriendly.woff2', '100 900', 'normal')
  const fonts = { 'AlloVariableFriendly.woff2': friendly, 'stand-in-italic.woff2': friendly }
  const results = {}
  for (const [name, css] of Object.entries({ 'roman only': roman, 'roman and an italic face': roman + face('stand-in-italic.woff2', 400, 'italic') })) {
    const { context, page } = await open(browser, { css, body: synthesisProbe, fonts })
    await page.goto(origin + '/')
    results[name] = await slant(page)
    await context.close()
  }
  log(browserName, 'synthesis', results)
  // Without an italic face the slant is synthetic and font-synthesis-style: none removes it.
  expect(results['roman only']).toEqual({ autoEqualsNone: false, noneEqualsUpright: true, autoEqualsUpright: false })
  // With the stand-in's upright glyphs declared italic, nothing is slanted, so the descriptor alone suppresses synthesis.
  expect(results['roman and an italic face']).toEqual({ autoEqualsNone: true, noneEqualsUpright: true, autoEqualsUpright: true })
})

// While the font is delayed, text paints in the fallback. Compare with a transparent copy of the same paragraph:
// equal screenshots mean invisible text. font-display: block is the control that proves the comparison can fail.
const loadingProbe = `<p id="text" style="font-size:24px;width:30rem">Readable while Allo loads, in the fallback font.</p>
  <p id="blank" style="font-size:24px;width:30rem;color:transparent">Readable while Allo loads, in the fallback font.</p>
  <span id="width" style="font-size:24px;justify-self:start">The quick brown fox jumps over the lazy dog, 0123456789.</span>`
async function delayed(browser, display, outcome) {
  let settle
  const hold = new Promise(resolve => { settle = resolve })
  const { context, page, requests } = await open(browser, { css: face('AlloVariableFriendly.woff2', '100 900', 'normal', display), body: loadingProbe,
    fonts: { 'AlloVariableFriendly.woff2': friendly }, hold, block: outcome === 'blocked' ? ['AlloVariableFriendly.woff2'] : [] })
  const requested = page.waitForRequest(origin + '/fonts/AlloVariableFriendly.woff2')
  await page.goto(origin + '/', { waitUntil: 'domcontentloaded' })
  await requested
  const start = Date.now()
  const visible = async () => !(await page.locator('#text').screenshot()).equals(await page.locator('#blank').screenshot())
  const state = async () => ({ visible: await visible(), width: await page.locator('#width').evaluate(e => +e.getBoundingClientRect().width.toFixed(2)),
    status: await page.evaluate(() => [...document.fonts].map(f => f.status).join()) })
  // Poll for up to 2 seconds, inside the 3 second block period that font-display: block allows.
  let during = await state()
  while (!during.visible && Date.now() - start < 2000) during = await state()
  during.ms = Date.now() - start
  settle()
  await page.evaluate(() => document.fonts.ready)
  const after = await state()
  const fallback = await page.locator('#width').evaluate(e => { e.style.fontFamily = 'system-ui, sans-serif'; return e.getBoundingClientRect().width })
  await context.close()
  return { requests: fontRequests(requests), during, after, fallback }
}

test('text stays readable while Allo is delayed or blocked', async ({ browser, browserName }) => {
  test.skip(!friendly, 'Run npm run compare once to cache Allo Friendly.')
  // Playwright normally waits for web fonts before a screenshot, which would wait for the held response.
  const previous = process.env.PW_TEST_SCREENSHOT_NO_FONTS_READY
  process.env.PW_TEST_SCREENSHOT_NO_FONTS_READY = '1'
  try {
    const swap = await delayed(browser, 'swap', 'delayed')
    const block = await delayed(browser, 'block', 'delayed')
    const failed = await delayed(browser, 'swap', 'blocked')
    log(browserName, 'loading', { swap, block, failed, swapShift: +(swap.after.width / swap.fallback).toFixed(4) })
    // FontFace.status differs in WebKit, so it is logged rather than asserted.
    expect(swap.during.visible).toBe(true)
    expect(swap.during.ms).toBeLessThan(1000)
    expect(swap.during.width).toBeCloseTo(swap.fallback, 0)
    expect(swap.after.visible).toBe(true)
    expect(Math.abs(swap.after.width - swap.fallback)).toBeGreaterThan(1)
    expect(block.during.visible).toBe(false)
    expect(failed.after.visible).toBe(true)
    expect(failed.after.width).toBeCloseTo(failed.fallback, 0)
  } finally {
    if (previous === undefined) delete process.env.PW_TEST_SCREENSHOT_NO_FONTS_READY
    else process.env.PW_TEST_SCREENSHOT_NO_FONTS_READY = previous
  }
})

// Explicit study with the uncached upstream files.
// The weight a face is chosen for, by the font-weight matching rule in CSS Fonts 4, section 5.2.
function matched(weight, available) {
  const sorted = [...available].sort((a, b) => a - b)
  if (sorted.includes(weight)) return weight
  const above = sorted.filter(w => w > weight), below = sorted.filter(w => w < weight).reverse()
  if (weight >= 400 && weight <= 500) return above.find(w => w <= 500) ?? below[0] ?? above[0]
  return weight < 400 ? below[0] ?? above[0] : above[0] ?? below[0]
}
const packages = { two: [400, 700], four: [400, 500, 700, 900], nine: [100, 200, 300, 400, 500, 600, 700, 800, 900] }
const packageCss = weights => [face('AlloVariableFriendly.woff2', '100 900', 'normal'), ...weights.map(w => face(obliques[w], w, 'italic'))].join('\n')
// Known faces: one oblique declared for every weight, so it is used without synthesis wherever it appears.
const knownCss = weight => face('AlloVariableFriendly.woff2', '100 900', 'normal') + face(obliques[weight], '1 1000', 'italic')
const italicRequests = requests => fontRequests(requests).map(p => p.replace('/fonts/', '')).filter(f => f !== 'AlloVariableFriendly.woff2').sort()

// Real markup from the guide's vocabulary, at the weights alma.css gives it. The em inside strong in a heading
// is 900 because bolder turns the heading's 650 into 900. The placeholder is italic at the field's 400.
const markup = {
  'p em': { html: '<p>Plain text with <em>an emphasised phrase</em>.</p>', weight: 400 },
  'p strong em': { html: '<p><strong>Strong <em>emphasis</em></strong> in text.</p>', weight: 700 },
  'button em': { html: '<p><button class="button"><em>Guardar alterações</em></button></p>', weight: 500 },
  'button strong em': { html: '<p><button class="button"><strong><em>Guardar</em></strong></button></p>', weight: 700 },
  'h2 i': { html: '<h2>Light on <i>the Tagus</i></h2>', weight: 650 },
  'h2 strong em': { html: '<h2><strong><em>Light on the Tagus</em></strong></h2>', weight: 900 },
  'input placeholder': { html: '<p><input class="input" placeholder="Pesquisar alterações"></p>', weight: 400 },
}

test.describe('with the upstream obliques', () => {
  test.skip(!upstream, 'Set ALMA_ALLO_WEBFONTS to a directory holding the Allo v1.2.5 WOFF2 files.')
  const fonts = () => Object.fromEntries(Object.keys(pinned).map(file => [file, release(file)]))
  const weights = [100, 200, 300, 400, 500, 600, 650, 700, 800, 900]
  const ladder = synthesis => weights.map(w => `<div id="w${w}" style="font-size:32px;font-weight:${w};justify-self:start;font-synthesis:${synthesis}"><em>Allo italic ${w}</em></div>`).join('')

  // Each weight on its own page shows which file it requests. A ladder of all weights, painted with the package
  // and with each known face, shows which face it paints. A neighbouring face must paint differently.
  test('each weight paints the oblique CSS matching chooses', async ({ browser, browserName }) => {
    test.setTimeout(120000)
    const bytes = fonts()
    const paintLadder = async (css, synthesis = 'weight style') => {
      const { context, page } = await open(browser, { css, body: ladder(synthesis), fonts: bytes })
      await page.goto(origin + '/')
      await page.evaluate(() => document.fonts.ready)
      const shots = {}
      for (const w of weights) shots[w] = await page.locator('#w' + w).screenshot()
      await context.close()
      return shots
    }
    const known = {}
    for (const w of packages.nine) known[w] = await paintLadder(knownCss(w))
    const results = {}
    for (const [name, available] of Object.entries(packages)) {
      const css = packageCss(available)
      const painted = await paintLadder(css)
      const unsynthesised = await paintLadder(css, 'none')
      const row = {}
      for (const w of weights) {
        const { context, page, requests } = await open(browser, { css, body: `<p style="font-weight:${w}"><em>Allo italic</em></p>`, fonts: bytes })
        await page.goto(origin + '/')
        await page.evaluate(() => document.fonts.ready)
        await context.close()
        const expected = matched(w, available)
        const neighbour = available.length > 1 ? matched(w, available.filter(a => a !== expected)) : packages.nine.find(a => a !== expected)
        row[w] = { requested: italicRequests(requests), expected: obliques[expected], paintsExpected: painted[w].equals(known[expected][w]),
          paintsNeighbour: painted[w].equals(known[neighbour][w]), synthesised: !painted[w].equals(unsynthesised[w]) }
      }
      results[name] = row
    }
    // Negative controls: the roman alone is slanted by synthesis, and a 400 oblique alone is emboldened at 700.
    const roman = await paintLadder(face('AlloVariableFriendly.woff2', '100 900', 'normal'))
    const romanNone = await paintLadder(face('AlloVariableFriendly.woff2', '100 900', 'normal'), 'none')
    const single = await paintLadder(packageCss([400]))
    const singleNone = await paintLadder(packageCss([400]), 'none')
    const controls = { romanSynthesised: !roman[400].equals(romanNone[400]), syntheticIsNotDrawn: !roman[400].equals(known[400][400]),
      boldSynthesisedFrom400: !single[700].equals(singleNone[700]) }
    log(browserName, 'weights', { ...results, controls })
    expect(controls).toEqual({ romanSynthesised: true, syntheticIsNotDrawn: true, boldSynthesisedFrom400: true })
    for (const [name, row] of Object.entries(results)) for (const w of weights) {
      expect(row[w], `${name} at ${w}`).toEqual({ requested: [row[w].expected], expected: row[w].expected, paintsExpected: true, paintsNeighbour: false, synthesised: false })
    }
  })

  // Real markup, one element per page for its request, and all together for the cost of a page.
  test('real markup requests the oblique for its weight', async ({ browser, browserName }) => {
    test.setTimeout(120000)
    const bytes = fonts()
    const size = file => bytes[file].length
    const results = {}
    for (const [name, available] of Object.entries(packages)) {
      const css = packageCss(available)
      const row = { elements: {}, shots: {} }
      for (const [id, { html, weight }] of Object.entries(markup)) {
        for (const width of [388, 720]) {
          const { context, page, requests } = await open(browser, { css, body: html, fonts: bytes, width })
          await page.goto(origin + '/')
          await page.evaluate(() => document.fonts.ready)
          const element = page.locator('body > *').first()
          row.shots[id + width] = await element.screenshot()
          const computed = await page.locator('em, i, input').first().evaluate(e =>
            getComputedStyle(e, e.matches('input') ? '::placeholder' : null).fontWeight)
          row.elements[id + ' ' + width] = { weight: +computed, requested: italicRequests(requests) }
          expect(+computed, name + ' ' + id + ' ' + width).toBe(weight)
          expect(italicRequests(requests), name + ' ' + id + ' ' + width).toEqual([obliques[matched(weight, available)]])
          await context.close()
        }
      }
      const { context, page, requests } = await open(browser, { css, body: Object.values(markup).map(m => m.html).join(''), fonts: bytes })
      await page.goto(origin + '/')
      await page.evaluate(() => document.fonts.ready)
      await context.close()
      const files = fontRequests(requests).map(p => p.replace('/fonts/', ''))
      row.page = { files: files.length, bytes: files.reduce((sum, f) => sum + size(f), 0) }
      results[name] = row
    }
    const sameAsNine = name => Object.fromEntries(Object.keys(results.nine.shots).map(k => [k, results[name].shots[k].equals(results.nine.shots[k])]))
    const summary = Object.fromEntries(Object.entries(results).map(([name, r]) => [name, { elements: r.elements, page: r.page }]))
    const four = sameAsNine('four'), two = sameAsNine('two')
    log(browserName, 'markup', { ...summary, fourSameAsNine: four, twoSameAsNine: two })
    expect(Object.values(four).every(Boolean)).toBe(true)
    // With two obliques the button and the heading's strong emphasis change face. Everything else paints the same.
    for (const [key, same] of Object.entries(two)) expect(same, key).toBe(!/^(button em|h2 strong em)\d/.test(key))
    expect(summary.two.page).toEqual({ files: 3, bytes: 548776 })
    for (const name of ['four', 'nine']) expect(summary[name].page).toEqual({ files: 5, bytes: 715956 })
  })

  // The guide as it is today, with each package linked after the core stylesheet.
  test('the guide requests the roman and the regular oblique', async ({ browser, browserName }) => {
    const bytes = fonts()
    const guide = readFileSync(join(root, 'styleguide.html'), 'utf8')
    const rows = {}
    for (const [name, available] of Object.entries(packages)) {
      const html = guide.replace(/(<link rel="stylesheet" href="alma.css"[^>]*>)/, '$1<link rel="stylesheet" href="allo.css">')
      expect(html).not.toBe(guide)
      const { context, page, requests } = await open(browser, { css: packageCss(available), html, fonts: bytes, width: 1280 })
      await page.goto(origin + '/')
      await page.evaluate(() => document.fonts.ready)
      await context.close()
      rows[name] = fontRequests(requests).map(p => p.replace('/fonts/', '')).sort()
    }
    log(browserName, 'guide', rows)
    for (const name of Object.keys(packages)) expect(rows[name], name).toEqual(['Allo-Oblique.woff2', 'AlloVariableFriendly.woff2'])
  })

  // Friendly is the full variable font with roundness fixed at its default of 50. Compare their layout and pixels.
  test('the full variable font lays out like Friendly unless roundness changes', async ({ browser, browserName }) => {
    const fonts = { 'AlloVariable.woff2': release('AlloVariable.woff2'), 'AlloVariableFriendly.woff2': release('AlloVariableFriendly.woff2') }
    const lines = { 'text 14px 400': 'font-size:14px', 'text 18px 400': 'font-size:18px', 'heading 24px 650': 'font-size:24px;font-weight:650',
      'display 40px 700': 'font-size:40px;font-weight:700', 'small 12px 400': 'font-size:12px' }
    const body = Object.entries(lines).map(([id, style], i) =>
      `<span id="l${i}" style="${style};justify-self:start">Allo 0123456789 → Ågfiß Жж, ${id}</span>`).join('')
    const paint = async (file, extra = '') => {
      const { context, page } = await open(browser, { css: face(file, '100 900', 'normal') + extra, body, fonts })
      await page.goto(origin + '/')
      await page.evaluate(() => document.fonts.ready)
      const out = {}
      for (const [i, id] of Object.keys(lines).entries()) {
        const line = page.locator('#l' + i)
        out[id] = { box: await line.evaluate(e => { const r = e.getBoundingClientRect(); return [+r.width.toFixed(3), +r.height.toFixed(3)] }), shot: await line.screenshot() }
      }
      await context.close()
      return out
    }
    const full = await paint('AlloVariable.woff2')
    const lite = await paint('AlloVariableFriendly.woff2')
    const round = await paint('AlloVariable.woff2', 'body { font-variation-settings: "ROND" 100 }')
    const result = Object.fromEntries(Object.keys(lines).map(id => [id, { box: lite[id].box, sameBox: full[id].box.join() === lite[id].box.join(),
      samePixels: full[id].shot.equals(lite[id].shot), roundChangesPixels: !round[id].shot.equals(full[id].shot) }]))
    log(browserName, 'full and friendly', result)
    for (const [id, row] of Object.entries(result)) expect(row, id).toMatchObject({ sameBox: true, roundChangesPixels: true })
  })
})
