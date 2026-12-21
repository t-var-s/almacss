// Design handoff of the CSS review. Two kinds of check.
// The first group sets each open value on the study pages of Rounds A, B and C, so the
// candidates are compared under the conditions those rounds already used.
// The second group runs the candidate stylesheet, handoff.css, on one page that uses
// the proposed names, and asserts what the three rounds agreed.
// Dimensions are logged as observations. Do not freeze them as expectations.
const { test, expect } = require('../../tests/fixture.cjs')
const { pathToFileURL } = require('node:url')
const { join } = require('node:path')

const url = (file, query = '') => pathToFileURL(join(__dirname, file)).href + (query ? '?' + query : '')
const log = (browserName, topic, row) => console.log(JSON.stringify({ browserName, topic, ...row }))
const nextKey = browserName => browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab'
async function open(page, file, query, width = 1440, height = 900) {
  await page.setViewportSize({ width, height })
  await page.goto(url(file, query))
  await page.evaluate(() => document.fonts.ready)
}

const limits = ['60rem', '64rem', '72rem', '80rem', '84rem']
const minimums = ['9rem', '10rem', '11rem', '12rem', '13rem', '14rem']

// 1 · Values, on the earlier study pages.

test('the page limit on the Round A page', async ({ page, browserName }) => {
  test.setTimeout(240_000)
  await open(page, '../layout/page.html', 'bare', 2600)
  const rows = await page.evaluate(limits => {
    const el = document.querySelector('#page')
    const rows = []
    for (const lang of ['en', 'pt']) for (const root of ['100%', '125%']) for (const limit of [...limits, 'fluid']) for (const width of [1024, 1200, 1280, 1366, 1440, 1536, 1920, 2560]) {
      if (root !== '100%' && ![1280, 1440, 1920].includes(width)) continue
      study.set({ build: 'grid', policy: limit === 'fluid' ? 'fluid' : 'shared', lang, root, width })
      if (limit !== 'fluid') el.style.setProperty('--limit', limit)
      const m = study.measure()
      // How many lines the action in the first card takes.
      const range = document.createRange()
      range.selectNodeContents(document.querySelector('.results > :not([hidden]) .button'))
      const label = new Set([...range.getClientRects()].filter(r => r.width > 0).map(r => Math.round(r.top))).size
      rows.push({ lang, root, limit, width, tracks: m.tracks, card: m.card, rows: m.rows, pagesBelowFilters: m.filtersToPages, label,
        start: m.left.text, edges: m.edges, over: m.over, scroll: m.scroll, clipped: m.clipped.length, disorder: m.disorder.length })
    }
    return rows
  }, limits)
  for (const row of rows) {
    log(browserName, 'limit', row)
    const label = JSON.stringify([row.lang, row.root, row.limit, row.width])
    expect(row.over, label).toBeLessThanOrEqual(0.5)
    expect(row.scroll, label).toBe(0)
    expect(row.clipped, label).toBe(0)
    expect(row.disorder, label).toBe(0)
  }
})

// The same eleven situations as Round B, with one default minimum for every row.
const dashboardCases = []
for (const lang of ['en', 'pt']) for (const panels of ['all', 'nostock', 'alone', 'four']) dashboardCases.push({ lang, panels, stats: '4' })
dashboardCases.push({ lang: 'en', panels: 'all', stats: '5' }, { lang: 'en', panels: 'all', stats: '3' }, { lang: 'pt', panels: 'all', stats: '4', root: '125%' })

test('one default minimum for every row of the Round B dashboard', async ({ page, browserName }) => {
  test.setTimeout(900_000)
  await open(page, '../layout/dashboard.html', 'bare', 2500)
  const found = await page.evaluate(({ minimums, cases }) => {
    const el = document.querySelector('#page')
    const out = []
    for (const min of minimums) {
      const total = { min, strained: 0, stacked: 0, uneven: 0, orphan: 0, open: 0, height: 0, samples: 0, over: 0, disorder: 0, holes: 0, leadError: 0, rows: {} }
      for (const options of cases) {
        study.set({ build: 'wrap', stack: 'items', limit: '100%', ...options })
        el.style.setProperty('--alma-column-min', min)
        for (let width = 320; width <= 2200; width += 8) {
          study.resize(width)
          const m = study.measure()
          total.over = Math.max(total.over, m.over)
          for (const [key, r] of Object.entries(m.rows)) {
            const row = total.rows[key] ??= { strained: 0, stacked: 0, uneven: 0, orphan: 0, open: 0, opens: {} }
            const lines = r.shape.split('/').map(Number)
            const strained = r.state !== 'stack' && r.broken > 0
            const orphan = r.state === 'mixed' && lines.at(-1) === 1 && Math.max(...lines) > 1
            for (const t of [total, row]) {
              if (r.state === 'row') t.open += 8
              if (r.state === 'stack') t.stacked += 8
              if (r.state === 'mixed') t.uneven += 8
              if (strained) t.strained += 8
              if (orphan) t.orphan += 8
            }
            // The first width at which this row is on one line, by situation.
            const name = [options.lang, options.panels, options.stats, options.root || ''].join(' ').trim()
            if (r.state === 'row') row.opens[name] ??= r.width
            if (r.lead && !r.lead.alone) total.leadError = Math.max(total.leadError, Math.abs(r.lead.width - r.lead.expected))
            if (r.lineHole > 1 && !(r.lead && r.count === 1)) total.holes += 8
            total.disorder += r.disorder
            total.height += r.height
            total.samples++
          }
        }
      }
      total.height = Math.round(total.height / total.samples)
      delete total.samples
      out.push(total)
    }
    el.style.removeProperty('--alma-column-min')
    return out
  }, { minimums, cases: dashboardCases })
  for (const row of found) {
    log(browserName, 'row minimum · dashboard', row)
    expect(row.over, row.min).toBeLessThanOrEqual(0.5)
    expect(row.disorder, row.min).toBe(0)
    expect(row.holes, row.min).toBe(0)
    expect(row.leadError, row.min).toBeLessThanOrEqual(0.6)
  }
})

test('the minimum and the limit together, at the widths people use', async ({ page, browserName }) => {
  test.setTimeout(300_000)
  await open(page, '../layout/dashboard.html', 'bare')
  for (const width of [768, 834, 1024, 1280, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 })
    const rows = await page.evaluate(({ minimums, limits }) => {
      const el = document.querySelector('#page')
      const rows = []
      for (const limit of limits) for (const min of minimums) for (const lang of ['en', 'pt']) for (const panels of ['all', 'four']) {
        study.set({ build: 'wrap', stack: 'items', lang, panels })
        el.style.setProperty('--limit', limit)
        el.style.setProperty('--alma-column-min', min)
        const m = study.measure()
        rows.push({ viewport: innerWidth, limit, min, lang, panels, row: m.rows.stats.width,
          shapes: Object.fromEntries(Object.entries(m.rows).map(([key, r]) => [key, r.shape])),
          broken: Object.values(m.rows).reduce((sum, r) => sum + (r.state === 'stack' ? 0 : r.broken), 0),
          narrowest: Math.min(...Object.values(m.rows).flatMap(r => r.widths)), over: m.over, scroll: m.scroll })
      }
      el.style.removeProperty('--alma-column-min')
      return rows
    }, { minimums, limits: ['60rem', '72rem', '84rem'] })
    for (const row of rows) {
      log(browserName, 'minimum inside a limit', row)
      expect(row.over, JSON.stringify(row)).toBeLessThanOrEqual(0.5)
      expect(row.scroll, JSON.stringify(row)).toBe(0)
    }
  }
})

// Round B's everyday rows used a class that stays together. Give that class the agreed
// wrapping rule, with the same names and the same markup, and vary only its minimum.
const wrapping = `
  [data-build="split"] .split > * { flex: 9999 1 min(100%, var(--_min)) }
  [data-build="split"] .split > :is(.is-one-quarter, .is-one-third, .is-half, .is-two-thirds, .is-three-quarters) {
    flex: 1 1 max((100% + var(--_alma-column-gap)) * var(--_share) - var(--_alma-column-gap), min(100%, var(--_min)));
  }`

test('one default minimum on the everyday rows', async ({ page, browserName }) => {
  test.setTimeout(600_000)
  await open(page, '../layout/rows.html', 'bare', 1700)
  await page.addStyleTag({ content: wrapping })
  const found = await page.evaluate(minimums => {
    const el = document.querySelector('#page')
    const cases = []
    for (const lang of ['en', 'pt']) for (const [side, fields] of [['shown', 'three'], ['hidden', 'two'], ['shown', 'four']]) cases.push({ lang, side, fields })
    cases.push({ lang: 'pt', side: 'shown', fields: 'three', root: '125%' })
    const out = []
    for (const min of minimums) {
      const result = {}
      let over = 0
      let disorder = 0
      for (const options of cases) {
        study.set({ build: 'split', care: 'first', ...options })
        el.style.setProperty('--alma-column-min', min)
        for (let width = 320; width <= 1600; width += 4) {
          study.resize(width)
          const m = study.measure()
          for (const [key, r] of Object.entries(m.rows)) {
            const row = result[key] ??= { strained: 0, uneven: 0, stacked: 0, unused: 0, opens: {}, narrowestOpen: {} }
            const name = [options.lang, options.side, options.fields, options.root || ''].join(' ').trim()
            if (r.state === 'row' && !(name in row.opens)) { row.opens[name] = r.width; row.narrowestOpen[name] = r.narrowest }
            if (r.state !== 'stack' && r.state !== 'one' && r.broken) row.strained += 4
            if (r.state === 'mixed') row.uneven += 4
            if (r.state === 'stack') row.stacked += 4
            if (r.hole > 1 && r.count > 1) row.unused += 4
            over = Math.max(over, r.over)
            disorder += r.disorder
          }
        }
      }
      out.push({ min, result, over, disorder })
    }
    el.style.removeProperty('--alma-column-min')
    return out
  }, minimums)
  for (const row of found) {
    log(browserName, 'row minimum · everyday rows', row)
    expect(row.over, row.min).toBeLessThanOrEqual(0.5)
    expect(row.disorder, row.min).toBe(0)
    for (const r of Object.values(row.result)) expect(r.unused, row.min).toBe(0)
  }
})

test('the edge inset on a phone, with enlarged text', async ({ page, browserName }) => {
  await open(page, '../layout/page.html', 'bare', 1100)
  const insets = ['min(4%, 1.5rem)', 'min(5%, 1.5rem)', 'clamp(1rem, 4%, 1.5rem)', '1rem', '1.5rem']
  const rows = await page.evaluate(insets => {
    const el = document.querySelector('#page')
    const rows = []
    for (const inset of insets) for (const root of ['100%', '200%']) for (const width of [320, 360, 390, 430, 520, 600, 768, 1024]) {
      study.set({ build: 'grid', policy: 'shared', root, width })
      el.style.setProperty('--edge', inset)
      const m = study.measure()
      rows.push({ inset, root, width, edge: m.left.text, text: m.paragraph, characters: m.lines.average, tracks: m.tracks, card: m.card, over: m.over, scroll: m.scroll, clipped: m.clipped.length })
    }
    el.style.removeProperty('--edge')
    return rows
  }, insets)
  for (const row of rows) {
    log(browserName, 'inset', row)
    const label = JSON.stringify([row.inset, row.root, row.width])
    // The focus indicator needs 6px: a 3px outline and a 3px offset.
    expect(row.edge, label).toBeGreaterThanOrEqual(6)
    expect(row.over, label).toBeLessThanOrEqual(0.5)
    expect(row.clipped, label).toBe(0)
  }
})

test('the reading measure in three typefaces and two languages', async ({ page, browserName }) => {
  await open(page, '../layout/page.html', 'bare', 1500)
  const measures = ['28em', '30em', '32em', '34em', '36em', '60ch', '65ch']
  const rows = await page.evaluate(async measures => {
    const el = document.querySelector('#page')
    const rows = []
    for (const font of ['Allo, system-ui, sans-serif', 'system-ui', 'Georgia']) for (const lang of ['en', 'pt']) for (const measure of measures) {
      study.set({ build: 'grid', policy: 'shared', lang, font, width: 1440 })
      el.style.setProperty('--measure', measure)
      await document.fonts.ready
      const m = study.measure()
      rows.push({ font: font.split(',')[0], lang, measure, block: m.prose, average: m.lines.average, longest: m.lines.longest, lines: m.lines.count })
    }
    el.style.removeProperty('--measure')
    return rows
  }, measures)
  for (const row of rows) log(browserName, 'measure', row)
  // A font-relative measure gives the same block in every typeface. A measure in ch does not have to.
  for (const lang of ['en', 'pt']) expect(new Set(rows.filter(r => r.measure === '32em' && r.lang === lang).map(r => r.block)).size).toBe(1)
})

const samples = ['black', 'white', '#ee1b0e', '#747474', '#757575', '#767676', '#777777', '#787878']
for (let l = 30; l <= 90; l += 5) for (const c of [0.05, 0.15]) for (let h = 0; h < 360; h += 30) samples.push(`oklch(${l / 100} ${c} ${h})`)

test('how much of the text colour goes into a field’s border', async ({ page, browserName }) => {
  test.setTimeout(600_000)
  await open(page, '../accessibility/access.html', 'case=surface', 1000, 700)
  const amounts = []
  for (let amount = 40; amount <= 70; amount += 2) amounts.push(amount)
  const found = await page.evaluate(({ samples, amounts }) => {
    const card = document.querySelector('[data-surface="lavender"]')
    const out = { named: [], sweep: [] }
    for (const path of ['', 'fallback']) for (const scheme of ['light', 'dark']) for (const amount of amounts) {
      // The six named surfaces, with every agreed remedy on: the card keeps its colour to itself.
      study.set({ path, scheme, fix: 'border-text card-scope link-custom' })
      document.documentElement.style.setProperty('--edge-mix', amount + '%')
      const named = { path: path || 'tinted', scheme, amount }
      for (const region of document.querySelectorAll('[data-surface]')) {
        const c = study.contrast(region)
        named[region.dataset.surface] = { inside: c.fieldEdgeInside, outside: c.fieldEdge, fill: c.fieldFill }
      }
      out.named.push(named)
      // A field that has the sample colour itself. This is the count Round C reported.
      study.set({ path, scheme, fix: 'border-text' })
      const own = { path: path || 'tinted', scheme, amount, case: 'the field has the colour', under: 0, worst: 99 }
      for (const sample of samples) {
        card.style.setProperty('--alma-color', sample)
        const c = study.contrast(card)
        own.under += c.fieldEdgeInside < 3
        own.worst = Math.min(own.worst, c.fieldEdgeInside)
      }
      // A default field on a card that has the sample colour, as the agreed card rule leaves it.
      // The field can be found by its border against the card, or by its own fill against the card.
      study.set({ path, scheme, fix: 'border-text card-scope link-custom' })
      const onCard = { path: path || 'tinted', scheme, amount, case: 'the card has the colour', edgeUnder: 0, neither: 0, worstEdge: 99, worstEither: 99 }
      for (const sample of samples) {
        card.style.setProperty('--alma-color', sample)
        const c = study.contrast(card)
        const either = Math.max(c.fieldEdge, c.fieldFill)
        onCard.edgeUnder += c.fieldEdge < 3
        onCard.neither += either < 3
        onCard.worstEdge = Math.min(onCard.worstEdge, c.fieldEdge)
        onCard.worstEither = Math.min(onCard.worstEither, either)
      }
      card.style.setProperty('--alma-color', '#e2dbff')
      out.sweep.push(own, onCard)
    }
    document.documentElement.style.removeProperty('--edge-mix')
    return out
  }, { samples, amounts })
  for (const row of found.named) log(browserName, 'border · named surfaces', row)
  for (const row of found.sweep) log(browserName, 'border · sample', row)
  // Reproduce the two amounts Round C reported before reading the ones between them.
  const pick = (amount, scheme) => found.named.find(r => r.path === 'tinted' && r.scheme === scheme && r.amount === amount)
  expect(pick(46, 'light').page.inside).toBeGreaterThanOrEqual(3)
  expect(pick(46, 'light').page.inside).toBeLessThan(4)
  const own = (amount, scheme) => found.sweep.find(r => r.path === 'tinted' && r.scheme === scheme && r.amount === amount && r.case === 'the field has the colour')
  expect(own(62, 'light').under + own(62, 'dark').under).toBeLessThan(own(46, 'light').under + own(46, 'dark').under)
})

// Other typefaces change what fits. Repeat the three smallest candidates without Allo.
test('the row minimum in two other typefaces', async ({ page, browserName }) => {
  test.setTimeout(900_000)
  await open(page, '../layout/dashboard.html', 'bare', 2500)
  const found = await page.evaluate(async ({ minimums, cases }) => {
    const el = document.querySelector('#page')
    const out = []
    for (const font of ['system-ui', 'Georgia']) for (const min of minimums) {
      const total = { font, min, strained: 0, strainedBy: {}, over: 0 }
      for (const options of cases) {
        study.set({ build: 'wrap', stack: 'items', limit: '100%', font, ...options })
        el.style.setProperty('--alma-column-min', min)
        await document.fonts.ready
        for (let width = 320; width <= 2200; width += 8) {
          study.resize(width)
          const m = study.measure()
          total.over = Math.max(total.over, m.over)
          for (const [key, r] of Object.entries(m.rows)) if (r.state !== 'stack' && r.broken > 0) {
            total.strained += 8
            total.strainedBy[key] = (total.strainedBy[key] || 0) + 8
          }
        }
      }
      out.push(total)
    }
    el.style.removeProperty('--alma-column-min')
    return out
  }, { minimums: ['10rem', '11rem', '12rem', '14rem'], cases: dashboardCases })
  for (const row of found) {
    log(browserName, 'row minimum · other typefaces', row)
    expect(row.over, JSON.stringify(row)).toBeLessThanOrEqual(0.5)
  }
})

test('the line Bulma draws around a field, for reference', async ({ page, browserName }) => {
  const bulma = join(__dirname, '../../dist/bulma.css')
  test.skip(!require('node:fs').existsSync(bulma), 'Run npm run compare once to cache Bulma 1.0.4.')
  await page.goto('about:blank')
  await page.addStyleTag({ path: bulma })
  const found = await page.evaluate(() => {
    const read = scheme => {
      document.documentElement.dataset.theme = scheme
      document.body.innerHTML = '<input class="input">'
      const canvas = document.createElement('canvas').getContext('2d')
      const rgb = colour => { canvas.fillStyle = colour; canvas.fillRect(0, 0, 1, 1); return [...canvas.getImageData(0, 0, 1, 1).data].slice(0, 3) }
      const luminance = c => { const [x, y, z] = c.map(v => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4 }); return 0.2126 * x + 0.7152 * y + 0.0722 * z }
      const input = document.querySelector('input')
      const [edge, fill] = [rgb(getComputedStyle(input).borderTopColor), rgb(getComputedStyle(input).backgroundColor)]
      const [a, b] = [luminance(edge), luminance(fill)]
      return { scheme, edge: edge.join(' '), fill: fill.join(' '), ratio: Math.round((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) * 100) / 100 }
    }
    return [read('light'), read('dark')]
  })
  for (const row of found) log(browserName, 'border · Bulma 1.0.4', row)
  expect(found[0].ratio).toBeLessThan(3)
})

// 2 · The candidate stylesheet, on one page that uses the proposed names.

const candidate = require('node:fs').readFileSync(join(__dirname, 'handoff.css'), 'utf8')
const px = (length, root, host) => {
  if (length === 'none') return Infinity
  const value = parseFloat(length)
  return length.endsWith('rem') ? value * root : length.endsWith('%') ? value / 100 * host : value
}

test('candidate · one inset, shared lines and a child that reaches both edges', async ({ page, browserName }) => {
  test.setTimeout(240_000)
  await open(page, 'handoff.html', 'bare', 3500)
  const rows = await page.evaluate(() => {
    const rows = []
    for (const dir of ['ltr', 'rtl']) for (const lang of ['en', 'pt']) for (const root of ['100%', '200%']) for (const limit of ['60rem', '72rem', 'none'])
      for (const width of [320, 390, 768, 1024, 1200, 1440, 1920, 3440]) {
        if (limit !== '72rem' && (lang !== 'en' || root !== '100%')) continue
        study.set({ dir, lang, root, limit, width })
        rows.push({ dir, lang, root, limit, width, ...study.measure() })
      }
    return rows
  })
  for (const { rows: columns, ...row } of rows) {
    const label = JSON.stringify([row.dir, row.lang, row.root, row.limit, row.width])
    log(browserName, 'candidate · page lines', { ...row, shapes: Object.fromEntries(Object.entries(columns).map(([key, r]) => [key, r.shape])) })
    const root = row.root === '200%' ? 32 : 16
    const inset = Math.min(0.04 * row.width, 1.5 * root)
    const limit = px(row.limit, root, row.width)
    const expected = Math.max(inset, (row.width - limit) / 2)
    // Every block on the content lines starts at one edge, and every block that fills them ends at one edge.
    expect(Math.max(...row.starts) - Math.min(...row.starts), label).toBeLessThanOrEqual(0.5)
    expect(Math.max(...row.ends) - Math.min(...row.ends), label).toBeLessThanOrEqual(0.5)
    expect(Math.abs(row.starts[0] - expected), label).toBeLessThanOrEqual(0.6)
    expect(Math.abs(row.ends[0] - expected), label).toBeLessThanOrEqual(0.6)
    // The masthead, the figure and the footer reach both edges, and what they hold returns to the content lines.
    expect(Math.max(...row.fullStarts.map(Math.abs), ...row.fullEnds.map(Math.abs)), label).toBeLessThanOrEqual(0.5)
    // The text group stops at its measure and never leaves the content lines.
    expect(row.prose, label).toBeLessThanOrEqual(Math.min(32 * root, row.content) + 0.5)
    expect(row.over, label + row.culprit).toBeLessThanOrEqual(0.5)
    expect(row.scroll, label).toBe(0)
    expect(row.clipped, label).toEqual([])
    expect(row.disorder, label).toBe(0)
    for (const r of Object.values(columns)) { expect(r.over, label).toBeLessThanOrEqual(0.5); expect(r.disorder, label).toBe(0) }
  }
})

test('candidate · columns wrap one at a time and a sized item keeps its share', async ({ page, browserName }) => {
  test.setTimeout(600_000)
  await open(page, 'handoff.html', 'bare', 2100)
  const found = await page.evaluate(() => {
    const out = []
    for (const lang of ['en', 'pt']) for (const min of ['11rem', '12rem', '14rem']) {
      study.set({ lang, min, limit: 'none' })
      const total = { lang, min, over: 0, disorder: 0, holes: 0, shareError: 0, notFilling: 0, tooNarrow: 0, rows: {} }
      for (let width = 320; width <= 2000; width += 12) {
        study.resize(width)
        for (const [key, row] of Object.entries(study.rows)) {
          const r = study.reading(row)
          const mine = total.rows[key] ??= { strained: 0, stacked: 0, uneven: 0, opens: null }
          total.over = Math.max(total.over, r.over)
          total.disorder += r.disorder
          if (r.hole > 1) total.holes++
          // Never narrower than the minimum, unless the whole row is.
          if (r.narrowest < Math.min(r.width, parseFloat(min) * 16) - 0.6) total.tooNarrow++
          for (const item of r.sized) {
            // Beside an unsized item a sized item has its share, or the minimum where the share would be less.
            if (item.beside) total.shareError = Math.max(total.shareError, Math.abs(item.width - Math.max(item.expected, parseFloat(min) * 16)))
            if (item.alone && Math.abs(item.width - r.width) > 0.6) total.notFilling++
          }
          if (r.state === 'row') mine.opens ??= r.width
          if (r.state === 'stack') mine.stacked += 12
          if (r.state === 'mixed') mine.uneven += 12
          if (r.state !== 'stack' && r.broken) mine.strained += 12
        }
      }
      out.push(total)
    }
    return out
  })
  for (const row of found) {
    log(browserName, 'candidate · columns', row)
    const label = JSON.stringify([row.lang, row.min])
    expect(row.over, label).toBeLessThanOrEqual(0.5)
    expect(row.disorder, label).toBe(0)
    expect(row.holes, label).toBe(0)
    expect(row.shareError, label).toBeLessThanOrEqual(0.6)
    expect(row.notFilling, label).toBe(0)
    expect(row.tooNarrow, label).toBe(0)
  }

  // Every named size, rows that ask for more than there is, and a gap in a unit that follows the text.
  const shares = await page.evaluate(() => {
    const names = { '1/4': 'is-one-quarter', '1/3': 'is-one-third', '1/2': 'is-half', '2/3': 'is-two-thirds', '3/4': 'is-three-quarters' }
    const rows = []
    study.set({ limit: 'none' })
    const bench = document.createElement('div')
    bench.className = 'columns'
    document.querySelector('#page').append(bench)
    for (const gap of ['', '0px', '1lh']) for (const set of [['1/4', null, null], ['1/3', null], ['1/2', null], [null, '2/3'], ['3/4', null], [null, '1/2', null],
      ['1/4', '1/2', '1/4'], ['1/3', '2/3'], ['1/2', '1/2'], ['1/4', '1/4'], ['1/3'], ['1/2', '1/2', null], ['2/3', '2/3'], ['3/4', '1/2', null]]) {
      bench.style.setProperty('--alma-gap', gap || null)
      // Larger text in each item must not change the gap its share is worked out from.
      bench.replaceChildren(...set.map(share => Object.assign(document.createElement('div'), { className: share ? names[share] : '', textContent: share || 'auto', style: 'font-size: 1.5rem' })))
      for (let width = 900; width < 1300; width += 37.3) {
        document.querySelector('#host').style.maxInlineSize = width + 'px'
        const r = study.reading(bench)
        rows.push({ gap: gap || 'default', set, width: r.width, shape: r.shape, widths: r.widths, hole: r.hole, over: r.over, gapPx: r.gap,
          error: Math.max(0, ...r.sized.filter(item => item.beside).map(item => Math.abs(item.width - item.expected))) })
      }
    }
    // A row that must never split, such as a weekday strip, is one declaration on the row.
    bench.style.setProperty('--alma-gap', '0.25rem')
    bench.style.flexWrap = 'nowrap'
    bench.replaceChildren(...['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(day => Object.assign(document.createElement('div'), { textContent: day })))
    document.querySelector('#host').style.maxInlineSize = '320px'
    const strip = study.reading(bench)
    // Alone in a box that takes its width from what it holds, as a dialog or a popover does.
    document.querySelector('#host').style.maxInlineSize = '1300px'
    const fit = document.createElement('div')
    fit.style.cssText = 'inline-size: fit-content; max-inline-size: 100%'
    fit.append(study.rows.fields.cloneNode(true))
    document.querySelector('#page').append(fit)
    const alone = study.reading(fit.firstChild)
    fit.remove()
    bench.remove()
    return { rows, alone: { width: alone.width, shape: alone.shape, over: alone.over }, strip: { shape: strip.shape, over: strip.over, widths: strip.widths } }
  })
  for (const row of shares.rows) {
    const label = JSON.stringify([row.gap, row.set, row.width])
    expect(row.over, label).toBeLessThanOrEqual(0.5)
    expect(row.hole, label).toBeLessThanOrEqual(1)
    expect(row.error, label).toBeLessThanOrEqual(0.6)
    if (row.gap === '1lh') expect(row.gapPx, label).toBe(24)
  }
  log(browserName, 'candidate · shares', { cases: shares.rows.length, alone: shares.alone, strip: shares.strip })
  expect(shares.strip.shape).toBe('7')
  expect(shares.strip.over).toBeLessThanOrEqual(0.5)
  expect(shares.alone.width).toBeGreaterThan(100)
  expect(shares.alone.over).toBeLessThanOrEqual(0.5)
})

test('candidate · a layout’s own setting applies and an ancestor’s does not travel', async ({ page, browserName }) => {
  await open(page, 'handoff.html', 'bare', 1440)
  const found = await page.evaluate(() => {
    study.set()
    // Remove the study's own rules so only the stylesheet and the settings below apply.
    document.querySelector('#trial').textContent = ''
    const el = document.querySelector('#page')
    const [row, grid, buttons] = [study.rows.stats, el.querySelector('[data-grid]'), el.querySelector('.buttons')]
    const gaps = () => [row, grid, buttons].map(layout => getComputedStyle(layout).columnGap)
    const tracks = () => getComputedStyle(grid).gridTemplateColumns.split(' ').length
    const out = { before: { gaps: gaps(), tracks: tracks(), shape: study.reading(row).shape } }
    el.style.setProperty('--alma-gap', '8px')
    el.style.setProperty('--alma-column-min', '30rem')
    out.onAncestor = { gaps: gaps(), tracks: tracks(), shape: study.reading(row).shape }
    el.style.removeProperty('--alma-gap')
    el.style.removeProperty('--alma-column-min')
    for (const layout of [row, grid, buttons]) layout.style.setProperty('--alma-gap', '8px')
    for (const layout of [row, grid]) layout.style.setProperty('--alma-column-min', '30rem')
    out.onLayout = { gaps: gaps(), tracks: tracks(), shape: study.reading(row).shape }
    return out
  })
  log(browserName, 'candidate · local settings', found)
  expect(found.before.gaps).toEqual(['24px', '24px', '12px'])
  expect(found.onAncestor).toEqual(found.before)
  expect(found.onLayout.gaps).toEqual(['8px', '8px', '8px'])
  expect(found.onLayout.tracks).toBeLessThan(found.before.tracks)
  expect(found.onLayout.shape).not.toBe(found.before.shape)
})

test('candidate · long words, media and plain fields stay inside a phone', async ({ page, browserName }) => {
  await open(page, 'handoff.html', 'bare', 1000)
  const rows = await page.evaluate(() => {
    const el = document.querySelector('#page')
    const key = 'TAGUS-EDITIONS-ARCHIVE-2026-WINTER-SERIES-BLUEHOUR-0001'.replaceAll('-', '_')
    // Ordinary HTML with no classes, directly on the content lines.
    el.insertAdjacentHTML('beforeend', `<div data-plain>
      <p>An unbroken key outside any text group: ${key}</p>
      <ul><li>${key}</li></ul><dl><dt>Key</dt><dd>${key}</dd></dl>
      <p><a href="#page">https://tagus-editions.example/archive/2026/winter/series/bluehour/0001/certificate</a></p>
      <img alt="" width="640" height="200" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='640' height='200'%3E%3Crect width='640' height='200' fill='%237fb7b0'/%3E%3C/svg%3E">
      <p><input value="A plain field with no class"> <select><option>A plain select with a long option to choose</option></select></p>
      <textarea cols="60" rows="2">A plain textarea</textarea>
    </div>`)
    const rows = []
    for (const root of ['100%', '200%']) for (const width of [320, 390]) {
      study.set({ root, width })
      const m = study.measure()
      const size = selector => parseFloat(getComputedStyle(el.querySelector('[data-plain] ' + selector)).fontSize)
      const body = parseFloat(getComputedStyle(document.body).fontSize)
      rows.push({ root, width, over: m.over, culprit: m.culprit, scroll: m.scroll, body, select: size('select'), textarea: size('textarea'), input: size('input'),
        image: Math.round(el.querySelector('[data-plain] img').getBoundingClientRect().width), content: m.content })
    }
    el.querySelector('[data-plain]').remove()
    return rows
  })
  for (const row of rows) {
    log(browserName, 'candidate · ordinary elements', row)
    const label = JSON.stringify([row.root, row.width])
    expect(row.over, label + row.culprit).toBeLessThanOrEqual(0.5)
    expect(row.scroll, label).toBe(0)
    expect([row.select, row.textarea, row.input], label).toEqual([row.body, row.body, row.body])
    expect(row.image, label).toBeLessThanOrEqual(row.content + 0.5)
  }
})

test('candidate · links, indicators and boundaries on six surfaces and three colour paths', async ({ page, browserName }) => {
  test.setTimeout(300_000)
  await open(page, 'handoff.html', 'bare', 1440)
  const found = await page.evaluate(({ css, samples }) => {
    const style = document.createElement('style')
    document.querySelector('link[rel=stylesheet]').replaceWith(style)
    // The two older colour paths are the stylesheet's own rules with the newer ones removed.
    const use = path => {
      // Chromium keeps an edited sheet when the same text is assigned again, so empty it first.
      style.textContent = ''
      style.textContent = css
      if (path === 'tinted') return
      const layer = [...style.sheet.cssRules].find(rule => rule.name === 'alma.components')
      const support = [...layer.cssRules].find(rule => rule.conditionText?.includes('contrast-color'))
      if (path === 'fallback') layer.deleteRule([...layer.cssRules].indexOf(support))
      else support.deleteRule([...support.cssRules].findIndex(rule => rule.conditionText?.includes('srgb-linear')))
    }
    const out = { named: [], sweep: [] }
    const card = document.querySelector('[data-surface="lavender"]')
    for (const path of ['tinted', 'bw', 'fallback']) for (const scheme of ['light', 'dark']) {
      use(path)
      study.set({ scheme })
      for (const region of document.querySelectorAll('[data-surface]')) out.named.push({ path, scheme, surface: region.dataset.surface, ...study.contrast(region) })
      const count = { path, scheme, samples: 0, text: 0, link: 0, ring: 0, primaryText: 0, fieldText: 0, worstLink: 99, worstRing: 99, worstPrimaryFill: 99 }
      for (const sample of samples) {
        card.style.setProperty('--alma-color', sample)
        const c = study.contrast(card)
        count.samples++
        count.text += c.text < 4.5
        count.link += c.link < 4.5
        count.ring += c.ring < 3
        count.primaryText += c.primaryText < 4.5
        count.fieldText += c.fieldText < 4.5
        count.worstLink = Math.min(count.worstLink, c.link)
        count.worstRing = Math.min(count.worstRing, c.ring)
        count.worstPrimaryFill = Math.min(count.worstPrimaryFill, c.primaryFill)
      }
      card.style.setProperty('--alma-color', '#e2dbff')
      out.sweep.push(count)
    }
    return out
  }, { css: candidate, samples })
  for (const row of found.named) log(browserName, 'candidate · surfaces', row)
  for (const row of found.sweep) log(browserName, 'candidate · surface sample', row)
  const pick = (path, scheme, surface) => found.named.find(row => row.path === path && row.scheme === scheme && row.surface === surface)
  for (const row of found.named) {
    const label = JSON.stringify([row.path, row.scheme, row.surface])
    expect(row.text, label).toBeGreaterThanOrEqual(4.5)
    expect(row.link, label).toBeGreaterThanOrEqual(4.5)
    expect(row.ring, label).toBeGreaterThanOrEqual(3)
    expect(row.primaryText, label).toBeGreaterThanOrEqual(4.5)
    expect(row.plainText, label).toBeGreaterThanOrEqual(4.5)
    expect(row.fieldText, label).toBeGreaterThanOrEqual(4.5)
    // A card keeps its colour to itself, so the controls inside have a fill of their own.
    if (['lavender', 'peach', 'grey', 'navy'].includes(row.surface)) expect(row.primaryFill, label).toBeGreaterThan(1.2)
    // A card on the default surface keeps the page's link colour wherever the browser can tell the surfaces apart.
    if (row.surface === 'default' && row.path !== 'fallback') expect(row.linkColour, label).toBe(pick(row.path, row.scheme, 'page').linkColour)
    if (row.surface !== 'default' && row.surface !== 'page') expect(row.linkColour, label).not.toBe(pick(row.path, row.scheme, 'page').linkColour)
    // The field's own line against its own fill, wherever the field has its default colour.
    if (row.path !== 'fallback' || row.scheme === 'light') expect(row.fieldInside, label).toBeGreaterThanOrEqual(3)
  }
  for (const row of found.sweep) {
    const label = JSON.stringify(row)
    expect(row.text + row.link + row.ring + row.primaryText + row.fieldText, label).toBe(0)
  }
})

test('candidate · forced colours give a card an edge', async ({ page, browserName }) => {
  await open(page, 'handoff.html', 'bare', 1000)
  const read = () => page.evaluate(() => { const s = getComputedStyle(document.querySelector('.card')); return s.outlineStyle + ' ' + s.outlineWidth })
  expect(await read()).toMatch(/^none/)
  await page.emulateMedia({ forcedColors: 'active' })
  const forced = await read()
  log(browserName, 'candidate · forced colours', { card: forced })
  expect(forced).toBe('solid 1px')
})

test('candidate · the keyboard follows the source and every indicator shows in full', async ({ page, browserName }) => {
  test.setTimeout(120_000)
  for (const [width, dir] of [[320, 'ltr'], [1440, 'ltr'], [390, 'rtl']]) {
    await open(page, 'handoff.html', 'bare&dir=' + dir, width)
    await page.locator('#page').evaluate(el => { el.tabIndex = -1; el.focus(); el.removeAttribute('tabindex') })
    const stops = []
    for (let i = 0; i < 70; i++) {
      await page.keyboard.press(nextKey(browserName))
      const stop = await page.evaluate(() => study.focusRing())
      if (!stop || stops.some(seen => seen.index === stop.index)) break
      stops.push(stop)
    }
    const accent = await page.evaluate(() => ({ page: getComputedStyle(document.querySelector('.brand')).outlineColor,
      card: getComputedStyle(document.querySelector('[data-row="order"] aside a')).outlineColor }))
    log(browserName, 'candidate · keyboard', { width, dir, stops: stops.length, cut: stops.filter(stop => stop.hidden > 0.5).map(stop => stop.name), accent })
    expect(stops.length, String(width)).toBe(45)
    expect(stops.map(stop => stop.index), String(width)).toEqual(stops.map(stop => stop.index).sort((a, b) => a - b))
    for (const stop of stops) expect(stop.hidden, width + stop.name).toBeLessThanOrEqual(0.5)
    // Inside a coloured card the indicator takes the card's text colour.
    expect(accent.card).not.toBe(accent.page)
  }
})
