const { test, expect } = require('./fixture.cjs')

const sample = '#composition .preview'

test('a stack’s gap spaces its own items and leaves the layouts and cards inside alone', async ({ page }) => {
  for (const [width, gap] of [[1440, 0.5], [1440, 0], [375, 2], [320, 1]]) {
    await page.setViewportSize({ width, height: 900 })
    await page.locator('#gap').fill(String(gap))
    const result = await page.locator(sample).evaluate(preview => {
      const box = selector => preview.querySelector(selector).getBoundingClientRect()
      const a = box('article')
      const b = box('article:last-child')
      const field = box('.input')
      const button = box('.button')
      return {
        // Between the stack's own items: heading, row of cards and form.
        own: [a.top - box('h3').bottom, field.top - b.bottom],
        // Between the cards of the row, and between the field and its action.
        nested: [
          a.top === b.top ? b.left - a.right : b.top - a.bottom,
          field.top === button.top ? button.left - field.right : button.top - field.bottom,
        ],
        equalBottoms: a.bottom === b.bottom,
        inside: box('p').top - box('h4').bottom,
        padding: box('h4').left - a.left,
        overflow: preview.scrollWidth - preview.clientWidth,
      }
    })
    for (const distance of result.own) expect(distance).toBeCloseTo(gap * 16, 0)
    for (const distance of result.nested) expect(distance).toBeCloseTo(24, 0)
    expect(result.equalBottoms).toBe(width === 1440)
    expect(result.inside).toBeCloseTo(12, 0)
    expect(result.padding).toBeCloseTo(24, 0)
    expect(result.overflow).toBe(0)
  }
})

test('containers centre within available space and scale with the root font', async ({ page }) => {
  const cases = await page.locator(sample).evaluate(preview => {
    const container = preview.querySelector('.container')
    preview.style.padding = '0'
    return [[1200, 16], [1200, 18], [360, 16]].map(([available, root]) => {
      document.documentElement.style.fontSize = root + 'px'
      preview.style.width = available + 'px'
      const frame = preview.getBoundingClientRect()
      const box = container.getBoundingClientRect()
      return [box.width, box.left - frame.left, frame.right - box.right]
    })
  })
  expect(cases).toEqual([[960, 120, 120], [1080, 60, 60], [360, 0, 0]])
})

test('a gap set on an ancestor stays there, and a gap set on a layout applies to it', async ({ page }) => {
  const stack = page.locator(sample + ' .stack')
  const cols = stack.locator('.columns')
  const cluster = stack.locator('.cluster')
  const buttons = page.locator('#buttons .buttons').first()
  const set = (layout, value) => layout.evaluate((el, value) => value === null ? el.style.removeProperty('--alma-gap') : el.style.setProperty('--alma-gap', value), value)
  await expect(buttons).toHaveCSS('gap', '12px')
  await set(stack, null)
  for (const layout of [stack, cols, cluster]) await expect(layout).toHaveCSS('gap', '24px')

  // On the stack it reaches the stack alone.
  await page.locator('#gap').fill('2')
  await expect(stack).toHaveCSS('gap', '32px')
  for (const layout of [cols, cluster]) await expect(layout).toHaveCSS('gap', '24px')

  // On the root, a section or a plain wrapper it reaches no layout at all.
  await page.evaluate(() => document.documentElement.style.setProperty('--alma-gap', '3rem'))
  await buttons.evaluate(el => el.parentElement.style.setProperty('--alma-gap', '0'))
  await set(stack, null)
  for (const layout of [stack, cols, cluster]) await expect(layout).toHaveCSS('gap', '24px')
  await expect(buttons).toHaveCSS('gap', '12px')

  // On the layout itself: a length, zero, an author's class and a return to the default.
  await set(cols, '0.5rem')
  await set(buttons, '0')
  await page.addStyleTag({ content: '.roomy { --alma-gap: 2.5rem }' })
  await cluster.evaluate(el => el.classList.add('roomy'))
  await expect(cols).toHaveCSS('gap', '8px')
  await expect(buttons).toHaveCSS('gap', '0px')
  await expect(cluster).toHaveCSS('gap', '40px')
  await expect(stack).toHaveCSS('gap', '24px')
  await set(cols, 'initial')
  await expect(cols).toHaveCSS('gap', '24px')

  // A nested layout can ask for its parent's gap. With none set there it keeps its own default.
  await set(cols, 'inherit')
  await expect(cols).toHaveCSS('gap', '24px')
  await set(stack, '2rem')
  await expect(cols).toHaveCSS('gap', '32px')

  // The shared spacing scale still travels, to default gaps and to card padding.
  await set(cols, null)
  await stack.evaluate(el => el.parentElement.style.setProperty('--alma-space', '2.5rem'))
  await expect(cols).toHaveCSS('gap', '40px')
  await expect(stack).toHaveCSS('gap', '32px')
  await expect(stack.locator('.card').first()).toHaveCSS('padding', '40px')
})

test('only direct children lose their block margins and an author can restore one', async ({ page }) => {
  const stack = page.locator(sample + ' .stack')
  await stack.evaluate(el => {
    el.innerHTML = '<p>Intro</p><pre>Example</pre><div><p>First</p><p>Last</p></div>'
  })
  await expect(stack.locator('> p')).toHaveCSS('margin-block-end', '0px')
  await expect(stack.locator('> pre')).toHaveCSS('margin-block-end', '0px')
  await expect(stack.locator('div p').first()).toHaveCSS('margin-block-end', '24px')
  await page.addStyleTag({ content: 'pre { margin-block-end: 1rem }' })
  await expect(stack.locator('> pre')).toHaveCSS('margin-block-end', '16px')
})

test('a cluster wraps the action in source order and preserves native form controls', async ({ page }) => {
  const form = page.locator(sample + ' form')
  const field = form.getByRole('textbox')
  const reset = form.getByRole('button')
  await form.evaluate(el => el.style.width = '380px')
  const input = await field.boundingBox()
  const button = await reset.boundingBox()
  expect(input.y).toBeCloseTo(button.y, 0)
  expect(input.width).toBeGreaterThan(button.width)
  await reset.evaluate(el => el.textContent = 'Restore the original note')
  // Read the layout box itself. Playwright's boundingBox can differ from it by a rounding error at fractional positions.
  const fills = await field.evaluate(el => {
    const [box, row] = [el.getBoundingClientRect(), el.closest('form').getBoundingClientRect()]
    return { width: box.width, left: box.left === row.left, right: box.right === row.right }
  })
  expect(fills).toEqual({ width: 380, left: true, right: true })
  expect((await reset.boundingBox()).y).toBeGreaterThan(input.y + input.height)
  const original = await field.inputValue()
  await field.fill('Meet at the station')
  await reset.click()
  await expect(field).toHaveValue(original)
})
