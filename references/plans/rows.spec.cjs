// A follow-up to Round B. Do two everyday rows need a columns class?
// A main area beside a sidebar and a wide field between narrow ones, built with a row class,
// with Grid tracks an author writes, with a wrapping flex line an author writes, and with
// today's grid class alone. Assertions cover what every build must keep. The rest is logged.
const { test, expect } = require('../../tests/fixture.cjs')
const { pathToFileURL } = require('node:url')
const { join } = require('node:path')

const study = pathToFileURL(join(__dirname, 'rows.html')).href + '?bare'
const log = (browserName, topic, row) => console.log(JSON.stringify({ browserName, topic, ...row }))
const builds = [['split', 'first'], ['split', 'tuned'], ['tracks', 'first'], ['tracks', 'tuned'], ['intrinsic', 'first'], ['grid', 'first']]
async function open(page, width = 1440, height = 900) {
  await page.setViewportSize({ width, height })
  await page.goto(study)
  await page.evaluate(() => document.fonts.ready)
}

test('count what the author writes in each build', async ({ page, browserName }) => {
  await open(page)
  const effort = await page.evaluate(() => study.effort())
  log(browserName, 'effort', effort)
  expect(effort.split.declarations).toBe(0)
  expect(effort.grid.declarations).toBe(0)
  expect(effort['split-tuned'].declarations).toBe(1)
  expect(effort.tracks.queries).toBeGreaterThan(0)
  expect(effort.intrinsic.queries).toBe(0)
})

test('follow each row from a phone to a wide page', async ({ page, browserName }) => {
  test.setTimeout(480_000)
  await open(page, 1700)
  const found = await page.evaluate(builds => {
    const out = []
    const cases = []
    for (const lang of ['en', 'pt']) for (const [side, fields] of [['shown', 'three'], ['hidden', 'two'], ['shown', 'four']]) cases.push({ lang, side, fields })
    cases.push({ lang: 'pt', side: 'shown', fields: 'three', root: '125%' })
    for (const options of cases) for (const [build, care] of builds) {
      study.set({ build, care, ...options })
      const result = {}
      for (let width = 320; width <= 1600; width += 4) {
        study.resize(width)
        const m = study.measure()
        for (const [key, r] of Object.entries(m.rows)) {
          const row = result[key] ??= { shapes: [], opens: null, strained: 0, uneven: 0, unused: 0, widestHole: 0, narrowest: null, over: 0, disorder: 0 }
          // The shape is how many items sit on each line, top to bottom.
          const shape = r.arrangement.split('/').map(line => line.trim().split(' ').length).join('/')
          if (row.shapes.at(-1)?.[1] !== shape) row.shapes.push([r.width, shape])
          if (r.state === 'row') { row.opens ??= r.width; row.narrowest ??= r.narrowest }
          if (r.state !== 'stack' && r.state !== 'one' && r.broken) row.strained += 4
          if (r.state === 'mixed') row.uneven += 4
          if (r.hole > 1 && r.count > 1) { row.unused += 4; row.widestHole = Math.max(row.widestHole, r.hole) }
          row.over = Math.max(row.over, r.over)
          row.disorder += r.disorder
        }
      }
      out.push({ ...options, build, care, result })
    }
    return out
  }, builds)
  for (const row of found) {
    log(browserName, 'sweep', row)
    for (const [key, r] of Object.entries(row.result)) {
      const label = JSON.stringify([row.build, row.care, row.lang, row.side, row.fields, key])
      expect(r.over, label).toBeLessThanOrEqual(0.5)
      expect(r.disorder, label).toBe(0)
      // The row class promises all open or all stacked, and never leaves space unused.
      if (row.build === 'split') { expect(r.uneven, label).toBe(0); expect(r.unused, label).toBe(0) }
    }
  }
})

test('hide the sidebar, hide a field, add a field', async ({ page, browserName }) => {
  await open(page)
  const rows = await page.evaluate(builds => {
    const rows = []
    for (const [build, care] of builds) for (const [side, fields] of [['shown', 'three'], ['hidden', 'three'], ['shown', 'two'], ['shown', 'four'], ['shown', 'three']]) {
      study.set({ build, care, side, fields })
      const m = study.measure()
      rows.push({ build, care, side, fields, order: m.rows.order.arrangement, orderHole: m.rows.order.hole, delivery: m.rows.delivery.arrangement,
        deliveryHole: m.rows.delivery.hole, over: m.over, disorder: m.rows.order.disorder + m.rows.delivery.disorder })
    }
    return rows
  }, builds)
  for (const row of rows) {
    log(browserName, 'hide', row)
    const label = JSON.stringify([row.build, row.care, row.side, row.fields])
    expect(row.over, label).toBeLessThanOrEqual(0.5)
    expect(row.disorder, label).toBe(0)
    // A first draft of fixed tracks keeps a place for an item that is no longer there.
    const holes = row.orderHole > 1 || row.deliveryHole > 1
    if (row.build === 'tracks' && row.care === 'first' && (row.side === 'hidden' || row.fields !== 'three')) expect(holes, label).toBe(true)
    else if (row.build !== 'grid') expect(holes, label).toBe(false)
  }
  // Restoring everything returns each build to where it started.
  for (const [build, care] of builds) {
    const mine = rows.filter(row => row.build === build && row.care === care)
    expect([mine.at(-1).order, mine.at(-1).delivery]).toEqual([mine[0].order, mine[0].delivery])
  }
})

test('enlarged text and a longer translation', async ({ page, browserName }) => {
  await open(page)
  for (const width of [320, 390, 768, 1100, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    const rows = await page.evaluate(builds => {
      const rows = []
      for (const [build, care] of builds) for (const [lang, root] of [['en', '100%'], ['pt', '100%'], ['en', '200%'], ['pt', '200%']])
        for (const shell of innerWidth < 1100 ? ['off'] : ['off', 'rail']) {
          study.set({ build, care, lang, root, shell })
          const m = study.measure()
          rows.push({ viewport: innerWidth, build, care, lang, root, shell, order: m.rows.order.arrangement, delivery: m.rows.delivery.arrangement,
            broken: m.rows.order.broken + m.rows.delivery.broken, open: [m.rows.order.state, m.rows.delivery.state].join(' '),
            labelLines: m.rows.order.labelLines, over: m.over, scroll: m.scroll })
        }
      return rows
    }, builds)
    for (const row of rows) {
      log(browserName, 'text', row)
      expect(row.over, JSON.stringify(row)).toBeLessThanOrEqual(0.5)
      expect(row.scroll, JSON.stringify(row)).toBe(0)
    }
  }
})

test('each row alone in a box sized by its content', async ({ page, browserName }) => {
  await open(page)
  for (const key of ['order', 'delivery']) {
    const rows = await page.evaluate(([key, builds]) => builds.filter(([, care]) => care === 'first').map(([build]) => {
      study.set({ build })
      const r = study.alone(key)
      study.alone(null)
      return { build, box: r.box, width: r.width, arrangement: r.arrangement, over: r.over }
    }), [key, builds])
    for (const row of rows) {
      log(browserName, 'content-sized box', { row: key, ...row })
      // The wrapper that lets tracks measure their row also hides the row's content from the box.
      if (row.build === 'tracks') expect(row.width, key).toBe(0)
      else { expect(row.width, row.build + key).toBeGreaterThan(100); expect(row.over, row.build + key).toBeLessThanOrEqual(0.5) }
    }
  }
})

test('would sibling-count() or a hiding class count the visible items?', async ({ page, browserName }) => {
  await page.setContent(`<!doctype html><style>
    .is-hidden { display: none }
    .row > * { inline-size: calc(sibling-count() * 10px); --rules: 1 }
    .row:has(> :nth-child(2 of :not([hidden], .is-hidden))) > * { --rules: 2 }
    .row:has(> :nth-child(3 of :not([hidden], .is-hidden))) > * { --rules: 3 }
    .row:has(> :nth-child(4 of :not([hidden], .is-hidden))) > * { --rules: 4 }
  </style>
  <div class="row" id="all"><p>a</p><p>b</p><p>c</p><p>d</p></div>
  <div class="row" id="attribute"><p>a</p><p hidden>b</p><p>c</p><p>d</p></div>
  <div class="row" id="class"><p>a</p><p class="is-hidden">b</p><p>c</p><p>d</p></div>
  <div class="row" id="removed"><p>a</p><p>c</p><p>d</p></div>`)
  const counts = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('.row')].map(row => {
    const style = getComputedStyle(row.firstElementChild)
    return [row.id, { function: parseFloat(style.inlineSize) / 10, rules: Number(style.getPropertyValue('--rules')) }]
  })))
  log(browserName, 'counting visible items', counts)
  // The selector rules count what is visible, however it was hidden.
  expect(counts.all.rules).toBe(4)
  for (const key of ['attribute', 'class', 'removed']) expect(counts[key].rules, key).toBe(3)
  // The function counts every element sibling. Hiding one, by attribute or by class, changes nothing.
  expect(counts.attribute.function).toBe(4)
  expect(counts.class.function).toBe(4)
  // Three siblings should count three. Firefox 162 repeats the count of the first row on the page.
  if (browserName !== 'firefox') expect(counts.removed.function).toBe(3)
})

test('keyboard order follows the source in every build', async ({ page, browserName }) => {
  test.setTimeout(120_000)
  await open(page)
  const next = browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab'
  for (const width of [390, 700, 1440]) for (const [build, care] of builds.filter(([, care]) => care === 'first')) {
    await page.setViewportSize({ width, height: 900 })
    await page.evaluate(o => { study.set(o); document.activeElement.blur() }, { build, care, fields: 'four' })
    await page.locator('#page').evaluate(el => { el.tabIndex = -1; el.focus(); el.removeAttribute('tabindex') })
    const stops = []
    for (let i = 0; i < 30; i++) {
      await page.keyboard.press(next)
      const stop = await page.evaluate(() => study.focusRing())
      if (!stop || stops.some(seen => seen.index === stop.index)) break
      stops.push(stop)
    }
    const label = JSON.stringify([width, build])
    expect(stops.length, label).toBe(11)
    expect(stops.map(stop => stop.index), label).toEqual(stops.map(stop => stop.index).sort((a, b) => a - b))
    for (const stop of stops) expect(stop.hidden, label + stop.name).toBeLessThanOrEqual(0.5)
  }
  log(browserName, 'keyboard', { walks: 12, stops: 11 })
})
