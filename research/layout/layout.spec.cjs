// The layout study as it stood at e91e726. Its page loads prototype.css, so these describe the
// prototype's columns: four shared tracks, one stacking width and a half that stays a half.
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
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

// How far the focused control's indicator reaches past what the reader can see: the window, the toolbar while it
// sticks above the content, or a clipping ancestor. Native focus scrolling leaves a stop that is already in view
// where it is, so a stop inside an example may keep part of its indicator past the window's edge. The toolbar
// covers none of it, and the page's own controls show all of theirs. A stop taller than the room, such as an
// overflowing stage in Firefox, shows its start or fills the room. An example that overflows its stage is evidence,
// so sideways clipping there does not count.
const exposure = () => {
  const el = document.activeElement
  const style = getComputedStyle(el)
  const reach = style.outlineStyle === 'none' ? 0 : parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset)
  const box = el.getBoundingClientRect()
  const view = { top: 0, left: 0, right: innerWidth, bottom: innerHeight }
  const bar = document.querySelector('.toolbar')
  const stuck = getComputedStyle(bar).position === 'sticky' && bar.getBoundingClientRect().top <= 0 && !bar.contains(el)
  if (stuck) view.top = bar.getBoundingClientRect().bottom
  const example = el.closest('.preview')
  for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
    if (getComputedStyle(a).overflow === 'visible') continue
    const r = a.getBoundingClientRect()
    view.top = Math.max(view.top, r.top); view.bottom = Math.min(view.bottom, r.bottom)
    if (!example) { view.left = Math.max(view.left, r.left); view.right = Math.min(view.right, r.right) }
  }
  const edge = example ? 0 : reach
  const sides = { top: view.top - (box.top - (stuck ? reach : edge)), bottom: box.bottom + edge - view.bottom,
    left: example ? 0 : view.left - (box.left - reach), right: example ? 0 : box.right + reach - view.right }
  // At narrow widths the unit label used to paint across the number field's focus ring.
  if (el.id === 'size') sides.unit = box.right + reach - document.querySelector('.unit').getBoundingClientRect().left
  if (box.height + 2 * reach > view.bottom - view.top) {
    const shown = box.top < view.bottom && (sides.top <= 0 || (box.top <= view.top && box.bottom >= view.bottom))
    if (shown) sides.top = sides.bottom = 0
  }
  const hidden = Math.max(0, ...Object.values(sides))
  const name = el === document.body ? 'body' : el.id || el.dataset.version || el.dataset.theme || el.getAttribute('href') ||
    (el.closest('section')?.id ?? '') + ' ' + el.localName
  return { name, hidden: Math.round(hidden * 10) / 10, sides, outline: style.outlineStyle, colour: style.outlineColor }
}
const settle = page => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))

test('the page’s own text follows the root size and wraps within the window', async ({ page }) => {
  const parts = ['.brand', 'header .actions > a', '.switch button', '.jump a', '.toolbar .option', '#size', '.unit', '#fit',
    '.heading h2', '.heading p', '.measure output', '.source summary', 'footer']
  for (const w of [320, 480, 481, 820, 821, 1440]) {
    await page.setViewportSize({ width: w, height: 800 })
    const sizes = {}
    for (const root of ['100%', '200%']) {
      const label = root + ' root at ' + w + 'px'
      const state = await page.evaluate(([root, parts]) => {
        document.documentElement.style.fontSize = root
        const field = document.querySelector('#size')
        const header = document.querySelector('header .wrap').getBoundingClientRect()
        const inHeader = [...document.querySelectorAll('.brand, header .actions > *')].map(el => el.getBoundingClientRect())
        const jumps = document.querySelector('.jump')
        return {
          fonts: parts.map(part => parseFloat(getComputedStyle(document.querySelector(part)).fontSize)),
          field: field.getBoundingClientRect().width / parseFloat(getComputedStyle(field).fontSize),
          headerFits: inHeader.every(r => r.top >= header.top && r.bottom <= header.bottom && r.left >= 0 && r.right <= innerWidth) &&
            inHeader.every((r, i) => inHeader.slice(0, i).every(o => r.left >= o.right || r.right <= o.left || r.top >= o.bottom || r.bottom <= o.top)),
          jumps: jumps.scrollWidth - jumps.clientWidth,
          links: [...jumps.children].every(a => a.getBoundingClientRect().right <= innerWidth),
          page: document.documentElement.scrollWidth,
        }
      }, [root, parts])
      sizes[root] = state.fonts
      // The width field keeps room for four digits in its own text size.
      expect(state.field, label).toBeCloseTo(72 / 13, 1)
      expect(state.headerFits, label).toBe(true)
      expect([state.jumps, state.links, state.page], label).toEqual([0, true, w])
    }
    parts.forEach((part, i) => expect(sizes['200%'][i], part + ' at ' + w + 'px').toBeCloseTo(sizes['100%'][i] * 2, 1))
  }
})

test('every jump lands its heading clear of the toolbar and the next Tab stays in that section', async ({ page, browserName }) => {
  const next = browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab'
  for (const root of ['100%', '200%']) for (const [w, h] of [[320, 520], [480, 450], [481, 450], [820, 390], [821, 390], [1440, 900], [1440, 390]]) {
    await page.setViewportSize({ width: w, height: h })
    await page.evaluate(root => document.documentElement.style.fontSize = root, root)
    for (const id of ['collection', 'split', 'settings', 'search', 'rows', 'halves', 'dense', 'page']) {
      const label = root + ' root at ' + w + ' by ' + h + 'px to #' + id
      await page.evaluate(() => scrollTo(0, 0))
      await page.locator('.jump a[href="#' + id + '"]').focus()
      await page.keyboard.press('Enter')
      await settle(page)
      const heading = await page.evaluate(id => {
        const bar = document.querySelector('.toolbar')
        const stuck = getComputedStyle(bar).position === 'sticky' && bar.getBoundingClientRect().top <= 0
        const box = document.querySelector('#' + id + ' h2').getBoundingClientRect()
        return { below: box.top - (stuck ? bar.getBoundingClientRect().bottom : 0), bottom: innerHeight - box.bottom }
      }, id)
      expect(heading.below, label).toBeGreaterThanOrEqual(0)
      expect(heading.bottom, label).toBeGreaterThanOrEqual(0)
      await page.keyboard.press(next)
      await settle(page)
      expect(await page.evaluate(() => document.activeElement.closest('section')?.id), label).toBe(id)
      const stop = await page.evaluate(exposure)
      expect(stop.hidden, label + ' ' + stop.name + ' ' + JSON.stringify(stop.sides)).toBe(0)
    }
  }
})

test('keyboard focus in both directions keeps each indicator clear of the edges and the toolbar', async ({ page, browserName }) => {
  const [next, back] = browserName === 'webkit' && process.platform === 'darwin' ? ['Alt+Tab', 'Alt+Shift+Tab'] : ['Tab', 'Shift+Tab']
  for (const [w, h, root, colorScheme] of [[320, 520, '200%', 'light'], [481, 450, '100%', 'dark'], [821, 390, '200%', 'dark'], [1440, 390, '100%', 'light']]) {
    await page.emulateMedia({ colorScheme })
    await page.setViewportSize({ width: w, height: h })
    await page.reload()
    await page.evaluate(root => document.documentElement.style.fontSize = root, root)
    const label = root + ' root at ' + w + ' by ' + h + 'px in ' + colorScheme
    const background = await page.evaluate(() => getComputedStyle(document.body).backgroundColor)
    // Each walk runs from one end of the page to the other: the brand and the last footer link.
    const walk = async (key, end) => {
      const seen = []
      while (seen.at(-1) !== end && seen.length < 80) {
        await page.keyboard.press(key)
        await settle(page)
        const stop = await page.evaluate(exposure)
        seen.push(stop.name)
        // WebKit left up to 0.42px of an example field's indicator under the stuck toolbar without scrolling.
        expect(stop.hidden, label + ' ' + key + ' ' + stop.name + ' ' + JSON.stringify(stop.sides)).toBeLessThanOrEqual(0.5)
        expect(stop.outline, label + ' ' + stop.name).not.toBe('none')
        expect(stop.colour, label + ' ' + stop.name).not.toBe(background)
      }
      return seen
    }
    const forward = await walk(next, '../../styleguide.html')
    expect(forward, label).toEqual(expect.arrayContaining(['#top', '#collection', '#page', 'basic', 'fit', 'layout.md']))
    expect((await walk(back, '#top')).reverse(), label).toEqual(forward.slice(0, -1))
  }
})

test('pressed buttons and Fit keep a visible edge in forced colours without moving the toolbar', async ({ page }) => {
  const edges = () => page.evaluate(() => [...document.querySelectorAll('.switch button, #fit')].map(el => {
    const style = getComputedStyle(el)
    return { name: el.dataset.version || el.dataset.theme || el.id, pressed: el.getAttribute('aria-pressed') === 'true',
      edge: style.borderTopStyle === 'solid' ? parseFloat(style.borderTopWidth) : 0, box: el.getBoundingClientRect().toJSON() }
  }))
  for (const w of [1440, 320]) {
    await page.setViewportSize({ width: w, height: 800 })
    await page.emulateMedia({ forcedColors: 'none' })
    const before = await edges()
    await page.emulateMedia({ forcedColors: 'active' })
    for (const [version, theme] of [['basic', 'dark'], ['custom', 'light']]) {
      await page.locator('[data-theme=' + theme + ']').click()
      await page.locator('[data-version=' + version + ']').click()
      // The border replaces the fill inside the button's own place in the row.
      for (const [i, { name, pressed, edge, box }] of (await edges()).entries()) {
        expect(pressed, name).toBe(name === version || name === theme)
        expect(edge, name + ' at ' + w + 'px').toBe(name === 'fit' ? 1 : pressed ? 2 : 0)
        const inner = [box.left + edge, box.top + edge, box.right - edge, box.bottom - edge]
        const { left, top, right, bottom } = before[i].box
        inner.forEach((side, j) => expect(side, name + ' at ' + w + 'px').toBeCloseTo([left, top, right, bottom][j], 1))
      }
    }
  }
})

// The page from a stand-in origin, so fragment links and relative URLs behave as on disk in every engine. A root size
// written into the markup is in place before layout, as a reader's enlarged text would be.
async function serve(page, blocked) {
  const options = { root: '' }
  await page.route('http://alma.test/**', route => {
    const file = new URL(route.request().url()).pathname.slice(1)
    if (!['research/layout/layout.html', 'research/layout/layout.js', 'research/review/prototype.css'].includes(file)) return route.abort()
    let body = readFileSync(join(__dirname, '../..', file), 'utf8')
    if (options.root) body = body.replace('<html lang="en">', `<html lang="en" style="font-size: ${options.root}">`)
    const headers = blocked && file.endsWith('.html') ? { 'content-security-policy': "script-src 'none'" } : {}
    return route.fulfill({ body, contentType: { html: 'text/html', js: 'text/javascript', css: 'text/css' }[file.split('.').pop()], headers })
  })
  return options
}

test('without its script the study shows no inert control or instruction, and its jumps and disclosures work', async ({ browser, browserName }) => {
  test.setTimeout(240_000)
  const next = browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab'
  const controls = '[data-version], [data-theme], #gap, #width, #size, #fit'
  const prompt = /\b(Try|Switch|Basic|Custom)\b|\d+px/
  for (const mode of ['no script', 'blocked', 'script']) {
    const context = await browser.newContext({ javaScriptEnabled: mode !== 'no script' })
    const page = await context.newPage()
    const options = await serve(page, mode === 'blocked')
    for (const [w, h] of [[320, 520], [821, 390], [1440, 900]]) for (const root of ['', '200%']) for (const colorScheme of ['light', 'dark']) {
      const label = [mode, w + ' by ' + h, root || '100%', colorScheme].join(' ')
      options.root = root
      await page.emulateMedia({ colorScheme })
      await page.setViewportSize({ width: w, height: h })
      await page.goto('about:blank')
      await page.goto('http://alma.test/research/layout/layout.html')
      const state = await page.evaluate(([controls, prompt]) => {
        const shown = el => el.getClientRects().length > 0
        const probe = document.querySelector('.stage').appendChild(document.createElement('div'))
        const room = probe.getBoundingClientRect().width
        probe.remove()
        const style = getComputedStyle(document.documentElement)
        return {
          shown: [...document.querySelectorAll(controls)].filter(shown).length,
          prompts: [...document.querySelectorAll('.title p, .heading p')].filter(p => shown(p) && new RegExp(prompt).test(p.innerText)).length,
          title: document.querySelector('.title p').innerText,
          cards: [...document.querySelectorAll('#collection .heading p')].filter(shown).map(p => p.innerText).join(' '),
          readouts: document.querySelectorAll('.measure, .source').length,
          room, previews: [...document.querySelectorAll('.preview')].map(el => el.getBoundingClientRect().width),
          padding: [parseFloat(style.scrollPaddingTop) / parseFloat(style.fontSize), style.scrollPaddingBottom],
          corners: [...document.querySelectorAll('.stage')].map(el => {
            const s = getComputedStyle(el)
            return [s.borderTopLeftRadius, s.borderTopRightRadius, s.borderBottomLeftRadius, s.borderBottomRightRadius]
          }),
          background: getComputedStyle(document.body).backgroundColor,
          page: document.documentElement.scrollWidth - innerWidth,
        }
      }, [controls, prompt.source])
      expect(state.background, label).toBe(colorScheme === 'dark' ? 'rgb(25, 25, 23)' : 'rgb(255, 254, 250)')
      expect(state.page, label).toBe(0)
      const bottom = mode === 'script' ? '0px' : '14px'
      expect(state.corners, label).toEqual(Array(8).fill(['14px', '14px', bottom, bottom]))
      if (mode === 'script') {
        // Every tool shows, with the words that point to it and the matching readouts.
        expect([state.shown, state.prompts, state.readouts], label).toEqual([8, 4, 16])
        expect(state.cards, label).toContain('Try 720px. Basic stacks the cards. Custom fits three columns')
        expect(state.title, label).toMatch(/^Start with equal columns\. Switch to Custom for an auto-fitting grid/)
        continue
      }
      // Nothing inert shows, no note asks for a width or a version, and the stage closes its own corners.
      expect([state.shown, state.prompts, state.readouts], label).toEqual([0, 0, 0])
      expect(state.cards, label).toMatch(/14rem.*narrower/)
      expect(state.title, label).toBe('The examples use an auto-fitting grid, proportional tracks and a sidebar.')
      // The previews keep their static width, and only 1em clears a heading at either end.
      expect(state.previews, label).toEqual(Array(8).fill(state.room))
      expect(state.padding, label).toEqual([1, root ? '32px' : '16px'])
      for (const id of ['collection', 'split', 'settings', 'search', 'rows', 'halves', 'dense', 'page']) {
        await page.evaluate(() => scrollTo(0, 0))
        await page.locator('.jump a[href="#' + id + '"]').focus()
        await page.keyboard.press('Enter')
        await expect(page, label).toHaveURL(new RegExp('#' + id + '$'))
        // The section starts 1em below the window's top unless the page has run out below it.
        await expect.poll(() => page.evaluate(id => {
          const top = document.getElementById(id).getBoundingClientRect().top
          const end = scrollY >= document.documentElement.scrollHeight - innerHeight - 1
          const room = parseFloat(getComputedStyle(document.documentElement).fontSize)
          return Math.abs(top - room) <= 1 || (end && top > room && document.querySelector('#' + id + ' h2').getBoundingClientRect().bottom <= innerHeight)
        }, id), { message: label + ' #' + id, timeout: 2000 }).toBe(true)
      }
      if (colorScheme === 'dark' || w !== 320) continue
      // From the brand, the keyboard reaches the jumps, the examples and the footer, and opens a disclosure.
      await page.locator('.brand').focus()
      const stops = []
      while (stops.at(-1) !== '../../styleguide.html' && stops.length < 60) {
        await page.keyboard.press(next)
        stops.push(await page.evaluate(() => {
          const el = document.activeElement
          return el.id || el.dataset.version || el.dataset.theme || el.getAttribute('href') || (el.classList.contains('stage') ? 'stage' : el.closest('section')?.id + ' ' + el.localName)
        }))
      }
      // Firefox also stops at a stage that its historical example overflows.
      expect(stops.filter(stop => stop !== 'stage'), label).toEqual(['../../styleguide.html#columns', '#collection', '#split', '#settings', '#search', '#rows',
        '#halves', '#dense', '#page', ...Array(5).fill('collection summary'), 'settings input', 'settings input',
        'settings button', 'search input', 'search button', 'layout.md', '../review/prototype.css', '../../styleguide.html'])
      const details = page.locator('#collection details').first()
      await details.locator('summary').focus()
      await page.keyboard.press('Enter')
      await expect(details, label).toHaveAttribute('open')
      await page.keyboard.press('Enter')
      await expect(details, label).not.toHaveAttribute('open')
    }
    await context.close()
  }
})
