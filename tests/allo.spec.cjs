// The optional Allo package in allo/. Pages are served from http://alma.test through Playwright routing, so every font
// request is visible and can be held or aborted. Files come from disk. Pages and control stylesheets live in memory.
// See research/typography/allo-package.md for the study these checks are adapted from.
const { test, expect } = require('./fixture.cjs')
const { createHash } = require('node:crypto')
const { existsSync, readdirSync, readFileSync } = require('node:fs')
const { join } = require('node:path')

const root = join(__dirname, '..')
const folder = join(root, 'allo')
const origin = 'http://alma.test'
const log = (browserName, topic, row) => console.log(JSON.stringify({ browserName, topic, ...row }))
const sha = bytes => createHash('sha256').update(bytes).digest('hex')

// fonts/SHA256SUMS and OFL.txt at Allo v1.2.5, commit 966975b.
const pinned = {
  'AlloVariableFriendly.woff2': { bytes: 385428, sha: '4ca1c2d0ea559d193f638f3eefdad054b1eb838866eac115465556120a351ddb' },
  'Allo-Oblique.woff2': { bytes: 75696, sha: '92d778860c99216f46ecd866e93baf2e080df797d7ff0057c8e12bae4b673f1e' },
  'Allo-BoldOblique.woff2': { bytes: 87652, sha: '2205e8d2bb1067169e1df0fafb410dabeba403b07d9389f7dd2d50ce0c61d13f' },
  'OFL.txt': { bytes: 4433, sha: 'abd0d6f604be7d1471efaa0bf89bca030d4a666437bfb507b85974d127902690' },
}
const roman = '/allo/AlloVariableFriendly.woff2', regular = '/allo/Allo-Oblique.woff2', bold = '/allo/Allo-BoldOblique.woff2'
const size = path => pinned[path.replace('/allo/', '')].bytes

// Serve the repository's alma.css and allo/ files and the given in-memory pages. Every request from the context is
// intercepted. Any outside the stand-in origin is aborted and listed in external, which each check asserts is empty.
// hold delays every font response until it settles. block aborts them.
async function open(browser, pages, { hold, block = false, width = 800 } = {}) {
  const context = await browser.newContext({ viewport: { width, height: 600 } })
  const page = await context.newPage()
  const requests = [], failed = [], external = []
  page.on('requestfailed', request => failed.push(new URL(request.url()).pathname))
  await context.route('**/*', async route => {
    const url = route.request().url()
    if (!url.startsWith(origin + '/')) {
      external.push(url)
      return route.abort()
    }
    const path = new URL(url).pathname
    requests.push(path)
    if (path in pages) return route.fulfill({ contentType: path.endsWith('.css') ? 'text/css' : 'text/html', body: pages[path] })
    const file = path === '/alma.css' ? join(root, 'alma.css') : /^\/allo\/[\w-]+\.(css|woff2)$/.test(path) ? join(root, path) : null
    if (!file || !existsSync(file)) return route.abort()
    if (!file.endsWith('.woff2')) return route.fulfill({ contentType: 'text/css', body: readFileSync(file) })
    if (block) return route.abort()
    if (hold) await hold
    return route.fulfill({ contentType: 'font/woff2', body: readFileSync(file) })
  })
  return { context, page, requests, failed, external, fonts: () => requests.filter(path => /\.(woff2?|ttf|otf)$/.test(path)).sort() }
}

// A page two folders deep, as an author's site might have, linking both stylesheets by relative URL.
const nested = '/docs/guides/page.html'
const doc = (body, sheets = ['../../alma.css', '../../allo/allo.css'], extra = '') => '<!doctype html><html lang="en"><meta charset="utf-8"><title>Allo</title>' +
  sheets.map(href => `<link rel="stylesheet" href="${href}">`).join('') + extra + `<body class="page">${body}</body></html>`

const markup = `<p>Alma names Allo first. <em>An emphasised phrase</em> and <strong>strong <em>emphasis</em></strong>.</p>
  <h2>Heading at 650 with <i>emphasis</i></h2><p><button class="button">Button <em>500</em></button></p>
  <p><input class="input" placeholder="Placeholder in italic"></p>`

test('the package holds the pinned files, their licence and one stylesheet', async ({ browser, browserName }) => {
  expect(existsSync(folder), 'allo/ exists').toBe(true)
  expect(readdirSync(folder).sort()).toEqual(['Allo-BoldOblique.woff2', 'Allo-Oblique.woff2', 'AlloVariableFriendly.woff2', 'OFL.txt', 'allo.css'])
  for (const [file, pin] of Object.entries(pinned)) {
    const bytes = readFileSync(join(folder, file))
    expect({ file, bytes: bytes.length, sha: sha(bytes) }).toEqual({ file, ...pin })
  }
  const licence = readFileSync(join(folder, 'OFL.txt'), 'utf8')
  expect(licence).toContain('Copyright 2026 Josh Puckett')
  expect(licence).toContain('Copyright (c) 2016 The Inter Project Authors')
  const css = readFileSync(join(folder, 'allo.css'), 'utf8')
  const notice = css.match(/^\/\*(.*?)\*\//s)?.[1] ?? ''
  for (const words of ['Allo 1.2.5', 'SIL Open Font License', 'OFL.txt', 'allo.joshpuckett.me']) expect(notice).toContain(words)
  // Every URL is a file beside the stylesheet, so the folder can move as a whole.
  expect(css.match(/url\([^)]*\)/g)).toEqual(['url("AlloVariableFriendly.woff2")', 'url("Allo-Oblique.woff2")', 'url("Allo-BoldOblique.woff2")'])

  // The rules as the engine parsed them.
  const { context, page, failed, external } = await open(browser, { '/': doc('<p>Upright</p>', ['alma.css', 'allo/allo.css']) })
  await page.goto(origin + '/')
  const faces = await page.evaluate(() => {
    const sheet = [...document.styleSheets].find(sheet => sheet.href.endsWith('/allo/allo.css'))
    return [...sheet.cssRules].map(rule => rule instanceof CSSFontFaceRule ? Object.fromEntries(
      ['font-family', 'src', 'font-weight', 'font-style', 'font-display'].map(name => [name, rule.style.getPropertyValue(name).replaceAll('"', '')])) : rule.cssText)
  })
  await context.close()
  log(browserName, 'rules', { faces })
  expect(failed).toEqual([])
  expect(external).toEqual([])
  const face = (file, weight, style) => ({ 'font-family': 'Allo', src: `url(${file}) format(woff2)`, 'font-weight': weight, 'font-style': style, 'font-display': 'swap' })
  expect(faces).toEqual([face('AlloVariableFriendly.woff2', '100 900', 'normal'), face('Allo-Oblique.woff2', '400', 'italic'), face('Allo-BoldOblique.woff2', '700', 'italic')])
})

test('the core stylesheet alone requests no fonts', async ({ browser, browserName }) => {
  const { context, page, fonts, external } = await open(browser, { '/': doc(markup, ['alma.css']) })
  await page.goto(origin + '/')
  await page.evaluate(() => document.fonts.ready)
  const faces = await page.evaluate(() => document.fonts.size)
  const family = await page.locator('p').first().evaluate(p => getComputedStyle(p).fontFamily)
  await context.close()
  log(browserName, 'core', { fonts: fonts(), faces, family, external })
  expect(external).toEqual([])
  expect(fonts()).toEqual([])
  expect(faces).toBe(0)
  expect(family).toMatch(/^Allo,/)
})

// The fallback is the rest of the core stack, measured on a copy of the same text.
const fallback = readFileSync(join(root, 'alma.css'), 'utf8').match(/--alma-font: Allo, ([^;]+);/)[1]
const measure = `<div id="allo" style="font-size:24px;width:max-content">The quick brown fox jumps over the lazy dog, 0123456789.</div>
  <div id="fallback" style="font-size:24px;width:max-content;font-family:${fallback}">The quick brown fox jumps over the lazy dog, 0123456789.</div>`
const widths = page => page.evaluate(() => Object.fromEntries(['allo', 'fallback'].map(id =>
  [id, +document.getElementById(id).getBoundingClientRect().width.toFixed(2)])))

test('a nested page loads each face by relative URL only when its text uses it', async ({ browser, browserName }) => {
  const rows = {}
  for (const [name, body] of Object.entries({
    upright: '<h2>Heading</h2><p>Plain <strong>strong</strong> text.</p><p><button class="button">Button</button></p>',
    emphasis: '<p>Plain <em>emphasised</em> text.</p>',
    'strong emphasis': '<h2><strong><em>Light on the Tagus</em></strong></h2>',
    markup,
  })) {
    const { context, page, requests, failed, external, fonts } = await open(browser, { [nested]: doc(body + measure) })
    await page.goto(origin + nested)
    await page.evaluate(() => document.fonts.ready)
    rows[name] = { fonts: fonts(), bytes: fonts().reduce((sum, path) => sum + size(path), 0), sheets: requests.filter(path => path.endsWith('.css')), failed, external, ...await widths(page) }
    await context.close()
  }
  log(browserName, 'lazy faces', rows)
  for (const row of Object.values(rows)) {
    expect(row.sheets).toEqual(['/alma.css', '/allo/allo.css'])
    expect(row.failed).toEqual([])
    expect(row.external).toEqual([])
    expect(Math.abs(row.allo - row.fallback)).toBeGreaterThan(1)
  }
  expect(rows.upright.fonts).toEqual([roman])
  expect(rows.emphasis.fonts).toEqual([regular, roman])
  expect(rows['strong emphasis'].fonts).toEqual([bold, roman])
  expect(rows.markup.fonts).toEqual([bold, regular, roman])
  expect(rows.markup.bytes).toBe(548776)
})

// Each item is painted with the package and with control stylesheets that differ only in their fonts. Pages that share a
// layout paint the same pixels where they use the same face. Chromium can differ by one level of antialiasing in a
// pixel or two on a page of many items, so a pixel counts as different when a channel moves by more than 16 of 255.
// A different face or a synthesised slant moves hundreds of pixels. Weights 400 and 500 use the regular oblique, and 650, 700
// and 900 the bold one. Upright text at five weights, with one sample string
// for all of them, checks the variable roman.
const items = {
  'em 400': ['<em>Allo itálico 400</em>', 400, 'regular'],
  'em 500': ['<em style="font-weight:500">Allo itálico 500</em>', 500, 'regular'],
  'em 650': ['<em style="font-weight:650">Allo itálico 650</em>', 650, 'bold'],
  'em 700': ['<em style="font-weight:700">Allo itálico 700</em>', 700, 'bold'],
  'em 900': ['<em style="font-weight:900">Allo itálico 900</em>', 900, 'bold'],
  'p em': ['<p>Plain text with <em>an emphasised phrase</em>.</p>', 400, 'regular'],
  'p strong em': ['<p><strong>Strong <em>emphasis</em></strong> in text.</p>', 700, 'bold'],
  'button em': ['<p><button class="button"><em>Guardar alterações</em></button></p>', 500, 'regular'],
  'h2 i': ['<h2>Light on <i>the Tagus</i></h2>', 650, 'bold'],
  'h2 strong em': ['<h2><strong><em>Light on the Tagus</em></strong></h2>', 900, 'bold'],
  'input placeholder': ['<p><input class="input" placeholder="Pesquisar alterações"></p>', 400, 'regular'],
}
const upright = [100, 400, 650, 700, 900]
const probe = Object.entries(items).map(([id, [html]], i) => `<div id="i${i}" style="font-size:24px">${html}</div>`).join('') +
  upright.map(w => `<div id="r${w}" style="font-size:24px;font-weight:${w}">Allo roman, the same at every weight</div>`).join('')
const control = faces => faces.map(([file, weight, style]) =>
  `@font-face { font-family: Allo; src: url("${file}") format("woff2"); font-weight: ${weight}; font-style: ${style}; font-display: swap }`).join('\n')
const romanFace = ['AlloVariableFriendly.woff2', '100 900', 'normal']

async function comparer(browser) {
  const context = await browser.newContext()
  const page = await context.newPage()
  const differ = (a, b) => page.evaluate(async images => {
    const pixels = await Promise.all(images.map(async data => {
      const image = new Image()
      image.src = 'data:image/png;base64,' + data
      await image.decode()
      const canvas = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height })
      const context = canvas.getContext('2d')
      context.drawImage(image, 0, 0)
      return context.getImageData(0, 0, image.width, image.height)
    }))
    const [a, b] = pixels
    if (a.width !== b.width || a.height !== b.height) return a.width * a.height
    let count = 0
    for (let i = 0; i < a.data.length; i += 4) {
      if ([0, 1, 2, 3].some(c => Math.abs(a.data[i + c] - b.data[i + c]) > 16)) count++
    }
    return count
  }, [a.toString('base64'), b.toString('base64')])
  return { differ, close: () => context.close() }
}

test('italics paint the drawn obliques and nothing is synthesised', async ({ browser, browserName }) => {
  test.setTimeout(60000)
  // Each control stylesheet sits beside the package so its relative URLs reach the same files.
  const sheets = {
    package: 'allo/allo.css',
    regular: 'allo/control-regular.css',
    bold: 'allo/control-bold.css',
    roman: 'allo/control-roman.css',
  }
  const pages = {
    '/allo/control-regular.css': control([romanFace, ['Allo-Oblique.woff2', '1 1000', 'italic']]),
    '/allo/control-bold.css': control([romanFace, ['Allo-BoldOblique.woff2', '1 1000', 'italic']]),
    '/allo/control-roman.css': control([romanFace]),
  }
  const paint = async (name, synthesis) => {
    const extra = synthesis ? '' : '<style>body { font-synthesis: none }</style>'
    const { context, page, fonts, failed, external } = await open(browser, { ...pages, '/': doc(probe, ['alma.css', sheets[name]], extra) })
    await page.goto(origin + '/')
    await page.evaluate(() => document.fonts.ready)
    const shots = {}, weights = {}, roman = {}
    for (const [i, id] of Object.keys(items).entries()) {
      const target = page.locator(`#i${i}`).locator('em, i, input').first()
      shots[id] = await page.locator(`#i${i}`).screenshot()
      weights[id] = +await target.evaluate(e => getComputedStyle(e, e.matches('input') ? '::placeholder' : null).fontWeight)
    }
    for (const w of upright) {
      shots['roman ' + w] = await page.locator(`#r${w}`).screenshot()
      roman[w] = +await page.locator(`#r${w}`).evaluate(e => { const range = document.createRange(); range.selectNodeContents(e); return range.getBoundingClientRect().width.toFixed(2) })
    }
    const result = { shots, weights, roman, fonts: fonts(), failed, external }
    await context.close()
    return result
  }
  const pkg = await paint('package', true)
  const unsynthesised = await paint('package', false)
  const known = { regular: await paint('regular', true), bold: await paint('bold', true) }
  const romanOnly = await paint('roman', true)
  const romanOnlyNone = await paint('roman', false)

  const { differ, close } = await comparer(browser)
  const rows = {}
  for (const [id, [, weight, face]] of Object.entries(items)) {
    const other = face === 'regular' ? 'bold' : 'regular'
    rows[id] = { weight: pkg.weights[id], expected: weight, face, fromExpected: await differ(pkg.shots[id], known[face].shots[id]),
      fromOther: await differ(pkg.shots[id], known[other].shots[id]), fromUnsynthesised: await differ(pkg.shots[id], unsynthesised.shots[id]) }
  }
  const romanRows = {}
  for (const w of upright) romanRows[w] = { width: pkg.roman[w], fromUnsynthesised: await differ(pkg.shots['roman ' + w], unsynthesised.shots['roman ' + w]) }
  // Negative controls: the roman alone is slanted by synthesis, and that slant is not the drawn oblique.
  const controls = { synthesisFromNone: await differ(romanOnly.shots['em 400'], romanOnlyNone.shots['em 400']),
    synthesisFromDrawn: await differ(romanOnly.shots['em 400'], known.regular.shots['em 400']) }
  await close()
  log(browserName, 'italics', { rows, romanRows, controls, fonts: pkg.fonts })

  for (const result of [pkg, unsynthesised, known.regular, known.bold, romanOnly, romanOnlyNone]) {
    expect(result.failed).toEqual([])
    expect(result.external).toEqual([])
  }
  expect(pkg.fonts).toEqual([bold, regular, roman])
  expect(controls.synthesisFromNone, 'the roman alone is slanted by synthesis').toBeGreaterThan(20)
  expect(controls.synthesisFromDrawn, 'a synthetic slant differs from the drawn oblique').toBeGreaterThan(20)
  for (const [id, row] of Object.entries(rows)) {
    expect(row.weight, id).toBe(row.expected)
    expect(row.fromExpected, id + ' paints the ' + row.face + ' oblique').toBe(0)
    expect(row.fromOther, id + ' differs from the other oblique').toBeGreaterThan(20)
    expect(row.fromUnsynthesised, id + ' is not synthesised').toBe(0)
  }
  // The variable roman draws every weight from 100 to 900 itself: no synthetic bold, and heavier is wider.
  for (const w of upright) expect(romanRows[w].fromUnsynthesised, 'roman ' + w).toBe(0)
  for (let i = 1; i < upright.length; i++) expect(pkg.roman[upright[i]], `roman ${upright[i]} wider than ${upright[i - 1]}`).toBeGreaterThan(pkg.roman[upright[i - 1]])
})

// Upright and italic text are checked apart, so visible upright text cannot hide invisible italics. Ink compares each
// sample with a transparent copy of itself: equal screenshots mean nothing was painted. Metrics compare each sample's
// width with a copy set in the rest of the core stack. font-display: block is the control that proves invisible text
// is detected. Playwright normally waits for web fonts before a screenshot, which would wait for the held response.
const styles = { upright: 'normal', italic: 'italic' }
const sample = 'Readable while Allo loads, 0123456789.'
const loading = Object.entries(styles).map(([name, style]) => {
  const line = (id, extra = '') => `<div id="${id}" style="font-size:24px;width:max-content;font-style:${style}${extra}">${sample}</div>`
  return line(name) + line(name + '-blank', ';color:transparent') + line(name + '-fallback', ';font-family:' + fallback)
}).join('')

// Wait for a condition without depending on how fast the machine is. Returns the last value seen.
async function until(read, done, ms) {
  const start = Date.now()
  let value = await read()
  while (!done(value) && Date.now() - start < ms) value = await read()
  return value
}

async function load(browser, outcome, display) {
  let settle
  const hold = new Promise(resolve => { settle = resolve })
  const css = readFileSync(join(folder, 'allo.css'), 'utf8').replaceAll('font-display: swap', 'font-display: ' + display)
  const sheet = display === 'swap' ? '../../allo/allo.css' : '../../allo/control-block.css'
  const { context, page, fonts, failed, external } = await open(browser, { [nested]: doc(loading, ['../../alma.css', sheet]), '/allo/control-block.css': css },
    { hold, block: outcome === 'failed' })
  const requested = Promise.all([roman, regular].map(path => page.waitForRequest(origin + path)))
  await page.goto(origin + nested, { waitUntil: 'domcontentloaded' })
  await requested
  const state = async () => Object.fromEntries(await Promise.all(Object.keys(styles).map(async name => [name, {
    ink: !(await page.locator('#' + name).screenshot()).equals(await page.locator(`#${name}-blank`).screenshot()),
    width: +(await page.locator('#' + name).evaluate(e => e.getBoundingClientRect().width)).toFixed(2),
    fallback: +(await page.locator(`#${name}-fallback`).evaluate(e => e.getBoundingClientRect().width)).toFixed(2),
  }])))
  const inked = value => Object.values(value).every(row => row.ink)
  const result = { display, outcome }
  if (outcome === 'delayed') {
    // Both runs watch for two seconds after the requests. That is long for swap, which painted within 0.4 seconds here,
    // and inside the three-second block period, so the block control must stay blank throughout.
    const start = Date.now(), first = {}
    result.during = await until(async () => {
      const value = await state()
      for (const name of Object.keys(styles)) if (value[name].ink) first[name] ??= Date.now() - start
      return value
    }, () => display === 'swap' && Object.keys(styles).every(name => name in first), 2000)
    result.first = first
    settle()
  }
  await page.evaluate(() => document.fonts.ready)
  // After a release the samples swap to Allo. After a failure they keep the fallback.
  result.after = await until(state, value => inked(value) && Object.values(value).every(row =>
    outcome === 'delayed' ? Math.abs(row.width - row.fallback) > 1 : Math.abs(row.width - row.fallback) < 0.5), 3000)
  Object.assign(result, { fonts: fonts(), failed: failed.sort(), external })
  await context.close()
  return result
}

test('upright and italic text stay readable while the package is delayed or fails', async ({ browser, browserName }) => {
  test.setTimeout(60000)
  expect(existsSync(join(folder, 'allo.css')), 'allo/allo.css exists').toBe(true)
  const previous = process.env.PW_TEST_SCREENSHOT_NO_FONTS_READY
  process.env.PW_TEST_SCREENSHOT_NO_FONTS_READY = '1'
  try {
    const runs = [await load(browser, 'delayed', 'swap'), await load(browser, 'delayed', 'block'),
      await load(browser, 'failed', 'swap'), await load(browser, 'failed', 'block')]
    log(browserName, 'loading', { runs })
    for (const run of runs) {
      const label = `${run.outcome} with ${run.display}`
      expect(run.fonts, label).toEqual([regular, roman])
      expect(run.failed, label).toEqual(run.outcome === 'failed' ? [regular, roman] : [])
      expect(run.external, label).toEqual([])
      for (const name of Object.keys(styles)) {
        const after = run.after[name]
        // Recovery: Allo once released, the fallback's own metrics once failed, and ink either way.
        expect(after.ink, `${label}, ${name} after`).toBe(true)
        if (run.outcome === 'delayed') expect(Math.abs(after.width - after.fallback), `${label}, ${name} swaps to Allo`).toBeGreaterThan(1)
        else expect(after.width, `${label}, ${name} keeps the fallback`).toBeCloseTo(after.fallback, 0)
        if (run.outcome !== 'delayed') continue
        const during = run.during[name]
        expect(during.width, `${label}, ${name} lays out in the fallback while held`).toBeCloseTo(during.fallback, 0)
        expect(name in run.first, `${label}, ${name} painted while held`).toBe(run.display === 'swap')
        if (run.display === 'swap') expect(run.first[name], `${name} fallback time in ms`).toBeLessThan(1000)
      }
    }
  } finally {
    if (previous === undefined) delete process.env.PW_TEST_SCREENSHOT_NO_FONTS_READY
    else process.env.PW_TEST_SCREENSHOT_NO_FONTS_READY = previous
  }
})

// The complete guide with the package linked after the core stylesheet, as an author would add it.
test('the complete guide requests the roman and the regular oblique', async ({ browser, browserName }) => {
  const guide = readFileSync(join(root, 'styleguide.html'), 'utf8')
  const html = guide.replace('<link rel="stylesheet" href="alma.css">', '$&\n  <link rel="stylesheet" href="allo/allo.css">')
  expect(html).not.toBe(guide)
  const { context, page, fonts, failed, external } = await open(browser, { '/styleguide.html': html }, { width: 1280 })
  await page.goto(origin + '/styleguide.html')
  await page.evaluate(() => document.fonts.ready)
  const bytes = fonts().reduce((sum, path) => sum + size(path), 0)
  await context.close()
  log(browserName, 'guide', { fonts: fonts(), bytes, failed, external })
  expect(failed).toEqual([])
  expect(external).toEqual([])
  expect(fonts()).toEqual([regular, roman])
  expect(bytes).toBe(461124)
})
