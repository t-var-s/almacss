const { test, expect } = require('../../tests/fixture.cjs')
const { pathToFileURL } = require('node:url')
const { join } = require('node:path')

test('measure explicit tracks, automatic spans and wrapping', async ({ browserName, page }) => {
  await page.setViewportSize({ width: 2600, height: 900 })
  await page.goto(pathToFileURL(join(__dirname, 'responsive-tracks.html')).href)
  const data = await page.evaluate(() => {
    const results = []
    function sweep(sizes, {gap='1.5rem', type='1rem', root='100%', copy='Short'} = {}) {
      for (const position of ['Middle', 'First']) {
        for (const [k,v] of Object.entries({gap,type,root,copy,position})) settings.elements[k].value = v
        show()
        for (const size of sizes) {
          host.style.maxInlineSize = size + 'px'
          const rows = measure().map(({lines, spill}) => ({
            w: lines.map(line => line.map(box => Math.round(box[2] * 10) / 10)), spill,
            order: lines.flat().map(box => box[0]).join('')
          }))
          results.push({size, gap, type, root, copy, position, rows})
        }
      }
    }
    sweep([320, 471, 472, 600, 719, 720, 943, 944, 967, 968, 1000, 1440, 2200])
    sweep([320, 720, 944, 968, 1000], {copy:'Longer'})
    sweep([912, 943, 944], {gap:'0.5rem'})
    sweep([944, 960, 992], {gap:'2rem'})
    sweep([1000, 1167, 1168, 1192], {type:'1.25rem', copy:'Longer'})
    sweep([1000, 1179, 1180, 1210], {root:'125%'})
    sweep([320, 720, 1888, 1936], {root:'200%', copy:'Longer'})
    return results
  })
  for (const row of data) {
    console.log(JSON.stringify({browserName, ...row}))
    const [, pattern, queried, shared, equal, flex] = row.rows
    for (const layout of [queried, shared, equal, flex]) {
      expect(layout.spill).toBe(0)
      expect(layout.order).toBe(row.position === 'First' ? 'ANR' : 'NAR')
    }
    if (row.size === 320) {
      expect(shared.w).toEqual([[320], [320], [320]])
      expect(queried.w).toEqual(shared.w)
    }
    if (row.size === 720 && row.root === '100%') {
      expect(pattern.spill).toBe(224)
      expect(shared.w).toEqual(row.position === 'First' ? [[472, 224], [224]] : [[224, 472], [224]])
    }
  }
})
