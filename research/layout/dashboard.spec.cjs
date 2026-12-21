// Round B of the CSS review. One dashboard, four ways to make a deliberate row.
// Assertions cover what every alternative must keep: rows that switch together, source
// order, no sideways scrolling and a complete focus indicator. Known failures are asserted
// as failures. Dimensions are logged as observations. Do not freeze them as expectations.
const { test, expect } = require('../../tests/fixture.cjs')
const { pathToFileURL } = require('node:url')
const { join } = require('node:path')

const study = pathToFileURL(join(__dirname, 'dashboard.html')).href + '?bare'
const log = (browserName, topic, row) => console.log(JSON.stringify({ browserName, topic, ...row }))
async function open(page, width = 1440, height = 900) {
  await page.setViewportSize({ width, height })
  await page.goto(study)
  await page.evaluate(() => document.fonts.ready)
}

test('columns, parent tracks and a flex line give the same open row', async ({ page, browserName }) => {
  await open(page, 1500)
  const rows = await page.evaluate(() => {
    const rows = []
    for (const width of [1100, 1440]) for (const root of ['100%', '125%']) for (const gap of ['default', 'small', 'large'])
      for (const lead of ['middle', 'first', 'last', 'none']) for (const panels of ['all', 'nostock', 'nodispatch', 'alone', 'four'])
        for (const stats of ['4', '3', '5']) {
          if (stats !== '4' && (gap !== 'default' || lead !== 'middle')) continue
          const builds = {}
          for (const build of ['proto', 'parent', 'flex', 'auto']) {
            study.set({ build, width, root, gap, lead, panels, stats, limit: '100%' })
            builds[build] = study.measure()
          }
          rows.push({ width, root, gap, lead, panels, stats, builds })
        }
    return rows
  })
  let lost = 0
  for (const { builds, ...row } of rows) {
    const label = JSON.stringify(row)
    const flat = build => Object.values(builds[build].rows).flatMap(r => [r.state === 'row' || r.state === 'one' ? 1 : 0, ...r.widths, ...r.lefts])
    const apart = build => Math.max(...flat(build).map((value, i) => Math.abs(value - flat('proto')[i])))
    // More than two unsized items before the half is past what the parent recipe counts.
    const beyond = row.lead === 'last' && row.panels === 'four'
    if (!beyond) expect(apart('parent'), label).toBeLessThanOrEqual(0.6)
    else log(browserName, 'parent recipe limit', { ...row, panels_: builds.parent.rows.panels.widths, expected: builds.proto.rows.panels.widths })
    expect(apart('flex'), label).toBeLessThanOrEqual(0.6)
    for (const build of ['proto', 'parent', 'flex']) {
      for (const [key, r] of Object.entries(builds[build].rows)) {
        expect(r.state === 'row' || r.state === 'one', label + build + key).toBe(true)
        expect(r.over, label + build + key).toBeLessThanOrEqual(0.5)
        if (build === 'parent' && beyond) continue
        // A half on its own stays a half and leaves the rest of the row empty, by design.
        if (!(r.lead && r.count === 1)) expect(Math.abs(r.hole), label + build + key).toBeLessThanOrEqual(0.6)
        if (r.lead) expect(Math.abs(r.lead.width - r.lead.expected), label + build + key).toBeLessThanOrEqual(0.6)
      }
      // The half meets the edges of four equal totals whenever its neighbours leave it on a quarter line.
      if (row.stats === '4' && row.lead !== 'none' && row.panels !== 'four') expect(builds[build].aligned, label + build).toBe(true)
    }
    // The automatic grid has no way for an item to ask for a size.
    const auto = builds.auto.rows.panels
    if (auto.lead && auto.count > 2) { expect(Math.abs(auto.lead.width - auto.lead.expected), label).toBeGreaterThan(1); lost++ }
    expect(builds.auto.rows.stats.widths, label).toEqual(builds.proto.rows.stats.widths)
  }
  log(browserName, 'open rows', { cases: rows.length, halfLostInAutomaticGrid: lost })
})

test('hide a neighbour, hide the other, add one and restore them all', async ({ page, browserName }) => {
  await open(page, 1500)
  const runs = await page.evaluate(() => {
    const runs = []
    for (const build of ['proto', 'parent', 'flex', 'auto']) for (const lead of ['middle', 'first', 'last']) {
      const steps = []
      for (const panels of ['all', 'nostock', 'alone', 'nodispatch', 'four', 'all']) {
        study.set({ build, lead, panels, width: 1440, limit: '100%' })
        const r = study.measure().rows.panels
        steps.push({ panels, state: r.state, widths: r.widths, lefts: r.lefts, half: r.lead && [r.lead.width, r.lead.expected], hole: r.hole, over: r.over, disorder: r.disorder })
      }
      runs.push({ build, lead, steps })
    }
    return runs
  })
  for (const { build, lead, steps } of runs) {
    log(browserName, 'hide and restore', { build, lead, steps: steps.map(s => [s.panels, s.widths.join('+'), s.hole]) })
    expect(steps.at(-1).widths, build + lead).toEqual(steps[0].widths)
    expect(steps.at(-1).lefts, build + lead).toEqual(steps[0].lefts)
    for (const step of steps) {
      const label = JSON.stringify([build, lead, step.panels])
      expect(step.disorder, label).toBe(0)
      expect(step.over, label).toBeLessThanOrEqual(0.5)
      if (build === 'parent' && lead === 'last' && step.panels === 'four') { expect(Math.abs(step.half[0] - step.half[1]), label).toBeGreaterThan(1); continue }
      if (step.panels !== 'alone' || build === 'auto') expect(Math.abs(step.hole), label).toBeLessThanOrEqual(0.6)
      if (build !== 'auto') expect(Math.abs(step.half[0] - step.half[1]), label).toBeLessThanOrEqual(0.6)
    }
  }
})

test('compare when each policy opens a row with what its content needs', async ({ page, browserName }) => {
  test.setTimeout(480_000)
  await open(page, 2500)
  const policies = [['proto', 'default'], ['proto', 'content'], ['proto', 'items'], ['parent', 'default'], ['parent', 'content'],
    ['flex', 'default'], ['flex', 'content'], ['flex', 'items'], ['flex', 'tuned'], ['auto', 'default'], ['auto', 'items'], ['auto', 'tuned']]
  const found = await page.evaluate(policies => {
    const out = []
    const widths = []
    for (let width = 320; width <= 2200; width += 8) widths.push(width)
    const cases = []
    for (const lang of ['en', 'pt']) for (const panels of ['all', 'nostock', 'alone', 'four']) cases.push({ lang, panels, stats: '4' })
    cases.push({ lang: 'en', panels: 'all', stats: '5' }, { lang: 'en', panels: 'all', stats: '3' }, { lang: 'pt', panels: 'all', stats: '4', root: '125%' })
    for (const options of cases) {
      // What the content needs: open every row regardless of width and find where words stop breaking.
      study.set({ build: 'flex', limit: '100%', ...options })
      for (const row of Object.values(study.rows)) row.style.setProperty('--stack', '0px')
      const need = {}
      for (const width of [...widths].reverse()) {
        study.resize(width)
        for (const [key, r] of Object.entries(study.measure().rows)) {
          need[key] ??= { words: 0, labels: 0 }
          if (r.broken > 0 && !need[key].words) need[key].words = r.width + 8
          if (r.labelLines > 1 && !need[key].labels) need[key].labels = r.width + 8
        }
      }
      for (const row of Object.values(study.rows)) row.style.removeProperty('--stack')
      for (const [build, stack] of policies) {
        study.set({ build, stack, limit: '100%', ...options })
        const result = {}
        let mixed = 0
        let over = 0
        for (const width of widths) {
          study.resize(width)
          const reading = study.light()
          for (const key of Object.keys(study.rows)) {
            const r = reading[key]
            result[key] ??= { opens: null, strained: 0, wasted: 0, narrowest: null }
            if (r.state === 'mixed') mixed++
            if (r.state === 'row') {
              result[key].opens ??= r.width
              result[key].narrowest ??= r.narrowest
              if (r.width < need[key].words) result[key].strained += 8
            } else if (r.state === 'stack' && need[key].words && r.width >= need[key].words) result[key].wasted += 8
          }
        }
        study.resize(320)
        over = Math.max(over, study.measure().over)
        out.push({ ...options, build, stack, need, result, mixed, over })
      }
    }
    return out
  }, policies)
  for (const row of found) {
    log(browserName, 'policy', row)
    const label = JSON.stringify([row.build, row.stack, row.lang, row.panels, row.stats])
    // A deliberate row is all open or all stacked. It never leaves one item behind.
    expect(row.mixed, label).toBe(0)
    expect(row.over, label).toBeLessThanOrEqual(0.5)
  }
})

test('enlarged text moves each policy with the text', async ({ page, browserName }) => {
  test.setTimeout(240_000)
  await open(page, 3300)
  const rows = await page.evaluate(() => {
    const rows = []
    const opens = () => {
      const first = {}
      for (let width = 320; width <= 3200; width += 4) {
        study.resize(width)
        const reading = study.light()
        for (const key of Object.keys(study.rows)) if (reading[key].state === 'row') first[key] ??= reading[key].width
      }
      return first
    }
    for (const [build, stack] of [['proto', 'default'], ['proto', 'items'], ['flex', 'default'], ['flex', 'items'], ['flex', 'tuned'], ['parent', 'default']])
      for (const [root, text] of [['100%', 'page'], ['125%', 'page'], ['200%', 'page'], ['100%', 'row']]) {
        study.set({ build, stack, root, text, limit: '100%' })
        const first = opens()
        study.resize(320)
        const narrow = study.measure()
        rows.push({ build, stack, root, text, opens: first, over: narrow.over, scroll: narrow.scroll,
          broken: Object.values(narrow.rows).reduce((sum, r) => sum + r.broken, 0) })
      }
    return rows
  })
  for (const row of rows) {
    log(browserName, 'text', row)
    expect(row.over, JSON.stringify(row)).toBeLessThanOrEqual(0.5)
  }
})

test('shares other than a half, and rows that ask for more than there is', async ({ page, browserName }) => {
  await open(page, 1500)
  const rows = await page.evaluate(() => {
    const rows = []
    const fits = [['1/2', null], [null, '1/2', null], ['1/3', null, null], [null, '2/3'], ['1/4', '1/2', '1/4'], ['1/3', '2/3'],
      ['1/3', '1/3', '1/3'], ['1/4', null, null, null], ['3/4', null], ['1/2', '1/2'], ['1/4', '1/4', '1/4', '1/4']]
    const tooMuch = [['1/2', '1/2', null], ['2/3', '2/3'], ['1/2', '1/3', '1/3'], ['3/4', '1/2', null]]
    for (const build of ['proto', 'flex']) for (const gap of ['1.5rem', '1rem', '0px', '2rem']) {
      // Fractional widths look for a line that breaks because of rounding.
      for (let width = 900; width < 1300; width += 37.3) for (const shares of fits) {
        study.set({ build, width: '', limit: '100%' })
        document.querySelector('#host').style.maxInlineSize = width + 'px'
        rows.push({ build, gap, width, shares, fits: true, ...study.bench(shares, { gap }) })
      }
      for (const shares of tooMuch) {
        study.set({ build, width: 1200, limit: '100%' })
        rows.push({ build, gap, shares, fits: false, ...study.bench(shares, { gap }) })
      }
    }
    study.bench(null)
    return rows
  })
  let cases = 0
  for (const row of rows) {
    const label = JSON.stringify([row.build, row.gap, row.width, row.shares])
    if (row.fits) {
      cases++
      expect(row.lines, label).toBe(1)
      expect(row.over, label).toBeLessThanOrEqual(0.5)
      row.expected.forEach((expected, i) => { if (expected !== null) expect(Math.abs(row.widths[i] - expected), label).toBeLessThanOrEqual(0.6) })
    } else {
      log(browserName, 'too many shares', { build: row.build, gap: row.gap, shares: row.shares, lines: row.lines, over: row.over, widths: row.widths })
      // A grid of one row has nowhere to put the excess. A wrapping line starts another.
      if (row.build === 'flex') expect(row.over, label).toBeLessThanOrEqual(0.5)
      else if (row.gap !== '0px' || row.shares.join() !== '1/2,1/2,') expect(row.over, label).toBeGreaterThan(1)
    }
  }
  log(browserName, 'shares', { cases })
})

test('a row alone in a box sized by its content', async ({ page, browserName }) => {
  await open(page)
  for (const key of ['fields', 'panels', 'stats']) {
    const rows = await page.evaluate(key => ['proto', 'parent', 'flex', 'auto'].map(build => {
      study.set({ build })
      const r = study.alone(key)
      study.alone(null)
      return { build, box: r.box, width: r.width, state: r.state, content: r.content, over: r.over }
    }), key)
    for (const row of rows) {
      log(browserName, 'content-sized box', { row: key, ...row })
      // Containment hides the row's content from the box that is measuring it.
      if (row.build === 'proto' || row.build === 'parent') expect(row.width, row.build + key).toBe(0)
      else {
        expect(row.width, row.build + key).toBeGreaterThan(100)
        expect(row.over, row.build + key).toBeLessThanOrEqual(0.5)
      }
    }
  }
})

test('wrapping one at a time against staying together', async ({ page, browserName }) => {
  test.setTimeout(600_000)
  await open(page, 2500)
  const policies = [['flex', 'items'], ['flex', 'tuned'], ['wrap', 'items'], ['wrap', 'tuned']]
  const found = await page.evaluate(policies => {
    const out = []
    const cases = []
    for (const lang of ['en', 'pt']) for (const panels of ['all', 'nostock', 'alone', 'four']) cases.push({ lang, panels, stats: '4' })
    cases.push({ lang: 'en', panels: 'all', stats: '5' }, { lang: 'en', panels: 'all', stats: '3' }, { lang: 'pt', panels: 'all', stats: '4', root: '125%' })
    for (const options of cases) for (const [build, stack] of policies) {
      study.set({ build, stack, limit: '100%', ...options })
      const result = {}
      let over = 0
      for (let width = 320; width <= 2200; width += 8) {
        study.resize(width)
        const m = study.measure()
        over = Math.max(over, m.over)
        for (const [key, r] of Object.entries(m.rows)) {
          const row = result[key] ??= { shapes: [], full: 0, stacked: 0, uneven: 0, strained: 0, orphan: 0, leadAlone: 0, leadError: 0, holes: 0, height: 0, samples: 0, disorder: 0 }
          if (row.shapes.at(-1)?.[1] !== r.shape) row.shapes.push([r.width, r.shape])
          const lines = r.shape.split('/').map(Number)
          if (r.state === 'row') row.full += 8
          if (r.state === 'stack') row.stacked += 8
          if (r.state === 'mixed') row.uneven += 8
          if (r.state !== 'stack' && r.broken) row.strained += 8
          // One item left on the last line while others share theirs.
          if (r.state === 'mixed' && lines.at(-1) === 1 && Math.max(...lines) > 1) row.orphan += 8
          if (r.lead && r.state === 'mixed' && r.lead.alone) row.leadAlone += 8
          if (r.lead && !r.lead.alone) row.leadError = Math.max(row.leadError, Math.abs(r.lead.width - r.lead.expected))
          if (r.lineHole > 1 && !(r.lead && r.count === 1)) row.holes += 8
          row.height += r.height
          row.samples++
          row.disorder += r.disorder
        }
      }
      for (const row of Object.values(result)) { row.height = Math.round(row.height / row.samples); delete row.samples }
      out.push({ ...options, build, stack, result, over })
    }
    return out
  }, policies)
  for (const row of found) {
    log(browserName, 'wrap or together', row)
    expect(row.over, JSON.stringify([row.build, row.stack, row.lang, row.panels])).toBeLessThanOrEqual(0.5)
    for (const [key, r] of Object.entries(row.result)) {
      const label = JSON.stringify([row.build, row.stack, row.lang, row.panels, row.stats, key])
      expect(r.disorder, label).toBe(0)
      expect(r.holes, label).toBe(0)
      // Beside an unsized item, a sized item keeps its share in both.
      expect(r.leadError, label).toBeLessThanOrEqual(0.6)
      if (row.build === 'flex') expect(r.uneven, label).toBe(0)
    }
  }
})

test('the wrapping line under the same conditions as the others', async ({ page, browserName }) => {
  test.setTimeout(180_000)
  await open(page, 1500)
  // Hide and restore, against the line that stays together.
  const steps = await page.evaluate(() => {
    const steps = []
    for (const lead of ['middle', 'first', 'last']) for (const panels of ['all', 'nostock', 'alone', 'nodispatch', 'four', 'all']) {
      const widths = {}
      for (const build of ['flex', 'wrap']) {
        study.set({ build, stack: 'tuned', lead, panels, width: 1440, limit: '100%' })
        const r = study.measure().rows.panels
        widths[build] = { widths: r.widths, shape: r.shape, hole: r.lineHole }
      }
      steps.push({ lead, panels, ...widths })
    }
    return steps
  })
  for (const step of steps) {
    log(browserName, 'wrap hide and restore', step)
    const label = JSON.stringify([step.lead, step.panels])
    expect(step.wrap.hole, label).toBeLessThanOrEqual(1)
    // A half on its own fills the line when wrapping. It stays a half when the row stays together.
    if (step.panels === 'alone') { expect(step.wrap.widths[0], label).toBeGreaterThan(step.flex.widths[0] + 100); continue }
    step.flex.widths.forEach((width, i) => expect(Math.abs(width - step.wrap.widths[i]), label).toBeLessThanOrEqual(0.6))
  }

  // Shares, including rows that ask for more than there is.
  const shares = await page.evaluate(() => {
    const rows = []
    for (const gap of ['1.5rem', '0px']) for (const set of [['1/2', null], [null, '1/2', null], ['1/3', null, null], [null, '2/3'], ['1/4', '1/2', '1/4'], ['1/3', '2/3'],
      ['1/4', null, null, null], ['3/4', null], ['1/2', '1/2'], ['1/4', '1/4'], ['1/3'], ['1/2', '1/2', null], ['2/3', '2/3'], ['3/4', '1/2', null]]) {
      for (let width = 900; width < 1300; width += 37.3) {
        study.set({ build: 'wrap', width: '', limit: '100%' })
        document.querySelector('#host').style.maxInlineSize = width + 'px'
        rows.push({ gap, set, ...study.bench(set, { gap }) })
      }
    }
    study.bench(null)
    return rows
  })
  const grown = new Set()
  for (const row of shares) {
    const label = JSON.stringify([row.gap, row.set, row.width])
    expect(row.over, label).toBeLessThanOrEqual(0.5)
    // A share is exact beside an unsized item. With no unsized item on its line it grows to fill.
    row.expected.forEach((expected, i) => {
      if (expected === null) return
      if (Math.abs(row.widths[i] - expected) > 0.6) grown.add(row.set.join(' '))
      else if (row.set.includes(null) && row.lines === 1) expect(Math.abs(row.widths[i] - expected), label).toBeLessThanOrEqual(0.6)
    })
  }
  log(browserName, 'wrap shares', { cases: shares.length, sharesThatGrew: [...grown] })

  // A content-sized box, and a page region from a phone to a wide screen.
  for (const key of ['fields', 'panels', 'stats']) {
    const r = await page.evaluate(key => { study.set({ build: 'wrap' }); const r = study.alone(key); study.alone(null); return { box: r.box, width: r.width, shape: r.shape, over: r.over } }, key)
    log(browserName, 'wrap content-sized box', { row: key, ...r })
    expect(r.width, key).toBeGreaterThan(100)
    expect(r.over, key).toBeLessThanOrEqual(0.5)
  }
  for (const width of [320, 390, 820, 1100, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 })
    const rows = await page.evaluate(() => {
      const rows = []
      for (const shell of innerWidth < 800 ? ['off'] : ['off', 'rail']) for (const limit of ['60rem', '72rem', '100%']) for (const stack of ['items', 'tuned'])
        for (const [lang, root] of [['en', '100%'], ['pt', '200%']]) for (const panels of ['all', 'four']) {
          study.set({ shell, limit, build: 'wrap', stack, lang, root, panels })
          const m = study.measure()
          rows.push({ viewport: innerWidth, shell, limit, stack, lang, root, panels, shapes: Object.values(m.rows).map(r => r.shape).join(' | '),
            disorder: Object.values(m.rows).reduce((sum, r) => sum + r.disorder, 0), over: m.over, scroll: m.scroll })
        }
      return rows
    })
    for (const row of rows) {
      log(browserName, 'wrap page region', row)
      expect(row.over, JSON.stringify(row)).toBeLessThanOrEqual(0.5)
      expect(row.scroll, JSON.stringify(row)).toBe(0)
      expect(row.disorder, JSON.stringify(row)).toBe(0)
    }
  }

  // Keyboard order through an uneven arrangement.
  const next = browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab'
  for (const width of [390, 900, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    await page.evaluate(() => { study.set({ build: 'wrap', stack: 'items', limit: '72rem' }); document.activeElement.blur() })
    await page.locator('#page').evaluate(el => { el.tabIndex = -1; el.focus(); el.removeAttribute('tabindex') })
    const stops = []
    for (let i = 0; i < 30; i++) {
      await page.keyboard.press(next)
      const stop = await page.evaluate(() => study.focusRing())
      if (!stop || stops.some(seen => seen.index === stop.index)) break
      stops.push(stop)
    }
    expect(stops.length, String(width)).toBe(9)
    expect(stops.map(stop => stop.index), String(width)).toEqual(stops.map(stop => stop.index).sort((a, b) => a - b))
    for (const stop of stops) expect(stop.hidden, width + stop.name).toBeLessThanOrEqual(0.5)
  }
})

test('can a container query take its width from a custom property?', async ({ page, browserName }) => {
  await page.setContent(`<!doctype html><style>
    .row { container-type: inline-size; width: 600px; --stack: 400px }
    p { color: rgb(255, 0, 0) }
    @container (inline-size > 400px) { .literal { color: rgb(0, 128, 0) } }
    @container (inline-size > var(--stack)) { .property { color: rgb(0, 128, 0) } }
  </style><div class="row"><p class="literal">literal</p><p class="property">property</p></div>`)
  const colour = name => page.locator('.' + name).evaluate(el => getComputedStyle(el).color)
  expect(await colour('literal')).toBe('rgb(0, 128, 0)')
  // Not Baseline. Recorded so the answer is rechecked when the browsers change.
  log(browserName, 'query reads a property', { applies: await colour('property') === 'rgb(0, 128, 0)' })
})

test('rows inside a page region, with and without an app sidebar', async ({ page, browserName }) => {
  await open(page)
  for (const width of [320, 390, 820, 1100, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 })
    const rows = await page.evaluate(() => {
      const rows = []
      for (const shell of innerWidth < 800 ? ['off'] : ['off', 'rail']) for (const limit of ['60rem', '72rem', '100%'])
        for (const [build, stack] of [['proto', 'default'], ['proto', 'items'], ['parent', 'content'], ['flex', 'default'], ['flex', 'items'], ['flex', 'tuned'], ['auto', 'tuned']])
          for (const [lang, root] of [['en', '100%'], ['pt', '200%']]) {
            study.set({ shell, limit, build, stack, lang, root })
            const m = study.measure()
            rows.push({ viewport: innerWidth, shell, limit, build, stack, lang, root, row: m.rows.panels.width,
              states: Object.values(m.rows).map(r => r.state).join(' '), broken: Object.values(m.rows).reduce((sum, r) => sum + r.broken, 0),
              disorder: Object.values(m.rows).reduce((sum, r) => sum + r.disorder, 0), over: m.over, scroll: m.scroll })
          }
      return rows
    })
    for (const row of rows) {
      log(browserName, 'page region', row)
      expect(row.over, JSON.stringify(row)).toBeLessThanOrEqual(0.5)
      expect(row.scroll, JSON.stringify(row)).toBe(0)
      expect(row.disorder, JSON.stringify(row)).toBe(0)
      expect(row.states, JSON.stringify(row)).not.toContain('mixed')
    }
  }
})

test('keyboard order follows the source in open and stacked rows', async ({ page, browserName }) => {
  test.setTimeout(180_000)
  await open(page)
  const next = browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab'
  for (const width of [390, 1440]) for (const build of ['proto', 'parent', 'flex', 'auto']) for (const lead of ['middle', 'last']) {
    await page.setViewportSize({ width, height: 900 })
    await page.evaluate(o => { study.set(o); document.activeElement.blur() }, { build, lead, limit: '72rem' })
    await page.locator('#page').evaluate(el => { el.tabIndex = -1; el.focus(); el.removeAttribute('tabindex') })
    const stops = []
    for (let i = 0; i < 30; i++) {
      await page.keyboard.press(next)
      const stop = await page.evaluate(() => study.focusRing())
      if (!stop || stops.some(seen => seen.index === stop.index)) break
      stops.push(stop)
    }
    const label = JSON.stringify([width, build, lead])
    log(browserName, 'keyboard', { width, build, lead, stops: stops.length, hidden: stops.filter(stop => stop.hidden > 0.5).length })
    expect(stops.length, label).toBe(9)
    expect(stops.map(stop => stop.index), label).toEqual(stops.map(stop => stop.index).sort((a, b) => a - b))
    for (const stop of stops) {
      expect(stop.reach, label + stop.name).toBe(6)
      expect(stop.hidden, label + stop.name).toBeLessThanOrEqual(0.5)
    }
  }
})
