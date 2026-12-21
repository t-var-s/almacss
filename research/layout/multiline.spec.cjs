const { test, expect } = require('../../tests/fixture.cjs')
const { pathToFileURL } = require('node:url')
const { join } = require('node:path')

test('compare day boundaries with and without a visit', async ({ page }) => {
  await page.setViewportSize({ width: 2000, height: 900 })
  await page.goto(pathToFileURL(join(__dirname, 'multiline.html')).href)
  await page.evaluate(() => document.fonts.ready)
  const results = await page.evaluate(() => {
    const data = []
    function sweep(sizes, {gap='1.5rem',root='100%',local='100%',copy='Short'}={}) {
      for (const [k,v] of Object.entries({gap,root,local,copy})) options.elements[k].value=v
      for (const size of sizes) for (const omit of [true,false]) for (const newRow of [false,true]) {
        options.elements.size.value=size
        options.elements.omit.checked=omit
        options.elements.newRow.checked=newRow
        data.push({size,omit,newRow,root,local,gap,copy,...build()})
      }
    }
    sweep([320,471,472,600,720,768,769,960,967,968,1000,1600])
    sweep([320,720,960,968,1000,1210],{root:'125%',copy:'Long'})
    sweep([320,960,1000,1600],{root:'200%',copy:'Long'})
    sweep([720,769,960,968,1000],{local:'125%',copy:'Long'})
    sweep([456,944,960,968],{gap:'1rem'})
    sweep([472,968,992],{gap:'2rem'})
    return data
  })
  for (const {size,omit,newRow,root,local,gap,flat,auto,pairs,shared} of results) {
    for (const layout of [flat,auto,pairs,shared]) {
      expect(layout.overflow).toBe(false)
      if (newRow || layout===pairs || layout===shared) expect(layout.mixed).toBe(false)
      if (size===320) expect(layout.cells.every(c=>c.w===320)).toBe(true)
      const ordered = layout.cells.toSorted((a,b)=>a.y-b.y || a.x-b.x)
      expect(ordered.map(c=>c.id)).toEqual(omit?[0,1,3,4,5]:[0,1,2,3,4,5])
    }
    if (root!=='100%' || local!=='100%') continue
    if (gap==='2rem' && size===968) {
      expect(shared.smallest).toBe(218)
      expect(pairs.smallest).toBe(468)
    }
    if (gap!=='1.5rem') continue
    if (size===1000) {
      expect(flat.mixed).toBe(omit && !newRow)
      expect(pairs.cells[1].w).toBe(omit?488:232)
      expect(shared.cells[1].w).toBe(232)
      for (const other of [flat,pairs]) {
        if (omit && (other===pairs || !newRow)) continue
        for (const [i,cell] of other.cells.entries()) {
          for (const key of ['x','y','w']) expect(cell[key]).toBeCloseTo(shared.cells[i][key],2)
        }
      }
    }
    if (size===1600 && !omit) {
      expect(auto.rows).toBe(newRow?2:1)
      expect(auto.smallest).toBeCloseTo(newRow?517.33:246.67,0)
    }
    if (size===720 && !omit) {
      expect([flat,auto,pairs,shared].map(x=>x.rows)).toEqual([6,2,4,4])
    }
  }
})
