const { readFileSync } = require('node:fs')
const css = readFileSync(require.resolve('../alma.css'), 'utf8')
const { test, expect } = require('./fixture.cjs')

// CSS Color 4 OKLab → linear sRGB. Skip samples outside the display gamut.
function inGamut(l, c, h) {
  const a = c * Math.cos(h * Math.PI / 180)
  const b = c * Math.sin(h * Math.PI / 180)
  const x = (l + 0.39633778*a + 0.21580376*b) ** 3
  const y = (l - 0.10556135*a - 0.06385417*b) ** 3
  const z = (l - 0.08948418*a - 1.29148555*b) ** 3
  return [
    4.07674166*x - 3.30771159*y + 0.23096993*z,
    -1.268438*x + 2.6097574*y - 0.3413194*z,
    -0.00419609*x - 0.70341861*y + 1.7076147*z,
  ].every(v => v >= 0 && v <= 1)
}

const samples = ['black', 'white', '#ee1b0e', '#747474', '#757575', '#767676', '#777777', '#787878', 'oklch(0.6993 0.02 266)']
for (let i = 30; i <= 90; i += 5) {
  for (const c of [0.05, 0.15]) {
    for (let h = 0; h < 360; h += 30) {
      if (inGamut(i/100, c, h)) samples.push(`oklch(${i/100} ${c} ${h})`)
    }
  }
}

for (const path of ['tinted', 'black and white', 'fallback']) {
  test(`text contrast at rest, hover and active (${path})`, async ({ page }) => {
    // Replay the actual state declarations in bulk, then check real pointer
    // transitions separately. CSSOM edits only affect this test page.
    const failures = await page.evaluate(({ samples, path, css }) => {
      const style = document.createElement('style')
      style.textContent = css
      document.querySelector('link[rel=stylesheet]').replaceWith(style)
      const sheet = style.sheet
      const layer = [...sheet.cssRules].find(r => r.name === 'alma.components')
      const support = [...layer.cssRules].find(r => r.conditionText?.includes('contrast-color'))
      if (path === 'fallback') {
        layer.deleteRule([...layer.cssRules].indexOf(support))
      } else {
        if (!CSS.supports(support.conditionText)) throw Error('Native contrast unavailable')
        const tint = [...support.cssRules].find(r => r.conditionText?.includes('srgb-linear'))
        if (path === 'black and white') support.deleteRule([...support.cssRules].indexOf(tint))
        else if (!CSS.supports(tint.conditionText)) throw Error('Relative colour unavailable')
      }
      for (const rule of layer.cssRules) {
        if (rule.selectorText?.includes(':hover') || rule.selectorText?.includes(':active')) {
          rule.selectorText = rule.selectorText.replace(':hover', '.hover').replace(':active', '.active')
        }
      }
      const buttons = [...document.querySelectorAll('#buttons .button, #colours .button')]
      const target = document.querySelector('#colours .button').parentNode
      for (const sample of samples) {
        const button = document.createElement('button')
        button.className = 'button'
        button.style.setProperty('--alma-color', sample)
        target.append(button)
        buttons.push(button)
      }
      const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
      function luminance(css) {
        ctx.fillStyle = css
        ctx.fillRect(0, 0, 1, 1)
        const [r, g, b] = Array.from(ctx.getImageData(0, 0, 1, 1).data, v => {
          const s = v / 255
          return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
        })
        return 0.2126*r + 0.7152*g + 0.0722*b
      }
      const failures = []
      for (const scheme of ['light', 'dark']) {
        document.documentElement.style.colorScheme = scheme
        for (const state of ['rest', 'hover', 'active']) {
          for (const button of buttons) {
            button.classList.toggle('hover', state === 'hover')
            button.classList.toggle('active', state === 'active')
          }
          for (const button of buttons) {
            const style = getComputedStyle(button)
            const a = luminance(style.color)
            const b = luminance(style.backgroundColor)
            const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
            if (ratio < 4.5) failures.push({ scheme, state, sample: button.style.cssText || button.textContent, ratio })
          }
        }
      }
      return failures
    }, { samples, path, css })
    expect(failures).toEqual([])
  })
}

for (const path of ['tinted', 'black and white', 'fallback']) {
  test(`links, indicators and boundaries inside cards (${path})`, async ({ page }) => {
    // The same test-only copy of the stylesheet as above. Keyboard focus and hover become
    // classes so every sample can be read in bulk. A real keyboard walk follows separately.
    const found = await page.evaluate(({ samples, path, css }) => {
      const style = document.createElement('style')
      style.textContent = css
      document.querySelector('link[rel=stylesheet]').replaceWith(style)
      const layers = Object.fromEntries([...style.sheet.cssRules].filter(r => r.name).map(r => [r.name, r]))
      const layer = layers['alma.components']
      const support = [...layer.cssRules].find(r => r.conditionText?.includes('contrast-color'))
      if (path === 'fallback') layer.deleteRule([...layer.cssRules].indexOf(support))
      else if (path === 'black and white') support.deleteRule([...support.cssRules].findIndex(r => r.conditionText?.includes('srgb-linear')))
      for (const rule of [...layers['alma.base'].cssRules, ...layer.cssRules]) {
        if (/:focus-visible|:hover/.test(rule.selectorText || '')) rule.selectorText = rule.selectorText.replace(':focus-visible', '.focus-visible').replace(':hover', '.hover')
      }
      const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
      const rgba = css => { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = css; ctx.fillRect(0, 0, 1, 1); return [...ctx.getImageData(0, 0, 1, 1).data] }
      const luminance = c => { const [r, g, b] = c.slice(0, 3).map(v => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4 }); return 0.2126*r + 0.7152*g + 0.0722*b }
      const ratio = (a, b) => { const [x, y] = [luminance(a), luminance(b)]; return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) }
      // A translucent border, painted over the control's own fill.
      const over = (top, under) => top.slice(0, 3).map((v, i) => Math.round(v * top[3] / 255 + under[i] * (1 - top[3] / 255)))
      const [coloured, plain] = document.querySelectorAll('#cards .example:last-of-type .card')
      const read = card => {
        const s = getComputedStyle
        const [link, input, button] = [card.querySelector('a'), card.querySelector('.input'), card.querySelector('.button')]
        link.classList.add('focus-visible')
        const ground = rgba(s(card).backgroundColor)
        const fill = rgba(s(input).backgroundColor)
        const edge = () => ratio(over(rgba(s(input).borderTopColor), fill), fill)
        const rest = edge()
        input.classList.add('hover')
        const hover = edge()
        input.classList.remove('hover')
        return { text: ratio(rgba(s(card).color), ground), link: ratio(rgba(s(link).color), ground), ring: ratio(rgba(s(link).outlineColor), ground),
          linkColour: s(link).color, ringStyle: s(link).outlineStyle, fieldEdge: rest, fieldHover: hover, fieldText: ratio(rgba(s(input).color), fill),
          buttonText: ratio(rgba(s(button).color), rgba(s(button).backgroundColor)), buttonFill: s(button).backgroundColor, fieldFill: s(input).backgroundColor }
      }
      const out = { named: [], failures: [] }
      for (const scheme of ['light', 'dark']) {
        document.documentElement.style.colorScheme = scheme
        const page = getComputedStyle(document.querySelector('#html a')).color
        const outside = { button: getComputedStyle(document.querySelector('#buttons .is-primary')).backgroundColor, field: getComputedStyle(document.querySelector('#email')).backgroundColor }
        coloured.style.setProperty('--alma-color', '#e2dbff')
        out.named.push({ scheme, page, outside, coloured: read(coloured), plain: read(plain) })
        for (const sample of samples) {
          coloured.style.setProperty('--alma-color', sample)
          const c = read(coloured)
          if (c.text < 4.5 || c.link < 4.5 || c.ring < 3 || c.fieldText < 4.5 || c.buttonText < 4.5 || c.buttonFill !== outside.button || c.fieldFill !== outside.field) {
            out.failures.push({ scheme, sample, text: c.text, link: c.link, ring: c.ring })
          }
        }
      }
      return out
    }, { samples, path, css })
    expect(found.failures).toEqual([])
    for (const { scheme, page, outside, coloured, plain } of found.named) {
      for (const card of [coloured, plain]) {
        expect(card.link, scheme).toBeGreaterThanOrEqual(4.5)
        expect(card.ringStyle, scheme).toBe('solid')
        expect(card.ring, scheme).toBeGreaterThanOrEqual(3)
        // A card keeps its colour to itself. The controls inside match the same controls on the page.
        expect(card.buttonFill, scheme).toBe(outside.button)
        expect(card.fieldFill, scheme).toBe(outside.field)
        // A field's border comes from its own text colour and gets firmer on hover.
        expect(card.fieldEdge, scheme).toBeGreaterThanOrEqual(3)
        expect(card.fieldHover, scheme).toBeGreaterThan(card.fieldEdge)
      }
      // A coloured card lends its text colour. A default card keeps the page's link colour wherever
      // the browser can tell the two apart. Without contrast-color() every card is lightened, so every card lends it.
      expect(coloured.linkColour, scheme).not.toBe(page)
      if (path === 'fallback') expect(plain.linkColour, scheme).not.toBe(page)
      else expect(plain.linkColour, scheme).toBe(page)
    }
  })
}

test('a card’s link takes a visible indicator from the keyboard, and forced colours keep the card’s edge', async ({ page, browserName }) => {
  const next = browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab'
  const [coloured, plain] = [page.locator('#cards .example:last-of-type .card').first(), page.locator('#cards .example:last-of-type .card').last()]
  for (const scheme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme: scheme })
    const seen = {}
    for (const [name, card] of [['coloured', coloured], ['plain', plain]]) {
      // Start on the control before the link, so the link is reached from the keyboard.
      await card.evaluate(el => { el.tabIndex = -1; el.focus(); el.removeAttribute('tabindex') })
      await page.keyboard.press(next)
      const link = card.locator('a')
      await expect(link).toBeFocused()
      await expect(link).toHaveCSS('outline-style', 'solid')
      seen[name] = await link.evaluate(el => [getComputedStyle(el).outlineColor, getComputedStyle(el).color])
      expect(seen[name][0], scheme + name).toBe(seen[name][1])
    }
    expect(seen.coloured[0], scheme).not.toBe(seen.plain[0])
  }
  await expect(coloured).toHaveCSS('outline-style', 'none')
  await page.emulateMedia({ forcedColors: 'active' })
  for (const card of [coloured, plain]) {
    await expect(card).toHaveCSS('outline-style', 'solid')
    await expect(card).toHaveCSS('outline-width', '1px')
  }
})

test('the OKLCH primary matches the logo and tinted labels follow the button background', async ({ page }) => {
  const palette = page.locator('#buttons .buttons').first()
  const primary = palette.locator('.is-primary')
  expect(await primary.evaluate(el => getComputedStyle(el).getPropertyValue('--alma-primary').trim())).toMatch(/^oklch\(/)
  const colours = button => button.evaluate(element => {
    const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
    function rgb(css) {
      ctx.fillStyle = css
      ctx.fillRect(0, 0, 1, 1)
      return [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3)
    }
    const { color, backgroundColor } = getComputedStyle(element)
    return {
      bg: rgb(backgroundColor), fg: rgb(color),
      tint: rgb(`color-mix(in oklab, ${backgroundColor} 25%, black)`),
    }
  })
  for (const scheme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme: scheme })
    for (const state of ['rest', 'hover', 'active']) {
      if (state === 'rest') await page.mouse.move(0, 0)
      if (state === 'hover') await primary.hover()
      if (state === 'active') await page.mouse.down()
      const { bg, fg, tint } = await colours(primary)
      if (state === 'rest') expect(bg).toEqual([11, 160, 253])
      expect(fg).toEqual(tint)
      expect(fg[2]).toBeGreaterThan(fg[0])
    }
    await page.mouse.up()
  }
  await primary.evaluate(el => el.style.setProperty('--alma-color', '#f9c87a'))
  const { fg, tint } = await colours(primary)
  expect(fg).toEqual(tint)
  expect(fg[0]).toBeGreaterThan(fg[2])
  await primary.evaluate(el => el.style.setProperty('--alma-color', '#263469'))
  expect((await colours(primary)).fg).toEqual([255, 255, 255])
})

test('section colours reach modifiers, component colours stay local and pressed states change', async ({ page }) => {
  const buttons = page.locator('#buttons .example:first-of-type .button')
  const outside = page.locator('#colours .button').first()
  const paint = el => el.evaluate(e => getComputedStyle(e).backgroundColor)
  const initial = await paint(outside)
  await buttons.first().evaluate(b => b.parentElement.style.setProperty('--alma-color', '#f9c87a'))
  const rest = await paint(buttons.first())
  expect(await paint(buttons.last())).toBe(rest)
  await buttons.first().evaluate(b => b.style.setProperty('--alma-color', '#7fbdf1'))
  const local = await paint(buttons.first())
  expect(local).not.toBe(rest)
  await buttons.first().hover()
  const hover = await paint(buttons.first())
  expect(hover).not.toBe(local)
  await page.mouse.down()
  expect(await paint(buttons.first())).not.toBe(hover)
  await page.mouse.up()
  expect(await paint(buttons.last())).toBe(rest)
  expect(await paint(outside)).toBe(initial)
})

test('author text colour is preserved on hover and press in both schemes', async ({ page }) => {
  const button = page.locator('#colours .button').last()
  for (const scheme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme: scheme })
    await page.mouse.move(0, 0)
    await expect(button).toHaveCSS('color', 'rgb(41, 24, 75)')
    await button.hover()
    await expect(button).toHaveCSS('color', 'rgb(41, 24, 75)')
    await page.mouse.down()
    await expect(button).toHaveCSS('color', 'rgb(41, 24, 75)')
    await page.mouse.up()
  }
})
