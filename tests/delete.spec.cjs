// The close button: Bulma's delete on a native button, and the guide's dialog that it dismisses without a script.
const { test, expect, guide } = require('./fixture.cjs')
const { readFileSync } = require('node:fs')
const css = readFileSync(require.resolve('../alma.css'), 'utf8')

const next = browserName => browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab'
const close = '<button class="delete" aria-label="Close"><span aria-hidden="true">×</span></button>'
// The guide's example, found by what it holds rather than by its words.
const example = '#buttons .example:has(dialog .delete)'

// A page that links only Alma, with scripting off and the given markup and author CSS.
async function bare(browser, html, { author = '', hasTouch = false, viewport = { width: 1280, height: 800 }, colorScheme = 'light', dir = 'ltr', root = '', deviceScaleFactor = 1 } = {}) {
  const context = await browser.newContext({ javaScriptEnabled: false, hasTouch, viewport, colorScheme, deviceScaleFactor })
  const page = await context.newPage()
  await page.goto(guide)
  await page.evaluate(({ html, author, dir, root }) => {
    for (const style of document.querySelectorAll('style')) style.remove()
    document.body.removeAttribute('class')
    document.body.innerHTML = html
    document.documentElement.dir = dir
    document.documentElement.style.fontSize = root
    if (author) document.head.append(Object.assign(document.createElement('style'), { textContent: author }))
  }, { html, author, dir, root })
  return { page, context }
}

// The colours a reader sees: the glyph and the ring against what lies inside and outside the ring.
const colours = button => {
  const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
  const rgba = color => {
    ctx.clearRect(0, 0, 1, 1)
    ctx.fillStyle = color
    ctx.fillRect(0, 0, 1, 1)
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data
    return [r, g, b, a / 255]
  }
  // Every background from the element out to the first opaque one, painted in order.
  const behind = element => {
    const layers = []
    for (let node = element; node; node = node.parentElement) {
      const layer = rgba(getComputedStyle(node).backgroundColor)
      if (layer[3]) layers.unshift(layer)
      if (layer[3] === 1) break
    }
    if (!layers.length || layers[0][3] < 1) layers.unshift(rgba(getComputedStyle(document.documentElement).backgroundColor || 'white'))
    return layers.reduce((under, [r, g, b, a]) => [r, g, b].map((v, i) => v * a + under[i] * (1 - a))).slice(0, 3)
  }
  const luminance = rgb => rgb.map(v => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4 })
    .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0)
  const ratio = (a, b) => { const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05) }
  const span = button.querySelector('span')
  const style = getComputedStyle(span)
  const [glyph, ring] = [rgba(style.color).slice(0, 3), rgba(style.borderTopColor).slice(0, 3)]
  const [inside, outside] = [behind(span), behind(button)]
  return { glyph: ratio(glyph, inside), ringInside: ratio(ring, inside), ringOutside: ratio(ring, outside),
    color: style.color, ring: style.borderTopColor, parent: getComputedStyle(button.parentElement).color, borderStyle: style.borderTopStyle }
}

// The control's box, its ring and whether each corner of the target belongs to it.
const geometry = button => {
  const [box, ring] = [button.getBoundingClientRect(), button.querySelector('span').getBoundingClientRect()]
  const corners = [[box.left + 0.5, box.top + 0.5], [box.right - 0.5, box.top + 0.5], [box.left + 0.5, box.bottom - 0.5], [box.right - 0.5, box.bottom - 0.5]]
  const style = getComputedStyle(button.querySelector('span'))
  return { width: box.width, height: box.height, ring: [ring.width, ring.height], radius: style.borderTopLeftRadius, border: [style.borderTopWidth, style.borderTopStyle],
    centre: [ring.left + ring.width / 2 - (box.left + box.width / 2), ring.top + ring.height / 2 - (box.top + box.height / 2)],
    corners: corners.map(([x, y]) => document.elementFromPoint(x, y)?.closest('.delete') === button),
    rem: parseFloat(getComputedStyle(document.documentElement).fontSize) }
}

test('the guide shows a labelled dialog in place, with a named close button and nothing the script adds', async ({ browser }) => {
  for (const javaScriptEnabled of [false, true]) {
    const context = await browser.newContext({ javaScriptEnabled })
    const page = await context.newPage()
    await page.goto(guide)
    const frame = page.locator(example)
    const dialog = frame.locator('.preview > dialog')
    const button = dialog.locator('form[method="dialog"] > .delete')
    await expect(dialog).toBeVisible()
    await expect(button).toHaveCount(1)
    // The dialog takes its name from its heading and the button from its label, not from the ×.
    const label = await dialog.evaluate(el => document.getElementById(el.getAttribute('aria-labelledby'))?.textContent.trim())
    expect(label).toBeTruthy()
    await expect(dialog).toHaveAccessibleName(label)
    await expect(button).toHaveAccessibleName('Close')
    await expect(button.locator('> span[aria-hidden="true"]')).toHaveText('×')
    // In place: the dialog sits inside its preview and pushes what follows down, instead of covering the guide.
    const placed = await dialog.evaluate(el => {
      const [box, preview] = [el.getBoundingClientRect(), el.closest('.preview').getBoundingClientRect()]
      return { inside: box.top >= preview.top - 0.5 && box.bottom <= preview.bottom + 0.5 && box.left >= preview.left - 0.5 && box.right <= preview.right + 0.5,
        modal: el.matches(':modal'), helpers: el.closest('.preview').querySelectorAll('script, style, [onclick]').length }
    })
    expect(placed, String(javaScriptEnabled)).toEqual({ inside: true, modal: false, helpers: 0 })
    await context.close()
  }
})

test('Enter, Space, a click and a tap each dismiss the guide’s dialog with scripting off, and the keyboard carries on after it', async ({ browser, browserName }) => {
  for (const way of ['Enter', 'Space', 'click', 'tap']) {
    const context = await browser.newContext({ javaScriptEnabled: false, hasTouch: way === 'tap' })
    const page = await context.newPage()
    await page.goto(guide)
    const dialog = page.locator(example + ' dialog')
    const button = dialog.locator('.delete')
    await button.scrollIntoViewIfNeeded()
    // What follows the example, and the first control after it in source order.
    const read = () => page.evaluate(example => {
      const frame = document.querySelector(example)
      const after = frame.nextElementSibling
      return { x: scrollX, y: scrollY, after: after.getBoundingClientRect().top, height: frame.querySelector('dialog').getBoundingClientRect().height }
    }, example)
    const before = await read()
    if (way === 'click') await button.click()
    else if (way === 'tap') await button.tap()
    else {
      await button.focus()
      await page.keyboard.press(way)
    }
    await expect(dialog, way).toBeHidden()
    expect(await dialog.evaluate(el => el.open), way).toBe(false)
    // Dismissing goes nowhere and leaves the window where it was. What follows moves up by the dialog's height.
    expect(page.url(), way).toBe(guide)
    const after = await read()
    expect([after.x, after.y], way).toEqual([before.x, before.y])
    expect(before.after - after.after, way).toBeGreaterThanOrEqual(before.height - 0.5)
    // The dialog had no earlier focus to return to. Focus settles on the body, at once in Chromium and Firefox and within a few frames in WebKit.
    await expect.poll(() => page.evaluate(() => document.activeElement === document.body), way).toBe(true)
    // The next Tab continues from the dialog's place, to the first control after the example.
    const expected = await page.evaluate(example => {
      const frame = document.querySelector(example)
      const controls = [...document.querySelectorAll('a[href], button:not(:disabled), input:not(:disabled), select, textarea, summary, [tabindex="0"]')]
      return controls.indexOf(controls.find(el => el.getClientRects().length && (frame.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) && !frame.contains(el)))
    }, example)
    await page.keyboard.press(next(browserName))
    const reached = await page.evaluate(() => {
      const controls = [...document.querySelectorAll('a[href], button:not(:disabled), input:not(:disabled), select, textarea, summary, [tabindex="0"]')]
      return { at: controls.indexOf(document.activeElement), chapter: document.activeElement.closest('.chapter')?.id }
    })
    expect(reached, way).toEqual({ at: expected, chapter: 'buttons' })
    // Reloading shows it again.
    await page.reload()
    await expect(dialog, way).toBeVisible()
    await context.close()
  }
})

test('with the guide’s script, dismissing leaves the listing and the copied HTML whole', async ({ page }) => {
  const frame = page.locator(example)
  const listing = await frame.locator('.source code').first().textContent()
  expect(listing).toMatch(/<dialog[^>]* open/)
  await frame.locator('.delete').click()
  await expect(frame.locator('dialog')).toBeHidden()
  expect(await frame.locator('.source code').first().textContent()).toBe(listing)
})

test('the copied HTML and author CSS dismiss the dialog on a page that links only Alma', async ({ page, browser, browserName }) => {
  const frame = page.locator(example)
  const [html, author] = await frame.locator('.source code').allTextContents()
  expect(author).toBeTruthy()
  for (const way of ['Enter', 'Space', 'click']) {
    const { page: copy, context } = await bare(browser, '<main><div data-copy>' + html + '</div><p><a href="#after">After</a></p></main>', { author })
    const dialog = copy.locator('[data-copy] > dialog')
    const button = dialog.locator('.delete')
    await expect(dialog).toBeVisible()
    // The dialog stays in the flow: the paragraph after it starts below it.
    const order = await dialog.evaluate(el => el.getBoundingClientRect().bottom <= document.querySelector('main > p').getBoundingClientRect().top + 0.5)
    expect(order, way).toBe(true)
    await expect(button).toHaveCSS('min-block-size', '24px')
    if (way === 'click') await button.click()
    else {
      await button.focus()
      await copy.keyboard.press(way)
    }
    await expect(dialog, way).toBeHidden()
    await context.close()
  }
})

test('an enlarged, translated or right-to-left heading never runs under the close button at 320px', async ({ page, browser }) => {
  const [html, author] = await page.locator(example + ' .source code').allTextContents()
  const headings = [['pt', 'ltr', 'Mudança de cais para o ferry das 18:40 com destino a Cacilhas'],
    ['de', 'ltr', 'Anlegestellenänderung für die Fährverbindung'], ['ar', 'rtl', 'تغيير الرصيف لعبّارة الساعة 18:40 إلى كاسيلهاس']]
  for (const root of ['', '200%']) for (const [lang, dir, text] of headings) {
    const { page: copy, context } = await bare(browser, '<div data-copy>' + html + '</div>', { author, dir, root, viewport: { width: 320, height: 640 } })
    const found = await copy.evaluate(({ lang, text }) => {
      document.documentElement.lang = lang
      const dialog = document.querySelector('[data-copy] > dialog')
      document.getElementById(dialog.getAttribute('aria-labelledby')).textContent = text
      const [heading, button, frame] = [dialog.querySelector('h1, h2, h3, h4, h5, h6'), dialog.querySelector('.delete'), dialog.getBoundingClientRect()]
      const [a, b] = [heading.getBoundingClientRect(), button.getBoundingClientRect()]
      const message = dialog.querySelector('p').getBoundingClientRect()
      return { overlap: [a, message].some(a => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom),
        // The button sits at the inline end, on the heading's side of the dialog.
        end: document.dir === 'rtl' ? b.right <= a.left + 0.5 : b.left >= a.right - 0.5,
        inside: b.left >= frame.left && b.right <= frame.right && a.left >= frame.left && a.right <= frame.right,
        scroll: document.documentElement.scrollWidth - document.documentElement.clientWidth, size: [b.width, b.height] }
    }, { lang, text })
    const label = [root || '100%', lang, dir].join(' ')
    expect(found, label).toMatchObject({ overlap: false, end: true, inside: true, scroll: 0 })
    expect(found.size[0], label).toBeGreaterThanOrEqual(24)
    await context.close()
  }
})

// The notice at 320px with a doubled root: the message keeps the dialog's whole line, the button clears the heading and the message,
// and no word breaks inside itself.
const notice = dialog => {
  const style = getComputedStyle(dialog)
  const inner = dialog.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
  const [heading, message, button] = ['h1, h2, h3, h4, h5, h6', 'p', '.delete'].map(selector => dialog.querySelector(selector))
  const box = element => element.getBoundingClientRect()
  const clear = other => { const [a, b] = [box(other), box(button)]; return !(a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) }
  const split = element => {
    const text = element.firstChild
    const range = document.createRange()
    let at = 0
    return text.textContent.split(' ').filter(word => {
      range.setStart(text, at)
      range.setEnd(text, at + word.length)
      at += word.length + 1
      return range.getClientRects().length > 1
    })
  }
  return { message: box(message).width, inner, below: box(message).top >= box(button).bottom - 0.5, clear: clear(heading) && clear(message),
    split: [...split(heading), ...split(message)], height: box(dialog).height }
}

test('at 320px with a doubled root the message takes the whole line below the heading and the button, in the guide and copied', async ({ page, browser }) => {
  const [html, author] = await page.locator(example + ' .source code').allTextContents()
  const copy = await bare(browser, '<div data-copy>' + html + '</div>', { author, root: '200%', viewport: { width: 320, height: 640 } })
  const guidePage = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 320, height: 640 } })
  await guidePage.goto(guide)
  await guidePage.evaluate(() => document.documentElement.style.fontSize = '200%')
  for (const [label, view, dialog] of [['copy', copy.page, '[data-copy] > dialog'], ['guide', guidePage, example + ' dialog']]) {
    const found = await view.locator(dialog).evaluate(notice)
    expect(Math.abs(found.message - found.inner), label + ' message ' + found.message + ' of ' + found.inner).toBeLessThanOrEqual(0.5)
    expect(found, label).toMatchObject({ below: true, clear: true, split: [] })
    expect(await view.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), label).toBe(0)
  }
  await guidePage.close()
  await copy.context.close()
})

test('a square target of at least 24px around a 20px ring, grown with the root and hit at every corner', async ({ browser }) => {
  for (const root of ['10px', '', '200%']) {
    const { page, context } = await bare(browser, '<p style="padding: 2rem">Before ' + close + ' after</p>', { root })
    const found = await page.locator('.delete').evaluate(geometry)
    const target = Math.max(24, 1.5 * found.rem)
    const label = root || '100%'
    expect(found.width, label).toBeCloseTo(target, 1)
    expect(found.height, label).toBeCloseTo(target, 1)
    expect(found.ring[0], label).toBeCloseTo(1.25 * found.rem, 1)
    expect(found.ring[1], label).toBeCloseTo(1.25 * found.rem, 1)
    if (!root) expect(found.ring, label).toEqual([20, 20])
    expect(found.radius, label).toBe('50%')
    expect(found.border, label).toEqual(['1px', 'solid'])
    for (const offset of found.centre) expect(Math.abs(offset), label).toBeLessThanOrEqual(0.5)
    expect(found.corners, label).toEqual([true, true, true, true])
    await context.close()
  }
})

// Containers the close button meets, with the colour each lends it.
const containers = [
  ['page', '<p>' + close + '</p>'],
  ['card', '<article class="card"><div class="card-content">' + close + '</div></article>'],
  ['lilac card', '<article class="card" style="--alma-color: #e2dbff"><div class="card-content">' + close + '</div></article>'],
  ['navy card', '<article class="card" style="--alma-color: #16213a"><div class="card-content">' + close + '</div></article>'],
  ['grey card', '<article class="card" style="--alma-color: oklch(0.6993 0.02 266)"><div class="card-content">' + close + '</div></article>'],
  ['danger card', '<article class="card" style="--alma-color: var(--alma-danger)"><div class="card-content">' + close + '</div></article>'],
  // The greys around the black and white crossover, where a pressed tint once fell to 2.96:1, and other cards near it.
  ...['#747474', '#757575', '#767676', '#777777', 'oklch(0.575 0.12 300)', 'oklch(0.55 0.12 150)', 'var(--alma-primary)', 'var(--alma-info)', 'var(--alma-success)', 'var(--alma-warning)']
    .map(colour => [colour + ' card', `<article class="card" style="--alma-color: ${colour}"><div class="card-content">${close}</div></article>`]),
  ['dialog', '<dialog open style="position: static">' + close + '</dialog>'],
  // An author's own colour, readable in each scheme.
  ['author colour', '<section style="color: light-dark(rgb(0, 90, 0), rgb(150, 230, 150))">' + close + '</section>'],
]

test('glyph and ring take the text colour at 3:1 or more at rest, on hover and while pressed, in both schemes', async ({ browser }) => {
  for (const colorScheme of ['light', 'dark']) {
    const { page, context } = await bare(browser, containers.map(([name, html]) => `<div data-name="${name}" style="padding: 1rem">${html}</div>`).join(''), { colorScheme })
    for (const [name] of containers) {
      const button = page.locator(`[data-name="${name}"] .delete`)
      const fills = []
      for (const state of ['rest', 'hover', 'active']) {
        if (state === 'hover') await button.hover()
        if (state === 'active') await page.mouse.down()
        const found = await button.evaluate(colours)
        const label = [colorScheme, name, state].join(' ')
        // The pointer really reaches each state: the fill inside the ring changes from rest to hover to pressed.
        fills.push(await button.evaluate(el => [el.matches(':hover'), el.matches(':active'), getComputedStyle(el.firstElementChild).backgroundColor]))
        // The glyph and the ring are the surrounding text colour, so an author's colour carries through.
        expect(found.color, label).toBe(found.parent)
        expect(found.ring, label).toBe(found.parent)
        expect(found.glyph, label).toBeGreaterThanOrEqual(3)
        expect(found.ringInside, label).toBeGreaterThanOrEqual(3)
        expect(found.ringOutside, label).toBeGreaterThanOrEqual(3)
        if (state === 'active') await page.mouse.up()
      }
      const label = colorScheme + ' ' + name
      expect(fills.map(([hover, active]) => [hover, active]), label).toEqual([[false, false], [true, false], [true, true]])
      expect(new Set(fills.map(([, , fill]) => fill)).size, label + ' ' + fills.map(([, , fill]) => fill)).toBe(3)
      await page.mouse.move(0, 0)
    }
    await context.close()
  }
})

test('forced colours keep the glyph and the ring', async ({ browser, browserName }) => {
  for (const colorScheme of ['light', 'dark']) {
    const { page, context } = await bare(browser, containers.map(([name, html]) => `<div data-name="${name}">${html}</div>`).join('') +
      '<button class="button">Plain</button>', { colorScheme })
    await page.emulateMedia({ forcedColors: 'active', colorScheme })
    const painted = await page.locator('.button').evaluate(el => getComputedStyle(el).boxShadow === 'none')
    // Only WebKit may skip. Chromium and Firefox paint forced colours under emulation.
    if (browserName !== 'webkit') expect(painted, browserName + ' paints forced colours').toBe(true)
    test.skip(!painted, 'This engine does not paint forced colours under emulation')
    for (const [name] of containers) {
      const found = await page.locator(`[data-name="${name}"] .delete`).evaluate(colours)
      const label = colorScheme + ' ' + name
      expect(found.borderStyle, label).toBe('solid')
      expect(found.glyph, label).toBeGreaterThanOrEqual(3)
      expect(found.ringOutside, label).toBeGreaterThanOrEqual(3)
    }
    await context.close()
  }
})

// Whether a screenshot of the ring shows ink at the top, bottom, left and right of the circle. The image is decoded by the
// browser on a scripted page, and the corner of the box, which lies outside the circle, gives the background.
const arcs = (page, png) => page.evaluate(async source => {
  const image = new Image()
  image.src = 'data:image/png;base64,' + source
  await image.decode()
  const canvas = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height })
  const context = canvas.getContext('2d', { willReadFrequently: true })
  context.drawImage(image, 0, 0)
  const { data, width, height } = context.getImageData(0, 0, image.width, image.height)
  const at = (x, y) => data.slice((y * width + x) * 4, (y * width + x) * 4 + 3)
  const background = at(0, 0)
  const ink = (x, y) => at(x, y).reduce((sum, value, i) => sum + Math.abs(value - background[i]), 0) > 150
  // The ring is the first ink met from each edge, within the outer fifth of the box along its middle lines.
  const reach = Math.ceil(Math.min(width, height) / 5)
  const [middleX, middleY] = [Math.floor(width / 2), Math.floor(height / 2)]
  const any = points => points.some(([x, y]) => ink(x, y))
  const line = from => Array.from({ length: reach }, (_, i) => from(i))
  return {
    top: any(line(i => [middleX, i])), bottom: any(line(i => [middleX, height - 1 - i])),
    left: any(line(i => [i, middleY])), right: any(line(i => [width - 1 - i, middleY])),
  }
}, png.toString('base64'))

test('the ring is painted whole in forced colours, at the default and a doubled root, in both schemes', async ({ page, browser, browserName }) => {
  const html = '<p style="padding: 2rem">' + close + '</p><article class="card" style="--alma-color: #757575"><div class="card-content">' + close + '</div></article>' +
    '<dialog open style="position: static">' + close + '</dialog><button class="button">Plain</button>'
  for (const colorScheme of ['light', 'dark']) for (const root of ['', '200%']) {
    const { page: view, context } = await bare(browser, html, { colorScheme, root, deviceScaleFactor: 2 })
    await view.emulateMedia({ forcedColors: 'active', colorScheme })
    const painted = await view.locator('.button').evaluate(el => getComputedStyle(el).boxShadow === 'none')
    // Only WebKit may skip. Chromium and Firefox paint forced colours under emulation.
    if (browserName !== 'webkit') expect(painted, browserName + ' paints forced colours').toBe(true)
    if (!painted) { await context.close(); test.skip(true, 'This engine does not paint forced colours under emulation') }
    const rings = view.locator('.delete > span')
    await expect(rings).toHaveCount(3)
    for (let i = 0; i < 3; i++) {
      const label = [colorScheme, root || '100%', i].join(' ')
      expect(await arcs(page, await rings.nth(i).screenshot()), label).toEqual({ top: true, bottom: true, left: true, right: true })
    }
    // Keyboard focus draws its own indicator on the button, outside the target and apart from the ring.
    await view.keyboard.press(next(browserName))
    const focus = await view.locator('.delete').first().evaluate(el => {
      const button = getComputedStyle(el)
      return { focused: el.matches(':focus-visible'), style: button.outlineStyle, offset: parseFloat(button.outlineOffset) }
    })
    expect(focus, colorScheme).toMatchObject({ focused: true, style: 'solid' })
    expect(focus.offset, colorScheme).toBeGreaterThan(0)
    await context.close()
  }
  // The guide's own example in forced colours.
  const guidePage = await browser.newPage({ javaScriptEnabled: false, deviceScaleFactor: 2 })
  await guidePage.emulateMedia({ forcedColors: 'active', colorScheme: 'dark' })
  await guidePage.goto(guide)
  const ring = guidePage.locator(example + ' .delete > span')
  await ring.scrollIntoViewIfNeeded()
  expect(await arcs(page, await ring.screenshot()), 'guide').toEqual({ top: true, bottom: true, left: true, right: true })
  await guidePage.close()
})

test('keyboard focus shows a whole indicator, Space scrolls nothing and a disabled button stays inert', async ({ browser, browserName }) => {
  const html = '<div style="block-size: 150vh"></div><p><a href="#start">Start</a></p>' +
    '<dialog open style="position: static"><form method="dialog"><p>' + close + '</p>' +
    '<p><button class="delete" aria-label="Close" disabled><span aria-hidden="true">×</span></button></p></form></dialog>' +
    '<p><a href="#end">End</a></p><p id="idle">' + close + '</p><div style="block-size: 150vh"></div>'
  const { page, context } = await bare(browser, html)
  await page.locator('a[href="#start"]').focus()
  await page.keyboard.press(next(browserName))
  // Firefox and WebKit stop on an open dialog that is not modal before reaching its contents. Chromium does not.
  if (await page.locator('dialog').evaluate(el => el === document.activeElement)) await page.keyboard.press(next(browserName))
  const button = page.locator('dialog .delete:not(:disabled)')
  await expect(button).toBeFocused()
  const focus = await button.evaluate(el => {
    const style = getComputedStyle(el)
    const reach = parseFloat(style.outlineWidth) + Math.max(0, parseFloat(style.outlineOffset))
    const box = el.getBoundingClientRect()
    const clipped = []
    for (let node = el.parentElement; node; node = node.parentElement) {
      const s = getComputedStyle(node)
      if (s.overflowX === 'visible' && s.overflowY === 'visible') continue
      const frame = node.getBoundingClientRect()
      if (box.left - reach < frame.left || box.right + reach > frame.right || box.top - reach < frame.top || box.bottom + reach > frame.bottom) clipped.push(node.tagName)
    }
    return { visible: el.matches(':focus-visible'), style: style.outlineStyle, width: parseFloat(style.outlineWidth), clipped }
  })
  expect(focus).toMatchObject({ visible: true, style: 'solid', clipped: [] })
  expect(focus.width).toBeGreaterThanOrEqual(2)
  // Tab passes over the disabled button.
  await page.keyboard.press(next(browserName))
  await expect(page.locator('a[href="#end"]')).toBeFocused()
  // Space on a focused button activates it and leaves the page where it was. This one has no form, so nothing closes.
  const idle = page.locator('#idle .delete')
  await idle.focus()
  const before = await page.evaluate(() => scrollY)
  expect(before).toBeGreaterThan(0)
  await page.keyboard.press('Space')
  await expect(idle).toBeFocused()
  expect(await page.evaluate(() => scrollY)).toBe(before)
  // The disabled button looks unavailable, keeps its ring and does not close its dialog.
  const disabled = page.locator('.delete:disabled')
  expect(await disabled.evaluate(el => [getComputedStyle(el).cursor, getComputedStyle(el.firstElementChild).borderTopStyle])).toEqual(['not-allowed', 'dashed'])
  await disabled.click({ force: true })
  await expect(page.locator('dialog')).toBeVisible()
  await context.close()
})

test('one author rule restyles the close button, and its rules leave other controls native', async ({ browser }) => {
  const { page, context } = await bare(browser, '<p>' + close + '</p>', { author: '.delete { min-inline-size: 44px; color: rgb(0, 0, 128) }' })
  const button = page.locator('.delete')
  await expect(button).toHaveCSS('width', '44px')
  await expect(button.locator('span')).toHaveCSS('border-top-color', 'rgb(0, 0, 128)')
  await context.close()
  // The same page with and without the close button's rules: a plain button, an open dialog, a dialog form and a disclosure compute alike.
  const natives = '<p><button>Plain</button></p><dialog open><form method="dialog"><button>Done</button></form></dialog><details open><summary>More</summary><p>Text</p></details>'
  const { page: plain, context: second } = await bare(browser, natives)
  const found = await plain.evaluate(css => {
    const style = document.createElement('style')
    style.textContent = css
    document.querySelector('link[rel=stylesheet]').replaceWith(style)
    const nested = parent => [...parent.cssRules].flatMap(rule => rule.selectorText ? [rule] : rule.cssRules ? nested(rule) : [])
    const own = nested(style.sheet).filter(rule => rule.selectorText.includes('.delete'))
    const keys = ['appearance', 'display', 'position', 'padding', 'margin', 'border', 'backgroundColor', 'color', 'cursor', 'minInlineSize', 'minBlockSize', 'font']
    const read = () => [...document.body.querySelectorAll('*')].map(el => el.tagName + ' ' + keys.map(key => getComputedStyle(el)[key]).join(' '))
    const before = read()
    for (const rule of own) rule.parentRule ? rule.parentRule.deleteRule([...rule.parentRule.cssRules].indexOf(rule)) : style.sheet.deleteRule([...style.sheet.cssRules].indexOf(rule))
    return { selectors: own.map(rule => rule.selectorText), same: JSON.stringify(read()) === JSON.stringify(before) }
  }, css)
  await second.close()
  expect(found.selectors.length).toBeGreaterThan(0)
  expect(found.same).toBe(true)
  // Zero specificity, no generated content, no vendor pseudo-classes or pseudo-elements, and only the close button and its span.
  for (const selector of found.selectors) {
    expect(selector).toMatch(/^:where\(.*\)$/)
    expect(selector).not.toMatch(/::|:-/)
    expect(selector).not.toMatch(/(^|[\s,(>+~])(dialog|form|summary|details)\b/)
  }
})
