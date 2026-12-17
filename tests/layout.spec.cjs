const { test, expect } = require('./fixture.cjs')

test('equal rows fill their container and one half leaves equal neighbours', async ({ page }) => {
  const failures = await page.evaluate(() => {
    const grid = document.querySelector('#columns .columns')
    const template = grid.firstElementChild
    const cases = []
    for (let count = 1; count <= 12; count++) {
      for (const half of count === 1 ? [-1] : [-1, 0, count - 1]) {
        const row = grid.cloneNode(false)
        for (let i = 0; i < count; i++) {
          const child = template.cloneNode(false)
          if (i === half) child.classList.add('is-half')
          if (i === 0) child.textContent = 'long'.repeat(50)
          row.append(child)
        }
        grid.after(row)
        cases.push({ row, count, half })
      }
    }
    const failures = []
    for (const { row, count, half } of cases) {
      const width = row.getBoundingClientRect().width
      const gap = parseFloat(getComputedStyle(row).columnGap)
      const boxes = [...row.children].map(c => c.getBoundingClientRect())
      const remaining = width - (count - 1) * gap
      const large = (width - gap) / 2
      const auto = half < 0 ? remaining / count : (remaining - large) / (count - 1)
      if (boxes.some((box, i) => Math.abs(box.width - (i === half ? large : auto)) > 1 ||
          box.y !== boxes[0].y) || Math.abs(boxes.at(-1).right - boxes[0].left - width) > 1) {
        failures.push({ count, half, widths: boxes.map(b => b.width) })
      }
    }
    return failures
  })
  expect(failures).toEqual([])
})

test('shared tracks line up at desktop widths and stack in DOM order below 769px', async ({ page }) => {
  for (const width of [1440, 1000, 769, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    const grid = page.locator('#columns .is-multiline')
    await expect(grid).toHaveCSS('display', 'grid')
    const boxes = await grid.locator('.column').evaluateAll(cols => cols.map(c => c.getBoundingClientRect().toJSON()))
    if (width >= 769) {
      expect(boxes[3].top).toBeGreaterThan(boxes[0].bottom)
      for (let i = 0; i < 3; i++) {
        expect(boxes[i].left).toBe(boxes[i+3].left)
        expect(boxes[i].right).toBe(boxes[i+3].right)
        expect(boxes[i].top).toBe(boxes[0].top)
      }
    } else {
      for (const row of await page.locator('#columns .columns').all()) {
        const { width } = await row.boundingBox()
        let bottom = 0
        for (const column of await row.locator('.column').all()) {
          const box = await column.boundingBox()
          expect(box.width).toBeCloseTo(width)
          expect(box.y).toBeGreaterThan(bottom)
          bottom = box.y + box.height
        }
      }
    }
  }
})

test('hidden columns leave no space and no longer count toward the half span', async ({ page }) => {
  const row = page.locator('#columns .columns').nth(1)
  await row.locator('.column').last().evaluate(c => c.hidden = true)
  const [half, auto, hidden] = await row.locator('.column').all()
  await expect(hidden).toBeHidden()
  expect((await half.boundingBox()).width).toBeCloseTo((await auto.boundingBox()).width, 0)
})

test('incomplete multiline rows leave space on the shared tracks', async ({ page }) => {
  const grid = page.locator('#columns .is-multiline')
  await grid.locator('.column').last().evaluate(column => column.remove())
  const boxes = await grid.locator('.column').evaluateAll(cols => cols.map(c => c.getBoundingClientRect().toJSON()))
  expect(boxes[4].left).toBe(boxes[1].left)
  expect(boxes[4].right).toBe(boxes[1].right)
  expect(boxes[4].right).toBeLessThan(boxes[2].left)
})
