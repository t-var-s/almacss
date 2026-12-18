// Round A of the CSS review. One task crosses every width boundary on the page.
// Assertions cover what every alternative must keep: no sideways scrolling, source order,
// whole labels and a complete focus indicator. Dimensions are logged as observations.
// Do not freeze them as release expectations.
const { test, expect } = require('../../tests/fixture.cjs')
const { pathToFileURL } = require('node:url')
const { join } = require('node:path')

const study = pathToFileURL(join(__dirname, 'page.html')).href + '?bare'
const log = (browserName, topic, row) => console.log(JSON.stringify({ browserName, topic, ...row }))
async function open(page, width = 1440, height = 900) {
  await page.setViewportSize({ width, height })
  await page.goto(study)
  await page.evaluate(() => document.fonts.ready)
}
const sample = (page, options) => page.evaluate(o => { study.set(o); return study.measure() }, options)

test('the four ways to build an edge place the same page identically', async ({ page, browserName }) => {
  await open(page)
  for (const width of [320, 390, 768, 1024, 1440, 3440]) {
    await page.setViewportSize({ width, height: 900 })
    const rows = await page.evaluate(() => {
      const rows = []
      for (const root of ['100%', '200%']) for (const policy of ['fluid', 'shared', 'local'])
        for (const gutter of ['fluid', 'fixed']) for (const figure of ['edge', 'gutter', 'boundary']) {
          const builds = {}
          for (const build of ['wrap', 'self', 'grid', 'body']) {
            study.set({ root, policy, gutter, figure, build })
            const m = study.measure()
            builds[build] = [...Object.values(m.left), ...Object.values(m.right), m.tracks, m.card, m.figure.width, m.over, m.scroll]
          }
          rows.push({ width: innerWidth, root, policy, gutter, figure, builds })
        }
      return rows
    })
    for (const { builds, ...row } of rows) {
      const difference = build => Math.max(...builds[build].map((value, i) => Math.abs(value - builds.wrap[i])))
      expect(difference('self'), JSON.stringify(row)).toBeLessThanOrEqual(0.5)
      expect(difference('grid'), JSON.stringify(row)).toBeLessThanOrEqual(0.5)
      // A percentage inset cannot be undone with a percentage margin. Record how far apart they land.
      if (row.gutter === 'fixed' || row.figure !== 'edge') expect(difference('body'), JSON.stringify(row)).toBeLessThanOrEqual(0.5)
      else if (difference('body') > 0.5) log(browserName, 'padded page breakout', { ...row, difference: difference('body') })
    }
  }
})

test('every boundary keeps the task usable from a phone to an ultrawide screen', async ({ page, browserName }) => {
  test.setTimeout(240_000)
  await open(page)
  for (const [width, height] of [[320, 568], [390, 844], [1440, 900], [3440, 1440]]) {
    await page.setViewportSize({ width, height })
    const rows = await page.evaluate(() => {
      const rows = []
      const cases = []
      for (const policy of ['fluid', 'shared', 'local', 'regions']) for (const results of ['24', '7', '3', '1'])
        for (const lang of ['en', 'pt']) for (const root of ['100%', '200%']) cases.push({ policy, results, lang, root })
      // One change at a time from the shared page: the reference limit, the fallback fonts and local choices.
      for (const results of ['24', '1']) {
        for (const limit of ['60rem', '84rem']) cases.push({ policy: 'shared', results, limit })
        for (const font of ['system-ui', 'Georgia']) cases.push({ policy: 'shared', results, font, lang: 'pt' })
        for (const policy of ['fluid', 'shared']) cases.push({ policy, results, tracks: 'fill' })
        cases.push({ policy: 'fluid', results, controls: 'spread' }, { policy: 'fluid', results, align: 'center' })
      }
      for (const options of cases) {
        study.set(options)
        rows.push({ viewport: innerWidth, fold: innerHeight, ...options, fit: options.tracks || 'fit', ...study.measure() })
      }
      return rows
    })
    for (const row of rows) {
      log(browserName, 'boundary', row)
      const label = JSON.stringify([row.viewport, row.policy, row.results, row.lang, row.root])
      expect(row.scroll, label).toBe(0)
      expect(row.over, label).toBeLessThanOrEqual(0.5)
      expect(row.disorder, label).toEqual([])
      expect(row.clipped, label).toEqual([])
      expect(row.scrollers, label).toEqual([])
      // Related task regions start together unless each one chose its own width.
      if (row.policy !== 'regions') expect(new Set([row.left.task, row.left.filters, row.left.results, row.left.pages]).size, label).toBe(1)
      if (row.policy === 'shared' || (row.policy === 'fluid' && row.align !== 'center')) expect(row.edges, label).toBe(1)
    }
  }
})

test('the page never loses width as the viewport grows, before and after each transition', async ({ page, browserName }) => {
  test.setTimeout(240_000)
  await open(page, 3700, 900)
  const found = await page.evaluate(() => {
    const out = []
    const key = reading => [reading.tracks, reading.filters, reading.masthead, reading.pages].join(' | ')
    const at = width => { study.resize(width); return study.light() }
    for (const policy of ['fluid', 'shared', 'local']) for (const lang of ['en', 'pt']) for (const root of ['100%', '200%'])
      for (const bar of ['all', 'nosort']) {
        if (bar === 'nosort' && (lang === 'pt' || root === '200%')) continue
        study.set({ policy, lang, root, bar })
        const transitions = []
        let widest = 0
        let narrower = false
        let overflow = 0
        let previous = at(300)
        // Sample every 6px. Halve the interval around any change to find the exact pixel.
        for (let width = 306; width <= 3600; width += 6) {
          const next = at(width)
          if (next.grid < widest - 0.01) narrower = true
          widest = Math.max(widest, next.grid)
          overflow = Math.max(overflow, next.over, next.scroll)
          if (key(next) !== key(previous)) {
            let [low, high] = [width - 6, width]
            while (high - low > 1) {
              const middle = Math.floor((low + high) / 2)
              if (key(at(middle)) === key(previous)) low = middle
              else high = middle
            }
            const [before, after] = [at(low), at(high)]
            const full = study.measure()
            overflow = Math.max(overflow, before.over, after.over, before.scroll, after.scroll)
            transitions.push({ width: high, tracks: [before.tracks, after.tracks], card: [before.card, after.card],
              filters: before.filters === after.filters ? undefined : [before.filters, after.filters],
              masthead: before.masthead === after.masthead ? undefined : [before.masthead, after.masthead],
              pages: before.pages === after.pages ? undefined : [before.pages, after.pages],
              clipped: full.clipped.length, disorder: full.disorder.length, complete: key(after) === key(next) })
          }
          previous = next
        }
        out.push({ policy, lang, root, bar, narrower, overflow, transitions })
      }
    return out
  })
  for (const { transitions, ...row } of found) {
    log(browserName, 'transitions', { ...row, transitions })
    expect(row.narrower, JSON.stringify(row)).toBe(false)
    expect(row.overflow, JSON.stringify(row)).toBeLessThanOrEqual(0.5)
    for (const change of transitions) {
      expect(change.clipped, JSON.stringify([row, change])).toBe(0)
      expect(change.disorder, JSON.stringify([row, change])).toBe(0)
    }
  }
})

test('compare a text group, an unrestricted page and a rule on every paragraph', async ({ page, browserName }) => {
  await open(page)
  for (const width of [320, 390, 1440, 3440]) {
    await page.setViewportSize({ width, height: 900 })
    const rows = await page.evaluate(() => {
      const rows = []
      const wide = selector => Math.round(document.querySelector(selector).getBoundingClientRect().width)
      for (const policy of ['fluid', 'shared']) for (const measure of ['32em', '36em', '52ch', 'none', 'global'])
        for (const lang of ['en', 'pt']) for (const font of ['Allo, system-ui, sans-serif', 'system-ui', 'Georgia']) {
          for (const limit of policy === 'shared' ? ['60rem', '72rem'] : ['72rem']) {
            study.set({ policy, measure, lang, font, limit })
            const m = study.measure()
            rows.push({ viewport: innerWidth, policy, limit, measure, lang, font: font.split(',')[0], prose: m.prose, paragraph: m.paragraph,
              lines: m.lines, listItem: m.listItem, title: wide('.intro h1'), caption: wide('.caption'), status: wide('.pagination p'),
              footer: wide('.colophon p'), scroll: m.scroll, over: m.over, culprit: m.culprit })
          }
        }
      // The prototype has no rule for a long unbroken word in a paragraph.
      for (const wrap of ['on', 'off']) for (const measure of ['32em', 'none']) {
        study.set({ wrap, measure })
        const m = study.measure()
        rows.push({ viewport: innerWidth, wrap, measure, scroll: m.scroll, over: m.over, culprit: m.culprit })
      }
      return rows
    })
    for (const row of rows) {
      log(browserName, 'measure', row)
      if (row.wrap !== 'off') expect(row.scroll, JSON.stringify(row)).toBe(0)
      // A group never asks for more than its parent offers.
      if (row.lines && !['none', 'global'].includes(row.measure)) expect(row.prose, JSON.stringify(row)).toBeLessThanOrEqual(row.viewport)
    }
  }
})

test('one inset, a repeated inset and a nested region that knows better', async ({ page, browserName }) => {
  await open(page)
  for (const [width, root] of [[320, '200%'], [320, '100%'], [520, '100%'], [1016, '100%'], [1224, '100%'], [1440, '100%']]) {
    await page.setViewportSize({ width, height: 900 })
    const rows = await page.evaluate(root => {
      const rows = []
      for (const build of ['wrap', 'self', 'grid', 'body']) for (const gutter of ['fluid', 'fixed', 'none'])
        for (const nest of ['off', 'again', 'aware']) {
          study.set({ build, gutter, nest, root, policy: 'shared' })
          const m = study.measure()
          rows.push({ viewport: innerWidth, root, build, gutter, nest, grid: Math.round(m.host - m.left.results - m.right.results),
            tracks: m.tracks, card: m.card, prose: m.prose, average: m.lines.average, scroll: m.scroll, over: m.over, clipped: m.clipped.length })
        }
      return rows
    }, root)
    for (const row of rows) {
      log(browserName, 'inset', row)
      expect(row.scroll, JSON.stringify(row)).toBe(0)
      expect(row.clipped, JSON.stringify(row)).toBe(0)
    }
    // The wrapper build needs no awareness. Every build that can know it is nested matches a single inset.
    for (const build of ['self', 'grid']) for (const gutter of ['fluid', 'fixed']) {
      const pick = nest => rows.find(row => row.build === build && row.gutter === gutter && row.nest === nest)
      expect(pick('aware').grid, build + gutter + width).toBe(pick('off').grid)
      expect(pick('again').grid, build + gutter + width).toBeLessThanOrEqual(pick('off').grid)
    }
  }
})

test('a figure reaches the edge of its page, including inside an app shell', async ({ page, browserName }) => {
  await open(page)
  for (const width of [320, 800, 1440, 3440]) {
    await page.setViewportSize({ width, height: 900 })
    const rows = await page.evaluate(() => {
      const rows = []
      const box = selector => document.querySelector(selector).getBoundingClientRect()
      // A 16rem sidebar leaves a phone no page to measure.
      for (const shell of innerWidth < 800 ? ['off'] : ['off', 'rail']) for (const build of ['wrap', 'self', 'grid', 'body'])
        for (const escape of build === 'body' ? ['token', 'vw'] : ['token']) for (const gutter of ['fluid', 'fixed'])
          for (const figure of ['edge', 'gutter', 'boundary']) for (const policy of ['shared', 'fluid']) {
            study.set({ shell, build, escape, gutter, figure, policy })
            const m = study.measure()
            rows.push({ viewport: innerWidth, shell, build, escape, gutter, figure, policy, host: m.host, left: m.left.figure, right: m.right.figure,
              figure_: m.figure, caption: m.left.caption - m.left.text, band: Math.round(box('.masthead').width - m.host),
              bandStart: Math.round(box('.masthead').left - box('#host').left), brand: m.left.brand - m.left.text, over: m.over, scroll: m.scroll })
          }
      return rows
    })
    for (const row of rows) {
      log(browserName, 'figure', row)
      const label = JSON.stringify(row)
      // The caption keeps the edge of the text it belongs to, however far the image travels.
      expect(Math.abs(row.caption), label).toBeLessThanOrEqual(0.5)
      if (row.escape === 'vw' || (row.build === 'body' && row.gutter === 'fluid')) continue
      expect(row.over, label).toBeLessThanOrEqual(0.5)
      expect(row.scroll, label).toBe(0)
      expect(row.band, label).toBe(0)
      if (row.figure === 'edge') expect(Math.abs(row.left) + Math.abs(row.right), label).toBeLessThanOrEqual(0.5)
      else expect(row.left, label).toBeGreaterThan(6)
    }
  }
})

test('ordinary HTML with only the stylesheet starts at the viewport edge', async ({ page, browserName }) => {
  // The fixture has already opened the guide, so the relative link resolves beside it.
  await page.setViewportSize({ width: 320, height: 568 })
  for (const stylesheet of [true, false]) {
    await page.setContent(`<!doctype html><html lang="en"><meta name="viewport" content="width=device-width">
      ${stylesheet ? '<link rel="stylesheet" href="alma.css">' : ''}
      <h1>Light on the Tagus</h1><p><a href="#">From the upper deck</a> you can see the first patch of light move along the river wall.</p>`)
    await page.keyboard.press(browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab')
    const row = await page.evaluate(() => {
      const link = document.activeElement
      const style = getComputedStyle(link)
      const reach = parseFloat(style.outlineWidth) + Math.max(0, parseFloat(style.outlineOffset))
      const left = link.getBoundingClientRect().left
      return { focused: link.tagName, text: document.querySelector('h1').getBoundingClientRect().left, reach, hidden: Math.max(0, reach - left) }
    })
    log(browserName, 'ordinary page', { stylesheet, ...row })
    expect(row.focused).toBe('A')
    // The reset removes the browser's 8px margin and nothing replaces it.
    expect(row.text).toBe(stylesheet ? 0 : 8)
    if (stylesheet) expect(row.hidden).toBe(6)
  }
})

test('keyboard order follows the source and every focus indicator shows in full', async ({ page, browserName }) => {
  test.setTimeout(180_000)
  await open(page)
  const next = browserName === 'webkit' ? 'Alt+Tab' : 'Tab'
  for (const [width, options] of [
    [320, { policy: 'shared', results: '3', lang: 'pt', root: '200%' }],
    [320, { policy: 'shared', results: '3', gutter: 'none' }],
    [390, { policy: 'fluid', results: '3' }],
    [1440, { policy: 'shared', results: '3' }],
    [1440, { policy: 'regions', results: '3', controls: 'spread' }],
    [3440, { policy: 'fluid', results: '7', figure: 'edge' }],
  ]) {
    await page.setViewportSize({ width, height: 900 })
    await page.evaluate(o => { study.set(o); document.activeElement.blur(); getSelection().removeAllRanges() }, options)
    await page.locator('#page').evaluate(el => { el.tabIndex = -1; el.focus(); el.removeAttribute('tabindex') })
    const stops = []
    for (let i = 0; i < 60; i++) {
      await page.keyboard.press(next)
      const stop = await page.evaluate(() => study.focusRing())
      if (!stop || stops.some(seen => seen.index === stop.index)) break
      stops.push(stop)
    }
    const hidden = stops.filter(stop => stop.hidden > 0.5)
    log(browserName, 'keyboard', { width, ...options, stops: stops.length, reach: stops[0]?.reach, hidden: hidden.map(stop => [stop.name, stop.hidden]) })
    expect(stops.length, JSON.stringify(options)).toBeGreaterThanOrEqual(14)
    expect(stops.map(stop => stop.index), JSON.stringify(options)).toEqual(stops.map(stop => stop.index).sort((a, b) => a - b))
    for (const stop of stops) {
      expect(stop.visible, stop.name).toBe(true)
      expect(stop.reach, stop.name).toBe(6)
    }
    // Without an inset the indicator runs off the page. This is the one case expected to fail.
    if (options.gutter === 'none') expect(hidden.length).toBeGreaterThan(0)
    else expect(hidden, JSON.stringify(options)).toEqual([])
  }

  // Remove a filter from the keyboard. The results change and focus stays with the filters.
  await page.setViewportSize({ width: 390, height: 844 })
  await page.evaluate(() => study.set({ policy: 'shared', results: '1' }))
  const tracks = async () => (await page.evaluate(() => study.light())).tracks
  expect(await page.locator('.applied p').textContent()).toBe('1 print')
  await page.locator('[data-remove="framed"]').focus()
  await page.keyboard.press('Enter')
  expect(await page.locator('.applied p').textContent()).toBe('3 prints')
  expect(await page.evaluate(() => document.activeElement.dataset.remove)).toBe('dawn')
  await page.setViewportSize({ width: 1440, height: 900 })
  expect(await tracks()).toBe(3)
  await page.locator('[data-filter="signed"]').focus()
  await page.keyboard.press('Space')
  expect(await page.locator('.applied p').textContent()).toBe('7 prints')
  expect(await tracks()).toBe(4)
  log(browserName, 'filters', await page.evaluate(() => ({ viewport: innerWidth, ...study.light() })))
})
