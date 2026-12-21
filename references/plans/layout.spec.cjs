// The layout study as it stood at e91e726. Its page loads prototype.css, so these describe the
// prototype's columns: four shared tracks, one stacking width and a half that stays a half.
const { test, expect, guide } = require('../../tests/fixture.cjs')

test.use({ viewport: { width: 1440, height: 900 } })
test.beforeEach(async ({ page }) => {
  await page.goto(new URL('references/plans/layout.html', guide).href)
})

const resize = (page, pixels) => page.locator('#width').fill(String(pixels))
const boxes = (page, selector) => page.locator(selector).evaluateAll(items =>
  items.map(item => item.getBoundingClientRect().toJSON()))

test('switching versions restores the example, measurements and source', async ({ page }) => {
  await page.locator('#size').fill('360')
  await page.locator('#size').press('Enter')
  await page.locator('#gap').selectOption('16')
  await page.locator('[data-version=basic]').click()
  await expect(page.locator('#collection .source')).toContainText('columns is-multiline')
  const current = page.locator('#collection .preview')
  const excess = await current.evaluate(el => el.scrollWidth - el.clientWidth)
  await expect(page.locator('#collection .measure')).toContainText(
    excess > 1 ? 'Overflow by ' + excess + ' px' : 'Fits within 360 px')
  await expect(page.locator('#collection .columns')).toHaveCSS('gap', '16px')
  await page.locator('#gap').selectOption('8')
  await page.locator('[data-version=custom]').click()
  await expect(page.locator('#collection .source')).toContainText('--alma-gap: 8px')
  await expect(page.locator('#collection .measure')).toContainText('Fits within 360 px')
  await expect(page.locator('#collection .grid')).toHaveCSS('gap', '8px')
  await page.locator('[data-theme=dark]').click()
  await page.setViewportSize({ width: 320, height: 800 })
  await page.locator('#fit').click()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
})

test('the collection switches layout and keeps an expanded row aligned', async ({ page }) => {
  await resize(page, 720)
  for (const [mode, count] of [['basic', 1], ['custom', 3]]) {
    await page.locator('[data-version=' + mode + ']').click()
    const cards = await boxes(page, '#collection .card')
    expect(cards.filter(c => c.top === cards[0].top)).toHaveLength(count)
  }
  await resize(page, 960)
  await page.locator('#gap').selectOption('8')
  await page.locator('#collection summary.button').first().click()
  const cards = await boxes(page, '#collection .card')
  expect(cards[4].top - cards[0].bottom).toBeCloseTo(8, 0)
  expect(cards[1].height).toBe(cards[0].height)
  await expect(page.locator('#collection .card').first()).toHaveCSS('padding', '24px')
})

test('nested fields stack independently of the sidebar and viewport', async ({ page }) => {
  for (const width of [1080, 960, 769, 768, 240]) {
    await resize(page, width)
    const [sidebar, panel] = await boxes(page, '#settings .preview > .columns > *')
    const [first, last] = await boxes(page, '#settings label')
    expect(sidebar.width).toBe(width >= 769 ? 240 : width)
    expect(panel.top === sidebar.top).toBe(width >= 769)
    expect(first.top === last.top).toBe(width === 1080)
    expect(last.width).toBeCloseTo(first.width, 0)
  }
})

test('native proportions and a half share space correctly after live changes', async ({ page }) => {
  const split = await boxes(page, '#split .column')
  expect(split.map(b => b.width)).toEqual([312, 624, 234, 702, 468, 222, 222])
  const row = page.locator('#split .sample').last()
  await row.evaluate(el => el.prepend(el.lastElementChild))
  await page.locator('#gap').selectOption('32')
  for (const n of [3, 2, 1, 3]) {
    const widths = await row.evaluate((el, n) => {
      const auto = [...el.querySelectorAll('.column:not(.is-half)')]
      auto.forEach((c, i) => c.hidden = i >= n - 1)
      return [...el.querySelectorAll(':not([hidden])')].map(c => c.getBoundingClientRect().width)
    }, n)
    expect(widths).toEqual(n === 3 ? [216, 464, 216] : Array(n).fill(464))
  }
  const [a, b, c] = await boxes(page, '#halves .column')
  expect([a.width, b.width, c.width]).toEqual([464, 464, 464])
  expect(c.left).toBe(a.left)
  expect(c.top).toBeGreaterThan(a.bottom)
})

test('action wraps with a longer label and a narrow input keeps its full row', async ({ page }) => {
  await resize(page, 360)
  const controls = () => boxes(page, '#search .cluster > *')
  const [input, button] = await controls()
  expect(input.top).toBe(button.top)
  expect(button.width).toBeLessThan(input.width)
  await page.locator('#search button').evaluate(el => el.textContent = 'Search all destinations')
  const [full, wrapped] = await controls()
  expect(wrapped.top).toBeGreaterThan(full.bottom)
  expect(full.width).toBe(360)
})

test('a bounded page aligns a spanning card, then stacks in source order', async ({ page }) => {
  await resize(page, 1120)
  const [frame, container, heading, grid] = await boxes(page, '#page .preview, #page .container, #page h3, #page .columns')
  expect(container.left - frame.left).toBe(80)
  expect(grid.top - heading.bottom).toBeCloseTo(24, 0)
  const [lead, second, third] = await boxes(page, '#page article')
  expect(lead.top).toBe(second.top)
  expect(lead.bottom).toBeCloseTo(third.bottom, 0)
  expect(second.left).toBe(third.left)
  await resize(page, 360)
  for (const selector of ['#page article', '#rows .column', '#dense .column']) {
    const items = await boxes(page, selector)
    items.forEach((item, i) => {
      expect(item.width).toBe(360)
      if (i) expect(item.top - items[i - 1].bottom).toBeCloseTo(24, 0)
    })
  }
})
