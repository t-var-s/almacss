// The styleguide's own chrome: its bar, navigation, notes and source listings.
const { execFileSync } = require('node:child_process')
const { chromium, firefox } = require('playwright')
const { mkdtempSync, realpathSync, writeFileSync, existsSync } = require('node:fs')
const { join, dirname, basename } = require('node:path')
const { tmpdir } = require('node:os')
const { test, expect, guide } = require('./fixture.cjs')

const next = browserName => browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab'

const parts = {
  brand: '.brand', navLink: '.nav a', navHeading: '.nav b', sourceLink: '.source-link', intro: '.intro p', chapter: '.chapter > h2',
  note: '.note', summary: '.chapter > details > summary', kicker: '.source .kicker', source: '.source pre', control: '.spacing',
  output: '.spacing output', property: '.tokens dt', description: '.tokens dd',
}
const sizes = page => page.evaluate(parts => Object.fromEntries(Object.entries(parts).map(([name, selector]) =>
  [name, parseFloat(getComputedStyle(document.querySelector(selector)).fontSize)])), parts)

// A browser whose reader has chosen a larger default font, which no page can set for itself.
async function withFontPreference(browserName, size, run) {
  if (browserName === 'firefox') {
    const parent = realpathSync(tmpdir())
    const profile = mkdtempSync(join(parent, 'agent-alma-firefox.'))
    const marker = join(profile, '.agent-task-temp')
    writeFileSync(marker, '')
    const browser = await firefox.launch({ env: { ...process.env, CFFIXED_USER_HOME: profile }, firefoxUserPrefs: { 'font.size.variable.x-western': size } })
    try { return await run(browser) } finally {
      await browser.close()
      if (realpathSync(profile) !== profile || dirname(profile) !== parent ||
          !/^agent-alma-firefox\.[a-zA-Z0-9]{6}$/.test(basename(profile)) || !existsSync(marker)) {
        throw new Error('Unrecognised Firefox profile left at ' + profile)
      }
      execFileSync('/usr/bin/trash', ['--stopOnError', profile])
    }
  }
  const browser = await chromium.launch({ args: ['--blink-settings=defaultFontSize=' + size] })
  try { return await run(browser) } finally { await browser.close() }
}

test('the guide’s own text keeps its sizes at the default and doubles with the root', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  const wide = { brand: 30, navLink: 15, navHeading: 11, sourceLink: 14, intro: 17, chapter: 30, note: 15, summary: 15, kicker: 11, source: 13, control: 14, output: 13, property: 14, description: 15 }
  expect(await sizes(page)).toEqual(wide)
  const bar = () => page.locator('.bar').evaluate(el => el.getBoundingClientRect().height)
  expect(await bar()).toBeCloseTo(77, 0)

  // Every element outside the examples that holds text of its own.
  const all = () => page.evaluate(() => [...document.querySelectorAll('body *')]
    .filter(el => !el.closest('.preview, svg, script, style') && [...el.childNodes].some(node => node.nodeType === 3 && node.textContent.trim()))
    .map(el => ({ name: el.tagName + '.' + el.className + ' ' + el.textContent.trim().slice(0, 16), size: parseFloat(getComputedStyle(el).fontSize) })))
  const before = await all()
  await page.evaluate(() => document.documentElement.style.fontSize = '200%')
  const after = await all()
  expect(after.length).toBe(before.length)
  // The title is fluid between two sizes, so it grows by less. Everything else doubles.
  const fixed = after.filter((el, i) => !el.name.startsWith('H1') && Math.abs(el.size - 2 * before[i].size) > 0.1).map(el => el.name)
  expect(fixed).toEqual([])
  expect(after.find(el => el.name.startsWith('H1')).size).toBeGreaterThan(before.find(el => el.name.startsWith('H1')).size)
  expect(await bar()).toBeCloseTo(153, 0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)

  // The narrow layout has its own sizes, and they scale the same way.
  await page.evaluate(() => document.documentElement.style.fontSize = '')
  await page.setViewportSize({ width: 375, height: 800 })
  expect(await sizes(page)).toEqual({ ...wide, brand: 26, navLink: 14, intro: 15, chapter: 26 })
  expect(await bar()).toBeCloseTo(63, 0)
  for (const width of [375, 320]) {
    await page.setViewportSize({ width, height: 800 })
    await page.evaluate(() => document.documentElement.style.fontSize = '200%')
    expect(await sizes(page)).toMatchObject({ navLink: 28, note: 30, source: 26, chapter: 52 })
    const found = await page.evaluate(() => {
      const box = selector => document.querySelector(selector).getBoundingClientRect()
      const title = document.querySelector('.intro h1')
      const range = document.createRange()
      range.selectNodeContents(title)
      return { scroll: document.documentElement.scrollWidth - document.documentElement.clientWidth, clear: box('.actions').left - box('.brand').right,
        titleLines: new Set([...range.getClientRects()].map(r => Math.round(r.top))).size, titleClear: box('.art').left - range.getBoundingClientRect().right }
    })
    // Nothing scrolls sideways, the brand and the switch do not collide, and the title stays on one line
    // beside the illustration.
    expect(found.scroll, String(width)).toBe(0)
    expect(found.clear, String(width)).toBeGreaterThanOrEqual(0)
    expect(found.titleLines, String(width)).toBe(1)
    expect(found.titleClear, String(width)).toBeGreaterThanOrEqual(0)
    await page.evaluate(() => document.documentElement.style.fontSize = '')
  }
})

// Characters on each rendered line of the guide's own running text, without the last line of each block.
const lines = page => page.evaluate(() => {
  const found = { blocks: 0, full: [], longest: 0, wide: [], foreign: [] }
  for (const el of document.querySelectorAll('.note, .tokens dd')) {
    found.blocks++
    const style = getComputedStyle(el)
    const box = el.getBoundingClientRect()
    const measure = 32 * parseFloat(style.fontSize)
    if (box.width > measure + 0.5) found.wide.push(el.textContent.trim().slice(0, 24))
    if (Math.abs(parseFloat(style.maxInlineSize) - measure) > 0.5) found.foreign.push(el.textContent.trim().slice(0, 24))
    const rows = new Map()
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
    for (let node; (node = walker.nextNode());) for (let i = 0; i < node.length; i++) {
      const range = document.createRange()
      range.setStart(node, i)
      range.setEnd(node, i + 1)
      const rect = range.getClientRects()[0]
      if (!rect) continue
      const row = Math.floor((rect.top + rect.height / 2 - box.top) / parseFloat(style.lineHeight))
      rows.set(row, (rows.get(row) || '') + node.data[i])
    }
    const counts = [...rows.values()].map(text => text.trim().length)
    found.full.push(...counts.slice(0, -1))
    found.longest = Math.max(found.longest, ...counts)
  }
  found.average = found.full.reduce((sum, count) => sum + count, 0) / found.full.length
  found.scroll = document.documentElement.scrollWidth - document.documentElement.clientWidth
  return found
})

test('the guide’s own running text keeps Alma’s measure', async ({ page }) => {
  for (const width of [1700, 1280, 801]) {
    await page.setViewportSize({ width, height: 900 })
    const found = await lines(page)
    const label = String(width)
    expect(found.blocks, label).toBeGreaterThanOrEqual(40)
    // No note or description is wider than 32em of its own text, about 66 characters a line.
    expect(found.wide, label).toEqual([])
    expect(found.average, label).toBeGreaterThan(50)
    expect(found.average, label).toBeLessThanOrEqual(72)
    expect(found.longest, label).toBeLessThanOrEqual(80)
  }
  // The measure is Alma's prose group, not a length of the guide's own: it holds with the guide's styles off.
  await page.evaluate(() => document.querySelector('style').disabled = true)
  expect((await lines(page)).foreign).toEqual([])
  await page.evaluate(() => document.querySelector('style').disabled = false)

  // It follows the text, and gives way where the window is narrower.
  await page.evaluate(() => document.documentElement.style.fontSize = '125%')
  await page.setViewportSize({ width: 1700, height: 900 })
  const larger = await lines(page)
  expect(larger.wide).toEqual([])
  expect(larger.longest).toBeLessThanOrEqual(80)
  await page.evaluate(() => document.documentElement.style.fontSize = '')
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 800 })
    const narrow = await lines(page)
    expect(narrow.wide, String(width)).toEqual([])
    expect(narrow.scroll, String(width)).toBe(0)
  }
})

test('the guide follows a 32px font preference and reflows', async ({ browserName }) => {
  test.skip(browserName === 'webkit', 'Playwright’s WebKit has no default font size setting to drive')
  test.setTimeout(120_000)
  await withFontPreference(browserName, 32, async browser => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } })
    const page = await context.newPage()
    for (const width of [320, 390, 800, 801, 1030, 1031, 1280, 1440, 1700]) {
      await page.setViewportSize({ width, height: 900 })
      await page.goto(guide)
      const text = await sizes(page)
      const found = await page.evaluate(() => {
        const box = selector => document.querySelector(selector).getBoundingClientRect()
        return { scroll: document.documentElement.scrollWidth - document.documentElement.clientWidth, clear: box('.actions').left - box('.brand').right,
          sidebar: getComputedStyle(document.querySelector('.shell')).display === 'grid', panes: getComputedStyle(document.querySelector('.example')).gridTemplateColumns.split(' ').length,
          button: parseFloat(getComputedStyle(document.querySelector('#buttons .button')).fontSize),
          navLinkLines: Math.round(box('.nav a').height / parseFloat(getComputedStyle(document.querySelector('.nav a')).lineHeight)) }
      })
      const label = String(width)
      // The examples and the guide's own text both follow the reader.
      expect(found.button, label).toBe(32)
      expect(text, label).toMatchObject({ note: 30, source: 26, navLink: found.sidebar ? 30 : 28 })
      // Layout changes are in em, so 1600px of 32px text is laid out like 800px of 16px text.
      expect(found.sidebar, label).toBe(width > 1600)
      expect(found.panes, label).toBe(1)
      expect(found.navLinkLines, label).toBe(1)
      expect(found.clear, label).toBeGreaterThanOrEqual(0)
      expect(found.scroll, label).toBe(0)
    }
    await context.close()
  })
})

test('every link in the guide’s navigation shows its whole focus indicator', async ({ page, browserName }) => {
  for (const width of [1280, 375]) {
    await page.setViewportSize({ width, height: 800 })
    await page.goto(guide)
    await page.locator('.source-link').focus()
    const count = await page.locator('.nav a').count()
    expect(count).toBeGreaterThanOrEqual(10)
    for (let i = 0; i < count; i++) {
      await page.keyboard.press(next(browserName))
      // Firefox stops on the scrolling navigation itself before its first link.
      if (await page.evaluate(() => document.activeElement.matches('.nav'))) await page.keyboard.press(next(browserName))
      const link = page.locator('.nav a').nth(i)
      await expect(link).toBeFocused()
      const cut = await link.evaluate(el => {
        const style = getComputedStyle(el)
        const reach = parseFloat(style.outlineWidth) + Math.max(0, parseFloat(style.outlineOffset))
        const box = el.getBoundingClientRect()
        // The navigation scrolls, so its own box clips whatever leaves it. The bar above covers what slides under it.
        const nav = el.closest('.nav')
        const frame = nav.getBoundingClientRect()
        const edge = { left: frame.left + nav.clientLeft, top: frame.top + nav.clientTop }
        edge.right = edge.left + nav.clientWidth
        edge.bottom = edge.top + nav.clientHeight
        const view = document.documentElement
        return { style: style.outlineStyle, reach,
          hidden: Math.max(edge.left - (box.left - reach), box.right + reach - edge.right, edge.top - (box.top - reach), box.bottom + reach - edge.bottom,
            reach - box.left, box.right + reach - view.clientWidth, 0) }
      })
      const label = width + ' link ' + i
      expect(cut.style, label).toBe('solid')
      expect(cut.reach, label).toBe(6)
      expect(cut.hidden, label).toBeLessThanOrEqual(0.5)
    }
  }
})

test('the pressed scheme button stays visible in forced colours', async ({ page }) => {
  const light = page.getByRole('button', { name: 'Light', exact: true })
  const dark = page.getByRole('button', { name: 'Dark', exact: true })
  const border = locator => locator.evaluate(el => { const style = getComputedStyle(el); return [style.borderTopStyle, parseFloat(style.borderTopWidth)] })
  await light.click()
  expect((await border(light))[1]).toBe(0)

  // A fill and a shadow mark the pressed button. Forced colours remove both, so a border takes over.
  await page.emulateMedia({ forcedColors: 'active' })
  expect(await border(light)).toEqual(['solid', 2])
  expect((await border(dark))[1]).toBe(0)
  for (const button of [light, dark]) expect((await button.boundingBox()).width).toBe(32)
  await dark.click()
  expect(await border(dark)).toEqual(['solid', 2])
  expect((await border(light))[1]).toBe(0)

  const painted = await page.evaluate(() => getComputedStyle(document.querySelector('#buttons .button')).boxShadow === 'none')
  test.skip(!painted, 'This engine does not paint forced colours under emulation')
  // Photograph one button in both states, with the pointer and the keyboard elsewhere.
  const picture = async locator => {
    await page.mouse.move(0, 0)
    await page.evaluate(() => document.activeElement.blur())
    return (await locator.screenshot()).toString('base64')
  }
  await light.click()
  const pressed = await picture(light)
  await dark.click()
  expect(await picture(light)).not.toBe(pressed)
})
