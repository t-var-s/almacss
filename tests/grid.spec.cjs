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
    grid.firstElementChild.scrollIntoView({ block: 'center', behavior: 'instant' })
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

// The width slider, its readout and the ordinary grid, beside an independent measure of the room: the recipe's grid,
// which fills its own frame in the same chapter.
const widthSlider = page => page.evaluate(selector => {
  const input = document.querySelector('#grid-width')
  return { room: Math.floor(document.querySelector('.results').getBoundingClientRect().width), min: Number(input.min), max: Number(input.max),
    value: Number(input.value), shown: input.nextElementSibling.value, grid: document.querySelector(selector + ' .grid').getBoundingClientRect().width }
}, ordinary)
// At full width the grid fills the room's whole pixels. A chosen width holds while it fits. The minimum stays 160px.
async function follows(page, label, chosen = Infinity) {
  const { room } = await widthSlider(page)
  const width = Math.min(chosen, room)
  await expect.poll(() => widthSlider(page), label).toEqual({ room, min: Math.min(160, room), max: room, value: width, shown: width + 'px', grid: width })
  return room
}

test('the width slider follows the room when text is resized without resizing the window', async ({ page }) => {
  await page.setViewportSize({ width: 817, height: 900 })
  await page.evaluate(() => { window.errors = []; addEventListener('error', event => window.errors.push(event.message)) })
  const root = size => page.evaluate(size => document.documentElement.style.fontSize = size, size)
  const slider = page.locator('#grid-width')
  const full = await follows(page, 'default')
  await root('200%')
  const doubled = await follows(page, 'doubled')
  expect(doubled).toBeLessThan(full - 100)
  await root('')
  expect(await follows(page, 'restored')).toBe(full)

  // A narrower width stays requested while the room is too small for it and returns with the room.
  const chosen = Math.round((full + doubled) / 2)
  await slider.fill(String(chosen))
  await follows(page, 'chosen', chosen)
  await root('200%')
  await follows(page, 'chosen, doubled', chosen)
  await root('')
  await follows(page, 'chosen, restored', chosen)
  // Moving to the end with the keyboard asks for the full width again, even while the chosen width is held back.
  await root('200%')
  await follows(page, 'chosen, doubled again', chosen)
  await slider.focus()
  await page.keyboard.press('ArrowLeft')
  await follows(page, 'one step back', doubled - 1)
  await page.keyboard.press('End')
  await root('')
  expect(await follows(page, 'full again')).toBe(full)

  // The gutter can still grow while the chapter stays the same width.
  const controls = () => page.locator('.grid-controls').evaluate(el => el.getBoundingClientRect().width)
  await page.setViewportSize({ width: 1450, height: 900 })
  const initialRoom = await follows(page, '1450px')
  const initialControls = await controls()
  await page.setViewportSize({ width: 1490, height: 900 })
  expect(await follows(page, '1490px')).toBeLessThan(initialRoom)
  expect(await controls()).toBe(initialControls)

  // Room that grows with the text, and ordinary resizing with a chosen width.
  await page.setViewportSize({ width: 2000, height: 900 })
  const wide = await follows(page, '2000px')
  await root('150%')
  expect(await follows(page, '2000px, 150%')).toBeGreaterThan(wide + 100)
  await slider.fill('500')
  await page.setViewportSize({ width: 480, height: 900 })
  expect(await follows(page, '480px', 500)).toBeLessThan(500)
  await page.setViewportSize({ width: 1200, height: 900 })
  await follows(page, '1200px', 500)

  // A change in the controls' height alone writes nothing.
  const writes = await page.evaluate(() => new Promise(resolve => {
    const records = []
    new MutationObserver(found => records.push(...found)).observe(document.querySelector('#grid .preview'), { attributes: true })
    document.querySelector('.grid-controls').style.height = '20rem'
    requestAnimationFrame(() => requestAnimationFrame(() => resolve(records.length)))
  }))
  expect(writes).toBe(0)
  expect(await page.evaluate(() => window.errors)).toEqual([])
})

test('asking for the end of the width slider restores the full width after the room held a chosen width back', async ({ page }) => {
  await page.setViewportSize({ width: 817, height: 900 })
  const root = size => page.evaluate(size => document.documentElement.style.fontSize = size, size)
  const slider = page.locator('#grid-width')
  const full = await follows(page, 'default')
  // Choose 440px, then let doubled text hold it back at the end of the slider, where moving there sends no input.
  const heldBack = async label => {
    await slider.fill('440')
    await follows(page, label + ', chosen', 440)
    await root('200%')
    expect(await follows(page, label + ', held back', 440)).toBeLessThan(440)
  }
  // Focus, an unrelated key, Tab and leaving the slider keep the chosen width.
  await heldBack('Tab')
  await page.locator('label[for="grid-width"]').click()
  await slider.focus()
  await page.keyboard.press('Escape')
  await page.keyboard.press('Tab')
  await expect(slider).not.toBeFocused()
  // WebKit on macOS leaves a range out of the Tab order, so return to it directly.
  await slider.focus()
  await page.keyboard.press('Tab')
  await root('')
  await follows(page, 'Tab, restored', 440)
  // End, pressed where the thumb already is.
  await heldBack('End')
  await slider.focus()
  await page.keyboard.press('End')
  await root('')
  expect(await follows(page, 'End, restored')).toBe(full)
  // A click on the end of the track, where the thumb already is.
  await heldBack('click')
  const box = await slider.boundingBox()
  await slider.click({ position: { x: box.width - 2, y: box.height / 2 } })
  await root('')
  expect(await follows(page, 'click, restored')).toBe(full)
  // Home still reaches the minimum.
  await slider.focus()
  await page.keyboard.press('Home')
  await follows(page, 'Home', 160)
})

test.describe('touch', () => {
  test.use({ hasTouch: true, viewport: { width: 817, height: 900 } })

  test('tapping the thumb at the end restores full width even without a click', async ({ page }) => {
    const slider = page.locator('#grid-width')
    const full = await follows(page, 'default')
    await slider.fill('440')
    await follows(page, 'chosen', 440)
    await page.evaluate(() => document.documentElement.style.fontSize = '200%')
    expect(await follows(page, 'held back', 440)).toBeLessThan(440)
    const box = await slider.boundingBox()
    await slider.tap({ position: { x: box.width - 4, y: box.height / 2 } })
    await page.evaluate(() => document.documentElement.style.fontSize = '')
    expect(await follows(page, 'tap, restored')).toBe(full)
  })
})
