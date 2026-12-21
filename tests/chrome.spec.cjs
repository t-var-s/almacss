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

// Characters on each rendered line of the guide's own running text, without the last line of each paragraph.
const lines = page => page.evaluate(() => {
  const found = { blocks: 0, full: [], longest: 0, wide: [], foreign: [] }
  for (const group of document.querySelectorAll('.note, .tokens dd')) {
    const style = getComputedStyle(group)
    const measure = 32 * parseFloat(style.fontSize)
    if (group.getBoundingClientRect().width > measure + 0.5) found.wide.push(group.textContent.trim().slice(0, 24))
    if (Math.abs(parseFloat(style.maxInlineSize) - measure) > 0.5) found.foreign.push(group.textContent.trim().slice(0, 24))
    // A group of notes holds one paragraph for each note.
    for (const el of group.querySelector('p') ? group.querySelectorAll('p') : [group]) {
      found.blocks++
      const box = el.getBoundingClientRect()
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

// Edges of the guide's own parts, with the content lines of its page region read from a probe placed in it.
const edges = () => {
  const view = document.documentElement.clientWidth
  const box = el => { const b = el.getBoundingClientRect(); return { left: b.left, right: b.right, top: b.top, bottom: b.bottom } }
  const probe = document.body.appendChild(document.createElement('div'))
  const lines = box(probe)
  probe.remove()
  const body = getComputedStyle(document.body)
  const preview = getComputedStyle(document.querySelector('.preview'))
  const settings = name => [body.getPropertyValue(name).trim(), preview.getPropertyValue(name).trim()]
  return { view, lines, rem: parseFloat(getComputedStyle(document.documentElement).fontSize), region: body.display,
    inset: settings('--alma-page-inset'), limit: settings('--alma-page-limit'),
    bar: box(document.querySelector('.bar')), head: box(document.querySelector('.bar > div')), shell: box(document.querySelector('.shell')),
    nav: box(document.querySelector('.nav')), main: box(document.querySelector('main')), viewHeight: innerHeight,
    scroll: document.documentElement.scrollWidth - view }
}

test('the guide’s bar and shell share the lines of an Alma page region', async ({ page }) => {
  test.setTimeout(120_000)
  for (const root of ['', '125%', '200%']) for (const width of [320, 375, 540, 541, 800, 801, 1030, 1031, 1280, 1440, 1700]) {
    await page.setViewportSize({ width, height: 900 })
    await page.evaluate(root => document.documentElement.style.fontSize = root, root)
    const found = await page.evaluate(edges)
    const label = (root || '100%') + ' ' + width
    // The body is the region and sets its inset and limit, which stop at the examples.
    expect(found.region, label).toBe('grid')
    expect(found.inset, label).toEqual(['4%', ''])
    expect(found.limit, label).toEqual(['83.5rem', ''])
    // The guide's edges are 4% of the window, up to 83.5rem, which is 1336px at the default size.
    const content = Math.min(83.5 * found.rem, 0.92 * found.view)
    const start = (found.view - content) / 2
    expect(Math.abs(found.lines.left - start), label).toBeLessThanOrEqual(0.5)
    expect(Math.abs(found.lines.right - (start + content)), label).toBeLessThanOrEqual(0.5)
    // The bar reaches both edges. Its contents and the shell sit on the content lines.
    expect(found.bar.left, label).toBeCloseTo(0, 1)
    expect(found.bar.right, label).toBeCloseTo(found.view, 1)
    for (const part of ['head', 'shell']) {
      expect(Math.abs(found[part].left - found.lines.left), label + ' ' + part).toBeLessThanOrEqual(0.5)
      expect(Math.abs(found[part].right - found.lines.right), label + ' ' + part).toBeLessThanOrEqual(0.5)
    }
    expect(found.scroll, label).toBe(0)
    // Source order is reading order: the bar, then the navigation, then the chapters.
    expect(found.shell.top, label).toBeGreaterThanOrEqual(found.bar.bottom - 0.5)
    const beside = found.nav.right <= found.main.left + 0.5
    expect(beside || found.nav.bottom <= found.main.top + 0.5, label).toBe(true)
  }
  await page.evaluate(() => document.documentElement.style.fontSize = '')

  // The bar and the navigation stay in view while the chapters scroll beneath them, down to the last one.
  for (const width of [1280, 375]) {
    await page.setViewportSize({ width, height: 800 })
    const chapters = await page.locator('.chapter').evaluateAll(all => all.map(chapter => chapter.id))
    for (const id of [...chapters, 'end']) {
      await page.evaluate(id => id === 'end' ? scrollTo(0, document.documentElement.scrollHeight) : document.getElementById(id).scrollIntoView(), id)
      const found = await page.evaluate(edges)
      const label = width + ' ' + id
      expect(found.bar.top, label).toBeCloseTo(0, 1)
      expect(found.nav.top, label).toBeGreaterThanOrEqual(found.bar.bottom - 1.5)
      expect(found.nav.top, label).toBeLessThanOrEqual(found.bar.bottom + 0.5)
      expect(found.nav.bottom, label).toBeLessThanOrEqual(found.viewHeight + 0.5)
      expect(found.nav.bottom - found.nav.top, label).toBeGreaterThan(30)
    }
  }
})

test('the keyboard follows the guide’s source order', async ({ page, browserName }) => {
  test.setTimeout(120_000)
  for (const width of [1280, 375]) {
    await page.setViewportSize({ width, height: 800 })
    await page.goto(guide)
    // Tab through the whole guide, until focus leaves the page or returns to an earlier stop.
    const stops = []
    for (;;) {
      await page.keyboard.press(next(browserName))
      const stop = await page.evaluate(() => document.activeElement === document.body ? -1 : [...document.querySelectorAll('*')].indexOf(document.activeElement))
      if (stop < 0 || stop <= stops.at(-1)) break
      stops.push(stop)
    }
    const last = await page.evaluate(() => [...document.querySelectorAll('a[href], button:not(:disabled), input:not(:disabled), select, textarea, [tabindex="0"]')]
      .filter(el => el.getClientRects().length).map(el => [...document.querySelectorAll('*')].indexOf(el)).at(-1))
    // Every stop comes later in the source than the one before, from the bar to the last control in the last chapter.
    expect(stops.length, String(width)).toBeGreaterThan(40)
    expect(stops.at(-1), String(width)).toBe(last)
  }
})

test('a wide preview from a 1280px window holds a quarter beside three quarters and a half beside two neighbours', async ({ page }) => {
  for (const width of [1280, 1366, 1440, 1700]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto(guide)
    const found = await page.evaluate(() => {
      const room = [...document.querySelectorAll('.wide > .preview')].map(preview => {
        const style = getComputedStyle(preview)
        return preview.getBoundingClientRect().width - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
      })
      const lines = row => new Set([...row.children].map(column => Math.round(column.getBoundingClientRect().top))).size
      // The first example includes a quarter beside three quarters.
      const preview = document.querySelector('#columns .wide > .preview')
      const live = [...preview.querySelectorAll(':scope > .columns')].map(row => [[...row.children].map(column => column.className).join(' + '), lines(row)])
      // A half beside two neighbours needs the same 840px. The guide shows it wrapping on purpose, so place one here.
      const row = Object.assign(document.createElement('div'), { className: 'columns' })
      for (const size of ['is-half', '', '']) row.append(Object.assign(document.createElement('div'), { className: ('column ' + size).trim(), textContent: size || 'Auto' }))
      preview.append(row)
      const half = lines(row)
      row.remove()
      return { room: Math.min(...room), live, half }
    })
    const label = String(width)
    expect(found.room, label).toBeGreaterThanOrEqual(840)
    expect(found.live.map(([sizes]) => sizes), label).toContain('column is-one-quarter + column is-three-quarters')
    for (const [sizes, lines] of found.live) expect(lines, label + ' ' + sizes).toBe(1)
    expect(found.half, label).toBe(1)
  }
})

test('consecutive notes are one prose group with paragraphs 1em apart', async ({ page }) => {
  for (const root of ['', '200%']) {
    await page.evaluate(root => document.documentElement.style.fontSize = root, root)
    const found = await page.evaluate(() => ({
      adjacent: [...document.querySelectorAll('.note + .note')].map(el => el.textContent.trim().slice(0, 24)),
      groups: [...document.querySelectorAll('.note')].filter(group => group.querySelectorAll(':scope > p').length > 1).map(group => {
        const style = getComputedStyle(group)
        const gaps = [...group.querySelectorAll(':scope > p + p')].map(p => p.getBoundingClientRect().top - p.previousElementSibling.getBoundingClientRect().bottom)
        return { classes: group.className, measure: parseFloat(style.maxInlineSize) / parseFloat(style.fontSize), em: parseFloat(style.fontSize), gaps }
      }),
    }))
    // The Page, Composition and Grid chapters each open with two notes.
    expect(found.adjacent).toEqual([])
    expect(found.groups.length).toBeGreaterThanOrEqual(3)
    for (const group of found.groups) {
      expect(group.classes).toMatch(/\bprose\b/)
      expect(group.measure).toBeCloseTo(32, 2)
      for (const gap of group.gaps) expect(Math.abs(gap - group.em)).toBeLessThanOrEqual(0.5)
    }
  }
})

test('property names sit above their descriptions when the chapter is narrow', async ({ page }) => {
  for (const [root, width, columns] of [['', 801, 2], ['', 1280, 2], ['', 390, 1], ['200%', 320, 1], ['200%', 801, 1], ['200%', 1030, 1], ['200%', 1700, 2]]) {
    await page.setViewportSize({ width, height: 900 })
    await page.evaluate(root => document.documentElement.style.fontSize = root, root)
    const found = await page.evaluate(() => {
      const list = document.querySelector('.tokens')
      const box = list.getBoundingClientRect()
      const names = [...list.querySelectorAll('dt')]
      return { columns: getComputedStyle(list).gridTemplateColumns.split(' ').filter(track => /px$/.test(track)).length,
        // Each name stays on one line, and in one column it has the whole width of the list.
        lines: names.map(dt => {
          const range = document.createRange()
          range.selectNodeContents(dt)
          return new Set([...range.getClientRects()].map(rect => Math.round(rect.top))).size
        }),
        full: names.every(dt => Math.abs(dt.getBoundingClientRect().width - box.width) <= 0.5),
        past: Math.max(...[...list.children].map(el => el.getBoundingClientRect().right)) - box.right,
        scroll: document.documentElement.scrollWidth - document.documentElement.clientWidth }
    })
    const label = (root || '100%') + ' ' + width
    expect(found.columns, label).toBe(columns)
    expect(new Set(found.lines), label).toEqual(new Set([1]))
    if (columns === 1) expect(found.full, label).toBe(true)
    expect(found.past, label).toBeLessThanOrEqual(0.5)
    expect(found.scroll, label).toBe(0)
  }
})
