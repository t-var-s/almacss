const { test, expect } = require('../../tests/fixture.cjs')
const { pathToFileURL } = require('node:url')
const { join } = require('node:path')

test('measure collection gaps, card edges and spacing between paragraphs', async ({ page }) => {
  await page.setViewportSize({ width: 1500, height: 900 })
  await page.goto(pathToFileURL(join(__dirname,'spacing.html')).href)
  await page.evaluate(() => document.fonts.ready)
  const data = await page.evaluate(() => {
    const results = []
    function sweep(sizes, {count=3, amount='1rem', root='100%', text='100%', leading='1.5', reader=false}={}) {
      for (const [k,v] of Object.entries({count,amount,root,text,leading})) settings.elements[k].value=v
      settings.elements.reader.checked=reader
      for (const flow of ['Prose','Stack']) for (const width of sizes) {
        settings.elements.flow.value=flow
        settings.elements.width.value=width
        const grids=show()
        const reading=passages.map(el=>{
          const [a,b,c]=[...el.children].map(p=>p.getBoundingClientRect())
          return {name:el.parentElement.id.slice(8), spaces:[b.top-a.bottom,c.top-b.bottom], overflow:el.scrollWidth>el.clientWidth+1}
        })
        results.push({width,count,amount,root,text,leading,reader,flow,grids,reading})
      }
    }
    sweep([320,472,680,712,720,968],{count:2})
    sweep([320,464,472,704,712,720,968])
    sweep([320,472,720,968],{text:'87.5%',amount:'0.5rem'})
    sweep([320,680,712,960],{text:'125%',leading:'1.8'})
    sweep([320,600,900],{root:'125%',amount:'2rem'})
    sweep([320,720,960],{root:'200%'})
    for (const root of ['100%','200%']) sweep([320,472,720,960],{reader:true,root})
    return results
  })
  for (const {width,count,amount,root,text,leading,reader,flow,grids,reading} of data) {
    const rem = parseFloat(root)*.16
    const em = rem*parseFloat(text)/100
    const alternative = parseFloat(amount)*rem
    for (const sample of reading) {
      expect(sample.overflow).toBe(false)
      for (const distance of sample.spaces) expect(distance).toBeCloseTo(grids[sample.name].rhythm,1)
    }
    for (const [name,r] of Object.entries(grids)) {
      const expectedGap=['gap','linked'].includes(name)?alternative:1.5*rem
      const expectedInset=['inset','linked'].includes(name)?alternative:1.5*rem
      let rhythm=name==='linked'?alternative:1.5*rem
      if (reader) rhythm=2*em+(flow==='Stack'?rhythm:0)
      else if (flow==='Prose' && name==='type') rhythm=em
      else if (flow==='Prose' && name==='line') rhythm=em*Number(leading)
      expect(r.overflow).toBe(false)
      expect(r.gap).toBeCloseTo(expectedGap,1)
      expect(r.inset).toBeCloseTo(expectedInset,1)
      expect(r.rhythm).toBeCloseTo(rhythm,1)
    }
    if (width===712 && count===3) {
      expect(grids.base.across).toBe(2)
      expect(grids.gap.across).toBe(3)
      expect(grids.inset.across).toBe(2)
      expect(grids.linked.across).toBe(3)
    }
  }
})
