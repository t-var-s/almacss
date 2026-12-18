// npm test -- --config references/plans/widths.config.cjs subgrid
const { test, expect } = require('../../tests/fixture.cjs')
const { pathToFileURL } = require('node:url')
const { join } = require('node:path')

test('measure shared rows and columns through reflow', async ({ browserName, page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto(pathToFileURL(join(__dirname, 'subgrid.html')).href)
  await page.evaluate(() => document.fonts.ready)
  const data = await page.evaluate(() => {
    const rect = el => el.getBoundingClientRect()
    const width = el => Math.round(rect(el).width * 10) / 10
    const top = el => Math.round(rect(el).top)
    const cards = group => [...group.querySelectorAll('article:not([hidden])')].map(card => {
      const [, body, footer] = card.children
      return [top(card) - top(group), body.hidden ? null : top(body) - top(card),
        top(footer) - top(card), Math.round(rect(card).height)]
    })
    const split = example => {
      const pair = example.querySelector('.pair')
      const lead = example.querySelector('.lead')
      const [a, b] = pair.children
      return [width(pair), width(a), top(a) === top(b), top(pair) === top(lead)]
    }
    const rows = []
    function sample(size, root = '100%', count = 3, hide = false) {
      tools.elements.size.value = size
      tools.elements.root.value = root
      tools.elements.count.value = count
      tools.elements.body.value = hide ? 'Hidden' : 'Visible'
      show()
      const plans = examples.filter(el => el.classList.contains('planned')).map(el => ({
        tracks: [...el.querySelectorAll('i')].filter(i => width(i) > 0).length,
        fields: [...el.querySelectorAll('.cell')].flatMap(cell =>
          [rect(cell).left - rect(el).left, rect(cell).top - rect(el).top, rect(cell).width])
      }))
      rows.push({size, root, count, hide, cards: tours.map(cards), splits: examples.map(split), plans,
        spills: [...document.querySelectorAll('.tour, .cell, .pair, .example')]
          .filter(el => el.scrollWidth > el.clientWidth + 1)
          .map(el => [el.closest('.tours, .example').className, el.className])})
    }
    for (const size of [320, 360, 471, 472, 720, 768, 769, 960, 967, 968, 1200]) sample(size)
    sample(960, '100%', 4)
    sample(960, '100%', 3, true)
    sample(960, '125%')
    sample(1210, '125%')
    sample(320, '200%')
    return rows
  })
  for (const row of data) {
    console.log(JSON.stringify({browserName, ...row}))
    const [four, twelve] = row.plans
    for (const [i, edge] of four.fields.entries()) expect(Math.abs(edge - twelve.fields[i])).toBeLessThan(1)
  }
})
