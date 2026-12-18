const { test, expect } = require('../../tests/fixture.cjs')
const { pathToFileURL } = require('node:url')
const { join } = require('node:path')

test('compare CSS span calculations with actual track counts', async ({ browserName, page }) => {
  await page.setViewportSize({ width: 2500, height: 900 })
  await page.goto(pathToFileURL(join(__dirname, 'rounding.html')).href)
  const data = await page.evaluate(() => {
    if (!supported) return null
    // Empty auto-fit tracks collapse to 0px, but remain in the resolved list.
    // These controls count native explicit tracks without any spanning items.
    const probes = ['raw','whole','quarter'].map(key => {
      const probe = document.createElement('div')
      probe.className = 'grid sample ' + key
      host.append(probe)
      return probe
    })
    function sweep(label, scales, spans, offsets, snapBoundary = false) {
      const stats = Object.keys(variants).map(key => ({
        key, under:0, over:0, changed:0, visible:0, scroll:0, beyond:0
      }))
      let total = 0
      for (const scale of scales) for (const request of spans) {
        for (const root of [16,17,17.6,18.3,20]) for (const min of [14,14.05,18]) for (const gap of [1.5,1.3,2]) {
          const base = request*min*root + (request-1)*gap*root
          const targets = snapBoundary ? [1,.25].map(step =>
            (request*Math.round(min*root/step) + (request-1)*Math.round(gap*root/step))*step) : [base]
          for (const target of targets) for (const offset of offsets) {
            total++
            setup(root,min,gap,request,target + offset,scale)
            const rows = measure()
            const counts = probes.map(p => getComputedStyle(p).gridTemplateColumns.split(' ').length)
            rows.forEach(({span,feature,edge,spill},i) => {
              const tally = stats[i]
              const tracks = counts[i===4 ? 1 : i===5 ? 2 : 0]
              const expected = Math.min(request,tracks)
              const used = i ? parseInt(span.replace('span ',''),10) : expected
              if (used < expected) tally.under++
              if (used > expected) {
                tally.over++
                tally.firstOver ??= {scale, request,root,min,gap,target,offset,tracks,used,actual:rows[i].tracks,
                  template:getComputedStyle(samples[i]).gridTemplateColumns, probe:getComputedStyle(probes[0]).gridTemplateColumns}
              }
              if (tracks !== counts[0]) tally.changed++
              if (Math.abs(feature - rows[0].feature) > scale) tally.visible++
              if (spill > 0) tally.scroll++
              if (edge > scale) tally.beyond++
            })
          }
        }
      }
      return {label,total,stats}
    }
    const examples = [0,1,2,3,4].map(i => {
      settings.elements.preset.selectedIndex = i
      settings.elements.preset.dispatchEvent(new Event('input',{bubbles:true}))
      const feature = samples[1].firstElementChild
      feature.style.flexGrow = 'calc(100cqi / 1px)'
      const cqi = getComputedStyle(feature).flexGrow
      const hostWidth = host.getBoundingClientRect().width
      const boxes = measure().map(({tracks,span,spill,edge,feature,min},i) => {
        const area = samples[i].parentNode
        area.scrollLeft = 10
        const scroll = area.scrollLeft
        area.scrollLeft = 0
        return [tracks,span,spill,edge,feature,min,scroll]
      })
      return {cqi,hostWidth,boxes}
    })
    return {examples, sweeps:[
      sweep('original',[1],[3],[-.04,-.02,0,.02,.04]),
      sweep('zoom',[1.1,1.25],[2,3],[-.02,0,.02]),
      sweep('rounded boundaries',[1],[2,3],[-.02,0,.02],true),
      sweep('zoom on rounded boundaries',[1.1,1.25],[2,3],[-.02,0,.02],true)
    ]}
  })
  test.skip(!data, 'Typed arithmetic unavailable in this browser')
  console.log(JSON.stringify({browserName, examples:data.examples}))
  for (const sweep of data.sweeps) {
    console.log(JSON.stringify({browserName,...sweep}))
    expect(sweep.stats[0].beyond).toBe(0)
  }
  // Check that feature detection leaves a working ordinary grid in this study.
  const fallback = await page.evaluate(() => {
    for (const rule of [...document.querySelector('style').sheet.cssRules]) {
      if (rule instanceof CSSSupportsRule) while (rule.cssRules.length) rule.deleteRule(0)
    }
    setup(16, 14, 1.5, 3, 320)
    return measure().slice(1)
  })
  for (const row of fallback) {
    expect(row.tracks).toBe(1)
    expect(row.spill).toBe(0)
    expect(row.min).toBeCloseTo(320, 0)
  }
})
