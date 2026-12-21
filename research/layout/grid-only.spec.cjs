const { test, expect } = require('../../tests/fixture.cjs')
const { pathToFileURL } = require('node:url')
const { join } = require('node:path')

test('compare grid recipes and an independent-line substitute', async ({ browserName, page }) => {
  await page.setViewportSize({ width: 2100, height: 900 })
  await page.goto(pathToFileURL(join(__dirname, 'grid-only.html')).href)
  await page.evaluate(() => document.fonts.ready)
  const data = await page.evaluate(() => {
    const results = []
    for (const [size, root] of [[320, '200%'], [471], [472], [720], [769], [967], [968], [999.5], [1000],
        [1000, '125%'], [1210, '125%'], [1800]]) {
      settings.elements.size.value = size
      settings.elements.root.value = root || '100%'
      for (const trip of ['both', 'oneway', 'return', 'both']) {
        settings.elements.trip.value = trip
        const boxes = show()
        const modes = samples.map(sample => [...sample.querySelectorAll('.row, .dates')]
          .map(el => getComputedStyle(el).display))
        const spill = samples.map(sample => sample.scrollWidth > sample.clientWidth + 1)
        results.push({ size, root: root || '100%', trip, boxes, modes, spill })
      }
    }
    return results
  })
  for (const row of data) {
    const { boxes, modes, spill } = row
    console.log(JSON.stringify({browserName, ...row}))
    for (const [i, groups] of modes.entries()) {
      expect([...new Set(groups)]).toEqual([i === 3 ? 'flex' : 'grid'])
    }
    expect(spill).toEqual([false, false, false, false, false])
    // Flexbox is the negative control. Matching boxes alone cannot identify the layout mode.
    for (const [a, b] of [[1, 3], [2, 4]]) {
      const positions = boxes[a].flat(2)
      const other = boxes[b].flat(2)
      expect(Math.max(...positions.map((v, i) => Math.abs(v - other[i])))).toBeLessThan(1)
    }
    const [first, second] = boxes[2]
    if (row.size === 1000 && row.root === '100%') {
      expect(first.map(field => field[2])).toEqual([488, 232, 232])
      if (row.trip === 'return') {
        expect(boxes[1][1][2][0]).toBe(512)
        expect(second[2][0]).toBe(768)
      }
    }
    for (const [i, field] of second.entries()) {
      if (!field) continue
      for (const k of [0, 2]) expect(Math.abs(first[i][k] - field[k])).toBeLessThan(1)
    }
    if (row.size === 320) {
      for (const layout of boxes) {
        for (const group of layout) {
          const fields = group.filter(Boolean)
          for (const [i, field] of fields.entries()) {
            expect(field[2]).toBeCloseTo(320, 0)
            if (i) expect(field[1]).toBeGreaterThan(fields[i - 1][1])
          }
        }
      }
    }
  }
})

test('compare parent templates with a half on the item', async ({ page }) => {
  await page.setViewportSize({ width: 1550, height: 900 })
  await page.goto(pathToFileURL(join(__dirname, 'fractions.html')).href)
  const rows = await page.evaluate(() => {
    const results = []
    for (const [size, root] of [[1000, '100%'], [1240, '125%'], [320, '200%']]) {
      for (const gap of ['0rem', '1.5rem', '2rem']) {
        for (const nav of ['Visible', 'Hidden']) {
          for (const [key, value] of Object.entries({size, root, gap, nav})) settings.elements[key].value = value
          const boxes = show()
          results.push({ size, gap: parseFloat(getComputedStyle(layouts[0]).columnGap), nav, boxes })
        }
      }
    }
    return results
  })
  for (const {size, gap, nav, boxes} of rows) {
    const [ratio, exact, tracks, prototype, adaptive] = boxes
    for (const [i, panel] of prototype.entries()) {
      if (!panel) continue
      for (const k of [0, 1, 2]) expect(adaptive[i][k]).toBeCloseTo(panel[k], 0)
    }
    if (size === 320) {
      for (const layout of boxes) {
        const fields = layout.filter(Boolean)
        for (const [i, field] of fields.entries()) {
          expect(field[1]).toBeCloseTo(size, 0)
          if (i) expect(field[2]).toBeGreaterThan(fields[i - 1][2])
        }
      }
      continue
    }
    const half = (size - gap) / 2
    const quarter = (half - gap) / 2
    expect(ratio[nav === 'Visible' ? 1 : 2][1]).toBeCloseTo(half - gap / 2, 0)
    expect(tracks[1][1]).toBeCloseTo(half, 0)
    expect(tracks[1][0]).toBeCloseTo(quarter + gap, 0)
    expect(prototype[1][1]).toBeCloseTo(half, 0)
    expect(exact[1][1]).toBeCloseTo(nav === 'Visible' ? half : quarter, 0)
    expect(prototype[2][1]).toBeCloseTo(nav === 'Visible' ? quarter : half, 0)
  }
})
