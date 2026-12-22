const { test, expect } = require('./fixture.cjs')

const next = browserName => browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab'
const mark = '<span class="button-mark" aria-hidden="true"></span>'

// Where a control's mark sits inside it, and how it is drawn.
const readMark = control => control.evaluate(el => {
  const span = el.querySelector(':scope > .button-mark')
  const box = el.getBoundingClientRect()
  const style = getComputedStyle(span)
  const rect = span.getBoundingClientRect()
  // The label's lines and any icon, leaving out the mark itself.
  const text = [...el.childNodes].filter(node => node !== span).flatMap(node => {
    const range = document.createRange()
    range.selectNode(node)
    return [...range.getClientRects()]
  }).filter(r => r.width && r.height)
  return {
    shown: style.display !== 'none' && rect.width > 0 && rect.height > 0,
    position: style.position,
    events: style.pointerEvents,
    style: style.borderBlockEndStyle,
    width: parseFloat(style.borderBlockEndWidth),
    colour: style.borderBlockEndColor,
    text: getComputedStyle(el).color,
    rect: { left: rect.left - box.left, top: rect.top - box.top, right: box.right - rect.right, bottom: box.bottom - rect.bottom, width: rect.width, height: rect.height },
    box: { width: box.width, height: box.height },
    textBottom: Math.max(...text.map(r => r.bottom)) - box.top,
    textLeft: Math.min(...text.map(r => r.left)) - box.left,
  }
})

// Controls added to the guide for one test, each with the mark the author opts in with.
async function fixtures(page, html) {
  await page.evaluate(html => {
    document.querySelector('#state-fixtures')?.remove()
    const div = document.createElement('div')
    div.id = 'state-fixtures'
    div.className = 'buttons'
    div.innerHTML = html
    document.querySelector('#buttons').append(div)
  }, html)
  return page.locator('#state-fixtures')
}

test('the guide shows a pressed filter and a current link with a short line inside', async ({ page }) => {
  const pressed = page.locator('#buttons').getByRole('button', { name: 'Open', exact: true, pressed: true })
  const released = page.locator('#buttons').getByRole('button', { name: 'Assigned to me', pressed: false })
  const current = page.locator('#buttons nav a[aria-current]')
  await expect(pressed).toHaveCount(1)
  await expect(released).toHaveCount(1)
  await expect(current).toHaveAccessibleName('Buttons')
  await expect(page.getByRole('group', { name: 'Filters' })).toHaveCount(1)
  await expect(page.getByRole('navigation', { name: 'Components' })).toHaveCount(1)
  // The example follows the chapter's opening palette, which keeps its five roles.
  await expect(page.locator('#buttons .example:first-of-type .button')).toHaveText(['Primary', 'Info', 'Success', 'Warning', 'Danger'])
  for (const control of [pressed, current]) {
    const found = await readMark(control)
    expect(found.shown).toBe(true)
    expect(found.position).toBe('absolute')
    expect(found.events).toBe('none')
    expect(found.style).toBe('solid')
    expect(found.width).toBe(2)
    expect(found.colour).toBe(found.text)
    // A short line below the label, inside the border on every side.
    expect(found.rect.height).toBeLessThanOrEqual(2.5)
    for (const side of ['left', 'right', 'top', 'bottom']) expect(found.rect[side], side).toBeGreaterThanOrEqual(1)
    expect(found.rect.top).toBeGreaterThanOrEqual(found.textBottom - 0.5)
    expect(found.rect.width).toBeLessThan(found.box.width)
  }
  for (const control of [released, page.locator('#buttons nav a:not([aria-current])').first()]) {
    expect((await readMark(control)).shown).toBe(false)
  }
})

test('only a marked pressed button or current link draws the line', async ({ page }) => {
  const cases = [
    ['<button class="button" aria-pressed="true">a' + mark + '</button>', true],
    ['<button class="button" aria-pressed="TRUE">b' + mark + '</button>', true],
    ['<button class="button" type="submit" aria-pressed="true">c' + mark + '</button>', true],
    ['<a class="button" href="#buttons" aria-current="page">d' + mark + '</a>', true],
    ['<a class="button" href="#buttons" aria-current="PAGE">e' + mark + '</a>', true],
    ['<a class="button" href="#buttons" aria-current="location">f' + mark + '</a>', true],
    ['<a class="button" href="#buttons" aria-current="true">g' + mark + '</a>', true],
    // An unrecognised value counts as true.
    ['<a class="button" href="#buttons" aria-current="spoon">h' + mark + '</a>', true],
    ['<button class="button is-primary is-large" aria-pressed="true">i' + mark + '</button>', true],
    ['<button class="button" aria-pressed="false">j' + mark + '</button>', false],
    ['<button class="button" aria-pressed="mixed">k' + mark + '</button>', false],
    ['<button class="button" aria-pressed="">l' + mark + '</button>', false],
    ['<button class="button">m' + mark + '</button>', false],
    ['<button class="button" aria-current="page">n' + mark + '</button>', false],
    ['<a class="button" href="#buttons">o' + mark + '</a>', false],
    ['<a class="button" href="#buttons" aria-current="">p' + mark + '</a>', false],
    ['<a class="button" href="#buttons" aria-current="false">q' + mark + '</a>', false],
    ['<a class="button" href="#buttons" aria-current="FALSE">r' + mark + '</a>', false],
    ['<a class="button" href="#buttons" aria-pressed="true">s' + mark + '</a>', false],
    ['<a href="#buttons" aria-current="page">t' + mark + '</a>', false],
    ['<button aria-pressed="true">u' + mark + '</button>', false],
    ['<span class="button" aria-pressed="true">v' + mark + '</span>', false],
    ['<span class="button" aria-current="page">w' + mark + '</span>', false],
    // Only a direct child is the mark.
    ['<button class="button" aria-pressed="true">x<span>' + mark + '</span></button>', false],
  ]
  const group = await fixtures(page, cases.map(([html]) => html).join(''))
  const found = await group.evaluate(el => [...el.children].map(control => {
    const span = control.querySelector('.button-mark')
    const style = getComputedStyle(span)
    return style.display !== 'none' && parseFloat(style.borderBlockEndWidth) > 0 && span.getBoundingClientRect().height > 0
  }))
  expect(found).toEqual(cases.map(([, shown]) => shown))
  // Every mark stays out of the accessible name.
  await expect(group.locator('button').first()).toHaveAccessibleName('a')
  await expect(group.locator('a').first()).toHaveAccessibleName('d')
})

test('unmarked controls and a submit input are unchanged', async ({ page }) => {
  const group = await fixtures(page, [
    '<button class="button" aria-pressed="true">Bold</button>',
    '<a class="button" href="#buttons" aria-current="page">Page</a>',
    '<input class="button" type="submit" aria-pressed="true" value="Send">',
    '<button class="button">Plain</button>',
  ].join(''))
  const found = await group.evaluate(el => [...el.children].map(node => {
    const style = getComputedStyle(node)
    return [style.position, style.backgroundImage, style.borderBlockEndWidth, getComputedStyle(node, '::after').content]
  }))
  for (const [position, image, border, after] of found) {
    expect(position).toBe('static')
    expect(image).toBe('none')
    expect(border).toBe('1px')
    expect(['none', 'normal']).toContain(after)
  }
  // The guide's existing buttons keep their usual positioning.
  expect(await page.locator('#buttons .example:first-of-type .button').evaluateAll(nodes => nodes.map(n => getComputedStyle(n).position)))
    .toEqual(Array(5).fill('static'))
})

test('a marked control keeps its size and containing block through toggles and overrides', async ({ page }) => {
  await page.addStyleTag({ content: '.dot { position: absolute; inset-inline-end: 0; inset-block-start: 0; inline-size: 6px; block-size: 6px; background: red } .roomy { padding: 10px 24px; --alma-color: black; background: purple }' })
  const group = await fixtures(page, [
    '<button class="button" aria-pressed="false">Bold<span class="dot"></span>' + mark + '</button>',
    '<button class="button" aria-pressed="false">Bold<span class="dot"></span></button>',
    '<button class="button roomy" aria-pressed="false">Bold' + mark + '</button>',
    '<button class="button roomy" aria-pressed="false">Bold</button>',
    '<a class="button is-small" href="#buttons">Page' + mark + '</a>',
    '<a class="button is-small" href="#buttons">Page</a>',
  ].join(''))
  const read = () => group.evaluate(el => [...el.children].map(node => {
    const box = node.getBoundingClientRect()
    const dot = node.querySelector('.dot')?.getBoundingClientRect()
    return { width: box.width, height: box.height, dot: dot && [dot.left - box.left, dot.top - box.top] }
  }))
  const before = await read()
  // Each marked control measures the same as its unmarked twin.
  for (const i of [0, 2, 4]) {
    expect(before[i].width, String(i)).toBeCloseTo(before[i + 1].width, 1)
    expect(before[i].height, String(i)).toBeCloseTo(before[i + 1].height, 1)
  }
  await group.evaluate(el => {
    for (const node of el.querySelectorAll('button')) node.setAttribute('aria-pressed', 'true')
    for (const node of el.querySelectorAll('a')) node.setAttribute('aria-current', 'page')
  })
  const after = await read()
  for (const i of [0, 2, 4]) {
    expect(after[i].width, String(i)).toBeCloseTo(before[i].width, 1)
    expect(after[i].height, String(i)).toBeCloseTo(before[i].height, 1)
    expect((await readMark(group.locator(':scope > *').nth(i))).shown, String(i)).toBe(true)
  }
  // An author's positioned child stays where it was in both states, against the marked control.
  expect(after[0].dot).toEqual(before[0].dot)
  // The control's padding box, inside its 1px border.
  expect(after[0].dot[1]).toBeCloseTo(1, 1)
  const roomy = await readMark(group.locator(':scope > *').nth(2))
  expect(roomy.colour).toBe(roomy.text)
  for (const side of ['left', 'right', 'top', 'bottom']) expect(roomy.rect[side], side).toBeGreaterThanOrEqual(1)
  expect((await readMark(group.locator(':scope > *').nth(4))).width).toBe(2)

  // One author class changes the line without matching Alma's selectors.
  await page.addStyleTag({ content: '.thick { border-block-end-width: 5px }' })
  await group.locator('.button-mark').first().evaluate(el => el.classList.add('thick'))
  expect((await readMark(group.locator(':scope > *').first())).width).toBe(5)
})

test('the line follows the text colour at rest, on hover and while active, at 3:1 or more', async ({ page }) => {
  const samples = ['', 'is-primary', 'is-info', 'is-success', 'is-warning', 'is-danger']
  const custom = ['black', 'white', 'oklch(0.9 0.18 100)', '#e2dbff', '#3b1d8f']
  const group = await fixtures(page, [
    ...samples.map(name => `<button class="button ${name}" aria-pressed="true">Bold${mark}</button>`),
    ...custom.map(colour => `<button class="button" style="--alma-color: ${colour}" aria-pressed="true">Bold${mark}</button>`),
  ].join(''))
  const failures = []
  for (const scheme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme: scheme })
    for (const control of await group.locator('.button').all()) {
      for (const state of ['rest', 'hover', 'active']) {
        await page.mouse.move(0, 0)
        await page.mouse.up()
        if (state !== 'rest') await control.hover()
        if (state === 'active') await page.mouse.down()
        const found = await control.evaluate(el => {
          const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
          const luminance = css => {
            ctx.clearRect(0, 0, 1, 1)
            ctx.fillStyle = css
            ctx.fillRect(0, 0, 1, 1)
            const [r, g, b] = Array.from(ctx.getImageData(0, 0, 1, 1).data, v => {
              const s = v / 255
              return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
            })
            return 0.2126 * r + 0.7152 * g + 0.0722 * b
          }
          const line = getComputedStyle(el.querySelector('.button-mark')).borderBlockEndColor
          const [a, b] = [luminance(line), luminance(getComputedStyle(el).backgroundColor)]
          const drawn = getComputedStyle(el.querySelector('.button-mark'))
          return { shown: drawn.position === 'absolute' && parseFloat(drawn.borderBlockEndWidth) >= 2, same: line === getComputedStyle(el).color, ratio: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) }
        })
        if (!found.shown || !found.same || found.ratio < 3) failures.push({ scheme, state, control: await control.evaluate(el => el.outerHTML), ...found })
      }
    }
  }
  await page.mouse.up()
  expect(failures).toEqual([])
})

test('focus stays outside while the line stays inside, and the keyboard toggles the author’s state', async ({ page, browserName }) => {
  const group = await fixtures(page, '<button class="button" id="state-before">Before</button><button class="button" type="button" aria-pressed="false">Bold' + mark + '</button>')
  const control = group.locator('button[aria-pressed]')
  // The author's script flips the attribute. The label does not change.
  await control.evaluate(el => el.addEventListener('click', () => el.setAttribute('aria-pressed', String(el.getAttribute('aria-pressed') !== 'true'))))
  await page.locator('#state-before').focus()
  await page.keyboard.press(next(browserName))
  await expect(control).toBeFocused()
  expect(await control.evaluate(el => el.matches(':focus-visible'))).toBe(true)
  const size = await control.boundingBox()
  for (const [key, pressed] of [['Space', 'true'], ['Enter', 'false'], ['Space', 'true']]) {
    await page.keyboard.press(key)
    await expect(control).toHaveAttribute('aria-pressed', pressed)
    await expect(control).toHaveAccessibleName('Bold')
    const found = await readMark(control)
    expect(found.shown, key).toBe(pressed === 'true')
    const box = await control.boundingBox()
    expect(box.width).toBeCloseTo(size.width, 1)
    expect(box.height).toBeCloseTo(size.height, 1)
  }
  const outline = await control.evaluate(el => {
    const style = getComputedStyle(el)
    return { style: style.outlineStyle, offset: parseFloat(style.outlineOffset), width: parseFloat(style.outlineWidth) }
  })
  expect(outline.style).toBe('solid')
  expect(outline.offset).toBeGreaterThanOrEqual(1)
  const found = await readMark(control)
  for (const side of ['left', 'right', 'top', 'bottom']) expect(found.rect[side], side).toBeGreaterThanOrEqual(1)
  // A pointer on the line still reaches the button.
  const hit = await control.evaluate(el => {
    const r = el.querySelector('.button-mark').getBoundingClientRect()
    return document.elementFromPoint((r.left + r.right) / 2, r.bottom - 1) === el
  })
  expect(hit).toBe(true)
})

test('the line wraps with the label, follows an icon, translated text and the writing direction', async ({ page }) => {
  const icon = '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><rect width="16" height="16" fill="currentColor"/></svg>'
  const group = await fixtures(page, [
    '<button class="button" style="max-inline-size: 6rem" aria-pressed="true">Save changes and continue' + mark + '</button>',
    '<button class="button" aria-label="Bold" aria-pressed="true">' + icon + mark + '</button>',
    '<button class="button" lang="de" aria-pressed="true">Fettschriftformatierung' + mark + '</button>',
    '<span dir="rtl"><a class="button" href="#buttons" aria-current="page">الصفحة' + mark + '</a></span>',
    '<span style="writing-mode: vertical-rl"><button class="button" aria-pressed="true">Bold' + mark + '</button></span>',
  ].join(''))
  const controls = group.locator('.button')
  const [wrapped, iconOnly, translated, rtl, vertical] = await Promise.all([0, 1, 2, 3, 4].map(i => readMark(controls.nth(i))))
  expect(wrapped.textBottom).toBeGreaterThan(48)
  expect(wrapped.rect.top).toBeGreaterThanOrEqual(wrapped.textBottom - 0.5)
  await expect(controls.nth(1)).toHaveAccessibleName('Bold')
  const svg = await controls.nth(1).evaluate(el => el.querySelector('svg').getBoundingClientRect().bottom - el.getBoundingClientRect().top)
  expect(iconOnly.rect.top).toBeGreaterThanOrEqual(svg - 0.5)
  expect(iconOnly.rect.width).toBeGreaterThan(4)
  await expect(controls.nth(2)).toHaveAccessibleName('Fettschriftformatierung')
  for (const found of [wrapped, iconOnly, translated, rtl, vertical]) {
    expect(found.shown).toBe(true)
    for (const side of ['left', 'right', 'top', 'bottom']) expect(found.rect[side], side).toBeGreaterThanOrEqual(1)
  }
  // Insets are logical, so the line sits centrally in right-to-left text.
  expect(Math.abs(rtl.rect.left - rtl.rect.right)).toBeLessThanOrEqual(1)
  // In vertical-rl the block end is on the left, and the line runs along the text.
  expect(vertical.rect.height).toBeGreaterThan(vertical.rect.width)
  expect(vertical.rect.left).toBeLessThan(vertical.rect.right)
  expect(vertical.rect.width).toBeLessThanOrEqual(2.5)
})

test('the line survives forced colours inside the focus outline', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'WebKit does not paint forced colours under emulation')
  const group = await fixtures(page, [
    '<button class="button" aria-pressed="true">Bold' + mark + '</button>',
    '<button class="button is-primary" aria-pressed="true">Bold' + mark + '</button>',
    '<a class="button" href="#buttons" aria-current="page">Page' + mark + '</a>',
  ].join(''))
  for (const scheme of ['light', 'dark']) {
    await page.emulateMedia({ forcedColors: 'active', colorScheme: scheme })
    for (const control of await group.locator('.button').all()) {
      const found = await readMark(control)
      expect(found.shown).toBe(true)
      expect(found.style).toBe('solid')
      // Compare the line with the fill it sits on, pixel by pixel.
      const picture = async () => control.screenshot({ animations: 'disabled' })
      const withLine = await picture()
      await control.evaluate(el => el.querySelector('.button-mark').style.visibility = 'hidden')
      const without = await picture()
      await control.evaluate(el => el.querySelector('.button-mark').style.visibility = '')
      const ratio = await page.evaluate(async ([a, b]) => {
        const load = src => new Promise(resolve => { const img = new Image(); img.onload = () => resolve(img); img.src = 'data:image/png;base64,' + src })
        const [one, two] = await Promise.all([load(a), load(b)])
        const canvas = document.createElement('canvas')
        canvas.width = one.width
        canvas.height = one.height
        const ctx = canvas.getContext('2d', { willReadFrequently: true })
        ctx.drawImage(one, 0, 0)
        const p = ctx.getImageData(0, 0, one.width, one.height).data
        ctx.drawImage(two, 0, 0)
        const q = ctx.getImageData(0, 0, one.width, one.height).data
        const lum = (d, i) => {
          const [r, g, b] = [d[i], d[i + 1], d[i + 2]].map(v => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4 })
          return 0.2126 * r + 0.7152 * g + 0.0722 * b
        }
        let best = 0
        let changed = 0
        for (let i = 0; i < p.length; i += 4) {
          if (p[i] === q[i] && p[i + 1] === q[i + 1] && p[i + 2] === q[i + 2]) continue
          changed++
          const [x, y] = [lum(p, i), lum(q, i)]
          best = Math.max(best, (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05))
        }
        return { changed, best }
      }, [withLine.toString('base64'), without.toString('base64')])
      expect(ratio.changed, scheme).toBeGreaterThan(20)
      expect(ratio.best, scheme).toBeGreaterThanOrEqual(3)
    }
  }
  // The outline still sits outside the border with the line inside.
  await page.evaluate(() => document.querySelector('#state-fixtures').insertAdjacentHTML('afterbegin', '<button class="button" id="state-before">Before</button>'))
  await page.locator('#state-before').focus()
  await page.keyboard.press(next(browserName))
  await expect(group.locator('button[aria-pressed]').first()).toBeFocused()
  const offset = await group.locator(':focus').evaluate(el => parseFloat(getComputedStyle(el).outlineOffset))
  expect(offset).toBeGreaterThanOrEqual(1)
})
