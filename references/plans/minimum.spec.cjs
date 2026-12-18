const { test, expect } = require('../../tests/fixture.cjs')
const { pathToFileURL } = require('node:url')
const { join } = require('node:path')

test('compare grid minimums with the same content and gaps', async ({ browserName, page }) => {
  await page.setViewportSize({ width: 2200, height: 900 })
  await page.goto(pathToFileURL(join(__dirname, 'minimum.html')).href)
  await page.evaluate(() => document.fonts.ready)
  const data = await page.evaluate(() => {
    const results = []
    function sweep(sizes, {face='Allo', gap='1.5rem', root='100%', count=6, buttons='Wrap'} = {}) {
      for (const kind of ['photo','en','save','pt','search']) {
        for (const [k,v] of Object.entries({kind,count,face,root,gap,buttons})) settings.elements[k].value = v
        show()
        for (const size of sizes) {
          host.style.maxInlineSize = size+'px'
          results.push({size,kind,count,face,root,gap,buttons,rows:measure()})
        }
      }
    }
    sweep([240,320,472,600,719,720,840,900,912,960,967,968,1000,1056,1224,1440])
    sweep([720,960,968,1224], {buttons:'Prototype'})
    sweep([720,960,968,1224], {gap:'1rem'})
    sweep([720,960,968], {count:2})
    sweep([320,720,912,960,968,1056], {face:'System'})
    sweep([320,900,960,1210], {root:'125%'})
    sweep([320,720,960,1440], {root:'200%'})
    return results
  })
  for (const entry of data) {
    const {size,buttons,rows,root,count,gap} = entry
    const unit = parseFloat(root)*.16
    const g = parseFloat(gap)*unit
    for (const [i,min] of [9,14,18,21].entries()) {
      const expected = Math.min(count, Math.max(1, Math.floor((size+g)/(min*unit+g))))
      expect(rows[i].across).toBe(expected)
      if (buttons==='Wrap') {
        expect(rows[i].overflow).toBe(false)
        expect(rows[i].excess).toBeLessThan(.5)
      }
    }
    console.log(JSON.stringify({browserName,...entry}))
  }
})
