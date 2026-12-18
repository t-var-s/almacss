const { test, expect } = require('../../tests/fixture.cjs')
const { pathToFileURL } = require('node:url')
const { join } = require('node:path')

test('fit visible requests while retaining the subgrid', async ({ browserName, page }) => {
  await page.setViewportSize({ width: 2500, height: 900 })
  await page.goto(pathToFileURL(join(__dirname, 'fill.html')).href)
  const data = await page.evaluate(() => {
    const results = []
    function sweep(sizes, {minimum='14rem', gap='1.5rem', root='100%'} = {}) {
      for (const span of [2,3,0]) {
        for (const count of [4,3,2,1,0,4]) {
          for (const [k,v] of Object.entries({span,count,minimum,gap,root})) settings.elements[k].value = v
          show()
          for (const size of sizes) {
            host.style.maxInlineSize = size + 'px'
            const [original, fit, paired, balanced] = measure()
            const cards = [...samples[1].querySelectorAll('article:not([hidden])')]
            const rects = cards.map(card => card.getBoundingClientRect())
            const ordered = rects.every((rect, i) => !i || rect.top >= rects[i-1].bottom - .5 ||
              (rect.top === rects[i-1].top && rect.left >= rects[i-1].right - .5))
            const widths = sample => sample.lines.map(line => line.map(box => Math.round(box[1]*10)/10))
            results.push({size, span, count, minimum, gap, root, ordered, spill:fit.spill,
              before:widths(original), widths:widths(fit), paired:widths(paired),
              balanced:widths(balanced), balancedSpill:balanced.spill})
          }
        }
      }
    }
    sweep([320,471,472,600,719,720,967,968,969,1000,1215,1216,1500,1800,2200])
    sweep([472,600,968,1200,1224,1800], {minimum:'18rem'})
    sweep([472,480,968,992,1800], {gap:'2rem'})
    sweep([720,900,1210], {root:'125%'})
    sweep([320,720,944,1440,1936], {root:'200%'})
    return results
  })
  const errors = []
  for (const row of data) {
    const {size, count, span, widths} = row
    if (!span && !count) {
      expect(widths).toEqual([])
      continue
    }
    const rem = 16 * parseFloat(row.root) / 100
    const gap = parseFloat(row.gap) * rem
    const min = parseFloat(row.minimum) * rem
    const slots = Math.min(count + span, Math.max(1, Math.floor((size + gap) / (min + gap))))
    const unit = (size + gap) / slots
    const actual = widths.flat()
    const expected = Array(count).fill(unit - gap)
    if (span) expected.unshift(Math.min(slots, span) * unit - gap)
    if (!row.ordered || row.spill || actual.length !== expected.length ||
        actual.some((w,i) => Math.abs(w - expected[i]) > 1)) errors.push({row, expected})
    if (span === 2 && count === 4) {
      expect(row.balancedSpill).toBe(false)
      for (const line of row.balanced) {
        const used = line.reduce((sum,w) => sum + w, 0) + (line.length - 1) * gap
        expect(Math.abs(used - size)).toBeLessThan(1)
      }
    }
    if (span === 2 && count === 4 && size === 968 && row.root === '100%') {
      console.log(JSON.stringify({browserName, ...row}))
      if (row.minimum === '14rem' && row.gap === '1.5rem') {
        expect(widths).toEqual([[472,224,224],[224,224]])
        expect(row.paired).toEqual([[472,224,224],[472,472]])
      }
    }
  }
  console.log(JSON.stringify({browserName, sampled:data.length, failures:errors.length, first:errors[0]}))
  expect(errors.length).toBe(0)
})
