const { test, expect } = require('../../tests/fixture.cjs')
const { pathToFileURL } = require('node:url')
const { join } = require('node:path')

test('measure DOM counts and direct automatic spans', async ({ browserName, browser, page }) => {
  await page.setViewportSize({ width: 2500, height: 900 })
  await page.goto(pathToFileURL(join(__dirname, '../layout/spans.html')).href)
  const data = await page.evaluate(() => {
    const grid = document.querySelector('.arithmetic')
    const supports = {
      count: CSS.supports('z-index: sibling-count()'),
      math: CSS.supports('grid-column: span round(down, 10px / 1px, 1)')
    }
    const results = []
    function sweep(sizes, {minimum='14rem', gap='1.5rem', root='100%'} = {}) {
      for (const count of [1,2,5]) for (const span of [2,3]) {
        for (const [k,v] of Object.entries({span,count,minimum,gap,root})) settings.elements[k].value = v
        show()
        for (const size of sizes) {
          host.style.maxInlineSize = size + 'px'
          const {lines,spill} = measure()[3]
          results.push({size, span, count, minimum, gap, root, spill,
            widths:lines.map(row => row.map(b => Math.round(b[2]*10)/10))})
        }
      }
    }
    sweep([320,471,471.97,472,472.03,600,719,719.97,720,720.03,968,1216,1800])
    sweep([472,599,599.97,600,600.03,720,911.97,912,912.03,1800], {minimum:'18rem'})
    sweep([472,480,720,736,992], {gap:'2rem'})
    sweep([720,900,1210], {root:'125%'})
    sweep([320,720,944,1440,1936], {root:'200%'})
    settings.elements.count.value = 2
    settings.elements.span.value = 2
    settings.elements.size.value = 968
    settings.elements.root.value = '100%'
    show()
    function read() {
      const first = grid.firstElementChild
      grid.style.zIndex = 'sibling-count()'
      first.style.zIndex = 'sibling-count()'
      return {parent:getComputedStyle(grid).zIndex, card:getComputedStyle(first).zIndex,
        label:getComputedStyle(first).counterReset, widths:measure()[3].lines.flat().map(b=>Math.round(b[2]))}
    }
    const hidden = read()
    const others = [...grid.querySelectorAll('[hidden]')]
    others.forEach(el => el.remove())
    const removed = read()
    grid.append(...others)
    const restored = read()
    // Measure disagreements with native Grid near fractional track boundaries.
    // This is a separate stress probe, not an expectation that both algorithms match.
    settings.elements.count.value = 5
    settings.elements.span.value = 3
    show()
    const stress = {cases:0, different:0, overflow:0}
    for (const root of [16,17,17.6,18.3,20]) for (const min of [14,14.05,18]) for (const gap of [1.5,1.3,2]) {
      document.documentElement.style.fontSize = root + 'px'
      host.style.setProperty('--minimum', min + 'rem')
      host.style.setProperty('--space', gap + 'rem')
      for (const delta of [-.04,-.02,0,.02,.04]) {
        host.style.maxInlineSize = ((3*min + 2*gap) * root + delta) + 'px'
        const [bounded,,,direct] = measure()
        stress.cases++
        if (Math.abs(bounded.lines[0][0][2] - direct.lines[0][0][2]) > 1) stress.different++
        if (direct.spill) {
          stress.overflow++
          stress.firstOverflow ??= {root, min, gap, delta, pixels:direct.spill}
        }
      }
    }
    settings.elements.count.value = 2
    settings.elements.span.value = 2
    show()
    // Omit both enhancements in this page only.
    for (const rule of [...document.querySelector('style').sheet.cssRules]) {
      if (rule instanceof CSSSupportsRule) while (rule.cssRules.length) rule.deleteRule(0)
    }
    const fallback = read()
    return {results, supports, hidden, removed, restored, fallback, stress}
  })
  const {results, ...features} = data
  const mismatches = results.filter(({size, count, span, minimum, gap, root, widths, spill}) => {
    const rem = 16*parseFloat(root)/100
    const g = parseFloat(gap)*rem
    const capacity = Math.max(1, Math.floor((size+g)/(parseFloat(minimum)*rem+g)))
    const request = data.supports.math ? Math.min(span, capacity) : 1
    const tracks = Math.min(capacity, count-1+request)
    const unit = (size+g)/tracks
    return spill || widths.flat().some((w,i) => Math.abs(w - ((i ? 1 : request)*unit-g)) > 1)
  })
  console.log(JSON.stringify({browserName, version:browser.version(), ...features,
    cases:results.length, mismatches:mismatches.length, first:mismatches[0]}))
  if (data.supports.count) {
    expect(data.hidden.card).toBe('7')
    expect(data.hidden.parent).toBe('1')
    expect(data.removed.card).toBe('2')
  }
  expect(data.restored).toEqual(data.hidden)
  expect(data.removed.widths).toEqual(data.hidden.widths)
  expect(data.fallback.widths).toEqual([472,472])
  expect(mismatches).toHaveLength(0)
})
