const { test } = require('../../tests/fixture.cjs')
const { pathToFileURL } = require('node:url')
const { join } = require('node:path')

test('measure independent lines, shared tracks and one deliberate row', async ({ browserName, page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto(pathToFileURL(join(__dirname, 'columns.html')).href)
  const rows = await page.evaluate(() => {
    function sample(size, count = 5, root = '100%') {
      settings.elements.size.value = size
      settings.elements.count.value = count
      settings.elements.root.value = root
      const layouts = show()
      const spills = samples.some(el => el.scrollWidth > el.clientWidth + 1)
      return { size, count, root, layouts, spills }
    }
    return [sample(900, 3), sample(900), sample(720), sample(769),
      sample(900, 5, '125%'), sample(320, 5, '200%')]
  })
  for (const row of rows) console.log(JSON.stringify({browserName, ...row}))
})
