// Round C of the CSS review. Accessibility and robustness of the prototype and of the patterns agreed in Rounds A and B.
// Each failure is reproduced in an isolated case of access.html, then every candidate remedy runs on the same content.
// Known failures are asserted as failures. Dimensions and ratios are logged as observations. Do not freeze them as release expectations.
const { test, expect, guide } = require('../../tests/fixture.cjs')
const { chromium, firefox } = require('playwright')
const { execFileSync } = require('node:child_process')
const { mkdtempSync, realpathSync, writeFileSync, existsSync, readFileSync } = require('node:fs')
const { join, dirname, basename } = require('node:path')
const { tmpdir } = require('node:os')
const { pathToFileURL } = require('node:url')

const url = (file, query = '') => pathToFileURL(join(__dirname, file)).href + (query ? '?' + query : '')
// The study pages load the reviewed prototype, so these findings stay reproducible as the framework changes.
const css = readFileSync(join(__dirname, '../review/prototype.css'), 'utf8')
const log = (browserName, topic, row) => console.log(JSON.stringify({ browserName, topic, ...row }))
const nextKey = browserName => browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab'

async function open(page, name, width = 1000, height = 700) {
  await page.setViewportSize({ width, height })
  await page.goto(url('access.html', 'case=' + name))
  await page.evaluate(() => document.fonts.ready)
}

// A browser with a real default or minimum font size. Firefox takes the preference its settings page writes.
// Chromium takes the engine setting that preference feeds. Playwright's WebKit offers neither.
async function withFontPreference(browserName, { size, minimum }, run) {
  if (browserName === 'firefox') {
    const parent = realpathSync(tmpdir())
    const profile = mkdtempSync(join(parent, 'agent-alma-firefox.'))
    const marker = join(profile, '.agent-task-temp')
    writeFileSync(marker, '')
    const firefoxUserPrefs = {}
    if (size) firefoxUserPrefs['font.size.variable.x-western'] = size
    if (minimum) firefoxUserPrefs['font.minimum-size.x-western'] = minimum
    const browser = await firefox.launch({ env: { ...process.env, CFFIXED_USER_HOME: profile }, firefoxUserPrefs })
    try { return await run(browser) } finally {
      await browser.close()
      if (realpathSync(profile) !== profile || dirname(profile) !== parent ||
          !/^agent-alma-firefox\.[a-zA-Z0-9]{6}$/.test(basename(profile)) || !existsSync(marker)) throw new Error('Unrecognised Firefox profile left at ' + profile)
      execFileSync('/usr/bin/trash', ['--stopOnError', profile])
    }
  }
  const settings = [size && 'defaultFontSize=' + size, minimum && 'minimumFontSize=' + minimum].filter(Boolean).join(',')
  const browser = await chromium.launch(settings ? { args: ['--blink-settings=' + settings] } : {})
  try { return await run(browser) } finally { await browser.close() }
}

// Colours of a screenshot, read back in the page. Used to compare what is painted with what is computed.
async function pixels(page, clip, points) {
  const shot = (await page.screenshot({ clip })).toString('base64')
  return page.evaluate(async ({ shot, points }) => {
    const bitmap = await createImageBitmap(await (await fetch('data:image/png;base64,' + shot)).blob())
    const canvas = Object.assign(document.createElement('canvas'), { width: bitmap.width, height: bitmap.height })
    const context = canvas.getContext('2d')
    context.drawImage(bitmap, 0, 0)
    const scale = bitmap.width / points.width
    return points.at.map(([x, y]) => [...context.getImageData(Math.round(x * scale), Math.round(y * scale), 1, 1).data].slice(0, 3))
  }, { shot, points: { ...points, width: clip.width } })
}

const samples = ['black', 'white', '#ee1b0e', '#747474', '#757575', '#767676', '#777777', '#787878']
for (let l = 30; l <= 90; l += 5) for (const c of [0.05, 0.15]) for (let h = 0; h < 360; h += 30) samples.push(`oklch(${l / 100} ${c} ${h})`)

test('links, indicators and boundaries on the surfaces Alma colours', async ({ page, browserName }) => {
  await open(page, 'surface')
  // The page restates the two older colour paths. They must paint what the stylesheet paints with the newer rules removed.
  const restated = await page.evaluate(css => {
    const read = () => [...document.querySelectorAll('.case :is(.card, .button, .input)')].map(el => getComputedStyle(el).backgroundColor + getComputedStyle(el).color).join()
    const style = document.createElement('style')
    document.querySelector('link[rel=stylesheet]').replaceWith(style)
    const real = {}
    for (const path of ['bw', 'fallback']) for (const scheme of ['light', 'dark']) {
      style.textContent = ''
      style.textContent = css
      const layer = [...style.sheet.cssRules].find(rule => rule.name === 'alma.components')
      const support = [...layer.cssRules].find(rule => rule.conditionText?.includes('contrast-color'))
      if (path === 'fallback') layer.deleteRule([...layer.cssRules].indexOf(support))
      else support.deleteRule([...support.cssRules].findIndex(rule => rule.conditionText?.includes('srgb-linear')))
      study.set({ scheme })
      real[path + scheme] = read()
    }
    // Chromium keeps the edited sheet when the same text is assigned again, so empty it first.
    style.textContent = ''
    style.textContent = css
    const out = {}
    for (const path of ['bw', 'fallback']) for (const scheme of ['light', 'dark']) {
      study.set({ path, scheme })
      out[path + scheme] = read() === real[path + scheme]
    }
    return out
  }, css)
  expect(restated).toEqual({ bwlight: true, bwdark: true, fallbacklight: true, fallbackdark: true })

  const fixes = ['', 'link-inherit', 'link-custom', 'ring-halo', 'ring-halo ring-dark', 'border-token', 'border-text', 'border-text-all', 'card-scope']
  const rows = await page.evaluate(fixes => {
    const rows = []
    for (const path of ['', 'bw', 'fallback']) for (const scheme of ['light', 'dark']) for (const fix of fixes) {
      study.set({ path, scheme, fix })
      for (const region of document.querySelectorAll('[data-surface]')) rows.push({ path: path || 'tinted', scheme, fix: fix || 'prototype', surface: region.dataset.surface, ...study.contrast(region) })
    }
    return rows
  }, fixes)
  for (const row of rows) log(browserName, 'surface', row)
  const pick = (fix, path, scheme, surface) => rows.find(row => row.fix === fix && row.path === path && row.scheme === scheme && row.surface === surface)

  // Reproduced. The page's focus colour on a card that keeps its pale colour in the dark scheme.
  expect(pick('prototype', 'tinted', 'dark', 'lavender').link).toBeLessThan(1.5)
  expect(pick('prototype', 'tinted', 'light', 'navy').ring).toBeLessThan(3)
  // New. Without contrast-color() every card is lightened, so even a default card fails in the dark scheme.
  expect(pick('prototype', 'fallback', 'dark', 'default').link).toBeLessThan(3)
  expect(pick('prototype', 'fallback', 'dark', 'default').text).toBeGreaterThanOrEqual(4.5)
  // Reproduced. The field's border is all that marks it on a white page.
  expect(pick('prototype', 'tinted', 'light', 'page').fieldEdge).toBeLessThan(2)
  // New. A coloured card colours its own buttons. The primary one has no fill of its own and a transparent border.
  for (const surface of ['lavender', 'peach', 'grey', 'navy']) {
    expect(pick('prototype', 'tinted', 'light', surface).primaryFill).toBe(1)
    expect(pick('prototype', 'tinted', 'light', surface).primaryEdge).toBe(1)
    expect(pick('card-scope', 'tinted', 'light', surface).primaryFill).toBeGreaterThan(1.2)
  }

  for (const row of rows) {
    const label = JSON.stringify([row.fix, row.path, row.scheme, row.surface])
    // Either remedy gives a link and an indicator the contrast of the card's own text, on every path.
    if (row.fix.startsWith('link-')) {
      expect(row.link, label).toBeGreaterThanOrEqual(4.5)
      expect(row.ring, label).toBeGreaterThanOrEqual(3)
    }
    // Only one of them leaves a default card's link in the page's link colour where the browser can tell the surfaces apart.
    if (row.fix === 'link-custom' && row.surface === 'default' && row.path !== 'fallback') expect(row.link, label).toBe(pick('prototype', row.path, row.scheme, 'default').link)
    // A fixed token cannot follow a coloured surface. A boundary taken from the text colour can, where the text itself has room.
    if (row.fix === 'border-token' && row.scheme === 'light' && row.path === 'tinted') expect(row.fieldEdge >= 3, label).toBe(['page', 'default', 'navy'].includes(row.surface))
    if (row.fix === 'border-text' && row.path === 'tinted') expect(row.fieldEdgeInside >= 3, label).toBe(row.surface !== 'grey')
  }

  // The same questions over the colour sample of the established contrast checks, as a card's colour.
  const sweep = await page.evaluate(samples => {
    const card = document.querySelector('[data-surface="lavender"]')
    const out = []
    for (const path of ['', 'fallback']) for (const scheme of ['light', 'dark'])
      for (const [fix, mix] of [['', ''], ['link-custom', ''], ['link-inherit', ''], ['ring-halo', ''], ['ring-halo ring-dark', ''], ['border-text', '46%'], ['border-text', '62%']]) {
        study.set({ path, scheme, fix })
        document.documentElement.style.setProperty('--edge-mix', mix || null)
        const count = { path: path || 'tinted', scheme, fix: (fix || 'prototype') + (mix ? ' ' + mix : ''), samples: 0, link: 0, ring: 0, field: 0, text: 0, worstLink: 99, worstRing: 99, worstField: 99 }
        for (const sample of samples) {
          card.style.setProperty('--alma-color', sample)
          const c = study.contrast(card)
          const ring = c.halo === null ? c.ring : Math.max(c.ring, c.halo)
          count.samples++
          count.text += c.text < 4.5
          count.link += c.link < 4.5
          count.ring += ring < 3
          count.field += c.fieldEdgeInside < 3
          count.worstLink = Math.min(count.worstLink, c.link)
          count.worstRing = Math.min(count.worstRing, ring)
          count.worstField = Math.min(count.worstField, c.fieldEdgeInside)
        }
        out.push(count)
      }
    document.documentElement.style.removeProperty('--edge-mix')
    card.style.setProperty('--alma-color', '#e2dbff')
    return out
  }, samples)
  for (const row of sweep) {
    log(browserName, 'surface sweep', row)
    expect(row.text, JSON.stringify(row)).toBe(0)
    if (row.fix === 'prototype') expect(row.link).toBeGreaterThan(50)
    if (row.fix.startsWith('link-')) expect(row.link + row.ring, JSON.stringify(row)).toBe(0)
    if (row.fix === 'ring-halo ring-dark') expect(row.ring, JSON.stringify(row)).toBe(0)
  }
})

test('the indicator is painted where and how it was computed', async ({ page, browserName }) => {
  await open(page, 'surface')
  for (const fix of ['', 'link-custom', 'ring-halo ring-dark']) {
    await page.evaluate(fix => study.set({ scheme: 'dark', fix }), fix)
    const link = page.locator('[data-surface="lavender"] a')
    await page.locator('[data-surface="lavender"] .input').focus()
    await page.keyboard.press('Shift+' + nextKey(browserName))
    await page.keyboard.press('Shift+' + nextKey(browserName))
    await page.keyboard.press('Shift+' + nextKey(browserName))
    await expect(link).toBeFocused()
    const box = await link.boundingBox()
    const clip = { x: Math.floor(box.x) - 16, y: Math.floor(box.y) - 16, width: Math.ceil(box.width) + 32, height: Math.ceil(box.height) + 32 }
    const middle = 16 + box.width / 2
    // Above the link: the card, the ring 3px out and 3px wide, then the gap next to the text.
    const [card, ring, gap] = await pixels(page, clip, { at: [[middle, 3], [middle, 16 - 4.5], [middle, 16 - 1.5]] })
    const computed = await link.evaluate(el => ({ ring: study.rgba(getComputedStyle(el).outlineColor).slice(0, 3), card: study.surface(el).slice(0, 3), page: study.rgba(getComputedStyle(document.body).backgroundColor).slice(0, 3) }))
    const ratio = await page.evaluate(([a, b]) => study.ratio(a, b), [ring, card])
    const gapRatio = await page.evaluate(([a, b]) => study.ratio(a, b), [gap, card])
    log(browserName, 'painted indicator', { fix: fix || 'prototype', card, ring, gap, computed, ratio, gapRatio })
    const near = (a, b) => a.every((v, i) => Math.abs(v - b[i]) <= 3)
    expect(near(card, computed.card)).toBe(true)
    expect(near(ring, computed.ring)).toBe(true)
    if (fix === '') expect(ratio).toBeLessThan(1.5)
    if (fix === 'link-custom') expect(ratio).toBeGreaterThanOrEqual(3)
    if (fix.includes('halo')) { expect(near(gap, computed.page)).toBe(true); expect(gapRatio).toBeGreaterThanOrEqual(3) }
  }
})

test('forced colours keep every boundary except the card', async ({ page, browserName }) => {
  await open(page, 'components', 900, 560)
  await page.emulateMedia({ forcedColors: 'active' })
  // Playwright's WebKit reports the media feature and paints author colours all the same. It cannot establish anything here.
  const applied = await page.locator('.button.is-primary').first().evaluate(el => getComputedStyle(el).boxShadow === 'none')
  log(browserName, 'forced colours', { emulated: applied })
  test.skip(!applied, 'This engine does not paint forced colours under emulation')
  for (const scheme of ['light', 'dark']) {
    await page.emulateMedia({ forcedColors: 'active', colorScheme: scheme })
    for (const fix of ['', 'card-edge', 'card-border']) {
      await page.evaluate(fix => { study.set({ fix }); document.activeElement.blur() }, fix)
      // Walk across the start edge of each box and count the colours met. One colour means no visible edge.
      const edges = {}
      for (const [name, selector] of [['card', '.card:not([style])'], ['colouredCard', '.card[style]'], ['primary', '.button.is-primary'], ['button', '.buttons .button'], ['field', '.input'], ['disabled', '.button:disabled']]) {
        const box = await page.locator(selector).first().boundingBox()
        const clip = { x: Math.floor(box.x) - 6, y: Math.floor(box.y + box.height / 2), width: 12, height: 1 }
        const row = await pixels(page, clip, { at: Array.from({ length: 12 }, (_, i) => [i, 0]) })
        edges[name] = new Set(row.map(String)).size
      }
      const button = page.locator('.card .button').first()
      const before = await pixels(page, { x: Math.floor((await button.boundingBox()).x) - 8, y: Math.floor((await button.boundingBox()).y) + 10, width: 8, height: 1 }, { at: Array.from({ length: 8 }, (_, i) => [i, 0]) })
      await button.focus()
      const after = await pixels(page, { x: Math.floor((await button.boundingBox()).x) - 8, y: Math.floor((await button.boundingBox()).y) + 10, width: 8, height: 1 }, { at: Array.from({ length: 8 }, (_, i) => [i, 0]) })
      const indicator = String(before) !== String(after)
      log(browserName, 'forced colours', { scheme, fix: fix || 'prototype', edges, indicator })
      expect(indicator).toBe(true)
      for (const name of ['primary', 'button', 'field', 'disabled']) expect(edges[name], name).toBeGreaterThan(1)
      for (const name of ['card', 'colouredCard']) expect(edges[name] > 1, name + ' ' + fix).toBe(fix !== '')
    }
  }
})

test('states drawn with a shadow or a fill vanish in forced colours', async ({ page, browserName }) => {
  await page.emulateMedia({ forcedColors: 'active' })
  const applied = await page.evaluate(() => getComputedStyle(document.querySelector('#buttons .button')).boxShadow === 'none')
  test.skip(!applied, 'This engine does not paint forced colours under emulation')
  // Photograph one control in both states, with the pointer and the keyboard elsewhere. Identical pictures mean an invisible state.
  const picture = async locator => {
    await page.mouse.move(0, 0)
    await page.evaluate(() => document.activeElement.blur())
    return (await locator.screenshot()).toString('base64')
  }
  const out = {}
  for (const forced of [false, true]) {
    await page.emulateMedia({ forcedColors: forced ? 'active' : 'none' })
    await page.goto(guide)
    const light = page.getByRole('button', { name: 'Light', exact: true })
    await light.click()
    const pressed = await picture(light)
    await page.getByRole('button', { name: 'Dark', exact: true }).click()
    const guideSwitch = pressed === await picture(light)
    await page.goto(url('../layout/page.html', 'bare'))
    const dawn = page.locator('[data-filter="dawn"]')
    await dawn.click()
    const on = await picture(dawn)
    await dawn.click()
    const toggle = on === await picture(dawn)
    const current = page.locator('.pagination [aria-current]')
    const marked = await picture(current)
    await current.evaluate(el => el.removeAttribute('aria-current'))
    const pageNumber = marked === await picture(page.locator('.pagination li:nth-child(2) button'))
    out[forced ? 'forced' : 'ordinary'] = { guideSwitch, toggle, pageNumber }
  }
  log(browserName, 'forced states', out)
  // Each state shows in ordinary colours. In forced colours each pair is the same picture.
  // Alma has no pressed or current style of its own, so each page drew one with a shadow.
  expect(out.ordinary).toEqual({ guideSwitch: false, toggle: false, pageNumber: false })
  // The guide's switch also vanishes in Chromium. Firefox keeps a button face behind the pressed one.
  expect(out.forced.toggle).toBe(true)
  expect(out.forced.pageNumber).toBe(true)
})

test('a long unbroken word, in a text group and everywhere else', async ({ page, browserName }) => {
  await open(page, 'word', 320, 700)
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 700 })
    const rows = await page.evaluate(() => {
      const rows = []
      const urls = /december|editions|first|crossing|limited|edition|tagus|example|https/
      for (const root of ['', '200%']) for (const fix of ['wrap-off', '', 'wrap-break', 'wrap-anywhere']) {
        study.set({ fix, root })
        rows.push({ viewport: innerWidth, root: root || '100%', fix: fix || 'agreed text group', scroll: study.overflow().scroll, past: study.textPast(),
          columns: [...document.querySelectorAll('table tr:first-child th')].map(th => Math.round(th.getBoundingClientRect().width)),
          broken: study.brokenWords().filter(word => !urls.test(word)) })
      }
      return rows
    })
    for (const row of rows) {
      log(browserName, 'long word', row)
      const label = JSON.stringify([row.viewport, row.root, row.fix])
      const flow = ['paragraph', 'list', 'definition', 'regionParagraph', 'regionList', 'groupParagraph', 'groupList']
      // Prototype. Every kind of text runs off the page. Firefox breaks a URL at its slashes, the others do not.
      if (row.fix === 'wrap-off') for (const key of flow) expect(row.past[key], label + key).toBeGreaterThan(40)
      // Agreed. The group is safe. A paragraph beside it in the same page region is not.
      if (row.fix === 'agreed text group') {
        expect(row.past.groupParagraph + row.past.groupList, label).toBe(0)
        expect(row.past.regionParagraph, label).toBeGreaterThan(40)
        expect(row.scroll, label).toBeGreaterThan(100)
      }
      // break-word on all text mends everything in normal flow, splits no ordinary word, and leaves a table and an author's flex row.
      if (row.fix === 'wrap-break') {
        for (const key of [...flow, 'link']) expect(row.past[key], label + key).toBe(0)
        expect(row.past.table, label).toBeGreaterThan(0)
        expect(row.past.flex, label).toBeGreaterThan(100)
        expect(row.broken, label).toEqual([])
      }
      // anywhere on all text removes the scrolling and pays for it inside the table and the flex row.
      if (row.fix === 'wrap-anywhere') {
        expect(row.scroll, label).toBe(0)
        expect(row.broken, label).toEqual(expect.arrayContaining(['Edition', 'Paper', 'Status']))
      }
    }
  }
})

test('ordinary elements with only the stylesheet, at a phone width', async ({ page, browserName }) => {
  await open(page, 'plain', 320, 640)
  const rows = await page.evaluate(() => {
    const rows = []
    const past = selector => Math.max(0, Math.round(document.querySelector(selector).getBoundingClientRect().right - document.documentElement.clientWidth))
    const size = selector => parseFloat(getComputedStyle(document.querySelector(selector)).fontSize)
    for (const root of ['', '200%']) for (const fix of ['', 'field-cap', 'media-cap', 'field-cap media-cap', 'field-cap media-cap edge-page', 'field-cap media-cap edge-auto', 'field-cap media-cap edge-body']) {
      study.set({ fix, root })
      document.querySelector('.case a').focus()
      rows.push({ root: root || '100%', fix: fix || 'prototype', scroll: study.overflow().scroll, field: past('#plain-name'), image: past('img'),
        text: Math.round(document.querySelector('h1').getBoundingClientRect().left * 10) / 10, band: Math.round(document.querySelector('.case header').getBoundingClientRect().left * 10) / 10,
        hidden: study.focusRing().hidden, fonts: { body: size('body'), input: size('#plain-name'), button: size('.case button'), select: size('select'), textarea: size('textarea') } })
    }
    return rows
  })
  for (const row of rows) {
    log(browserName, 'ordinary', row)
    const label = JSON.stringify([row.root, row.fix])
    const fixes = row.fix.split(' ')
    // An image wider than the phone scrolls the page sideways. So does a text field once the text is enlarged.
    expect(row.image > 0, label).toBe(!fixes.includes('media-cap'))
    if (row.root === '200%') expect(row.field > 0, label).toBe(!fixes.includes('field-cap'))
    if (fixes.includes('media-cap') && fixes.includes('field-cap')) expect(row.scroll, label).toBe(0)
    // Round A's edge. Text starts at 0 and the indicator loses its 6px, unless the content sits in a page region.
    const inset = fixes.some(fix => fix.startsWith('edge-'))
    expect(row.hidden, label).toBe(inset ? 0 : 6)
    // The counterexample to an automatic inset: the band that was meant to reach the edge no longer does.
    expect(row.band, label).toBe(fixes.includes('edge-auto') || fixes.includes('edge-body') ? row.text : 0)
    // The reset passes the page's font size to buttons and inputs only. A select and a textarea keep the browser's own.
    expect(row.fonts.input, label).toBe(row.fonts.body)
    expect(row.fonts.select, label).toBeLessThan(14)
    expect(row.fonts.textarea, label).toBeLessThan(14)
  }
})

test('the agreed patterns mirror exactly from left-to-right to right-to-left', async ({ page, browserName }) => {
  test.setTimeout(120_000)
  await open(page, 'patterns')
  for (const width of [320, 390, 700, 1100, 1440]) {
    await page.setViewportSize({ width, height: 800 })
    for (const root of ['', '200%']) {
      const [ltr, rtl, arabic] = await page.evaluate(root => [{}, { dir: 'rtl' }, { dir: 'rtl', lang: 'ar' }].map(options => {
        study.set({ ...options, root })
        return { geometry: study.geometry(), scroll: study.overflow().scroll, over: study.overflow().over, clipped: study.clipped(), order: study.order() }
      }), root)
      // The largest difference between two readings, number by number.
      const apart = (a, b) => typeof a === 'number' ? Math.abs(a - b) : Math.max(0, ...Object.keys(a).map(key => apart(a[key], b[key])))
      for (const key of Object.keys(ltr.geometry)) if (apart(ltr.geometry[key], rtl.geometry[key]) > 0.6) log(browserName, 'right to left differs', { width, key, ltr: ltr.geometry[key], rtl: rtl.geometry[key] })
      log(browserName, 'right to left', { width, root: root || '100%', apart: apart(ltr.geometry, rtl.geometry), scroll: [ltr.scroll, rtl.scroll, arabic.scroll],
        clipped: arabic.clipped, disorder: [ltr.order.disorder, rtl.order.disorder, arabic.order.disorder], fields: arabic.geometry.fields.map(f => f.size) })
      // Distances from the inline start and end are the same numbers in both directions.
      expect(apart(ltr.geometry, rtl.geometry)).toBeLessThanOrEqual(0.6)
      for (const reading of [ltr, rtl, arabic]) {
        expect(reading.scroll).toBe(0)
        expect(reading.over).toBeLessThanOrEqual(0.5)
        expect(reading.clipped).toEqual([])
        expect(reading.order.disorder).toEqual([])
      }
    }
  }
  // The keyboard follows the source, and every indicator shows in full, in Arabic on a phone.
  await page.setViewportSize({ width: 320, height: 800 })
  await page.evaluate(() => { study.set({ dir: 'rtl', lang: 'ar' }); document.activeElement.blur() })
  const stops = []
  for (let i = 0; i < 30; i++) {
    await page.keyboard.press(nextKey(browserName))
    const stop = await page.evaluate(() => study.focusRing())
    if (!stop || stops.some(seen => seen.index === stop.index)) break
    stops.push(stop)
  }
  log(browserName, 'right to left keyboard', { stops: stops.length, hidden: stops.filter(stop => stop.hidden > 0.5).map(stop => [stop.name, stop.hidden, stop.by]) })
  expect(stops.length).toBeGreaterThanOrEqual(12)
  expect(stops.map(stop => stop.index)).toEqual(stops.map(stop => stop.index).sort((a, b) => a - b))
  expect(stops.filter(stop => stop.hidden > 0.5)).toEqual([])
})

test('the Round A and B study pages in right-to-left', async ({ page, browserName }) => {
  test.setTimeout(120_000)
  for (const [file, query, options] of [['../layout/page.html', 'bare', { build: 'grid', results: '3' }], ['../layout/dashboard.html', 'bare', { build: 'wrap', stack: 'tuned' }], ['../layout/rows.html', 'bare', { build: 'intrinsic' }]]) {
    await page.goto(url(file, query))
    await page.evaluate(() => document.fonts.ready)
    for (const width of [320, 390, 768, 1100, 1440]) {
      await page.setViewportSize({ width, height: 900 })
      const row = await page.evaluate(options => {
        const read = () => {
          const view = document.documentElement.clientWidth
          let worst = 0
          for (const el of document.querySelectorAll('#page *')) {
            if (!el.getClientRects().length || el.closest('.visually-hidden') || el.closest('svg') && el.tagName !== 'svg') continue
            const b = el.getBoundingClientRect()
            worst = Math.max(worst, b.right - view, -b.left)
          }
          return { scroll: document.documentElement.scrollWidth - view, over: Math.round(worst * 10) / 10 }
        }
        study.set(options)
        const ltr = read()
        document.documentElement.dir = 'rtl'
        const rtl = read()
        const starts = [...document.querySelectorAll('#page :is(h1, .heading h1, .frame, .results, .row)')].filter(el => el.getClientRects().length).map(el => Math.round(document.documentElement.clientWidth - el.getBoundingClientRect().right))
        document.documentElement.removeAttribute('dir')
        return { ltr, rtl, starts: [...new Set(starts)] }
      }, options)
      log(browserName, 'studies right to left', { file, width, ...row })
      expect(row.rtl.scroll, file + width).toBe(0)
      expect(row.rtl.over, file + width).toBeLessThanOrEqual(0.5)
    }
  }
})

test('vertical writing follows the patterns and stops at the prototype’s fixed sizes', async ({ page, browserName }) => {
  await open(page, 'patterns', 900, 700)
  const rows = await page.evaluate(() => {
    const rows = []
    for (const [name, options] of [['agreed controls', {}], ['prototype controls', { ctl: 'proto' }], ['prototype controls, logical sizes', { ctl: 'proto', fix: 'logical' }], ['agreed controls, logical sizes', { fix: 'logical' }]]) {
      study.set({ mode: 'vertical-rl', lang: 'ja', ...options })
      const g = study.geometry()
      const root = document.documentElement
      rows.push({ name, extent: g.extent, inlineOverflow: root.scrollHeight - root.clientHeight, brand: g.brand.start, title: g.title.start, bleed: [g.bleed.start, g.bleed.end],
        fields: g.fields.map(f => f.size), inputs: g.inputs.map(i => [i.size, i.thick]), buttons: g.buttons.map(b => [b.size, b.thick]), clipped: study.clipped(), disorder: study.order().disorder })
    }
    return rows
  })
  for (const row of rows) {
    log(browserName, 'vertical', row)
    // Page lines hold in every variant: one inset at the block-start of the line, and a figure that reaches both ends.
    expect(row.brand, row.name).toBe(row.title)
    expect(row.bleed, row.name).toEqual([0, 0])
    expect(row.disorder, row.name).toEqual([])
  }
  const pick = name => rows.find(row => row.name === name)
  // A field should run the length of its item. The prototype's height stops it at 2.5em and its labels leave their buttons.
  for (const [length] of pick('prototype controls').inputs) expect(length).toBe(40)
  expect(pick('prototype controls').clipped.length).toBeGreaterThan(0)
  // The agreed minimum fixes the buttons. The field still has a physical width of 100%, which Firefox reads as its thickness:
  // the field keeps its own length and runs past a short item. Logical sizes settle it in all three engines.
  expect(pick('agreed controls').clipped).toEqual([])
  expect(pick('agreed controls').inlineOverflow > 0).toBe(browserName === 'firefox')
  const logical = pick('agreed controls, logical sizes')
  expect(logical.inlineOverflow).toBe(0)
  for (const [i, field] of logical.fields.entries()) expect(logical.inputs[i][0]).toBe(field)
})

test('reading and keyboard order while a row wraps unevenly, in both directions', async ({ page, browserName }) => {
  test.setTimeout(180_000)
  await page.setViewportSize({ width: 1700, height: 900 })
  await page.goto(url('../layout/dashboard.html', 'bare'))
  await page.evaluate(() => document.fonts.ready)
  const found = await page.evaluate(() => {
    const out = []
    const lines = row => {
      const items = [...row.children].filter(el => el.getClientRects().length)
      const tops = items.map(el => Math.round(el.getBoundingClientRect().top))
      return items.map((el, i) => (i && tops[i] !== tops[i - 1] ? '/' : '') + (el.classList.contains('lead') ? 'H' : 'o')).join('')
    }
    for (const dir of ['ltr', 'rtl']) for (const panels of ['all', 'four']) for (const lead of ['middle', 'first', 'last']) {
      study.set({ build: 'wrap', stack: 'tuned', panels, lead, limit: '100%' })
      document.documentElement.dir = dir
      const shapes = new Set()
      let disorder = 0
      let uneven = 0
      for (let width = 320; width <= 1600; width += 16) {
        study.resize(width)
        for (const row of Object.values(study.rows)) {
          const shape = lines(row)
          shapes.add(row.dataset.row + ' ' + shape)
          const counts = shape.split('/').map(line => line.length)
          if (counts.length > 1 && new Set(counts).size > 1) uneven++
          const items = [...row.children].filter(el => el.getClientRects().length).map(el => el.getBoundingClientRect())
          for (let i = 1; i < items.length; i++) {
            const [a, b] = [items[i - 1], items[i]]
            const below = b.top >= a.bottom - 1
            const after = dir === 'rtl' ? b.right <= a.left + 1 : b.left >= a.right - 1
            if (!(below || (Math.abs(b.top - a.top) < 1 && after))) disorder++
          }
        }
      }
      out.push({ dir, panels, lead, shapes: shapes.size, uneven, disorder })
    }
    document.documentElement.removeAttribute('dir')
    return out
  })
  for (const row of found) {
    log(browserName, 'uneven order', row)
    expect(row.uneven, JSON.stringify(row)).toBeGreaterThan(0)
    expect(row.disorder, JSON.stringify(row)).toBe(0)
  }
  // Walk the keyboard through one uneven arrangement in each direction: a neighbour, the half, then the other neighbour alone below.
  for (const dir of ['ltr', 'rtl']) {
    await page.evaluate(dir => { study.set({ build: 'wrap', stack: 'tuned', width: '760' }); document.documentElement.dir = dir; document.activeElement.blur() }, dir)
    await page.locator('#page').evaluate(el => { el.tabIndex = -1; el.focus(); el.removeAttribute('tabindex') })
    const stops = []
    for (let i = 0; i < 30; i++) {
      await page.keyboard.press(nextKey(browserName))
      const stop = await page.evaluate(() => {
        const el = document.activeElement
        if (!el || el === document.body) return null
        const b = el.getBoundingClientRect()
        // Focus scrolls the page, so measure from the top of the document.
        return { index: [...document.querySelectorAll('*')].indexOf(el), top: Math.round(b.top + scrollY), left: Math.round(b.left), right: Math.round(b.right), bottom: Math.round(b.bottom + scrollY), name: (el.textContent || el.value || '').trim().slice(0, 20) }
      })
      if (!stop || stops.some(seen => seen.index === stop.index)) break
      stops.push(stop)
    }
    const backwards = stops.filter((stop, i) => i && !(stop.top >= stops[i - 1].bottom - 1 || (stop.top < stops[i - 1].bottom && (dir === 'rtl' ? stop.right <= stops[i - 1].right + 1 : stop.left >= stops[i - 1].left - 1))))
    log(browserName, 'uneven keyboard', { dir, stops: stops.length, backwards: backwards.map(stop => stop.name), walk: stops.map(s => [s.name, s.left, s.top, s.right, s.bottom]) })
    expect(stops.length).toBeGreaterThanOrEqual(8)
    expect(stops.map(stop => stop.index)).toEqual(stops.map(stop => stop.index).sort((a, b) => a - b))
    expect(backwards).toEqual([])
  }
})

// The text spacing a reader may impose, from WCAG 1.4.12. A bookmarklet or user stylesheet does exactly this.
const spacing = '* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important } p { margin-block-end: 2em !important }'

test('text spacing set by the reader', async ({ page, browserName }) => {
  const rows = []
  for (const [name, width, ctl] of [['patterns', 320, ''], ['patterns', 320, 'proto'], ['patterns', 1100, ''], ['components', 320, ''], ['surface', 320, '']]) {
    await open(page, name, width, 800)
    await page.evaluate(ctl => study.set({ ctl }), ctl)
    await page.addStyleTag({ content: spacing })
    rows.push({ page: name + (ctl ? ' with prototype controls' : ''), width, ...(await page.evaluate(() => ({ scroll: study.overflow().scroll, culprit: study.overflow().culprit, clipped: study.clipped() }))) })
  }
  for (const width of [320, 375, 1280]) {
    await page.setViewportSize({ width, height: 800 })
    await page.goto(guide)
    await page.addStyleTag({ content: spacing })
    rows.push({ page: 'guide', width, ...(await page.evaluate(() => {
      const range = document.createRange()
      const clipped = [...document.querySelectorAll('.preview :is(.button, button)')].filter(b => { range.selectNodeContents(b); const [t, r] = [range.getBoundingClientRect(), b.getBoundingClientRect()]; return t.right > r.right + 0.5 || t.bottom > r.bottom + 0.5 }).map(b => b.textContent)
      const past = [...document.querySelectorAll('.preview *')].filter(el => el.getBoundingClientRect().right > document.documentElement.clientWidth + 0.5).map(el => el.tagName + ' ' + el.textContent.trim().slice(0, 16))
      return { scroll: document.documentElement.scrollWidth - document.documentElement.clientWidth, clipped, past: past.slice(0, 4) }
    })) })
  }
  for (const row of rows) {
    log(browserName, 'text spacing', row)
    // The agreed rules lose nothing. The prototype's single-line button runs off a phone.
    if (row.page === 'patterns' || row.page === 'components' || row.page === 'surface') { expect(row.scroll, row.page).toBe(0); expect(row.clipped, row.page).toEqual([]) }
  }
})

test('zoom to 200% and 400% of a 1280px window, modelled as a narrower viewport at a higher pixel ratio', async ({ browser, browserName }) => {
  test.setTimeout(120_000)
  // This reproduces what full-page zoom does to layout: fewer CSS pixels across, the same root size, more device pixels each.
  // It is not the browser's own zoom control, and it says nothing about text-only zoom.
  for (const [zoom, width, height] of [[200, 640, 512], [400, 320, 256]]) {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: zoom / 100 })
    const page = await context.newPage()
    for (const [name, address] of [['patterns', url('access.html', 'case=patterns')], ['page study', url('../layout/page.html', 'bare&build=grid')], ['dashboard study', url('../layout/dashboard.html', 'bare&build=wrap&stack=tuned')],
      ['rows study', url('../layout/rows.html', 'bare&build=intrinsic')], ['ordinary HTML', url('access.html', 'case=plain')], ['guide', guide]]) {
      await page.goto(address)
      await page.evaluate(() => document.fonts.ready)
      const row = await page.evaluate(() => {
        const view = document.documentElement.clientWidth
        const scope = document.querySelector('#page, .case, main')
        const past = [...scope.querySelectorAll('*')].filter(el => el.getClientRects().length && !el.closest('.visually-hidden, svg, .nav') && el.getBoundingClientRect().right > view + 0.5)
        return { view, ratio: devicePixelRatio, scroll: document.documentElement.scrollWidth - view, past: past.slice(0, 3).map(el => el.tagName.toLowerCase() + ' ' + (el.id || el.className || '').toString().slice(0, 18)) }
      })
      log(browserName, 'zoom', { zoom, name, ...row })
      // Everything agreed in Rounds A and B reflows. Ordinary HTML and the guide are the prototype, and they do not.
      if (name.endsWith('study') || name === 'patterns') expect(row.scroll, name + zoom).toBe(0)
      if (name === 'ordinary HTML' && zoom === 400) expect(row.scroll, name + zoom).toBeGreaterThan(0)
    }
    await context.close()
  }
})

test('a real font-size preference against the root size the studies set in CSS', async ({ browserName }) => {
  test.setTimeout(240_000)
  test.skip(browserName === 'webkit', 'Playwright’s WebKit has no default or minimum font size setting to drive')
  const pages = [['patterns', url('access.html', 'case=patterns'), '.case'], ['page study', url('../layout/page.html', 'bare&build=grid&results=3'), '#page'],
    ['dashboard study', url('../layout/dashboard.html', 'bare&build=wrap&stack=tuned'), '#page'], ['rows study', url('../layout/rows.html', 'bare&build=intrinsic'), '#page'], ['guide', guide, 'main']]
  // Every box in the page, so two renderings can be compared without choosing what matters.
  const boxes = scope => [...document.querySelector(scope).querySelectorAll('*')].filter(el => el.getClientRects().length && !el.closest('svg')).map(el => {
    const b = el.getBoundingClientRect()
    return [b.left, b.top, b.width, b.height].map(v => Math.round(v))
  })
  const read = async (browser, address, scope, width, rootSize) => {
    const context = await browser.newContext({ viewport: { width, height: 900 } })
    const page = await context.newPage()
    await page.goto(address)
    await page.evaluate(() => document.fonts.ready)
    if (rootSize) await page.evaluate(size => { document.documentElement.style.fontSize = size; dispatchEvent(new Event('resize')) }, rootSize)
    const row = await page.evaluate(new Function('scope', `const boxes = ${boxes.toString()}; const root = document.documentElement
      return { root: getComputedStyle(root).fontSize, scroll: root.scrollWidth - root.clientWidth, boxes: boxes(scope),
        media: matchMedia('(min-width: 60em)').matches, select: getComputedStyle(document.querySelector('select') || root).fontSize }`), scope)
    await context.close()
    return row
  }
  for (const size of [20, 32]) {
    await withFontPreference(browserName, { size }, async preferred => {
      await withFontPreference(browserName, {}, async ordinary => {
        for (const [name, address, scope] of pages) for (const width of [320, 1031, 1440]) {
          const real = await read(preferred, address, scope, width)
          const proxy = await read(ordinary, address, scope, width, size / 16 * 100 + '%')
          const moved = real.boxes.length !== proxy.boxes.length ? -1 : real.boxes.filter((box, i) => box.some((v, j) => Math.abs(v - proxy.boxes[i][j]) > 1)).length
          log(browserName, 'font preference', { size, name, width, root: real.root, scroll: real.scroll, proxyScroll: proxy.scroll, boxes: real.boxes.length, moved, media60em: [real.media, proxy.media] })
          expect(real.root).toBe(size + 'px')
          // The agreed patterns use rem and em throughout, so the earlier rounds' root size stood in for the preference exactly.
          if (name !== 'guide') expect(moved, name + width).toBe(0)
          if (name !== 'guide') expect(real.scroll, name + width).toBe(0)
          // A media query in em follows the preference and ignores the author's root rule. Alma has none. The guide's are in px.
          if (width === 1440 && size === 32) expect([real.media, proxy.media]).toEqual([false, true])
        }
      })
    })
  }
})

test('the guide with a 32px font preference, and the smallest changes that let it reflow', async ({ browserName }) => {
  test.setTimeout(120_000)
  test.skip(browserName === 'webkit', 'Playwright’s WebKit has no default font size setting to drive')
  const trial = {
    prototype: '',
    'field capped': '.preview input:not([class]) { max-inline-size: 100% }',
    'chapter decides': '.chapter { container-type: inline-size } .example { grid-template-columns: minmax(0, 1fr) } .source { border: 0; border-top: 1px solid var(--line); border-radius: 0 0 14px 14px }' +
      '@container (inline-size > 44rem) { .example:not(.wide) { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) } .example:not(.wide) .source { border: 0; border-left: 1px solid var(--line); border-radius: 0 14px 14px 0 } }',
  }
  trial.both = trial['field capped'] + trial['chapter decides']
  await withFontPreference(browserName, { size: 32 }, async browser => {
    const context = await browser.newContext({ viewport: { width: 1031, height: 900 } })
    const page = await context.newPage()
    for (const [name, content] of Object.entries(trial)) for (const width of [320, 390, 800, 801, 1030, 1031, 1280, 1440]) {
      await page.setViewportSize({ width, height: 900 })
      await page.goto(guide)
      if (content) await page.addStyleTag({ content })
      const row = await page.evaluate(() => {
        const preview = document.querySelector('#name').closest('.preview')
        const [p, i] = [preview.getBoundingClientRect(), document.querySelector('#name').getBoundingClientRect()]
        const style = getComputedStyle(preview)
        const sizes = selector => parseFloat(getComputedStyle(document.querySelector(selector)).fontSize)
        return { scroll: document.documentElement.scrollWidth - document.documentElement.clientWidth, preview: Math.round(p.width), field: Math.round(i.width),
          past: Math.max(0, Math.round(i.right - (p.right - parseFloat(style.paddingRight)))), panes: getComputedStyle(preview.parentElement).gridTemplateColumns.split(' ').length,
          text: { button: sizes('#buttons .button'), nav: sizes('.nav a'), note: sizes('.note'), source: sizes('.source pre') } }
      })
      log(browserName, 'guide reflow', { trial: name, width, ...row })
      // This test opens the live guide. Until 21 December 2026 its own text did not follow the reader: navigation
      // stayed at 15 or 14px, notes at 15px and source at 13px, and 1031px still showed two panes. The seventh
      // implementation step moved the guide's text to rem and its layout changes to em, so all of it doubles and
      // every width here is laid out as half as many pixels of ordinary text would be.
      if (name === 'prototype') expect(row.text).toEqual({ button: 32, nav: 28, note: 30, source: 26 })
      if (name === 'prototype' && width === 1031) expect(row.panes).toBe(1)
      // This test opens the live guide. Until 20 December 2026 the plain field left its preview at 1031px, by 130px
      // in Firefox and 22px in Chromium, and the page scrolled at 320px. The first implementation step capped
      // fields in the reset, so every trial now fits, the unchanged guide included.
      expect(row.past, name + width).toBe(0)
      expect(row.scroll, name + width).toBe(0)
    }
    await context.close()
  })
})

test('a minimum font size against a fixed control height', async ({ browserName }) => {
  test.skip(browserName === 'webkit', 'Playwright’s WebKit has no minimum font size setting to drive')
  await withFontPreference(browserName, { minimum: 24 }, async browser => {
    const page = await browser.newPage({ viewport: { width: 700, height: 500 } })
    await page.goto(url('access.html', 'case=components'))
    await page.evaluate(() => document.fonts.ready)
    for (const ctl of ['proto', 'agreed']) {
      const row = await page.evaluate(ctl => {
        study.set({ ctl })
        const range = document.createRange()
        const out = { ctl }
        for (const size of ['is-small', '']) {
          const button = document.querySelector('.buttons .button')
          button.className = 'button ' + size
          range.selectNodeContents(button)
          const [text, box] = [range.getBoundingClientRect(), button.getBoundingClientRect()]
          out[size || 'normal'] = { computed: getComputedStyle(button).fontSize, glyphs: Math.round(text.height), box: Math.round(box.height), outside: Math.max(0, Math.round(text.bottom - box.bottom + (box.top - text.top))) }
        }
        return out
      }, ctl)
      log(browserName, 'minimum font size', row)
      // The agreed minimum always holds the label. A fixed 2.5em of a 12px font does not hold 24px glyphs.
      if (ctl === 'agreed') expect(row['is-small'].outside).toBe(0)
    }
  })
})

test('the guide from the keyboard: order, clipped indicators and text contrast', async ({ page, browserName }) => {
  test.setTimeout(120_000)
  const ring = () => {
    const el = document.activeElement
    if (!el || el === document.body) return null
    const style = getComputedStyle(el)
    const reach = style.outlineStyle === 'none' ? 0 : parseFloat(style.outlineWidth) + Math.max(0, parseFloat(style.outlineOffset))
    const b = el.getBoundingClientRect()
    let hidden = Math.max(reach - b.left, b.right + reach - document.documentElement.clientWidth, 0)
    let by = hidden > 0 ? 'viewport' : ''
    for (let parent = el.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
      const s = getComputedStyle(parent)
      if (s.overflowX === 'visible' && s.overflowY === 'visible') continue
      const p = parent.getBoundingClientRect()
      const cut = Math.max(p.left - (b.left - reach), b.right + reach - p.right, p.top - (b.top - reach), b.bottom + reach - p.bottom)
      if (cut > hidden) [hidden, by] = [cut, parent.className || parent.tagName]
    }
    const bar = document.querySelector('.bar').getBoundingClientRect()
    return { index: [...document.querySelectorAll('*')].indexOf(el), name: (el.getAttribute('aria-label') || el.textContent || el.id).trim().slice(0, 18), reach, hidden: Math.round(hidden * 10) / 10, by,
      covered: el.closest('.bar, .nav') ? 0 : Math.max(0, Math.round(bar.bottom - (b.top - reach))) }
  }
  for (const width of [375, 1280]) {
    await page.setViewportSize({ width, height: 800 })
    await page.goto(guide)
    const stops = []
    for (let i = 0; i < 90; i++) {
      await page.keyboard.press(nextKey(browserName))
      const stop = await page.evaluate(ring)
      if (!stop || stops.some(seen => seen.index === stop.index)) break
      stops.push(stop)
    }
    const cut = stops.filter(stop => stop.hidden > 0.5)
    log(browserName, 'guide keyboard', { width, stops: stops.length, cut: cut.length, by: [...new Set(cut.map(stop => stop.by))], worst: Math.max(0, ...cut.map(stop => stop.hidden)), covered: stops.filter(stop => stop.covered > 0).map(stop => stop.name) })
    expect(stops.length).toBeGreaterThan(40)
    expect(stops.map(stop => stop.index)).toEqual(stops.map(stop => stop.index).sort((a, b) => a - b))
    expect(stops.every(stop => stop.reach === 6)).toBe(true)
  }
  // Text contrast of the whole guide in both schemes, measured as the colour of each text node against the first opaque background behind it.
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto(guide)
  const low = await page.evaluate(() => {
    document.querySelector('details').open = true
    const ink = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
    const rgba = colour => { ink.clearRect(0, 0, 1, 1); ink.fillStyle = colour; ink.fillRect(0, 0, 1, 1); return [...ink.getImageData(0, 0, 1, 1).data] }
    const lum = c => { const [r, g, b] = c.map(v => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4 }); return 0.2126 * r + 0.7152 * g + 0.0722 * b }
    const out = []
    for (const scheme of ['light', 'dark']) {
      document.documentElement.style.colorScheme = scheme
      const seen = new Set()
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const el = node.parentElement
        if (!node.data.trim() || !el.getClientRects().length || el.closest('script, style, :disabled') || seen.has(el)) continue
        seen.add(el)
        let ground = null
        for (let e = el; e && !ground; e = e.parentElement) { const c = rgba(getComputedStyle(e).backgroundColor); if (c[3] > 250) ground = c }
        const [a, b] = [lum(rgba(getComputedStyle(el).color)), lum(ground || rgba(scheme === 'dark' ? 'black' : 'white'))]
        const ratio = Math.round((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) * 100) / 100
        if (ratio < 4.5) out.push({ scheme, ratio, text: node.data.trim().slice(0, 20), where: el.className || el.tagName })
      }
    }
    return out
  })
  log(browserName, 'guide contrast', { low })
})

test('layout classes leave the accessibility tree alone', async ({ page, browserName }) => {
  await open(page, 'patterns', 700, 800)
  const withLayout = await page.locator('.case').ariaSnapshot()
  // The same markup with the study's stylesheet off: no page lines, no text group, no row.
  await page.evaluate(() => { document.querySelector('style').disabled = true })
  const without = await page.locator('.case').ariaSnapshot()
  await page.evaluate(() => { document.querySelector('style').disabled = false; study.set({ dir: 'rtl', lang: 'ar' }) })
  const lines = withLayout.split('\n').length
  log(browserName, 'accessibility tree', { lines, same: withLayout === without })
  // This is the tree a screen reader is given. It is not what a screen reader says.
  expect(withLayout).toBe(without)
  expect(lines).toBeGreaterThan(25)
})

test('print: what a sheet keeps, in Chromium', async ({ page, browserName }, testInfo) => {
  test.skip(browserName !== 'chromium', 'Only Chromium can write a PDF through Playwright')
  // The darkest ink in the title and opening paragraph of the printed sheet, read from the PDF itself.
  // Emulating print media on screen is not enough: it kept the dark scheme where the real PDF did not.
  const sheet = async (name, { scheme = 'light', chosen = '', fix = '', cards = 0 } = {}) => {
    await open(page, 'patterns', 1000, 700)
    await page.emulateMedia({ colorScheme: scheme })
    await page.evaluate(({ chosen, fix, cards }) => {
      study.set({ scheme: chosen, fix })
      const grid = document.querySelector('.grid')
      for (let i = 0; i < cards; i++) grid.append(grid.children[i % 3].cloneNode(true))
    }, { chosen, fix, cards })
    const file = testInfo.outputPath(name + '.pdf')
    await page.pdf({ path: file, format: 'A4', printBackground: false })
    execFileSync('pdftoppm', ['-r', '50', '-png', '-singlefile', file, file.replace(/\.pdf$/, '')], { stdio: 'ignore' })
    const png = readFileSync(file.replace(/\.pdf$/, '.png')).toString('base64')
    const ink = await page.evaluate(async png => {
      const bitmap = await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob())
      const canvas = Object.assign(document.createElement('canvas'), { width: bitmap.width, height: bitmap.height })
      const context = canvas.getContext('2d')
      context.drawImage(bitmap, 0, 0)
      const { data, width } = context.getImageData(Math.round(bitmap.width * 0.02), Math.round(bitmap.height * 0.07), Math.round(bitmap.width * 0.58), Math.round(bitmap.height * 0.14))
      let darkest = [255, 255, 255]
      for (let i = 0; i < data.length; i += 4) if (data[i] + data[i + 1] + data[i + 2] < darkest[0] + darkest[1] + darkest[2]) darkest = [data[i], data[i + 1], data[i + 2]]
      return { darkest, ratio: study.ratio([...darkest, 255], [255, 255, 255, 255]), width }
    }, png)
    const sheets = Number(/Pages:\s+(\d+)/.exec(execFileSync('pdfinfo', [file], { encoding: 'utf8' }))[1])
    const words = execFileSync('pdftotext', [file, '-'], { encoding: 'utf8' }).split(/\s+/).filter(Boolean).length
    const row = { name, sheets, words, ...ink }
    log(browserName, 'print', row)
    return row
  }
  const light = await sheet('follows the system, light')
  const dark = await sheet('follows the system, dark', { scheme: 'dark' })
  const chosen = await sheet('the page chose dark', { chosen: 'dark' })
  const long = await sheet('fifteen cards', { cards: 12 })
  const kept = await sheet('fifteen cards kept whole', { cards: 12, fix: 'print-keep' })
  // A page that follows the system prints in the light scheme, with every word.
  expect(dark.darkest).toEqual(light.darkest)
  expect(light.ratio).toBeGreaterThanOrEqual(7)
  expect(dark.words).toBe(light.words)
  // A page that set the dark scheme itself, as the guide's switch does, prints pale text on white paper.
  expect(chosen.ratio).toBeLessThan(4.5)
  expect([long.sheets, kept.sheets]).toEqual([2, 2])
})

test('an author’s own dark band: one declaration flips the link and the indicator', async ({ page, browserName }) => {
  await open(page, 'surface')
  const rows = await page.evaluate(() => {
    const band = document.createElement('section')
    band.innerHTML = '<p>Take the <a href="#x">ferry</a> across.</p><button class="button" type="button">Book</button> <button class="button is-primary" type="button">Pay</button><input class="input" aria-label="Name">'
    band.style.cssText = 'background: #16213a; padding: 1.5rem'
    band.dataset.surface = 'band'
    document.querySelector('.case').prepend(band)
    const out = []
    for (const scheme of ['light', 'dark']) for (const [name, extra] of [['background only', ''], ['with color-scheme', 'color-scheme: dark'], ['with color-scheme and text colour', 'color-scheme: dark; color: var(--alma-text)']]) {
      study.set({ scheme })
      band.style.cssText = 'background: #16213a; padding: 1.5rem;' + extra
      out.push({ scheme, name, ...study.contrast(band) })
    }
    return out
  })
  for (const row of rows) {
    log(browserName, 'author band', row)
    // Alma cannot see an author's background. In the light scheme the link and indicator stay dark blue on navy.
    if (row.scheme === 'light' && row.name === 'background only') { expect(row.link).toBeLessThan(3); expect(row.ring).toBeLessThan(3) }
    // color-scheme on the band resolves every token again inside it. Inherited text needs the colour restated.
    if (row.name !== 'background only') { expect(row.link).toBeGreaterThanOrEqual(4.5); expect(row.ring).toBeGreaterThanOrEqual(3); expect(row.fieldEdgeInside).toBeGreaterThanOrEqual(3) }
    if (row.scheme === 'light') expect(row.text >= 4.5).toBe(row.name === 'with color-scheme and text colour')
  }
})
