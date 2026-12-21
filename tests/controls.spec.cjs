const { test, expect } = require('./fixture.cjs')

const next = browserName => browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab'

// Where a control sits and where each line of its label was painted.
const read = control => control.evaluate(el => {
  const box = el.getBoundingClientRect()
  const range = document.createRange()
  range.selectNodeContents(el)
  const lines = [...range.getClientRects()].filter(r => r.width)
  const parent = el.parentElement.getBoundingClientRect()
  return {
    width: box.width,
    height: box.height,
    top: box.top,
    bottom: box.bottom,
    lines: new Set(lines.map(r => Math.round(r.top))).size,
    outside: lines.filter(r => r.left < box.left - 0.5 || r.right > box.right + 0.5 || r.top < box.top - 0.5 || r.bottom > box.bottom + 0.5).length,
    offCentre: Math.max(0, ...lines.map(r => Math.abs((r.left + r.right) / 2 - (box.left + box.right) / 2))),
    pastParent: Math.max(0, box.right - parent.right, parent.left - box.left),
  }
})

test('a label wraps inside its button, which grows from a 2.5em minimum', async ({ page }) => {
  const group = page.locator('#buttons .example:last-of-type .buttons')
  const controls = group.locator('.button')
  await expect(controls).toHaveCount(2)
  for (const root of ['100%', '200%']) {
    await page.evaluate(size => document.documentElement.style.fontSize = size, root)
    const minimum = root === '100%' ? 40 : 80
    for (const control of await controls.all()) {
      const found = await read(control)
      expect(found.lines, root).toBeGreaterThan(1)
      expect(found.outside, root).toBe(0)
      expect(found.pastParent, root).toBe(0)
      expect(found.height, root).toBeGreaterThan(minimum)
      // A button and a link centre each line the same way.
      expect(found.offCentre, root).toBeLessThanOrEqual(1)
    }
    expect(await group.evaluate(el => el.scrollWidth - el.clientWidth), root).toBe(0)
  }
  await page.evaluate(() => document.documentElement.style.fontSize = '')

  // A word with nowhere to break still stays inside.
  await controls.first().evaluate(el => el.textContent = 'Guardaralteraçõesecontinuaragoramesmo')
  const unbroken = await read(controls.first())
  expect(unbroken.outside).toBe(0)
  expect(unbroken.pastParent).toBe(0)

  // A submit input wraps its value like any other label.
  await group.evaluate(el => el.insertAdjacentHTML('beforeend', '<input class="button" type="submit" value="Save changes and continue">'))
  const submit = await group.locator('input').boundingBox()
  expect(submit.height).toBeGreaterThan(40)
  expect(submit.width).toBeLessThanOrEqual((await group.boundingBox()).width)
  await group.locator('input').evaluate(el => el.remove())

  // With room the label takes one line, and a tighter line height cannot shrink the control.
  await controls.first().evaluate(el => el.textContent = 'Save changes and continue')
  await group.evaluate(el => el.style.maxInlineSize = 'none')
  for (const control of await controls.all()) {
    expect(await read(control)).toMatchObject({ lines: 1, height: 40, outside: 0 })
    await control.evaluate(el => el.style.lineHeight = '1.2')
    expect((await read(control)).height).toBe(40)
  }
  const field = page.locator('#email')
  await field.evaluate(el => el.style.lineHeight = '1.2')
  expect((await field.boundingBox()).height).toBe(40)
})

test('a cluster moves a long action below its field before the label wraps, and the keyboard still works', async ({ page, browserName }) => {
  const form = page.locator('#inputs .example:last-of-type .cluster')
  const field = form.locator('.input')
  const action = form.locator('.button')
  const frame = await form.boundingBox()
  const input = await field.boundingBox()
  const button = await read(action)
  // The field keeps a single line and its whole row. The action wraps on the next.
  expect(input.width).toBeCloseTo(frame.width, 0)
  expect(input.height).toBe(40)
  expect(button.top).toBeGreaterThanOrEqual(input.y + input.height)
  expect(button.lines).toBeGreaterThan(1)
  expect(button.outside).toBe(0)
  expect(button.pastParent).toBe(0)
  expect(await form.evaluate(el => el.scrollWidth - el.clientWidth)).toBe(0)

  // With room for a 14rem field, the gap and a short action, they still share a line.
  await form.evaluate(el => el.style.maxInlineSize = '22rem')
  await action.evaluate(el => el.textContent = 'Save')
  const beside = await read(action)
  expect(beside.lines).toBe(1)
  expect(beside.top).toBeCloseTo((await field.boundingBox()).y, 0)
  await action.evaluate(el => el.textContent = 'Save changes and continue')
  await form.evaluate(el => el.style.maxInlineSize = '13rem')

  await action.evaluate(el => el.addEventListener('click', () => el.dataset.pressed = 'yes'))
  for (const scheme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme: scheme })
    await field.focus()
    await page.keyboard.type('Leave at the gate')
    await expect(field).toHaveValue(scheme === 'light' ? 'Leave at the gate' : 'Leave at the gateLeave at the gate')
    await page.keyboard.press(next(browserName))
    await expect(action).toBeFocused()
    await expect(action).toHaveCSS('outline-style', 'solid')
    // The indicator against the surface actually behind it, with room on every side.
    const seen = await action.evaluate(el => {
      const ctx = document.createElement('canvas').getContext('2d')
      const rgba = css => { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = css; ctx.fillRect(0, 0, 1, 1); return [...ctx.getImageData(0, 0, 1, 1).data] }
      const luminance = c => { const [r, g, b] = c.slice(0, 3).map(v => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4 }); return 0.2126 * r + 0.7152 * g + 0.0722 * b }
      const ratio = (a, b) => { const [x, y] = [luminance(a), luminance(b)]; return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) }
      let surface = el.parentElement
      while (rgba(getComputedStyle(surface).backgroundColor)[3] < 255) surface = surface.parentElement
      const style = getComputedStyle(el)
      const reach = parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset)
      const box = el.getBoundingClientRect()
      const room = surface.getBoundingClientRect()
      return {
        contrast: ratio(rgba(style.outlineColor), rgba(getComputedStyle(surface).backgroundColor)),
        clipped: box.left - reach < room.left || box.right + reach > room.right || box.top - reach < room.top || box.bottom + reach > room.bottom,
      }
    })
    expect(seen.contrast, scheme).toBeGreaterThanOrEqual(3)
    expect(seen.clipped, scheme).toBe(false)
    await page.keyboard.press('Space')
    await expect(action).toHaveAttribute('data-pressed', 'yes')
    await action.evaluate(el => delete el.dataset.pressed)
  }
})

test('controls and cards follow the writing mode', async ({ page }) => {
  const form = page.locator('#inputs .example:last-of-type .cluster')
  await form.evaluate(el => {
    el.style.writingMode = 'vertical-rl'
    el.style.inlineSize = '13rem'
    el.insertAdjacentHTML('beforeend', '<article class="card card-content" style="inline-size: 30rem">Lisbon</article><button class="button is-large" type="button">Save</button>')
  })
  const size = async locator => { const box = await locator.boundingBox(); return [Math.round(box.width), Math.round(box.height)] }
  // In vertical writing the inline size is the height. The field runs the length of its line and stays 2.5em thick.
  expect(await size(form.locator('.input'))).toEqual([40, 208])
  // The wrapped action is two lines thick and no longer than its line.
  const [thick, long] = await size(form.locator('.button').first())
  expect(thick).toBe(64)
  expect(long).toBeLessThanOrEqual(208)
  expect((await size(form.locator('.button.is-large')))[0]).toBe(60)
  // A card wider than its container is held to the container's inline size.
  expect((await size(form.locator('.card')))[1]).toBe(208)
  expect(await form.evaluate(el => el.scrollHeight - el.clientHeight)).toBe(0)
})

test('print keeps a card and a control on one sheet', async ({ page }) => {
  const parts = [page.locator('#cards .card').first(), page.locator('#buttons .button').first(), page.locator('#email')]
  // Firefox already keeps a native button whole on screen, so only the card is read there.
  await expect(parts[0]).toHaveCSS('break-inside', 'auto')
  await page.emulateMedia({ media: 'print' })
  for (const part of parts) await expect(part).toHaveCSS('break-inside', 'avoid')
})

test('a button keeps its natural width beside text in a row that does not wrap', async ({ page }) => {
  const host = page.locator('#buttons .preview').last()
  await host.evaluate(el => el.insertAdjacentHTML('beforeend',
    '<p><button class="button" id="alone">Save draft</button></p>' +
    '<div id="row" style="display: flex; gap: 1rem; inline-size: 260px"><p>Take the ferry across the Tagus to Cacilhas and walk</p><button class="button">Save draft</button></div>' +
    '<div id="tight" style="display: flex; inline-size: 200px"><button class="button">Save changes and continue to delivery</button></div>'))
  const natural = (await page.locator('#alone').boundingBox()).width
  const beside = await read(page.locator('#row .button'))
  // The paragraph gives way. The label stays on one line and nothing leaves the row.
  expect(beside.lines).toBe(1)
  expect(beside.width).toBeCloseTo(natural, 0)
  expect(await page.locator('#row').evaluate(el => el.scrollWidth - el.clientWidth)).toBe(0)
  // A button wider than the whole row still wraps inside it.
  const tight = await read(page.locator('#tight .button'))
  expect(tight.lines).toBeGreaterThan(1)
  expect(tight.outside).toBe(0)
  expect(tight.pastParent).toBe(0)
})
