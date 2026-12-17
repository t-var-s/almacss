const { test, expect, guide } = require('./fixture.cjs')
const { readFileSync } = require('node:fs')

// The default suite stays offline. Run this comparison for Alma releases.
if (process.env.ALMA_COMPARE === '1') {
  test('Bulma 1.0.4 control, card and visible column geometry with Allo Friendly', async ({ page }) => {
    const bulma = readFileSync(require.resolve('../dist/bulma.css'), 'utf8')
    const font = readFileSync(require.resolve('../dist/Allo.woff2'))
    const markup = await page.evaluate(() => [
      document.querySelector('#buttons .is-primary').outerHTML,
      document.querySelector('#email').outerHTML,
      document.querySelector('#columns .preview').innerHTML,
    ].join('\n'))

    async function measure(css) {
      await page.setContent(`<!doctype html><style>${css}
        @font-face { font-family: Fixture; font-weight: 100 900; src: url(data:font/woff2;base64,${font.toString('base64')}) }
        body, input, button { font-family: Fixture }
        body { width: 900px; margin: 40px }
      </style>${markup}`)
      return page.evaluate(async () => {
        await document.fonts.ready
        if (![...document.fonts].some(face => face.status === 'loaded')) throw Error('Fixture font missing')
        const metrics = {}
        for (const [i, node] of [...document.querySelectorAll('.button, .input, .card')].entries()) {
          const box = node.getBoundingClientRect()
          const style = getComputedStyle(node)
          const key = node.className + ' ' + i
          for (const property of ['width', 'height', 'left', 'top']) metrics[key + ' ' + property] = box[property]
          for (const property of ['paddingLeft', 'paddingTop', 'borderTopLeftRadius', 'fontSize', 'lineHeight']) {
            metrics[key + ' ' + property] = parseFloat(style[property])
          }
        }
        return metrics
      })
    }
    const original = await measure(bulma)
    const actual = await measure(readFileSync(require.resolve('../alma.css'), 'utf8'))
    const differences = {}
    for (const [key, value] of Object.entries(original)) {
      if (!(Math.abs(actual[key] - value) <= 1)) differences[key] = { bulma: value, alma: actual[key] }
    }
    expect(differences).toEqual({})
  })

  test('side-by-side examples load Allo and compare the same states in isolation', async ({ page }) => {
    await page.goto(new URL('comparison.html', guide).href)
    await expect(page.locator('#status')).toBeHidden()
    const [bulma, alma] = page.frames().slice(1)
    for (const frame of [bulma, alma]) {
      await expect(frame.locator('.readout .button')).toHaveText(['Primary', 'Info', 'Success', 'Warning', 'Danger'])
      const fonts = await frame.evaluate(() => [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family))
      expect(fonts).toContain('Allo')
      await expect(frame.locator('.button').first()).toHaveCSS('font-family', /Allo/)
    }
    const swatches = frame => frame.locator('.readout .metric').allTextContents()
    const readout = frame => frame.locator('.readout .ratio').allTextContents()
    const state = name => page.locator('[data-state="' + name + '"]').click()
    await page.locator('[data-theme=light]').click()
    const resting = await swatches(bulma)
    const source = await swatches(alma)
    expect(resting[0]).toBe('#00D1B2')
    await alma.locator('.readout .button').first().hover()
    expect((await swatches(bulma))[0]).not.toBe(resting[0])
    expect((await swatches(alma))[0]).not.toBe(source[0])
    await state('hover')
    const hover = await swatches(bulma)
    await state('active')
    const active = await swatches(bulma)
    expect(new Set([resting[0], hover[0], active[0]]).size).toBe(3)
    await state('rest')
    await page.locator('#match').check()
    expect((await swatches(alma))[0]).toBe(resting[0])
    await page.locator('#match').uncheck()
    await page.locator('#text').selectOption('white')
    expect(parseFloat((await readout(alma))[0])).toBeLessThan(4.5)
    expect((await swatches(alma))[1]).toBe('#FFFFFF')
    expect(await swatches(bulma)).toEqual(resting)
    await page.locator('#text').selectOption('plain')
    expect((await swatches(alma))[1]).toBe('#000000')
    await page.locator('#text').selectOption('auto')
    expect(await swatches(alma)).toEqual(source)
    expect(source[1]).not.toBe('#000000')
    for (const scheme of ['light', 'dark']) {
      await page.locator('[data-theme=' + scheme + ']').click()
      for (const name of ['rest', 'hover', 'active']) {
        await state(name)
        expect(await alma.locator('.low').count()).toBe(0)
      }
    }
    await page.locator('[data-theme=light]').click()
    await state('rest')
    expect(await swatches(alma)).toEqual(source)

    for (const size of [900, 390]) {
      await page.locator('#width').selectOption(String(size))
      for (const frame of [bulma, alma]) {
        expect(await frame.evaluate(() => innerWidth)).toBe(size)
        const cols = await frame.locator('.columns').first().locator('.column').evaluateAll(nodes =>
          nodes.map(n => n.getBoundingClientRect().top))
        expect(cols[0] === cols[1]).toBe(size === 900)
      }
    }
    await bulma.locator('#email').fill('alma@example.com')
    await expect(alma.locator('#email')).toHaveValue('alma@example.com')
    await page.setViewportSize({ width: 375, height: 812 })
    await page.locator('#width').selectOption('0')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375)
  })
}
