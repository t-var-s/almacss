const { test, expect } = require('./fixture.cjs')

test.use({ viewport: { width: 1440, height: 900 } })

// The chapter's ordinary example, which the sliders drive. The recipe after it has a grid of its own.
const ordinary = '#grid > .example:not([data-recipe])'
const cards = page => page.locator(ordinary + ' .grid > :visible').evaluateAll(items =>
  items.map(item => item.getBoundingClientRect().toJSON()))
const resize = (page, width) => page.locator('#grid-width').fill(String(width))

test('columns appear exactly when the grid can fit the minimums and gaps', async ({ page }) => {
  const grid = page.locator(ordinary + ' .grid')
  const markup = await page.locator(ordinary + ' .source code').textContent()
  for (const [width, count] of [[160, 1], [471, 1], [472, 2], [719, 2], [720, 3], [900, 3]]) {
    await resize(page, width)
    const boxes = await cards(page)
    expect((await grid.boundingBox()).width).toBe(width)
    expect(boxes.filter(b => b.top === boxes[0].top)).toHaveLength(count)
    expect(boxes[count].top - boxes[0].bottom).toBeCloseTo(24, 0)
    expect(boxes[count - 1].right - boxes[0].left).toBeCloseTo(width, 0)
    for (const [i, box] of boxes.entries()) {
      expect(box.width).toBeCloseTo(boxes[0].width, 0)
      expect(box.left).toBeCloseTo(boxes[i % count].left, 0)
    }
  }
  expect(await page.locator(ordinary + ' .source code').textContent()).toBe(markup)
})

test('a minimum and a gap set on the grid, and the root font size, each reflow it', async ({ page }) => {
  await resize(page, 900)
  const count = async () => {
    const boxes = await cards(page)
    return boxes.filter(b => b.top === boxes[0].top).length
  }
  await page.locator('#column-min').fill('18')
  expect(await count()).toBe(2)
  await page.locator('#column-min').fill('14')
  expect(await count()).toBe(3)
  // Neither setting reaches the grid from the chapter around it.
  await page.locator('#grid').evaluate(el => { el.style.setProperty('--alma-gap', '0'); el.style.setProperty('--alma-column-min', '18rem') })
  expect(await count()).toBe(3)
  await page.locator(ordinary + ' .grid').evaluate(el => el.style.setProperty('--alma-gap', '0'))
  expect(await count()).toBe(4)
  await expect(page.locator(ordinary + ' .card').first()).toHaveCSS('padding', '24px')
  await page.evaluate(() => document.documentElement.style.fontSize = '20px')
  expect(await count()).toBe(3)
  await expect(page.locator(ordinary + ' .card').first()).toHaveCSS('padding', '30px')
})

test('empty tracks collapse but an incomplete last row keeps its alignment', async ({ page }) => {
  await resize(page, 900)
  const grid = page.locator(ordinary + ' .grid')
  for (const visible of [2, 1, 5]) {
    await grid.evaluate((el, n) => [...el.children].forEach((item, i) => item.hidden = i >= n), visible)
    const boxes = await cards(page)
    expect(boxes).toHaveLength(visible)
    const width = visible === 1 ? 900 : visible === 2 ? 438 : 284
    for (const box of boxes) expect(box.width).toBeCloseTo(width, 0)
    if (visible === 5) expect(boxes[4].right).toBeCloseTo(boxes[1].right, 0)
  }
})

test('a nested grid shrinks below its preferred minimum and wraps unbroken text', async ({ page }) => {
  const grid = page.locator(ordinary + ' .grid')
  await grid.evaluate(el => {
    el.firstElementChild.querySelector('p').textContent = 'long'.repeat(50)
    el.style.setProperty('--alma-column-min', '24rem')
    const row = document.querySelector('#columns .columns')
    row.style.width = '900px'
    row.firstElementChild.replaceChildren(el)
  })
  // The first row of the Columns chapter now holds the grid. A recipe further down has a grid of its own.
  const nested = page.locator('#columns .columns .grid')
  expect(await nested.evaluate(el => el.scrollWidth)).toBe(284)
  const item = nested.locator('article').first()
  expect((await item.boundingBox()).width).toBeCloseTo(284, 0)
  await expect(item).toHaveCSS('margin-block-end', '0px')
})

test('the sliders leave the filtered results recipe and its listings unchanged', async ({ page }) => {
  const recipe = page.locator('#grid > .example[data-recipe="results"]')
  const read = () => recipe.evaluate(example => {
    const grid = example.querySelector('.results')
    const frame = example.getBoundingClientRect()
    return { preview: example.querySelector('.preview').getAttribute('style'), grid: grid.getAttribute('style'),
      tracks: getComputedStyle(grid).gridTemplateColumns, sources: [...example.querySelectorAll('.source code')].map(code => code.textContent),
      cards: [...grid.children].map(card => { const box = card.getBoundingClientRect(); return [box.left - frame.left, box.width, box.height] }) }
  })
  // With the controls untouched at 1280px, the one result starts and ends where Lisbon does in the full example above.
  await page.setViewportSize({ width: 1280, height: 900 })
  const lisbon = await page.evaluate(selector => [document.querySelector(selector + ' .grid'), document.querySelector('.results')].map(grid => {
    const [frame, box] = [grid.getBoundingClientRect(), grid.firstElementChild.getBoundingClientRect()]
    return { grid: frame.width, start: box.left - frame.left, left: box.left, width: box.width, text: grid.firstElementChild.textContent.trim() }
  }), ordinary)
  expect(lisbon[0].width).toBeLessThan(lisbon[0].grid / 2)
  expect(lisbon[1].text).toBe(lisbon[0].text)
  for (const key of ['grid', 'start', 'left', 'width']) expect(Math.abs(lisbon[1][key] - lisbon[0][key]), key).toBeLessThanOrEqual(0.1)
  const before = await read()
  expect(before.sources).toHaveLength(2)
  for (const [width, min] of [[160, '10'], [471, '24'], [720, '18'], [960, '14']]) {
    await resize(page, width)
    await page.locator('#column-min').fill(min)
    expect(await read(), width + ' ' + min).toEqual(before)
  }
})
