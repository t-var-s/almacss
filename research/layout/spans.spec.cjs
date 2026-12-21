const { test, expect } = require('../../tests/fixture.cjs')
const { pathToFileURL } = require('node:url')
const { join } = require('node:path')

test('measure requested spans, reading order and sparse grids', async ({ browserName, page }) => {
  await page.setViewportSize({ width: 2600, height: 900 })
  await page.goto(pathToFileURL(join(__dirname, 'spans.html')).href)
  const data = await page.evaluate(() => {
    const results = []
    function sweep(sizes, {minimum='14rem', gap='1.5rem', root='100%', count=5} = {}) {
      for (const span of [2,3]) {
        for (const position of ['First', 'Second']) {
          for (const [k,v] of Object.entries({span,count,position,minimum,gap,root})) settings.elements[k].value = v
          show()
          for (const size of sizes) {
            host.style.maxInlineSize = size + 'px'
            const layouts = measure().map(({lines,spill}) => {
              const items = lines.flat()
              const ordered = lines.every(line => line.every((item,i) => !i || item[1] >= line[i-1][1]+line[i-1][2]-0.5))
              const feature = items.find(box => box[0] === 'feature')
              return {w:lines.map(row => row.map(b => Math.round(b[2]*10)/10)), feature:feature[2], spill, ordered}
            })
          const cards = [...samples[0].querySelectorAll('article:not([hidden])')]
          const rects = cards.map(card => card.getBoundingClientRect())
          const followsSource = rects.every((rect, i) => !i || rect.top >= rects[i-1].bottom - .5 ||
            (rect.top === rects[i-1].top && rect.left >= rects[i-1].right - .5))
          results.push({size, span, count, position, minimum, gap, root, layouts, followsSource})
          }
        }
      }
    }
    sweep([320,471,472,600,719,720,968,1216,1800,2200])
    sweep([320,472,599,600,720,912,1800], {minimum:'18rem'})
    sweep([472,480,720,736,992], {gap:'2rem'})
    sweep([720,900,1210], {root:'125%'})
    sweep([320,720,944,1440,1936], {root:'200%'})
    for (const count of [1,2,3,7,5]) sweep([968,1800], {count})
    return results
  })
  for (const row of data) {
    console.log(JSON.stringify({browserName, ...row}))
    const [bounded] = row.layouts
    const root = 16 * parseFloat(row.root) / 100
    const min = parseFloat(row.minimum) * root
    const gap = parseFloat(row.gap) * root
    const slots = Math.max(1, Math.floor((row.size + gap) / (min + gap)))
    const width = (row.size + gap) / slots
    const span = Math.min(row.span, slots)
    expect(bounded.spill).toBe(0)
    expect(bounded.ordered).toBe(true)
    expect(row.followsSource).toBe(true)
    expect(bounded.w.flat()).toHaveLength(row.count)
    expect(Math.abs(bounded.feature - (span * width - gap))).toBeLessThan(1)
    expect(Math.min(...bounded.w.flat())).toBeGreaterThanOrEqual(Math.min(min, row.size) - 1)
  }
})
