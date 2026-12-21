const { test, expect } = require('./fixture.cjs')
const { readFileSync } = require('node:fs')

const next = browserName => browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab'

const boxes = row => row.locator(':scope > :visible').evaluateAll(items =>
  items.map(item => item.getBoundingClientRect().toJSON()))
// How many items sit on each line, such as [2, 1].
const shape = items => {
  const lines = new Map()
  for (const item of items) lines.set(Math.round(item.top), (lines.get(Math.round(item.top)) ?? 0) + 1)
  return [...lines.values()]
}
const plain = page => page.locator('#columns .columns').first()
const withHalf = page => page.locator('#columns .columns:has(> .is-half)').first()
const fields = page => page.locator('#columns form.columns').first()
const address = page => page.locator('#columns form.columns').last()

// Builds rows inside the guide's preview and reads each one's items.
const bench = (page, rows) => page.evaluate(rows => {
  const host = document.querySelector('#columns .preview')
  return rows.map(({ width, items, style = {}, hide = [] }) => {
    const row = document.createElement('div')
    row.className = 'columns'
    row.style.inlineSize = width + 'px'
    for (const [name, value] of Object.entries(style)) row.style.setProperty(name, value)
    row.append(...items.map((name, i) => Object.assign(document.createElement('div'), {
      className: name ?? '', textContent: name ?? 'Item', hidden: hide.includes(i),
    })))
    host.append(row)
    const found = [...row.children].filter(item => !item.hidden).map(item => item.getBoundingClientRect().toJSON())
    const frame = row.getBoundingClientRect()
    const result = { items: found, left: frame.left, right: frame.right, overflow: row.scrollWidth - row.clientWidth }
    row.remove()
    return result
  })
}, rows)

const sizes = { 'is-one-quarter': 1 / 4, 'is-one-third': 1 / 3, 'is-half': 1 / 2, 'is-two-thirds': 2 / 3, 'is-three-quarters': 3 / 4 }
const share = (width, gap, name) => (width + gap) * sizes[name] - gap

test('unsized columns that fit on one line share it equally', async ({ page }) => {
  const failures = await page.evaluate(() => {
    const host = document.querySelector('#columns .preview')
    const failures = []
    // Up to four fit at the default minimum. A smaller minimum lets twelve share the line.
    for (const gap of [8, 24, 32]) for (const [min, counts] of [['', [1, 2, 3, 4]], ['2rem', [5, 7, 12]]]) for (const count of counts) {
      const row = document.createElement('div')
      row.className = 'columns'
      row.style.inlineSize = '900px'
      row.style.setProperty('--alma-space', gap + 'px')
      if (min) row.style.setProperty('--alma-column-min', min)
      for (let i = 0; i < count; i++) row.append(Object.assign(document.createElement('div'), { textContent: i ? 'Item' : 'long'.repeat(50) }))
      host.append(row)
      const items = [...row.children].map(item => item.getBoundingClientRect())
      const equal = (900 - (count - 1) * gap) / count
      if (items.some(item => Math.abs(item.width - equal) > 1 || item.top !== items[0].top) ||
          Math.abs(items.at(-1).right - row.getBoundingClientRect().right) > 1) {
        failures.push({ gap, count, widths: items.map(item => item.width) })
      }
      row.remove()
    }
    return failures
  })
  expect(failures).toEqual([])
})

test('a sized column keeps its share beside unsized neighbours and fills its line alone', async ({ page }) => {
  const cases = []
  for (const gap of [0, 8, 24, 32]) for (const name of Object.keys(sizes)) for (const neighbours of [1, 2]) {
    for (let position = 0; position <= neighbours; position++) {
      const items = Array(neighbours + 1).fill(null)
      items[position] = name
      cases.push({ width: 1800, items, style: { '--alma-gap': gap + 'px' }, gap, name, position, neighbours })
    }
  }
  const found = await bench(page, cases)
  for (const [i, { gap, name, position, neighbours }] of cases.entries()) {
    const label = JSON.stringify(cases[i].items) + ' gap ' + gap
    const { items, right } = found[i]
    const sized = share(1800, gap, name)
    expect(shape(items), label).toEqual([neighbours + 1])
    expect(Math.abs(items[position].width - sized), label).toBeLessThanOrEqual(1)
    for (const [j, item] of items.entries()) {
      if (j !== position) expect(Math.abs(item.width - (1800 - sized - neighbours * gap) / neighbours), label).toBeLessThanOrEqual(1)
    }
    expect(Math.abs(items.at(-1).right - right), label).toBeLessThanOrEqual(1)
  }

  // Hiding and restoring neighbours needs no count. Alone, the half fills its line.
  const row = { width: 900, items: ['is-half', null, null] }
  const live = await bench(page, [row, { ...row, hide: [2] }, { ...row, hide: [1, 2] }, row])
  expect(live.map(r => r.items.map(item => Math.round(item.width)))).toEqual([[438, 207, 207], [438, 438], [900], [438, 207, 207]])
  // A share falls back to --alma-space when the row sets no gap.
  const [spaced] = await bench(page, [{ ...row, style: { '--alma-space': '32px' } }])
  expect(spaced.items.map(item => Math.round(item.width))).toEqual([434, 201, 201])
})

test('sized columns that add up to a row share one line, and more than a row wraps', async ({ page }) => {
  const sets = [['is-one-third', 'is-two-thirds'], ['is-half', 'is-half'], ['is-one-quarter', 'is-three-quarters'],
    ['is-one-quarter', 'is-half', 'is-one-quarter'], ['is-one-third', 'is-one-third', 'is-one-third'],
    ['is-one-quarter', 'is-one-quarter', 'is-one-quarter', 'is-one-quarter']]
  // Fractional widths and gaps, where a rounded share could tip the last item onto a new line.
  const cases = []
  for (const gap of ['24px', '0px', '13.3px']) for (const items of sets) for (let width = 900; width < 1300; width += 37.3) {
    cases.push({ width, items, style: { '--alma-gap': gap }, gap: parseFloat(gap) })
  }
  const found = await bench(page, cases)
  for (const [i, { width, items, gap }] of cases.entries()) {
    const label = JSON.stringify([items, width, gap])
    expect(shape(found[i].items), label).toEqual([items.length])
    for (const [j, item] of found[i].items.entries()) expect(Math.abs(item.width - share(width, gap, items[j])), label).toBeLessThanOrEqual(1)
    expect(found[i].overflow, label).toBe(0)
  }

  const [halves, thirds, quarters] = await bench(page, [
    { width: 900, items: ['is-half', 'is-half', null] },
    { width: 900, items: ['is-two-thirds', 'is-two-thirds'] },
    { width: 900, items: ['is-one-quarter', 'is-one-quarter'] },
  ])
  // Two halves fill a line. A third item fills the next.
  expect(shape(halves.items)).toEqual([2, 1])
  expect(halves.items.map(item => Math.round(item.width))).toEqual([438, 438, 900])
  expect(halves.items[2].left).toBe(halves.items[0].left)
  expect(halves.items[2].top - halves.items[0].bottom).toBeCloseTo(24, 0)
  // Two items that ask for more than the row take a line each.
  expect(shape(thirds.items)).toEqual([1, 1])
  expect(thirds.items.map(item => Math.round(item.width))).toEqual([900, 900])
  // Beside nothing unsized, sized items grow to fill their line.
  expect(quarters.items.map(item => Math.round(item.width))).toEqual([438, 438])
})

test('a column that would be narrower than the minimum moves to the next line on its own', async ({ page }) => {
  const row = plain(page)
  const read = async width => {
    await row.evaluate((el, width) => el.style.inlineSize = width + 'px', width)
    const items = await boxes(row)
    expect(await row.evaluate(el => el.scrollWidth - el.clientWidth), String(width)).toBe(0)
    // Source order: each item starts after the one before it, on its line or below.
    items.forEach((item, i) => {
      if (i) expect(item.top > items[i - 1].top || item.left > items[i - 1].left, String(width)).toBe(true)
    })
    return { shape: shape(items), widths: items.map(item => Math.round(item.width * 10) / 10), items }
  }
  // Three items of 12rem and two gaps of 1.5rem need 624px.
  expect(await read(624)).toMatchObject({ shape: [3], widths: [192, 192, 192] })
  const uneven = await read(623)
  expect(uneven).toMatchObject({ shape: [2, 1], widths: [299.5, 299.5, 623] })
  expect(uneven.items[2].top - uneven.items[0].bottom).toBeCloseTo(24, 0)
  expect(uneven.items[2].left).toBe(uneven.items[0].left)
  expect(await read(408)).toMatchObject({ shape: [2, 1] })
  expect(await read(407)).toMatchObject({ shape: [1, 1, 1], widths: [407, 407, 407] })
  // Narrower than one minimum, an item takes the row and no more.
  expect(await read(150)).toMatchObject({ shape: [1, 1, 1], widths: [150, 150, 150] })

  // The minimum is in rem, so it follows the root size.
  await page.evaluate(() => document.documentElement.style.fontSize = '20px')
  expect((await read(780)).shape).toEqual([3])
  expect((await read(779)).shape).toEqual([2, 1])
  await page.evaluate(() => document.documentElement.style.fontSize = '')

  // A minimum set on the row applies. One set on the chapter around it does not arrive.
  await page.locator('#columns').evaluate(el => el.style.setProperty('--alma-column-min', '30rem'))
  expect((await read(624)).shape).toEqual([3])
  await row.evaluate(el => el.style.setProperty('--alma-column-min', '8rem'))
  expect((await read(432)).shape).toEqual([3])
  expect((await read(431)).shape).toEqual([2, 1])
  // An em minimum means the row's text, whatever the size of an item's own.
  await row.evaluate(el => {
    el.style.fontSize = '20px'
    el.style.setProperty('--alma-column-min', '10em')
    el.firstElementChild.style.fontSize = '32px'
  })
  expect((await read(648)).shape).toEqual([3])
  expect((await read(647)).shape).toEqual([2, 1])

  // A sized item is held to the minimum too, where its share would be less.
  const [quarter] = await bench(page, [{ width: 600, items: ['is-one-quarter', null] }])
  expect(quarter.items.map(item => Math.round(item.width))).toEqual([192, 384])

  // The guide's 34rem row: the half and one neighbour share a line and the other takes the next.
  const example = await boxes(withHalf(page))
  expect(shape(example)).toEqual([2, 1])
  expect(example.map(item => Math.round(item.width))).toEqual([260, 260, 544])

  // The guide's address row sets 8rem, so its quarter can be 128px beside the street.
  const form = address(page)
  const split = async width => {
    await form.evaluate((el, width) => el.style.inlineSize = width + 'px', width)
    const items = await boxes(form)
    return { shape: shape(items), widths: items.map(item => Math.round(item.width)) }
  }
  expect(await split(584)).toEqual({ shape: [2], widths: [432, 128] })
  expect((await split(583)).shape).toEqual([1, 1])
  // At the default minimum the same quarter needs 192px, and a 840px row.
  await form.evaluate(el => el.style.removeProperty('--alma-column-min'))
  expect(await split(840)).toEqual({ shape: [2], widths: [624, 192] })
  expect((await split(839)).shape).toEqual([1, 1])
})

test('a half uses the gap measured on its row even with different child typography', async ({ page }) => {
  const row = withHalf(page)
  await row.evaluate(el => {
    el.style.cssText = 'inline-size: 900px; max-inline-size: none; font: 16px/1.5 sans-serif'
    el.firstElementChild.style.cssText = 'font: 24px/2 sans-serif'
  })
  for (const [space, gap] of [['1lh', 24], ['2em', 32], ['0', 0]]) {
    await row.evaluate((el, space) => el.style.setProperty('--alma-gap', space), space)
    const [half, next, last] = await boxes(row)
    expect(next.left - half.right).toBeCloseTo(gap, 0)
    expect(half.width).toBeCloseTo((900 - gap) / 2, 0)
    expect(last.width).toBeCloseTo(next.width, 0)
    expect(last.top).toBe(half.top)
  }
})

test('default spacing and wrapping still work without property registration', async ({ page }) => {
  const css = readFileSync(require.resolve('../alma.css'), 'utf8')
  const removed = await page.evaluate(css => {
    const sheet = new CSSStyleSheet()
    sheet.replaceSync(css)
    const tokens = [...sheet.cssRules].find(rule => rule.name === 'alma.tokens')
    let removed = 0
    for (const name of ['--_alma-column-gap', '--_alma-column-min']) {
      const index = [...tokens.cssRules].findIndex(rule => rule.name === name)
      if (index >= 0) { tokens.deleteRule(index); removed++ }
    }
    document.querySelector('link[href="alma.css"]').remove()
    document.adoptedStyleSheets = [sheet]
    return removed
  }, css)
  expect(removed).toBe(2)
  const row = withHalf(page)
  await row.evaluate(el => {
    el.style.cssText = 'inline-size: 900px; max-inline-size: none'
    el.firstElementChild.style.fontSize = '24px'
  })
  expect((await boxes(row)).map(b => b.width)).toEqual([438, 207, 207])
  await row.evaluate(el => el.style.inlineSize = '360px')
  expect((await boxes(row)).map(b => b.width)).toEqual([360, 360, 360])
  // The default minimum still decides when an unsized item wraps.
  const three = plain(page)
  await three.evaluate(el => el.style.inlineSize = '624px')
  expect(shape(await boxes(three))).toEqual([3])
  await three.evaluate(el => el.style.inlineSize = '623px')
  expect(shape(await boxes(three))).toEqual([2, 1])
})

test('a row uses the space a sidebar leaves and keeps its width in a box sized by its content', async ({ page }) => {
  const widths = await page.evaluate(() => {
    const row = document.querySelector('#columns .columns').cloneNode(true)
    const frame = document.createElement('div')
    frame.style.cssText = 'display: flex; width: 900px'
    const sidebar = document.createElement('aside')
    frame.append(sidebar, row)
    document.body.append(frame)
    return [120, 300].map(width => {
      sidebar.style.flex = '0 0 ' + width + 'px'
      return [row.clientWidth, ...Array.from(row.children, column => column.clientWidth)]
    })
  })
  // Beside 120px all three share the line. Beside 300px the third moves below and fills it.
  expect(widths).toEqual([[780, 244, 244, 244], [600, 288, 288, 600]])

  // A dialog, a popover or a float takes its width from what it holds. The row has one to offer,
  // which the prototype's contained row did not, and nothing leaves it.
  const fitted = await page.evaluate(() => {
    const host = document.querySelector('#columns .preview')
    const dialog = document.createElement('div')
    dialog.style.cssText = 'inline-size: fit-content; max-inline-size: 100%'
    dialog.append(document.querySelector('#columns form.columns').cloneNode(true))
    const float = document.createElement('div')
    float.style.float = 'left'
    float.append(document.querySelector('#columns .columns').cloneNode(true))
    host.append(dialog, float)
    return [dialog, float].map(box => {
      const row = box.firstElementChild
      return { width: row.getBoundingClientRect().width, overflow: row.scrollWidth - row.clientWidth, room: host.clientWidth }
    })
  })
  for (const row of fitted) {
    expect(row.width).toBeLessThanOrEqual(row.room)
    expect(row.overflow).toBe(0)
  }
  expect(fitted[0].width).toBeGreaterThan(408)
  expect(fitted[1].width).toBeGreaterThan(200)
})

test('a nested row decides for itself and the guide fits narrow viewports', async ({ page }) => {
  const outer = fields(page)
  const inner = outer.locator('.columns')
  const read = async () => ({ outer: shape(await boxes(outer)), inner: shape(await boxes(inner)), width: (await outer.boundingBox()).width })
  // With room, the names share the half and the email sits beside them.
  const wide = await read()
  expect(wide).toMatchObject({ outer: [2], inner: [2] })
  const [names, email] = await boxes(outer)
  expect(names.width).toBeCloseTo((wide.width - 24) / 2, 0)
  expect(email.width).toBeCloseTo(names.width, 0)
  const [first, last] = await boxes(inner)
  expect(last.left - first.right).toBeCloseTo(16, 0)
  // Two names of 12rem and a 1rem gap need 400px. The email beside their half needs a 408px row.
  for (const [width, shapes] of [[824, { outer: [2], inner: [2] }], [823, { outer: [2], inner: [1, 1] }],
    [408, { outer: [2], inner: [1, 1] }], [407, { outer: [1, 1], inner: [2] }], [399, { outer: [1, 1], inner: [1, 1] }]]) {
    await outer.evaluate((el, width) => el.style.inlineSize = width + 'px', width)
    expect(await read(), String(width)).toMatchObject(shapes)
  }
  // A minimum set on the outer row stays there. The names still need their own 12rem each.
  await outer.evaluate(el => el.style.setProperty('--alma-column-min', '6rem'))
  for (const [width, names] of [[824, [2]], [823, [1, 1]]]) {
    await outer.evaluate((el, width) => el.style.inlineSize = width + 'px', width)
    expect((await read()).inner, String(width)).toEqual(names)
  }
  await outer.evaluate(el => { el.style.inlineSize = ''; el.style.removeProperty('--alma-column-min') })
  for (const width of [1000, 769, 390, 320]) {
    await page.setViewportSize({ width, height: 900 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    expect((await read()).outer, String(width)).toEqual(width > 400 ? [2] : [1, 1])
  }
})

test('a row that wraps unevenly keeps source order for reading and the keyboard, in both directions', async ({ page, browserName }) => {
  const outer = fields(page)
  const inputs = outer.locator('input')
  // Narrow enough for the email to move below while the names still share the first line.
  await outer.evaluate(el => el.style.inlineSize = '404px')
  for (const direction of ['ltr', 'rtl']) {
    await outer.evaluate((el, direction) => el.dir = direction, direction)
    const [first, last, email] = await inputs.evaluateAll(items => items.map(item => item.getBoundingClientRect().toJSON()))
    expect(last.top, direction).toBe(first.top)
    expect(email.top, direction).toBeGreaterThan(first.bottom)
    // The first item sits at the start of its line, which is the right in right-to-left text.
    expect(first.left < last.left, direction).toBe(direction === 'ltr')
    expect(email.width, direction).toBeCloseTo(404, 0)
    await inputs.first().focus()
    for (const input of [inputs.nth(1), inputs.nth(2)]) {
      await page.keyboard.press(next(browserName))
      await expect(input).toBeFocused()
      await expect(input).toHaveCSS('outline-style', 'solid')
    }
  }
})

test('a row set not to wrap keeps every item on one line', async ({ page }) => {
  const [strip] = await bench(page, [{ width: 320, items: Array(7).fill(null), style: { 'flex-wrap': 'nowrap', '--alma-gap': '0.25rem' } }])
  expect(shape(strip.items)).toEqual([7])
  expect(strip.overflow).toBe(0)
  for (const item of strip.items) expect(item.width).toBeCloseTo((320 - 6 * 4) / 7, 0)
  expect(strip.items.at(-1).right).toBeCloseTo(strip.right, 0)
})
