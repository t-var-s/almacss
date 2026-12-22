const { test, expect } = require('./fixture.cjs')
const { readFileSync } = require('node:fs')
const alma = readFileSync(require.resolve('../alma.css'), 'utf8')
const readme = readFileSync(require.resolve('../README.md'), 'utf8')

// The README's first HTML block, saved as a page of its own beside alma.css, as an author would copy it.
test('the README starter is a standalone page in standards mode at phone width', async ({ browser, browserName }) => {
  const starter = readme.match(/```html\n([\s\S]*?)```/)[1]
  const site = 'http://alma.test/'
  const files = { '/': starter, '/alma.css': alma }
  const requests = []
  // Firefox has no mobile emulation, so there only the viewport declaration shows the phone layout.
  const mobile = browserName !== 'firefox'
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 320, height: 640 }, ...(mobile && { isMobile: true }) })
  const page = await context.newPage()
  await page.route('**/*', route => {
    const url = route.request().url()
    requests.push(url)
    const body = files[new URL(url).pathname]
    return url.startsWith(site) && body !== undefined ? route.fulfill({ body, contentType: body === alma ? 'text/css' : 'text/html' }) : route.abort()
  })
  await page.goto(site)
  const found = await page.evaluate(() => {
    const body = getComputedStyle(document.body)
    const button = document.querySelector('.button.is-primary')
    return {
      mode: document.compatMode,
      lang: document.documentElement.lang,
      charset: document.characterSet,
      title: document.title,
      viewport: document.querySelector('meta[name="viewport"]')?.content,
      width: document.documentElement.clientWidth,
      scroll: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      sheets: [...document.styleSheets].map(sheet => sheet.href),
      display: body.display,
      heading: (box => [box.left, document.documentElement.clientWidth - box.right])(document.querySelector('h1').getBoundingClientRect()),
      paint: button && getComputedStyle(button).backgroundColor,
    }
  })
  // Report every missing part of the document at once.
  expect.soft(found.mode).toBe('CSS1Compat')
  expect.soft(found.lang).not.toBe('')
  expect.soft(found.charset).toBe('UTF-8')
  expect.soft(found.title).not.toBe('')
  expect.soft(found.viewport).toMatch(/width=device-width/)
  expect.soft(found.width).toBe(320)
  expect(found.scroll).toBe(0)
  // The relative stylesheet loads and styles the region and the button, with nothing fetched from elsewhere.
  expect(found.sheets).toEqual([site + 'alma.css'])
  expect(found.display).toBe('grid')
  for (const side of found.heading) expect(Math.abs(side - Math.min(0.04 * found.width, 24)), 'heading inset ' + found.heading).toBeLessThanOrEqual(0.6)
  expect(found.paint).not.toMatch(/^(rgba\(0, 0, 0, 0\)|transparent)$/)
  expect(requests).toEqual([site, site + 'alma.css'])
  await context.close()
})
