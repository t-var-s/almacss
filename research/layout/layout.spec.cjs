// The layout study as it stood at e91e726. Its page loads prototype.css, so these describe the
// prototype's columns: four shared tracks, one stacking width and a half that stays a half.
const { test, expect, guide } = require('../../tests/fixture.cjs')

test.use({ viewport: { width: 1440, height: 900 } })
test.beforeEach(async ({ page }) => {
  await page.goto(new URL('research/layout/layout.html', guide).href)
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

// The page around the examples. Its controls may change while the examples keep their geometry.
test('Fit and both width controls use the available whole pixels and restore a requested width', async ({ page }) => {
  // An empty block in the first stage measures the room independently of the page's script.
  const state = () => page.evaluate(async () => {
    await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))
    const probe = document.querySelector('.stage').appendChild(document.createElement('div'))
    const room = probe.getBoundingClientRect().width
    probe.remove()
    const previews = [...document.querySelectorAll('.preview')].map(el => el.getBoundingClientRect().width)
    const controls = [...document.querySelectorAll('#width, #size')]
    return { room: Math.floor(room), previews, values: controls.map(el => el.valueAsNumber), maxima: controls.map(el => Number(el.max)) }
  })
  const expectWidth = async (label, requested = Infinity) => {
    const { room, previews, values, maxima } = await state()
    const expected = Math.min(requested, room)
    expect(maxima, label).toEqual([room, room])
    expect(values, label).toEqual([expected, expected])
    expect(previews, label).toEqual(Array(8).fill(expected))
    return room
  }
  await page.locator('#fit').click()
  let previous = 0
  for (const w of [320, 400, 479, 480, 481, 482, 600, 685, 762, 805, 819, 820, 821, 822, 882, 1000, 1280, 1390, 1440, 1600]) {
    await page.setViewportSize({ width: w, height: 800 })
    const fitted = await expectWidth('Fit at ' + w + 'px')
    expect(fitted, 'Fit at ' + w + 'px').toBeGreaterThanOrEqual(previous)
    if (w === 320) expect(fitted).toBe(268)
    if (w === 1440) expect(fitted).toBe(1226)
    previous = fitted
  }
  await page.setViewportSize({ width: 1440, height: 800 })
  await resize(page, 600)
  await page.setViewportSize({ width: 480, height: 800 })
  await expectWidth('a requested 600px at 480px')
  await page.setViewportSize({ width: 805, height: 800 })
  const room = await expectWidth('restored at 805px', 600)
  await page.locator('#size').fill(String(room))
  await page.locator('#size').press('Enter')
  await expectWidth('typed at 805px')
  await resize(page, 600)
  await page.locator('#width').press('End')
  await expectWidth('range at 805px')
  await expect(page.locator('.preview[style]')).toHaveCount(0)
})

test('the toolbar is reached by keyboard in visual order without overlap', async ({ page, browserName }) => {
  const next = browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab'
  const controls = ['basic', 'custom', 'gap', 'width', 'size', 'fit']
  for (const root of ['100%', '200%']) for (const w of [320, 480, 481, 805, 820, 821, 1440]) {
    const label = root + ' root at ' + w + 'px'
    await page.setViewportSize({ width: w, height: 800 })
    await page.evaluate(size => {
      document.documentElement.style.fontSize = size
      document.querySelector('.jump a:last-child').focus()
    }, root)
    const boxes = []
    for (const control of controls) {
      await page.keyboard.press(next)
      const stop = await page.evaluate(() => {
        const el = document.activeElement
        return { name: el.dataset.version || el.id, visible: el.checkVisibility(), ...el.getBoundingClientRect().toJSON() }
      })
      expect(stop.name, label).toBe(control)
      boxes.push(stop)
    }
    let rows = 1
    boxes.forEach((box, i) => {
      expect(box.visible && box.width > 0 && box.height > 0 && box.left >= 0 && box.right <= w && box.top >= 0 && box.bottom <= 800, label + ' ' + controls[i]).toBe(true)
      boxes.slice(0, i).forEach(other => expect(box.left >= other.right || box.right <= other.left ||
        box.top >= other.bottom || box.bottom <= other.top, label + ' ' + controls[i]).toBe(true))
      if (!i) return
      const before = boxes[i - 1]
      const sameRow = box.top < before.bottom && box.bottom > before.top
      if (!sameRow) rows++
      expect(sameRow ? box.left >= before.right : box.top >= before.bottom, label + ' ' + controls[i]).toBe(true)
    })
    // The default text keeps the toolbar compact. Larger text may need more rows.
    if (root === '100%') expect(rows, label).toBeLessThanOrEqual(w >= 1440 ? 1 : 2)
    expect(await page.evaluate(() => document.documentElement.scrollWidth), label).toBe(w)
  }
})
