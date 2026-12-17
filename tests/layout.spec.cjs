const { test, expect } = require('./fixture.cjs')
const { readFileSync } = require('node:fs')

const boxes = row => row.locator(':scope > .column:visible').evaluateAll(cols =>
  cols.map(c => c.getBoundingClientRect().toJSON()))

test('equal rows fill their container and one half leaves equal neighbours', async ({ page }) => {
  const failures = await page.evaluate(() => {
    const grid = document.querySelector('#columns .columns')
    const template = grid.firstElementChild
    const cases = []
    for (const gap of [8, 24, 32]) {
      for (let count = 1; count <= 12; count++) {
        for (const half of new Set([-1, 0, Math.floor(count / 2), count - 1])) {
          const row = grid.cloneNode(false)
          row.style.setProperty('--alma-space', gap + 'px')
          for (let i = 0; i < count; i++) {
            const child = template.cloneNode(false)
            if (i === half) child.classList.add('is-half')
            if (i === 0) child.textContent = 'long'.repeat(50)
            row.append(child)
          }
          grid.after(row)
          cases.push({ row, count, half, gap })
        }
      }
    }
    const failures = []
    for (const { row, count, half, gap } of cases) {
      const { width, left } = row.getBoundingClientRect()
      const boxes = [...row.children].map(c => c.getBoundingClientRect())
      const remaining = width - (count - 1) * gap
      const large = (width - gap) / 2
      const auto = half < 0 ? remaining / count : (remaining - large) / Math.max(1, count - 1)
      const end = count === 1 && half === 0 ? large : width
      if (boxes.some((box, i) => Math.abs(box.width - (i === half ? large : auto)) > 1 ||
          box.y !== boxes[0].y) || Math.abs(boxes.at(-1).right - left - end) > 1) {
        failures.push({ count, half, gap, widths: boxes.map(b => b.width) })
      }
    }
    return failures
  })
  expect(failures).toEqual([])
})

test('plain and shared tracks follow their own width at a fixed viewport', async ({ page }) => {
  const rows = page.locator('#columns .preview > .columns')
  const shared = page.locator('#columns .is-multiline')
  await expect(shared).toHaveCSS('display', 'grid')
  for (const width of [768.5, 768, 360, 800]) {
    await rows.evaluateAll((items, w) => items.forEach(el => el.style.width = w + 'px'), width)
    for (const row of await rows.all()) {
      const items = await boxes(row)
      if (width <= 768) {
        items.forEach((box, i) => {
          expect(box.width).toBeCloseTo(width, 0)
          if (i) expect(box.top).toBeGreaterThan(items[i - 1].bottom)
        })
      } else {
        expect(items[1].top).toBe(items[0].top)
        if (items.length === 6) {
          expect(items[3].top).toBeGreaterThan(items[0].bottom)
          for (let i = 0; i < 3; i++) {
            expect(items[i].left).toBe(items[i + 3].left)
            expect(items[i].right).toBe(items[i + 3].right)
          }
        }
      }
    }
  }
})

test('the larger of the root and row fonts sets the stacking threshold', async ({ page }) => {
  const rows = page.locator('#columns .preview > .columns')
  for (const [root, local, threshold] of [[16, 20, 960], [20, 16, 960], [14, 14, 672]]) {
    await rows.evaluateAll((items, [root, local]) => {
      document.documentElement.style.fontSize = root + 'px'
      for (const row of items) row.style.fontSize = local + 'px'
    }, [root, local])
    for (const width of [threshold, threshold + 1]) {
      await rows.evaluateAll((items, w) => items.forEach(el => el.style.width = w + 'px'), width)
      for (const row of await rows.all()) {
        const [first, second] = await boxes(row)
        expect(first.top === second.top).toBe(width > threshold)
      }
    }
  }
})

test('a half uses the gap measured on its row even with different child typography', async ({ page }) => {
  const row = page.locator('#columns .columns').nth(1)
  await row.evaluate(el => {
    el.style.cssText = 'width: 900px; font: 16px/1.5 sans-serif'
    el.firstElementChild.style.cssText = 'font: 24px/2 sans-serif'
  })
  for (const [space, gap] of [['1lh', 24], ['2em', 32], ['0', 0]]) {
    await row.evaluate((el, space) => el.style.setProperty('--alma-space', space), space)
    const [half, next, last] = await boxes(row)
    expect(next.left - half.right).toBeCloseTo(gap, 0)
    expect(half.width).toBeCloseTo((900 - gap) / 2, 0)
    expect(last.width).toBeCloseTo(next.width, 0)
  }
})

test('default spacing and stacking still work without property registration', async ({ page }) => {
  const css = readFileSync(require.resolve('../alma.css'), 'utf8')
  await page.evaluate(css => {
    const sheet = new CSSStyleSheet()
    sheet.replaceSync(css)
    const tokens = [...sheet.cssRules].find(rule => rule.name === 'alma.tokens')
    const gap = [...tokens.cssRules].findIndex(rule => rule.name === '--_alma-column-gap')
    if (gap >= 0) tokens.deleteRule(gap)
    document.querySelector('link[href="alma.css"]').remove()
    document.adoptedStyleSheets = [sheet]
  }, css)
  const row = page.locator('#columns .columns').nth(1)
  await row.evaluate(el => {
    el.style.width = '900px'
    el.firstElementChild.style.fontSize = '24px'
  })
  expect((await boxes(row)).map(b => b.width)).toEqual([438, 207, 207])
  await row.evaluate(el => el.style.width = '360px')
  expect((await boxes(row)).map(b => b.width)).toEqual([360, 360, 360])
})

test('a row in a flex parent uses the space left by a sidebar', async ({ page }) => {
  const widths = await page.evaluate(() => {
    const row = document.querySelector('#columns .columns').cloneNode(true)
    const frame = document.createElement('div')
    frame.style.cssText = 'display: flex; width: 900px'
    const sidebar = document.createElement('aside')
    frame.append(sidebar, row)
    document.body.append(frame)
    return [120, 140].map(width => {
      sidebar.style.flex = '0 0 ' + width + 'px'
      return [row.clientWidth, ...Array.from(row.children, column => column.clientWidth)]
    })
  })
  expect(widths).toEqual([[780, 244, 244, 244], [760, 760, 760, 760]])
})

test('nested fields stack inside a wide row and the guide fits narrow viewports', async ({ page }) => {
  const nested = page.locator('#columns .columns .columns')
  const outer = page.locator('#columns .columns').filter({ has: page.locator('.columns') })
  const [names, email] = await boxes(outer)
  const [first, last] = await boxes(nested)
  expect(email.top).toBe(names.top)
  expect(first.width).toBeCloseTo(names.width, 0)
  expect(last.top - first.bottom).toBeCloseTo(16, 0)
  for (const width of [1000, 769, 390, 320]) {
    await page.setViewportSize({ width, height: 900 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    const [names, email] = await boxes(outer)
    expect(email.top).toBeGreaterThan(names.bottom)
  }
})

test('hiding and restoring neighbours preserves the half, even alone', async ({ page }) => {
  const row = page.locator('#columns .columns').nth(1)
  const half = ((await row.boundingBox()).width - 24) / 2
  for (const count of [2, 1, 0, 2]) {
    await row.evaluate((el, count) => {
      const neighbours = el.querySelectorAll('.column:not(.is-half)')
      neighbours.forEach((col, i) => col.hidden = i >= count)
    }, count)
    const items = await boxes(row)
    expect(items).toHaveLength(count + 1)
    expect(items[0].width).toBeCloseTo(half, 0)
    for (const item of items.slice(1)) {
      expect(item.width).toBeCloseTo(count === 1 ? half : (half - 24) / 2, 0)
    }
  }
})

test('two halves fill a row and the next item starts below them', async ({ page }) => {
  const row = page.locator('#columns .columns').nth(1)
  await row.locator('.column').nth(1).evaluate(el => el.classList.add('is-half'))
  const [first, second, extra] = await boxes(row)
  expect(second.top).toBe(first.top)
  expect(second.width).toBeCloseTo(first.width, 0)
  expect(extra.top).toBeGreaterThan(first.bottom)
  expect(extra.left).toBe(first.left)
  expect(extra.width).toBeCloseTo(first.width, 0)
})

test('incomplete multiline rows leave space on the shared tracks', async ({ page }) => {
  const grid = page.locator('#columns .is-multiline')
  await grid.locator('.column').last().evaluate(column => column.remove())
  const items = await boxes(grid)
  expect(items[4].left).toBe(items[1].left)
  expect(items[4].right).toBe(items[1].right)
  expect(items[4].right).toBeLessThan(items[2].left)
})
