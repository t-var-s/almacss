// Exploratory observations only. The column contract is still under discussion.
const { test } = require('../../tests/fixture.cjs')
const { pathToFileURL } = require('node:url')
const { join } = require('node:path')

test('compare column arrangements at the same available widths', async ({ browserName, page }) => {
  await page.setViewportSize({ width: 2048, height: 900 })
  await page.goto(pathToFileURL(join(__dirname, 'stacking.html')).href)
  await page.evaluate(() => document.fonts.ready)
  const rows = await page.evaluate(() => {
    const rows = []
    const defaults = Object.fromEntries(new FormData(tools))
    function sample(shape, kind, sizes, options = {}) {
      for (const [k,v] of Object.entries({ ...defaults, shape, kind, ...options })) get(k).value = v
      show()
      for (const size of sizes) {
        // Only the width changes here. CSS handles all the transitions.
        main.style.maxInlineSize = size + 'px'
        const results = measure()
        const metrics = samples.map(sample => {
          const cards = [...sample.querySelectorAll('.item:not([hidden])')]
          const widths = cards.map(el => el.getBoundingClientRect().width - 2*parseFloat(getComputedStyle(el).paddingInlineStart))
          const buttons = [...sample.querySelectorAll('.item:not([hidden]) button')]
          const demand = buttons.map(el => el.getBoundingClientRect().width)
          return [Math.round(Math.min(...widths)*10)/10, Math.max(0, ...demand.map(Math.round)),
            Math.round(sample.getBoundingClientRect().height)]
        })
        rows.push({ shape, kind, size, options, results, metrics })
      }
    }
    sample('2', 'field', [407, 408, 600, 768, 769])
    sample('3', 'trip', [471, 472, 719, 720, 768, 769])
    sample('3', 'trip', [600, 900], {last:'hide'})
    sample('split', 'trip', [900, 968], {last:'hide'})
    sample('7', 'day', [600, 703, 704, 720, 768, 769])
    sample('7', 'trip', [720, 768, 769, 960, 1711, 1712])
    sample('split', 'trip', [471, 472, 768, 769, 960, 967, 968])
    sample('split', 'trip', [960, 968, 991, 992], {gap:'2rem'})
    sample('split', 'trip', [919, 920, 960], {gap:'0.5rem'})
    sample('3', 'trip', [768, 769, 851, 852, 900, 960, 961], {type:'1.25rem'})
    sample('3', 'trip', [899, 900, 960, 961], {root:'125%'})
    for (const buttons of ['prototype', 'wrap']) {
      sample('3', 'pt', [768, 769, 872, 873, 911, 912], {buttons})
      sample('split', 'pt', [769, 960, 968, 1171, 1172, 1223, 1224], {buttons})
    }
    return rows
  })
  for (const row of rows) console.log(JSON.stringify({ browserName, ...row }))
  await page.setViewportSize({ width: 320, height: 900 })
  const narrow = await page.evaluate(() => {
    get('root').value = '200%'
    get('gap').value = '2rem'
    get('buttons').value = 'wrap'
    return ['field', 'pt', 'day'].map(kind => {
      get('kind').value = kind
      get('shape').value = kind === 'day' ? '7' : 'split'
      show()
      return [kind, document.documentElement.scrollWidth - innerWidth, measure()]
    })
  })
  console.log(JSON.stringify({ browserName, narrow }))
})
