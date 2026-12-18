const { test, expect } = require('./fixture.cjs')

const sample = '#composition .preview'

test('one gap controls visible spacing without changing the contents of cards', async ({ page }) => {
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
        gaps: [
          a.top - box('h3').bottom,
          a.top === b.top ? b.left - a.right : b.top - a.bottom,
          field.top - b.bottom,
          field.top === button.top ? button.left - field.right : button.top - field.bottom,
        ],
        equalBottoms: a.bottom === b.bottom,
        inside: box('p').top - box('h4').bottom,
        padding: box('h4').left - a.left,
        overflow: preview.scrollWidth - preview.clientWidth,
      }
    })
    for (const distance of result.gaps) expect(distance).toBeCloseTo(gap * 16, 0)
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

test('nested gap overrides stay local and buttons retain their default spacing', async ({ page }) => {
  const stack = page.locator(sample + ' .stack')
  const cols = stack.locator('.columns')
  const cluster = stack.locator('.cluster')
  const buttons = page.locator('#buttons .buttons').first()
  await expect(buttons).toHaveCSS('gap', '12px')
  await stack.evaluate(el => el.style.removeProperty('--alma-gap'))
  for (const layout of [stack, cols, cluster]) await expect(layout).toHaveCSS('gap', '24px')
  await page.locator('#gap').fill('2')
  await cols.evaluate(el => el.style.setProperty('--alma-gap', '0.5rem'))
  await expect(stack).toHaveCSS('gap', '32px')
  await expect(cols).toHaveCSS('gap', '8px')
  await expect(cluster).toHaveCSS('gap', '32px')
  await expect(buttons).toHaveCSS('gap', '12px')
  await cols.evaluate(el => el.style.setProperty('--alma-gap', 'initial'))
  await expect(cols).toHaveCSS('gap', '24px')
  await buttons.evaluate(el => el.parentElement.style.setProperty('--alma-gap', '0'))
  await expect(buttons).toHaveCSS('gap', '0px')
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
  expect((await field.boundingBox()).width).toBe(380)
  expect((await reset.boundingBox()).y).toBeGreaterThan(input.y + input.height)
  const original = await field.inputValue()
  await field.fill('Meet at the station')
  await reset.click()
  await expect(field).toHaveValue(original)
})
