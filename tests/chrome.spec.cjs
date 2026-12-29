// The styleguide's own chrome: its bar, navigation, notes and source listings.
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const { test, expect, guide, withFontPreference } = require('./fixture.cjs')

const next = browserName => browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab'

const parts = {
  brand: '.brand', navLink: '.nav a', navHeading: '.nav b', sourceLink: '.source-link', intro: '.intro p', chapter: '.chapter > h2',
  note: '.note', summary: '.chapter > details > summary', kicker: '.source .kicker', source: '.source pre', control: '.spacing',
  output: '.spacing output', property: '.tokens dt', description: '.tokens dd',
}
const sizes = page => page.evaluate(parts => Object.fromEntries(Object.entries(parts).map(([name, selector]) =>
  [name, parseFloat(getComputedStyle(document.querySelector(selector)).fontSize)])), parts)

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
      return { scroll: document.documentElement.scrollWidth - document.documentElement.clientWidth, clear: box('.actions').left - box('.brand').right }
    })
    // Nothing scrolls sideways, and the brand and the switch do not collide.
    expect(found.scroll, String(width)).toBe(0)
    expect(found.clear, String(width)).toBeGreaterThanOrEqual(0)
    await page.evaluate(() => document.documentElement.style.fontSize = '')
  }
})

test('the title stays large and on one line beside the illustration, whatever room the intro has', async ({ page }) => {
  test.setTimeout(120_000)
  for (const root of ['', '125%', '200%']) for (const width of [320, 375, 540, 541, 700, 800, 801, 816, 817, 833, 900, 1030, 1031, 1300, 1700]) {
    await page.setViewportSize({ width, height: 900 })
    await page.evaluate(root => document.documentElement.style.fontSize = root, root)
    const found = await page.evaluate(() => {
      const box = selector => document.querySelector(selector).getBoundingClientRect()
      const title = document.querySelector('.intro h1')
      const range = document.createRange()
      range.selectNodeContents(title)
      const [intro, art, text, line] = [box('.intro'), box('.art'), range.getBoundingClientRect(), box('.intro p')]
      return { lines: new Set([...range.getClientRects()].map(r => Math.round(r.top))).size, clear: art.left - text.right,
        // The line under the title is either beside the illustration or below it.
        under: Math.max(line.top - art.bottom, art.left - line.right),
        ratio: parseFloat(getComputedStyle(title).fontSize) / parseFloat(getComputedStyle(document.querySelector('.note')).fontSize),
        art: art.width / intro.width, inside: Math.min(art.top - intro.top, intro.bottom - art.bottom, intro.right - art.right, text.left - intro.left),
        scroll: document.documentElement.scrollWidth - document.documentElement.clientWidth }
    })
    const label = (root || '100%') + ' ' + width
    expect(found.lines, label).toBe(1)
    expect(found.clear, label).toBeGreaterThanOrEqual(0)
    expect(found.under, label).toBeGreaterThanOrEqual(-0.5)
    // The title stays well above the running text, and the illustration keeps a quarter of the intro.
    expect(found.ratio, label).toBeGreaterThanOrEqual(1.25)
    expect(found.art, label).toBeGreaterThanOrEqual(0.25)
    expect(found.inside, label).toBeGreaterThanOrEqual(-0.5)
    expect(found.scroll, label).toBe(0)
  }
})

test('the guide carries its own logo and tab icon', async ({ page }) => {
  const found = await page.evaluate(async () => {
    const sources = [...document.querySelectorAll('#logo image, link[rel=icon]')].map(el => el.getAttribute('href'))
    const sizes = await Promise.all(sources.map(async src => {
      const image = new Image()
      image.src = src
      await image.decode()
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = 64
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      ctx.drawImage(image, 0, 0, 64, 64)
      const pixel = (x, y) => [...ctx.getImageData(x, y, 1, 1).data]
      return { size: [image.naturalWidth, image.naturalHeight], tip: pixel(32, 18), stroke: pixel(33, 36), corner: pixel(0, 0) }
    }))
    const uses = ['.brand svg', '.art'].map(selector => {
      const svg = document.querySelector(selector), box = svg.getBoundingClientRect()
      return { href: svg.querySelector('use').getAttribute('href'), hidden: svg.getAttribute('aria-hidden'), ratio: box.width / box.height }
    })
    return { sources, sizes, uses }
  })
  expect(found.sizes.map(image => image.size)).toEqual([[64, 64], [600, 600]])
  for (const image of found.sizes) {
    expect(image.tip).toEqual([255, 132, 31, 255])
    expect(image.stroke).toEqual([11, 160, 253, 255])
    expect(image.corner[3]).toBe(0)
  }
  const asset = name => readFileSync(join(__dirname, '../logo', name)).toString('base64')
  expect(found.sources[0]).toBe('data:image/png;base64,' + asset('favicon.png'))
  expect(found.sources[1]).toBe('data:image/webp;base64,' + asset('alma_logo.webp'))
  for (const use of found.uses) {
    expect(use).toMatchObject({ href: '#logo', hidden: 'true' })
    expect(use.ratio).toBeCloseTo(1, 2)
  }
  await expect(page.locator('.brand')).toHaveAccessibleName('Alma')
})

test('the guide’s highlights keep their colours and contrast in both schemes', async ({ page }) => {
  for (const colorScheme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme })
    const palette = colorScheme === 'light'
      ? { accent: '#0b67a9', tint: '#e3f0fd', value: '#23643f' }
      : { accent: '#7dbdfa', tint: '#1a3248', value: '#88d9a5' }
    const found = await page.evaluate(() => {
      const context = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
      const rgba = css => { context.clearRect(0, 0, 1, 1); context.fillStyle = css; context.fillRect(0, 0, 1, 1); return [...context.getImageData(0, 0, 1, 1).data] }
      const hex = rgb => '#' + rgb.slice(0, 3).map(v => v.toString(16).padStart(2, '0')).join('')
      const luminance = rgb => rgb.slice(0, 3).map(v => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4 })
        .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0)
      const behind = el => { const fill = rgba(getComputedStyle(el).backgroundColor); return fill[3] === 255 ? fill : behind(el.parentElement) }
      return ['.nav a[aria-current]', '.tokens dt', '.source .markup', '.source .value'].map(selector => {
        const el = document.querySelector(selector), text = rgba(getComputedStyle(el).color)
        const background = behind(el)
        const [dark, light] = [luminance(text), luminance(background)].sort((a, b) => a - b)
        return { selector, colour: hex(text), fill: hex(background), contrast: (light + 0.05) / (dark + 0.05) }
      })
    })
    for (const { selector, colour, fill, contrast } of found) {
      const label = `${colorScheme} ${selector}`
      expect(contrast, label).toBeGreaterThanOrEqual(4.5)
      expect(colour, label).toBe(selector === '.source .value' ? palette.value : palette.accent)
      if (selector === '.nav a[aria-current]') expect(fill, label).toBe(palette.tint)
    }
  }
})

test('the guide’s sliders keep a usable track and a steady row, and work from the keyboard', async ({ page }) => {
  test.setTimeout(120_000)
  const unit = { gap: 'rem', 'grid-width': 'px', 'column-min': 'rem' }
  for (const root of ['', '200%']) for (const width of [320, 363, 375, 816, 817, 1280]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto(guide)
    await page.evaluate(root => document.documentElement.style.fontSize = root, root)
    for (const id of Object.keys(unit)) {
      const label = (root || '100%') + ' ' + width + ' ' + id
      // Every value the slider can take, or a spread of them for the width, with its row's geometry at each.
      const found = await page.evaluate(([id, unit]) => {
        const input = document.getElementById(id)
        const output = input.parentElement.querySelector('output')
        const [min, max, step] = [input.min, input.max, input.step || 1].map(Number)
        const values = new Set([min, max])
        for (let value = min; value <= max; value += Math.max(step, (max - min) / 40)) values.add(Math.round(value / step) * step)
        const apart = (a, b) => a.right <= b.left + 0.5 || b.right <= a.left + 0.5 || a.bottom <= b.top + 0.5 || b.bottom <= a.top + 0.5
        const chapter = input.closest('.chapter').getBoundingClientRect()
        const start = input.value
        const rows = [...values].map(value => {
          input.value = value
          input.dispatchEvent(new Event('input'))
          const parts = [input.labels[0], input, output].map(el => el.getBoundingClientRect())
          return { shown: output.value === input.value + unit, track: [parts[1].left, parts[1].top, parts[1].width].map(Math.round),
            row: Math.round(input.parentElement.getBoundingClientRect().height),
            apart: apart(parts[0], parts[1]) && apart(parts[1], parts[2]) && apart(parts[0], parts[2]),
            inside: parts.every(box => box.left >= chapter.left - 0.5 && box.right <= chapter.right + 0.5),
            scroll: document.documentElement.scrollWidth - document.documentElement.clientWidth }
        })
        input.value = start
        input.dispatchEvent(new Event('input'))
        return { name: input.labels[0].textContent, for: output.htmlFor.value, rows }
      }, [id, unit[id]])
      // The label names the slider and the output reports it, wherever each one wraps.
      expect(found.name.length, label).toBeGreaterThan(2)
      expect(found.for, label).toBe(id)
      const first = found.rows[0]
      expect(first.track[2], label).toBeGreaterThanOrEqual(80)
      // The track, the row and everything in it hold still through the whole range.
      expect(found.rows, label).toEqual(found.rows.map(() => ({ ...first, shown: true, apart: true, inside: true, scroll: 0 })))
      const slider = page.locator('#' + id)
      const before = await slider.inputValue()
      await slider.focus()
      await page.keyboard.press(id === 'grid-width' ? 'ArrowLeft' : 'ArrowRight')
      const after = await slider.inputValue()
      expect(after, label).not.toBe(before)
      await expect(page.locator(`output[for="${id}"]`), label).toHaveText(after + unit[id])
    }
  }
})

test('following a chapter link brings its heading clear of the sticky bar and navigation', async ({ page }) => {
  test.setTimeout(120_000)
  for (const root of ['', '200%']) for (const [width, height] of [[320, 680], [816, 390], [817, 390], [1280, 800]]) {
    await page.setViewportSize({ width, height })
    await page.goto(guide)
    await page.evaluate(root => document.documentElement.style.fontSize = root, root)
    const count = await page.locator('.nav a').count()
    for (let i = 0; i < count; i++) {
      const link = page.locator('.nav a').nth(i)
      await link.focus()
      await page.keyboard.press('Enter')
      await page.evaluate(() => new Promise(requestAnimationFrame))
      const found = await link.evaluate(link => {
        const box = el => el.getBoundingClientRect()
        const [nav, main] = [box(document.querySelector('.nav')), box(document.querySelector('main'))]
        const strip = nav.left < main.right && nav.right > main.left
        // The bar covers the top, and the navigation below it too where it is a strip.
        const chrome = strip ? nav.bottom : box(document.querySelector('.bar')).bottom
        return { clear: box(document.querySelector(link.hash + ' > h2')).top - chrome, current: link.hasAttribute('aria-current') }
      })
      const label = (root || '100%') + ' ' + width + 'x' + height + ' link ' + i
      expect(found.clear, label).toBeGreaterThanOrEqual(0)
      expect(found.current, label).toBe(true)
    }
  }
})

test('the guide’s outline never skips a level on the way down, with or without scripting', async ({ page, browser }) => {
  const outline = page => page.evaluate(() => [...document.querySelectorAll('h1, h2, h3, h4, h5, h6')]
    .map(heading => ({ level: +heading.localName[1], text: heading.textContent.trim(), chapter: heading.closest('.chapter')?.id })))
  const bare = await browser.newPage({ javaScriptEnabled: false })
  await bare.goto(guide)
  for (const [label, found] of [['script', await outline(page)], ['no script', await outline(bare)]]) {
    // Every chapter, its parts and the headings inside its examples take part.
    expect(found.filter(heading => heading.level === 2).length, label).toBeGreaterThan(8)
    expect(found.filter(heading => heading.level === 4).length, label).toBeGreaterThan(8)
    // HTML elements shows each level once, in order.
    const scale = found.filter(h => h.chapter === 'html' && /^Heading [1-6]$/.test(h.text))
    expect(scale, label).toEqual([1, 2, 3, 4, 5, 6].map(level => ({ chapter: 'html', level, text: 'Heading ' + level })))
    const skips = found.flatMap((heading, i) => i && heading.level > found[i - 1].level + 1
      ? [`h${found[i - 1].level} → h${heading.level} ${heading.text}`] : [])
    expect(skips, label).toEqual([])
    expect(found.filter(h => h.chapter === 'cards').map(h => [h.level, h.text]), label).toEqual([
      [2, 'Cards'], [3, 'A local override'], [4, 'Lisbon'], [4, 'Porto'], [3, 'Links and controls'],
    ])
  }
  const sources = await page.locator('#cards .source code').allTextContents()
  expect(sources[0]).toContain('<h4>Lisbon</h4>')
  expect(sources[0]).toContain('<h4>Porto</h4>')
  expect(sources.join('')).not.toContain('<h3')
  await bare.close()
})

// The guide from a stand-in origin, so every mode loads the same way. The options apply to the next load: a root font
// size written into the markup, as a reader's enlarged text is in place before the page lays out, and a policy that
// blocks every script while the browser keeps scripting on.
async function serve(page, blocked = false) {
  const options = { root: '' }
  await page.route('http://alma.test/**', route => {
    const file = new URL(route.request().url()).pathname.slice(1)
    if (file === 'alma.css') return route.fulfill({ body: readFileSync(join(__dirname, '../alma.css')), contentType: 'text/css' })
    if (file !== 'styleguide.html') return route.abort()
    let html = readFileSync(join(__dirname, '../styleguide.html'), 'utf8')
    if (options.root) html = html.replace('<html lang="en">', `<html lang="en" style="font-size: ${options.root}">`)
    return route.fulfill({ body: html, contentType: 'text/html', headers: blocked ? { 'content-security-policy': "script-src 'none'" } : {} })
  })
  return options
}

// How far a chapter's heading clears the sticky chrome above it and the window's bottom.
const landing = hash => {
  const heading = document.querySelector(hash + ' > h2').getBoundingClientRect()
  const chrome = Math.max(...[...document.querySelectorAll('.bar, .nav')].map(part => part.getBoundingClientRect())
    .filter(part => part.left < heading.right && part.right > heading.left).map(part => part.bottom))
  return { top: heading.top - chrome, bottom: innerHeight - heading.bottom }
}

// The documentation tools, with their labels and readouts, and the notes that mention them.
const tools = () => {
  const shown = el => el.getClientRects().length > 0
  const controls = [...document.querySelectorAll('[data-scheme], .picker input, #gap, #grid-width, #column-min')]
  const parts = [...document.querySelectorAll('.switch, .picker, .spacing, .grid-controls')].flatMap(part => [part, ...part.querySelectorAll('*')])
  const link = getComputedStyle(document.querySelector('.source-link'))
  const text = selector => document.querySelector(selector).innerText.replace(/\s+/g, ' ').trim()
  return { controls: controls.length, shownControls: controls.filter(shown).length, shownParts: parts.filter(shown).length,
    sources: document.querySelectorAll('.source').length,
    divider: link.borderLeftWidth + ' ' + link.paddingLeft, intro: text('.intro p'), colours: text('#colours .note'),
    composition: text('#composition .note'), grid: text('#grid .note'),
    scroll: document.documentElement.scrollWidth - document.documentElement.clientWidth }
}

test('without the guide’s script, its documentation tools leave no false cue or inert control', async ({ page, browser, browserName }) => {
  test.setTimeout(240_000)
  const bare = await browser.newPage({ javaScriptEnabled: false })
  const blocked = await browser.newPage()
  // WebKit on macOS skips a native colour input. Compare against this browser's own Tab order.
  await page.goto('about:blank')
  await page.setContent('<button>Start</button><input type="color"><button>End</button>')
  await page.locator('button').first().focus()
  await page.keyboard.press(next(browserName))
  const colourStop = await page.evaluate(() => document.activeElement.type === 'color')
  const views = [['no script', bare, await serve(bare)], ['blocked', blocked, await serve(blocked, true)], ['script', page, await serve(page)]]
  const url = 'http://alma.test/styleguide.html'
  // The browser lands on a fragment after layout, and WebKit can land a moment later. The guide's script needs two frames.
  const arrive = async (view, mode, hash, label) => {
    if (mode === 'script') await settle(view)
    // The least room above or below the heading, which is negative when the heading is under the chrome or past the bottom.
    await expect.poll(async () => { const { top, bottom } = await view.evaluate(landing, hash); return Math.min(top, bottom) },
      { message: label + ' ' + hash, timeout: 2000 }).toBeGreaterThanOrEqual(-0.5)
    if (mode !== 'script') return expect(view.locator('.nav [aria-current]'), label).toHaveCount(0)
    await expect(view.locator('.nav a[aria-current]'), label).toHaveAttribute('href', hash)
    expect(await view.locator('.nav a[aria-current]').evaluate(navHidden), label + ' marker ' + hash).toBeLessThanOrEqual(0.5)
  }
  for (const [mode, view, options] of views) for (const [width, root] of [[320, '200%'], [1280, '']]) for (const scheme of ['light', 'dark']) {
    const label = [mode, width, root || '100%', scheme].join(' ')
    options.root = root
    await view.emulateMedia({ colorScheme: scheme })
    await view.setViewportSize({ width, height: 840 })
    // A fresh load each time, as a repeated fragment would only scroll the page already open.
    await view.goto('about:blank')
    await view.goto(url + '#grid')
    expect(await view.evaluate(() => getComputedStyle(document.documentElement).fontSize), label).toBe(root ? '32px' : '16px')
    await arrive(view, mode, '#grid', label)
    const found = await view.evaluate(tools)
    expect(found.controls, label).toBe(7)
    expect(found.scroll, label).toBe(0)
    // The page follows the system scheme with or without the script.
    expect(await view.evaluate(() => getComputedStyle(document.body).backgroundColor), label).toBe(scheme === 'dark' ? 'rgb(25, 25, 23)' : 'rgb(255, 254, 250)')
    // The gap and the grid's minimum are explained as CSS in their own chapters.
    expect(found.composition, label).toContain('Adjust --alma-gap on the stack.')
    if (mode === 'script') {
      // Every tool shows, with the words that point to it.
      expect(found.shownControls, label).toBe(7)
      expect(found.sources, label).toBeGreaterThan(0)
      expect(found.divider, label).toBe(width > 540 ? '1px 22px' : '1px 12px')
      expect(found.intro, label).toBe('Explore Alma’s styles and copy the HTML.')
      expect(found.colours, label).toMatch(/^Pick a colour, then hover and press the button\. Dark labels take a tint/)
      expect(found.grid, label).toContain('Resize the preview or change --alma-column-min.')
    } else {
      // The tools and the divider beside View CSS disappear. The notes keep what still applies.
      expect(found.sources, label).toBe(0)
      expect(found.shownControls, label).toBe(0)
      expect(found.shownParts, label).toBe(0)
      expect(found.divider, label).toBe('0px 0px')
      expect(found.intro, label).toBe('Explore Alma’s styles.')
      expect(found.colours, label).toMatch(/^Hover and press the button\. Dark labels take a tint from the background\. Darker buttons use white text\.$/)
      expect(found.grid, label).toContain('Set --alma-column-min on the grid to change that width. The last row stays aligned with the first.')
      expect(found.grid, label).not.toMatch(/resize/i)
    }
    // Follow a chapter link with the keyboard in both schemes.
    await view.locator('.nav a[href="#page"]').focus()
    await view.keyboard.press('Enter')
    await expect(view, label).toHaveURL(/#page$/)
    await arrive(view, mode, '#page', label)
    if (scheme === 'dark') continue

    // From the bar, the keyboard reaches the navigation and the examples' own fields, and a tool only with the script.
    await view.evaluate(() => document.querySelector('.brand').focus())
    const stops = []
    for (let i = 0; i < 150; i++) {
      await view.keyboard.press(next(browserName))
      const stop = await view.evaluate(() => {
        const el = document.activeElement
        return el === document.body ? null : { name: el.id || el.getAttribute('aria-label') || el.getAttribute('href') || el.tagName,
          tool: !!el.closest('.switch, .picker, .spacing, .grid-controls') }
      })
      if (!stop || stop.name === stops[0]?.name) break
      stops.push(stop)
    }
    const names = stops.map(stop => stop.name)
    expect(names[0], label).toBe(mode === 'script' ? 'Light' : 'View CSS')
    for (const own of ['View CSS', '#html', '#grid', '#properties', 'name', 'city', 'message', 'email']) expect(names, label + ' ' + own).toContain(own)
    const reached = ['Light', 'Follow system', 'Dark', ...(colourStop ? ['INPUT'] : []), 'gap', 'grid-width', 'column-min']
    expect(stops.filter(stop => stop.tool).map(stop => stop.name), label + ' tools').toEqual(mode === 'script' ? reached : [])
    if (mode !== 'script') {
      // The examples' own fields still work.
      await view.locator('#name').fill('Ada')
      await expect(view.locator('#name'), label).toHaveValue('Ada')
      await view.locator('#city').selectOption({ index: 1 })
      expect(await view.locator('#city').evaluate(select => select.selectedIndex), label).toBe(1)
    }
  }

  // With the script, Home on the width slider resizes the preview and its readout.
  const preview = page.locator('#grid > .example:not([data-recipe]) > .preview')
  const full = await preview.evaluate(el => el.getBoundingClientRect().width)
  await page.locator('#grid-width').focus()
  await page.keyboard.press('Home')
  await expect(page.locator('output[for="grid-width"]')).toHaveText('160px')
  expect(await preview.evaluate(el => el.getBoundingClientRect().width)).toBeLessThan(full)
  await bare.close()
  await blocked.close()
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

// Where each example's source sits, how many columns the Grid chapter's cards take, and whether the navigation is a sidebar.
const layout = () => {
  const box = el => el.getBoundingClientRect()
  const [nav, main] = [box(document.querySelector('.nav')), box(document.querySelector('main'))]
  return { sidebar: nav.right <= main.left + 0.5,
    chapter: box(document.querySelector('#buttons')).width / parseFloat(getComputedStyle(document.documentElement).fontSize),
    cards: getComputedStyle(document.querySelector('#grid > .example:not([data-recipe]) > .preview > .grid')).gridTemplateColumns.split(' ').length,
    examples: [...document.querySelectorAll('.example')].map(example => {
      // A recipe has two sources, its HTML and then its author CSS.
      const [preview, sources] = [example.querySelector(':scope > .preview'), [...example.querySelectorAll(':scope > .source')]]
      const [source, styles] = [sources[0], sources.map(source => getComputedStyle(source))]
      return { wide: example.matches('.wide'), id: example.closest('.chapter').id,
        // The Grid preview has its own width slider. With scripting, measure the source panes.
        fill: example.clientWidth > 0 && (sources.length ? sources : [preview]).every(pane => Math.abs(box(pane).width - example.clientWidth) <= 0.5),
        beside: !!source && box(source).left >= box(preview).right - 0.5 && box(source).top < box(preview).bottom,
        divider: styles.map(style => [style.borderTopWidth, style.borderLeftWidth]),
        corners: styles.map(style => [style.borderTopRightRadius, style.borderBottomLeftRadius]) }
    }),
    scroll: document.documentElement.scrollWidth - document.documentElement.clientWidth }
}

// A source sits beside its example only where its chapter has 47rem, and a wide example always keeps it below.
// The divider and the rounded corners follow it. One comparison covers every example.
function expectSources(found, label) {
  // Sources below their example follow one another, and only the last rounds the frame's lower corners.
  const expected = found.examples.map(({ id, wide, divider }) => {
    const beside = found.chapter >= 47 && !wide
    return { id, wide, fill: !beside, beside, divider: divider.map(() => beside ? ['0px', '1px'] : ['1px', '0px']),
      corners: divider.map((_, i) => beside ? ['14px', '0px'] : ['0px', i === divider.length - 1 ? '14px' : '0px']) }
  })
  expect(found.examples.every(({ divider }) => divider.length === 1 || divider.length === 2), label).toBe(true)
  expect(found.examples, label).toEqual(expected)
}
// Examples inside a closed disclosure have no layout until it opens.
const openAll = page => page.evaluate(() => { for (const details of document.querySelectorAll('.chapter details')) details.open = true })

test('the guide follows real font preferences and its layout changes keep their order', async ({ browserName }) => {
  test.skip(browserName === 'webkit', 'Playwright’s WebKit has no default font size setting to drive')
  test.setTimeout(180_000)
  for (const size of [20, 32]) await withFontPreference(browserName, size, async browser => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } })
    const page = await context.newPage()
    // 51em is where the navigation becomes a sidebar. The chapter is widest just before it.
    const change = 51 * size
    for (const width of [...new Set([320, 390, 800, 801, 1030, 1031, 1280, change, change + 1, 1440, 1700])].sort((a, b) => a - b)) {
      await page.setViewportSize({ width, height: 900 })
      await page.goto(guide)
      await openAll(page)
      const text = await sizes(page)
      const found = await page.evaluate(layout)
      const more = await page.evaluate(() => {
        const box = selector => document.querySelector(selector).getBoundingClientRect()
        return { clear: box('.actions').left - box('.brand').right,
          button: parseFloat(getComputedStyle(document.querySelector('#buttons .button')).fontSize),
          // Lines of text in the first link, without its padding.
          navLinkLines: (({ height }, style) => Math.round((height - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom)) / parseFloat(style.lineHeight)))(
            box('.nav a'), getComputedStyle(document.querySelector('.nav a'))) }
      })
      const label = size + 'px ' + width
      // The examples and the guide's own text both follow the reader.
      expect(more.button, label).toBe(size)
      expect(text.note, label).toBeCloseTo(size * 15 / 16, 1)
      expect(text.source, label).toBeCloseTo(size * 13 / 16, 1)
      expect(text.navLink, label).toBeCloseTo(size * (found.sidebar ? 15 : 14) / 16, 1)
      // Layout changes are in em, so a larger preference moves them out as zoom would.
      expect(found.sidebar, label).toBe(width > change)
      expectSources(found, label)
      if (width === change) expect(found.chapter, label).toBeLessThan(47)
      if (width >= change && width <= change + 1) expect(found.cards, label).toBe(2)
      expect(more.navLinkLines, label).toBe(1)
      expect(more.clear, label).toBeGreaterThanOrEqual(0)
      expect(found.scroll, label).toBe(0)
    }
    await context.close()
  })
})

test('each chapter places its sources by its own width, in one direction as the window widens', async ({ page, browser }) => {
  test.setTimeout(120_000)
  // Widen the window a few pixels at a time across every layout change, including both sides of each.
  const widths = new Set([800, 801, 816, 817, 1030, 1031, 1071, 1072])
  for (let width = 320; width <= 1700; width += 6) widths.add(width)
  await openAll(page)
  let before
  for (const width of [...widths].sort((a, b) => a - b)) {
    await page.setViewportSize({ width, height: 900 })
    const found = await page.evaluate(layout)
    const label = String(width)
    expectSources(found, label)
    expect(found.scroll, label).toBe(0)
    // Neither the sources nor the cards go back to fewer columns once they have more.
    const beside = found.examples.some(example => example.beside)
    if (before) {
      expect(beside || !before.beside, label).toBe(true)
      expect(found.cards, label).toBeGreaterThanOrEqual(before.cards)
    }
    before = { beside, cards: found.cards }
  }
  expect(before.beside).toBe(true)

  // At a fixed window the chapter's own width decides, in rem, whatever the root size.
  await page.setViewportSize({ width: 1700, height: 900 })
  for (const root of ['', '125%']) for (const [width, beside] of [['calc(47rem - 1px)', false], ['47rem', true]]) {
    await page.evaluate(([root, width]) => {
      document.documentElement.style.fontSize = root
      document.querySelector('#buttons').style.width = width
    }, [root, width])
    const found = await page.evaluate(() => {
      const example = document.querySelector('#buttons .example')
      return example.querySelector('.source').getBoundingClientRect().left >= example.querySelector('.preview').getBoundingClientRect().right - 0.5
    })
    expect(found, (root || '100%') + ' ' + width).toBe(beside)
  }

  // Without scripting there is no source, and each example fills its frame at any width.
  const bare = await browser.newPage({ javaScriptEnabled: false })
  await bare.goto(guide)
  await openAll(bare)
  for (const width of [375, 1280, 1700]) {
    await bare.setViewportSize({ width, height: 900 })
    const found = await bare.evaluate(layout)
    expect(found.examples.length).toBeGreaterThan(20)
    expect(found.examples.filter(example => !example.fill || example.divider.length).map(example => example.id), String(width)).toEqual([])
  }
  await bare.close()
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

// How far a navigation link, and its indicator while it has focus, lies outside the navigation's scrollport or the window.
const navHidden = el => {
  const style = getComputedStyle(el)
  const reach = el !== document.activeElement || style.outlineStyle === 'none' ? 0 : parseFloat(style.outlineWidth) + Math.max(0, parseFloat(style.outlineOffset))
  const box = el.getBoundingClientRect()
  const nav = el.closest('.nav')
  const frame = nav.getBoundingClientRect()
  const left = frame.left + nav.clientLeft, top = frame.top + nav.clientTop
  const view = document.documentElement
  return Math.max(left - box.left, box.right - left - nav.clientWidth, top - box.top, box.bottom - top - nav.clientHeight,
    -box.left, box.right - view.clientWidth, -box.top, box.bottom - view.clientHeight) + reach
}
// Records every way the guide's script could move the window, so native reflow can be told apart from a correction.
const watchWindow = page => page.evaluate(() => {
  const moves = window.windowMoves = []
  for (const name of ['scroll', 'scrollTo', 'scrollBy']) {
    const original = window[name]
    window[name] = function (...args) { moves.push(name); return original.apply(this, args) }
  }
  const into = Element.prototype.scrollIntoView
  Element.prototype.scrollIntoView = function (...args) { moves.push('scrollIntoView'); return into.apply(this, args) }
  for (const name of ['scrollTop', 'scrollLeft']) {
    const own = Object.getOwnPropertyDescriptor(Element.prototype, name)
    for (const root of [document.documentElement, document.body]) Object.defineProperty(root, name, {
      configurable: true, get() { return own.get.call(this) }, set(value) { moves.push(name); own.set.call(this, value) },
    })
  }
})

test('a change of layout keeps the navigation’s focused or current link in view without moving the page', async ({ page, browserName }) => {
  test.setTimeout(120_000)
  const properties = page.locator('.nav a[href="#properties"]')
  const state = () => page.evaluate(() => ({ y: scrollY, hash: location.hash, active: document.activeElement.getAttribute('href'),
    current: document.querySelector('.nav [aria-current]').getAttribute('href'), moves: window.windowMoves }))
  // The link with focus, which Chromium drops on following a fragment, or else the current chapter's.
  const shown = () => page.locator('.nav a:focus, .nav:not(:has(a:focus)) a[aria-current]').evaluate(navHidden)
  // A new width reflows the page, which can bring another chapter under the marker, and WebKit's own focus scrolling
  // can leave the window a few pixels down. Only the browser may move the window, and a window at the top stays there.
  const still = (before, reflow) => ({ ...before, y: before.y ? expect.any(Number) : 0, ...reflow && { current: expect.any(String) } })
  const open = async (size, root) => {
    await page.setViewportSize(size)
    await page.goto(guide)
    await page.evaluate(root => document.documentElement.style.fontSize = root, root)
    await settle(page)
  }
  const keyboard = async () => {
    await page.locator('.nav a[href="#grid"]').focus()
    await page.keyboard.press(next(browserName))
    await expect(properties).toBeFocused()
    await settle(page)
  }
  // The strip and the short sidebar, in both directions.
  for (const root of ['', '200%']) for (const [from, to] of [[{ width: 817, height: 740 }, { width: 816, height: 740 }], [{ width: 816, height: 740 }, { width: 817, height: 390 }]]) {
    const label = (root || '100%') + ' ' + from.width + 'x' + from.height + ' to ' + to.width + 'x' + to.height

    // Keyboard focus on a link other than the current chapter's wins, and its whole indicator shows.
    await open(from, root)
    await keyboard()
    await watchWindow(page)
    const focused = await state()
    expect(focused.current, label).toBe('#html')
    await page.setViewportSize(to)
    await settle(page)
    expect(await properties.evaluate(navHidden), label + ' focused').toBeLessThanOrEqual(0.5)
    expect(await state(), label + ' focused').toEqual(still(focused))

    // After following a link with Enter, its link stays in view however the page reflows.
    await open(from, root)
    await keyboard()
    await page.keyboard.press('Enter')
    await expect(properties).toHaveAttribute('aria-current', 'location')
    await settle(page)
    await watchWindow(page)
    const followed = await state()
    await page.setViewportSize(to)
    await settle(page)
    expect(await shown(), label + ' followed').toBeLessThanOrEqual(0.5)
    expect(await state(), label + ' followed').toEqual(still(followed, true))

    // With no focus in the navigation, the current chapter's link comes into view.
    await open(from, root)
    await page.evaluate(() => document.querySelector('#properties').scrollIntoView())
    await expect(properties).toHaveAttribute('aria-current', 'location')
    await settle(page)
    await watchWindow(page)
    const reading = await state()
    await page.setViewportSize(to)
    await settle(page)
    expect(await shown(), label + ' reading').toBeLessThanOrEqual(0.5)
    expect(await state(), label + ' reading').toEqual(still(reading, true))
  }
})

// How far a box, with its indicator while it has focus, clears the sticky chrome over it and the window's bottom.
const clearance = el => {
  const style = getComputedStyle(el)
  const reach = el !== document.activeElement || style.outlineStyle === 'none' ? 0 : parseFloat(style.outlineWidth) + Math.max(0, parseFloat(style.outlineOffset))
  const box = el.getBoundingClientRect()
  const chrome = Math.max(0, ...[...document.querySelectorAll('.bar, .nav')].map(part => part.getBoundingClientRect())
    .filter(part => part.left < box.right && part.right > box.left).map(part => part.bottom))
  return { top: box.top - reach - chrome, bottom: innerHeight - box.bottom - reach, at: box.top, height: box.height }
}
// Everything a change of text size must leave alone, and any loop the guide's observers report.
const untouched = () => ({ hash: location.hash, history: history.length, y: scrollY > 0, errors: window.loopErrors,
  active: document.activeElement.id || document.activeElement.getAttribute('href') || document.activeElement.tagName })
// Marks what the reader sees first, just below the chrome.
const firstRead = () => {
  const main = document.querySelector('main').getBoundingClientRect()
  const chrome = document.querySelector(innerWidth > 816 ? '.bar' : '.nav').getBoundingClientRect().bottom
  document.querySelector('[data-read]')?.removeAttribute('data-read')
  const y = chrome + 10
  const hit = document.elementFromPoint(main.left + main.width / 2, y)
  // At 817px the midpoint falls in the gap between two cards. Track the first card on that line,
  // since the grid itself can be several windows tall after the text grows.
  const card = hit.matches('.grid') && [...hit.children].find(child => {
    const box = child.getBoundingClientRect()
    return box.top <= y && box.bottom > y
  })
  const target = card || hit
  target.dataset.read = ''
  return '[data-read]'
}
const reportLoops = page => page.addInitScript(() => { window.loopErrors = []; addEventListener('error', event => loopErrors.push(event.message)) })

test('text resized after loading keeps a landed heading, the reader’s place and keyboard focus, in both directions', async ({ page, browserName }) => {
  test.setTimeout(180_000)
  await reportLoops(page)
  const root = async size => { await page.evaluate(size => document.documentElement.style.fontSize = size, size); await settle(page); await settle(page) }
  const land = async (size, hash = '#grid') => {
    await page.setViewportSize(size)
    await page.goto('about:blank')
    await page.goto(guide + hash)
    await settle(page)
    await settle(page)
  }
  const heading = selector => page.locator(selector).evaluate(clearance)
  const current = async () => {
    const link = page.locator('.nav a:focus, .nav:not(:has(a:focus)) a[aria-current]')
    return [await link.getAttribute('href'), await link.evaluate(navHidden)]
  }
  for (const size of [{ width: 320, height: 840 }, { width: 817, height: 840 }, { width: 1280, height: 800 }]) {
    const label = size.width + 'x' + size.height

    // Opening #grid, the heading lands where the new scroll padding puts it, both ways, and its link shows.
    await land(size)
    const landed = await heading('#grid > h2')
    const before = await page.evaluate(untouched)
    for (const [to, scale] of [['200%', 2], ['', 1]]) {
      await root(to)
      const found = await heading('#grid > h2')
      expect(found.top, label + ' landed ' + scale).toBeGreaterThanOrEqual(0)
      expect(Math.abs(found.at - scale * landed.at), label + ' landed ' + scale).toBeLessThanOrEqual(1)
      const [link, hidden] = await current()
      expect(link, label + ' landed ' + scale).toBe('#grid')
      expect(hidden, label + ' landed ' + scale).toBeLessThanOrEqual(0.5)
      expect(await page.evaluate(untouched), label + ' landed ' + scale).toEqual(before)
    }

    // A reader who has moved on from the fragment keeps what they were reading: 450px into the chapter, the grid's
    // controls just below the chrome, or a later heading. The window never returns to the fragment's heading.
    for (const [name, selector, move] of [['450px in', null, 450], ['controls', '.grid-controls', 30], ['filtered', '#grid-filtered', 100]]) {
      await land(size)
      await page.evaluate(([selector, move]) => {
        if (selector) scrollBy(0, document.querySelector(selector).getBoundingClientRect().top - parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) - move)
        else scrollBy(0, move)
      }, [selector, move])
      await settle(page)
      const target = selector || await page.evaluate(firstRead)
      const start = await heading(target)
      const reading = await page.evaluate(untouched)
      for (const [to, scale] of [['200%', 2], ['', 1]]) {
        await root(to)
        const found = await heading(target)
        const at = label + ' ' + name + ' ' + scale
        // Still in view, and a named part still shows whole.
        expect(Math.min(found.top, found.bottom) + found.height, at).toBeGreaterThan(0)
        if (selector) {
          expect(found.top, at).toBeGreaterThanOrEqual(0)
          expect(found.bottom, at).toBeGreaterThanOrEqual(0)
        }
        // Text partly scrolled past can wrap differently at each size, so it returns to within a line.
        if (scale === 1) expect(Math.abs(found.at - start.at), at + ' returns').toBeLessThanOrEqual(16)
        expect((await heading('#grid > h2')).top, at + ' fragment').toBeLessThan(0)
        const [link, hidden] = await current()
        expect(link, at).toBe('#grid')
        expect(hidden, at).toBeLessThanOrEqual(0.5)
        expect(await page.evaluate(untouched), at).toEqual(reading)
      }
    }

    // A slider with keyboard focus keeps its whole indicator in view.
    await land(size)
    await page.locator('#column-min').focus()
    await page.keyboard.press(back(browserName))
    await expect(page.locator('#grid-width')).toBeFocused()
    await settle(page)
    const focused = await page.evaluate(untouched)
    for (const scale of ['200%', '']) {
      await root(scale)
      const found = await heading('#grid-width')
      expect(Math.min(found.top, found.bottom), label + ' slider ' + scale).toBeGreaterThanOrEqual(-0.5)
      expect(await page.evaluate(untouched), label + ' slider ' + scale).toEqual(focused)
    }

    // A navigation link with keyboard focus keeps its indicator in view, and the page its heading.
    await land(size)
    await page.locator('.nav a[href="#popovers"]').focus()
    await page.keyboard.press(next(browserName))
    await expect(page.locator('.nav a[href="#page"]')).toBeFocused()
    await settle(page)
    // In the strip Chromium and WebKit move the window as the link takes focus, so the heading may have left.
    const nav = await page.evaluate(untouched)
    const read = await page.evaluate(firstRead)
    const top = await heading(read)
    for (const [to, scale] of [['200%', 2], ['', 1]]) {
      await root(to)
      const [link, hidden] = await current()
      expect(link, label + ' nav ' + scale).toBe('#page')
      expect(hidden, label + ' nav ' + scale).toBeLessThanOrEqual(0.5)
      const found = await heading(read)
      expect(Math.min(found.top, found.bottom) + found.height, label + ' nav ' + scale).toBeGreaterThan(0)
      if (scale === 1) expect(Math.abs(found.at - top.at), label + ' nav returns').toBeLessThanOrEqual(16)
      expect(await page.evaluate(untouched), label + ' nav ' + scale).toEqual(nav)
    }

    // At the top the window stays there, and a root rule that keeps the size moves nothing.
    await land(size, '')
    await watchWindow(page)
    for (const to of ['200%', '', '16px', '100%']) {
      await root(to)
      expect(await page.evaluate(() => [scrollY, window.loopErrors, window.windowMoves]), label + ' top ' + to).toEqual([0, [], []])
    }
    // Nor does reading, a slider, a resize or a followed link.
    await land(size)
    await watchWindow(page)
    for (const to of ['16px', '100%', '']) await root(to)
    await page.mouse.move(size.width / 2, size.height / 2)
    await page.mouse.wheel(0, 300)
    await page.locator('#grid-width').click()
    for (const key of ['ArrowLeft', 'ArrowLeft', 'End']) await page.keyboard.press(key)
    await page.setViewportSize({ width: size.width + 1, height: size.height - 40 })
    await settle(page)
    await page.locator('.nav a[href="#properties"]').click()
    await expect(page).toHaveURL(/#properties$/)
    await settle(page)
    expect(await page.evaluate(() => [window.windowMoves, window.loopErrors]), label + ' same size').toEqual([[], []])
  }
})

test('text resized after loading follows a later fragment, keeps a focused control that shows and leaves one the reader left', async ({ page }) => {
  test.setTimeout(120_000)
  await reportLoops(page)
  const settled = async () => { await settle(page); await settle(page) }
  const root = async size => { await page.evaluate(size => document.documentElement.style.fontSize = size, size); await settled() }
  const land = async size => {
    await page.setViewportSize(size)
    await page.goto('about:blank')
    await page.goto(guide + '#grid')
    await settled()
  }
  // Where a chapter's heading sits against the chrome and the root's scroll padding, and which link is current.
  const arrived = hash => page.evaluate(hash => {
    const heading = document.querySelector(hash + ' > h2').getBoundingClientRect()
    const chrome = document.querySelector(innerWidth > 816 ? '.bar' : '.nav').getBoundingClientRect().bottom
    return { url: location.hash, current: document.querySelector('.nav [aria-current]').hash, clear: heading.top - chrome,
      off: Math.abs(heading.top - parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)) }
  }, hash)

  // A fragment followed in the same task as the text change, in either order, lands, and so it does as the text returns.
  for (const size of [{ width: 320, height: 840 }, { width: 817, height: 840 }, { width: 1280, height: 800 }]) {
    for (const first of ['text', 'fragment']) {
      const label = size.width + 'x' + size.height + ' ' + first + ' first'
      await land(size)
      await page.evaluate(first => {
        if (first === 'fragment') location.hash = '#inputs'
        document.documentElement.style.fontSize = '200%'
        if (first === 'text') location.hash = '#inputs'
      }, first)
      await settled()
      for (const to of ['200%', '']) {
        if (!to) await root(to)
        const found = await arrived('#inputs')
        expect([found.url, found.current], label + ' ' + to).toEqual(['#inputs', '#inputs'])
        expect(found.clear, label + ' ' + to).toBeGreaterThanOrEqual(0)
        expect(found.off, label + ' ' + to).toBeLessThanOrEqual(1)
      }
      // Reading on into that chapter, the text's next change keeps the reader there, not at its heading.
      await page.mouse.move(size.width / 2, size.height / 2)
      await page.mouse.wheel(0, 450)
      await settled()
      await root('200%')
      expect((await arrived('#inputs')).clear, label + ' reading on').toBeLessThan(0)
      expect(await page.evaluate(() => window.loopErrors), label).toEqual([])
    }
  }

  // A slider whose whole indicator shows above the landing line keeps showing it, both ways.
  for (const size of [{ width: 817, height: 390 }, { width: 1280, height: 840 }]) {
    const label = size.width + 'x' + size.height
    await land(size)
    const slider = page.locator('#grid-width')
    await slider.press('ArrowLeft')
    await settled()
    await page.evaluate(() => scrollBy(0, document.querySelector('#grid-width').getBoundingClientRect().top - document.querySelector('.bar').getBoundingClientRect().bottom - 7))
    await settled()
    const start = await slider.evaluate(clearance)
    expect(Math.min(start.top, start.bottom), label + ' shows').toBeGreaterThanOrEqual(-0.5)
    for (const to of ['200%', '']) {
      await root(to)
      await expect(slider, label + ' ' + to).toBeFocused()
      const found = await slider.evaluate(clearance)
      expect(Math.min(found.top, found.bottom), label + ' ' + to).toBeGreaterThanOrEqual(-0.5)
    }
    // Once the reader scrolls well past it, the page keeps what they read and leaves the slider behind.
    await page.evaluate(() => scrollBy(0, 1500))
    await settled()
    const read = await page.evaluate(firstRead)
    await root('200%')
    await expect(slider, label + ' left').toBeFocused()
    const left = await slider.evaluate(clearance)
    expect(left.top + left.height, label + ' left behind').toBeLessThan(0)
    const found = await page.locator(read).evaluate(clearance)
    expect(Math.min(found.top, found.bottom) + found.height, label + ' left, reading').toBeGreaterThan(0)
    expect(await page.evaluate(() => window.loopErrors), label).toEqual([])
  }
})

test('a real font preference changed after loading keeps the landed heading and the reader’s place', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Only Chromium lets a test change the font preference of an open page.')
  await reportLoops(page)
  const session = await page.context().newCDPSession(page)
  const prefer = async standard => { await session.send('Page.setFontSizes', { fontSizes: { standard } }); await settle(page); await settle(page) }
  for (const move of [0, 450]) {
    await page.setViewportSize({ width: 817, height: 840 })
    await page.goto('about:blank')
    await page.goto(guide + '#grid')
    await settle(page)
    if (move) await page.evaluate(move => scrollBy(0, move), move)
    await settle(page)
    const start = await page.locator('#grid > h2').evaluate(clearance)
    const before = await page.evaluate(untouched)
    // 32px takes the guide past its 51em change without a resize, so the sidebar becomes a strip, and back.
    for (const [standard, strip] of [[32, true], [16, false]]) {
      await prefer(standard)
      const label = 'from ' + move + ' at ' + standard + 'px'
      expect((await page.evaluate(placement)).strip, label).toBe(strip)
      const found = await page.locator('#grid > h2').evaluate(clearance)
      if (!move) {
        expect(found.top, label).toBeGreaterThanOrEqual(0)
        expect(Math.abs(found.at - parseFloat(await page.evaluate(() => getComputedStyle(document.documentElement).scrollPaddingTop))), label).toBeLessThanOrEqual(1)
      } else expect(found.top, label).toBeLessThan(0)
      if (standard === 16) expect(Math.abs(found.at - start.at), label + ' returns').toBeLessThanOrEqual(move ? 16 : 1)
      expect(await page.locator('.nav a[aria-current]').getAttribute('href'), label).toBe('#grid')
      expect(await page.locator('.nav a[aria-current]').evaluate(navHidden), label).toBeLessThanOrEqual(0.5)
      expect(await page.evaluate(untouched), label).toEqual(before)
    }
  }
  await session.detach()
})

// Where the navigation sits against main: beside it as a sidebar, or over it as a strip.
const placement = () => {
  const [nav, main, bar] = ['.nav', 'main', '.bar'].map(selector => document.querySelector(selector).getBoundingClientRect())
  return { sidebar: nav.right <= main.left + 0.5, strip: nav.left <= main.left && nav.right >= main.right,
    stuck: nav.top - parseFloat(getComputedStyle(document.querySelector('.nav')).top),
    shows: nav.top >= bar.bottom - 1.5 && nav.height > 0 && nav.bottom <= innerHeight + 0.5 }
}

test('crossing between the strip and the sidebar deep in the guide keeps the reader there, with the navigation still sticky', async ({ page, browser }) => {
  test.setTimeout(60_000)
  const bare = await browser.newPage({ javaScriptEnabled: false })
  for (const view of [page, bare]) for (const root of ['', '200%']) for (const [from, to] of [[817, 816], [816, 817]]) {
    const label = (view === bare ? 'no script ' : '') + (root || '100%') + ' ' + from + ' to ' + to
    await view.setViewportSize({ width: from, height: 740 })
    await view.goto(guide)
    await view.evaluate(root => document.documentElement.style.fontSize = root, root)
    await view.evaluate(() => scrollTo(0, 10000))
    if (view === page) await settle(view)
    expect(await view.evaluate(() => scrollY), label).toBe(10000)
    const before = await view.evaluate(placement)
    expect(before.sidebar, label).toBe(from === 817)
    expect(before.strip, label).toBe(from === 816)
    await view.setViewportSize({ width: to, height: 740 })
    if (view === page) await settle(view)
    else await bare.waitForTimeout(150) // No animation frames with scripting disabled.
    const found = await view.evaluate(placement)
    // The navigation changes its place and stays stuck below the bar. The browser may anchor the reflow to other content,
    // so the window keeps a reading depth well into the guide rather than an exact offset. WebKit used to return to the top.
    expect(found.sidebar, label).toBe(to === 817)
    expect(found.strip, label).toBe(to === 816)
    expect(Math.abs(found.stuck), label + ' sticky').toBeLessThanOrEqual(1)
    expect(found.shows, label + ' sticky').toBe(true)
    expect(Math.abs(await view.evaluate(() => scrollY) - 10000), label + ' change in depth').toBeLessThan(5000)
    // With scripting, the marker follows the chapter now under its line.
    if (view === page) {
      const marker = await page.evaluate(() => {
        const line = 9.6875 * parseFloat(getComputedStyle(document.documentElement).fontSize)
        const chapters = [...document.querySelectorAll('main > .chapter')]
        return { current: document.querySelector('.nav [aria-current]').hash,
          under: '#' + chapters.findLast(chapter => chapter.getBoundingClientRect().top <= line).id }
      })
      expect(marker.current, label + ' marker').toBe(marker.under)
      expect(await page.locator('.nav [aria-current]').evaluate(navHidden), label + ' visible').toBeLessThanOrEqual(0.5)
    }
  }
  await bare.close()
})

test('a navigation link that only just fits shows whole, and one too long shows its start', async ({ page, browserName }) => {
  test.setTimeout(60_000)
  const grid = page.locator('.nav a[href="#grid"]')
  // How far the link's start, with its indicator while it has focus, lies before the navigation's.
  const start = el => {
    const style = getComputedStyle(el)
    const reach = el !== document.activeElement ? 0 : parseFloat(style.outlineWidth) + Math.max(0, parseFloat(style.outlineOffset))
    const nav = el.closest('.nav')
    return nav.getBoundingClientRect().left + nav.clientLeft - (el.getBoundingClientRect().left - reach)
  }
  // Translated labels can put both edges between pixels. Leave room for just the link, just its ring, or neither.
  for (const spare of [12, 12.125, 13, 0.125, -40]) {
    const label = spare + 'px to spare'
    await page.setViewportSize({ width: 320, height: 680 })
    await page.goto(guide)
    await grid.evaluate((el, spare) => {
      el.style.width = el.closest('.nav').clientWidth - spare + 'px'
      if (!Number.isInteger(spare)) el.style.marginInlineStart = '0.75px'
    }, spare)

    // Keyboard focus in the sidebar, then the strip.
    await page.setViewportSize({ width: 817, height: 680 })
    await page.locator('.nav a[href="#columns"]').focus()
    await page.keyboard.press(next(browserName))
    await expect(grid).toBeFocused()
    expect(await grid.evaluate(el => [getComputedStyle(el).outlineStyle, parseFloat(getComputedStyle(el).outlineWidth) + Math.max(0, parseFloat(getComputedStyle(el).outlineOffset))]), label).toEqual(['solid', 6])
    await settle(page)
    await watchWindow(page)
    await page.setViewportSize({ width: 320, height: 680 })
    await settle(page)
    expect(await grid.evaluate(spare >= 12 ? navHidden : start), label + ' focused').toBeLessThanOrEqual(0.5)
    expect(await page.evaluate(() => window.windowMoves), label + ' focused').toEqual([])

    // Without focus, as the current chapter's link, on reaching the chapter and on a resize.
    await page.evaluate(() => { document.activeElement.blur(); document.querySelector('#grid').scrollIntoView() })
    await expect(grid).toHaveAttribute('aria-current', 'location')
    await settle(page)
    await page.evaluate(() => window.windowMoves.length = 0)
    expect(await grid.evaluate(spare >= 0 ? navHidden : start), label + ' current').toBeLessThanOrEqual(0.5)
    await page.locator('.nav').evaluate(nav => nav.scrollTo(0, 0))
    await page.setViewportSize({ width: 321, height: 680 })
    await settle(page)
    expect(await grid.evaluate(spare >= 0 ? navHidden : start), label + ' current resized').toBeLessThanOrEqual(0.5)
    expect(await page.evaluate(() => window.windowMoves), label + ' current').toEqual([])
  }
})

test('tabbing through a short sidebar leaves the page still and shows each link, with or without scripting', async ({ page, browser, browserName }) => {
  test.setTimeout(240_000)
  const bare = await browser.newPage({ javaScriptEnabled: false })
  // Every height here has room for a line of text and its indicator, if necessary by reducing the link's padding.
  const problems = (el, y) => {
    const style = getComputedStyle(el)
    const reach = parseFloat(style.outlineWidth) + Math.max(0, parseFloat(style.outlineOffset))
    const nav = el.closest('.nav'), frame = nav.getBoundingClientRect(), box = el.getBoundingClientRect()
    const top = Math.max(frame.top + nav.clientTop, document.querySelector('.bar').getBoundingClientRect().bottom)
    const bottom = Math.min(frame.top + nav.clientTop + nav.clientHeight, innerHeight)
    const clipped = { sidebar: frame.bottom - innerHeight, start: top - (box.top - reach), end: box.bottom + reach - bottom }
    const found = Object.entries(clipped).filter(([, value]) => value > 0.5)
    if (scrollY !== y) found.push(['page moved', scrollY - y])
    if (style.outlineStyle !== 'solid' || reach !== 6) found.push(['indicator', style.outlineStyle, reach])
    return found
  }
  // Each case cut a link or moved the page in at least one engine before these rules. The depth is the window's.
  const cases = [[2000, 230], [2000, 250], [2000, 275], [2000, 322], [2000, 391], [2000, 475], [0, 230], [0, 250]]
  for (const view of [page, bare]) for (const root of ['', '200%']) for (const [depth, height] of [[2000, root ? 215 : 131], ...cases]) {
    const label = (view === bare ? 'no script ' : '') + (root || '100%') + ' 817x' + height + ' from ' + depth
    await view.setViewportSize({ width: 817, height })
    await view.goto(guide)
    await view.evaluate(([root, depth]) => { document.documentElement.style.fontSize = root; scrollTo(0, depth) }, [root, depth])
    await view.evaluate(() => document.querySelector('.source-link').focus({ preventScroll: true }))
    expect(await view.evaluate(() => [scrollY, document.activeElement.getAttribute('aria-label')]), label).toEqual([depth, 'View CSS'])
    const count = await view.locator('.nav a').count()
    for (const [key, order] of [[next(browserName), [...Array(count).keys()]], [back(browserName), [...Array(count - 1).keys()].reverse()]]) {
      for (const i of order) {
        await view.keyboard.press(key)
        // Firefox stops on the scrolling navigation itself before its first link.
        if (await view.evaluate(() => document.activeElement.matches('.nav'))) await view.keyboard.press(key)
        const link = view.locator('.nav a').nth(i)
        await expect(link, label).toBeFocused()
        const at = label + ' ' + (await link.getAttribute('href')) + (key.startsWith('Shift') ? ' back' : '')
        // The guide's script corrects within two frames. Without it there are no frames to wait for, and WebKit's native
        // scrolling can land a moment after focus, so the walk waits until the stop is clear, or fails after a second.
        if (view === page) await settle(page)
        await expect.poll(() => link.evaluate(problems, depth), { message: at, timeout: 1000, intervals: [0, 20, 50] }).toEqual([])
      }
    }
    expect(await view.evaluate(() => scrollY), label + ' after the walk').toBe(depth)
    // Following a link still clears the bar by the gap that reading to a chapter leaves.
    const gap = hash => view.evaluate(hash => document.querySelector(hash + ' > h2').getBoundingClientRect().top - document.querySelector('.bar').getBoundingClientRect().bottom, hash)
    await view.evaluate(() => { document.activeElement.blur(); document.querySelector('#grid').scrollIntoView() })
    const usual = await gap('#grid')
    await view.locator('.nav a[href="#columns"]').focus()
    await view.keyboard.press('Enter')
    await expect(view, label).toHaveURL(/#columns$/)
    await expect.poll(async () => Math.abs(await gap('#columns') - usual), { message: label + ' gap ' + usual, timeout: 1000, intervals: [0, 20, 50] }).toBeLessThanOrEqual(1)
  }
  await bare.close()
})

test('reading into a chapter shows its link once, and the navigation stays where the reader scrolled it', async ({ page }) => {
  test.setTimeout(60_000)
  const position = () => page.locator('.nav').evaluate(nav => [nav.scrollLeft, nav.scrollTop])
  for (const root of ['', '200%']) for (const [width, height] of [[375, 800], [817, 390]]) {
    const label = (root || '100%') + ' ' + width + 'x' + height
    await page.setViewportSize({ width, height })
    await page.goto(guide)
    await page.evaluate(root => document.documentElement.style.fontSize = root, root)
    await settle(page)
    for (const hash of ['#columns', '#grid']) {
      const link = page.locator(`.nav a[href="${hash}"]`)
      // Reaching the chapter marks its link and shows it, without moving the page.
      const y = await page.evaluate(hash => { document.querySelector(hash).scrollIntoView(); return scrollY }, hash)
      await expect(link, label + ' ' + hash).toHaveAttribute('aria-current', 'location')
      await settle(page)
      expect(await page.evaluate(() => scrollY), label + ' ' + hash).toBe(y)
      expect(await link.evaluate(navHidden), label + ' ' + hash).toBeLessThanOrEqual(0.5)
      // A taller window leaves a link that already shows where it is.
      const shown = await position()
      await page.setViewportSize({ width, height: height + 40 })
      await settle(page)
      expect(await position(), label + ' ' + hash + ' taller').toEqual(shown)
      await page.setViewportSize({ width, height })
      await settle(page)
      // The reader scrolls the navigation away from it, then reads on within the same chapter.
      await page.locator('.nav').evaluate(nav => nav.scrollTo(0, 0))
      expect(await link.evaluate(navHidden), label + ' ' + hash + ' away').toBeGreaterThan(0)
      const away = await position()
      for (let i = 0; i < 3; i++) {
        await page.evaluate(() => scrollBy(0, 20))
        await settle(page)
      }
      await expect(link, label + ' ' + hash).toHaveAttribute('aria-current', 'location')
      expect(await position(), label + ' ' + hash + ' reading on').toEqual(away)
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

// Each preview's top: how far its first child, and a masthead in it, sit below the inside of the frame, and how its top corners fit the frame.
const previewTops = () => [...document.querySelectorAll('.example > .preview')].map(preview => {
  const [example, style] = [preview.parentElement, getComputedStyle(preview)]
  const outer = getComputedStyle(example)
  const inside = example.getBoundingClientRect().top + parseFloat(outer.borderTopWidth)
  const masthead = preview.querySelector('.masthead')
  return { name: preview.closest('.chapter').id + ' ' + (example.dataset.recipe ?? [...document.querySelectorAll('.example > .preview')].indexOf(preview)),
    start: preview.matches('.at-start'), first: preview.firstElementChild.getBoundingClientRect().top - inside,
    masthead: masthead && masthead.getBoundingClientRect().top - inside, padding: [style.paddingTop, style.paddingBottom], overflow: style.overflow,
    corners: [style.borderTopLeftRadius, style.borderTopRightRadius], frame: parseFloat(outer.borderTopLeftRadius) - parseFloat(outer.borderTopWidth) + 'px' }
})

test('a preview that shows the start of a page meets the top of its frame, and only those previews', async ({ page, browser, browserName }) => {
  const bare = await browser.newPage({ javaScriptEnabled: false })
  await bare.goto(guide)
  for (const [width, root] of [[1280, ''], [320, '200%']]) for (const view of [page, bare]) {
    const label = (view === bare ? 'no script ' : '') + width + ' ' + (root || '100%')
    await view.setViewportSize({ width, height: 800 })
    await view.evaluate(root => document.documentElement.style.fontSize = root, root)
    const tops = await view.evaluate(previewTops)
    // The masthead's band starts at the frame's edge, with no strip of the page above it, and the frame's rounded corners clip it.
    // The masthead and the page that starts with a link are the only previews that start a page.
    expect(tops.filter(top => top.start).map(top => top.name), label).toEqual(['page masthead', 'page first-link'])
    const masthead = tops.find(top => top.masthead !== null)
    expect(masthead, label).toMatchObject({ start: true, overflow: 'clip', corners: [masthead.frame, masthead.frame] })
    expect(Math.abs(masthead.masthead), label + ' masthead ' + masthead.masthead).toBeLessThanOrEqual(0.5)
    for (const top of tops.filter(top => top.start)) {
      expect(Math.abs(top.first), label + ' ' + top.name).toBeLessThanOrEqual(0.5)
      expect(top, label + ' ' + top.name).toMatchObject({ overflow: 'clip', corners: [top.frame, top.frame] })
    }
    // Every other preview keeps the same gutter above and below and its square corners.
    const others = tops.filter(top => !top.start)
    expect(others.length, label).toBeGreaterThan(20)
    for (const top of others) expect([top.padding[0], top.corners], label + ' ' + top.name).toEqual([top.padding[1], ['0px', '0px']])
  }
  await bare.close()
  // The masthead's link, reached with the keyboard, shows its whole indicator inside the clipped preview.
  for (const [width, root] of [[1280, ''], [320, '200%']]) {
    await page.setViewportSize({ width, height: 800 })
    await page.evaluate(root => document.documentElement.style.fontSize = root, root)
    await page.locator('#page .example:not([data-recipe]) .copy').focus()
    await page.keyboard.press(next(browserName))
    const link = page.locator('.masthead a')
    await expect(link).toBeFocused()
    const ring = await link.evaluate(el => {
      const style = getComputedStyle(el)
      const reach = parseFloat(style.outlineWidth) + Math.max(0, parseFloat(style.outlineOffset))
      const [box, frame] = [el.getBoundingClientRect(), el.closest('.preview').getBoundingClientRect()]
      return { reach, room: Math.min(box.top - frame.top, frame.bottom - box.bottom, box.left - frame.left, frame.right - box.right) }
    })
    expect(ring.reach, String(width)).toBe(6)
    expect(ring.room, width + ' ' + (root || '100%')).toBeGreaterThanOrEqual(ring.reach)
  }
})

test('without scripting, Tab from the masthead to the first link shows its whole indicator, and the link reaches its target', async ({ browser, browserName }) => {
  // One page, without the guide's script, so only the browser scrolls the link into view. The text is the original, Portuguese and Arabic.
  const bare = await browser.newPage({ javaScriptEnabled: false })
  await bare.goto(guide)
  const link = bare.locator('.site-page a')
  const texts = [['en', 'ltr', 'Skip to opening hours'], ['pt', 'ltr', 'Saltar diretamente para o horário de abertura da galeria junto ao rio'], ['ar', 'rtl', 'انتقل إلى مواعيد الافتتاح']]
  // At 860px tall all three engines cut the outline without bottom scroll padding.
  const desktop = [800, 840, 860, 900, 950, 960, 1040].map(height => [1280, height, ''])
  for (const [width, height, root] of [...desktop, [1280, 950, '200%'], [390, 700, ''], [390, 844, '200%']]) for (const [lang, dir, text] of texts) {
    const label = [width + 'x' + height, root || '100%', lang].join(' ')
    await bare.setViewportSize({ width, height })
    await bare.evaluate(([root, lang, dir, text]) => {
      document.documentElement.style.fontSize = root
      const region = document.querySelector('.site-page')
      Object.assign(region, { lang, dir }).querySelector('a').textContent = text
      scrollTo(0, 0)
    }, [root, lang, dir, text])
    await bare.locator('.masthead a').focus()
    await bare.keyboard.press(next(browserName))
    await expect(link).toBeFocused()
    // Without scripting there are no animation frames to wait for. WebKit can scroll a moment after focus moves.
    await bare.waitForTimeout(150)
    // The indicator lies between the sticky chrome above it and the window's bottom, and inside both sides of the window.
    const room = await link.evaluate(link => {
      const style = getComputedStyle(link)
      const reach = parseFloat(style.outlineWidth) + Math.max(0, parseFloat(style.outlineOffset))
      const boxes = [...link.getClientRects()]
      const chrome = Math.max(0, ...[...document.querySelectorAll('.bar, .nav')].map(part => part.getBoundingClientRect())
        .filter(part => boxes.some(box => part.left < box.right + reach && part.right > box.left - reach)).map(part => part.bottom))
      return { visible: link.matches(':focus-visible'), reach,
        top: Math.min(...boxes.map(box => box.top - reach)) - chrome, bottom: innerHeight - Math.max(...boxes.map(box => box.bottom + reach)),
        start: Math.min(...boxes.map(box => box.left - reach)), end: document.documentElement.clientWidth - Math.max(...boxes.map(box => box.right + reach)) }
    })
    expect(room.visible && room.reach === 6, label + ' focus').toBe(true)
    for (const side of ['top', 'bottom', 'start', 'end']) expect(room[side], label + ' ' + side + ' ' + JSON.stringify(room)).toBeGreaterThanOrEqual(-0.5)
    // Following the link brings the opening hours below the sticky chrome.
    await bare.keyboard.press('Enter')
    await expect(bare).toHaveURL(/#gallery-hours$/)
    const target = await bare.evaluate(() => {
      const heading = document.querySelector('#gallery-hours h4').getBoundingClientRect()
      const chrome = Math.max(...[...document.querySelectorAll('.bar, .nav')].map(part => part.getBoundingClientRect())
        .filter(part => part.left < heading.right && part.right > heading.left).map(part => part.bottom))
      return { top: heading.top - chrome, bottom: innerHeight - heading.bottom }
    })
    expect(target.top >= 0 && target.bottom >= 0, label + ' target ' + JSON.stringify(target)).toBe(true)
    await bare.evaluate(() => history.replaceState(null, '', location.pathname))
  }
  await bare.close()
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
  for (const root of ['', '125%', '200%']) for (const width of [320, 375, 540, 541, 800, 801, 816, 817, 1030, 1031, 1280, 1440, 1700]) {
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

const back = browserName => 'Shift+' + next(browserName)
// Native focus scrolling can land a frame late in WebKit.
const settle = page => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))

// How far the focused element and its indicator reach under the sticky chrome above it or past the bottom of the window.
const obscured = () => {
  const el = document.activeElement
  const at = [...document.querySelectorAll('*')].indexOf(el)
  if (!el.closest('main')) return { at }
  const style = getComputedStyle(el)
  const reach = style.outlineStyle === 'none' ? 0 : parseFloat(style.outlineWidth) + Math.max(0, parseFloat(style.outlineOffset))
  const box = el.getBoundingClientRect()
  // The strip covers main. The sidebar is beside it.
  const [nav, main] = [document.querySelector('.nav').getBoundingClientRect(), document.querySelector('main').getBoundingClientRect()]
  const sidebar = nav.right <= main.left + 0.5
  const top = document.querySelector(sidebar ? '.bar' : '.nav').getBoundingClientRect().bottom
  const bottom = document.documentElement.clientHeight
  return { at, name: (el.getAttribute('aria-label') || el.id || el.textContent.trim().slice(0, 20) || el.tagName) + ' in #' + el.closest('.chapter')?.id,
    field: el.matches('input, select, textarea'), fits: box.height + 2 * reach <= bottom - top, reach, above: top - (box.top - reach), below: box.bottom + reach - bottom }
}

// Tab through the guide from the bar to its last stop, then back again, measuring every stop in main.
async function traverse(page, browserName, root) {
  await page.goto(guide)
  await page.evaluate(root => document.documentElement.style.fontSize = root, root)
  await openAll(page)
  const [first, last] = await page.evaluate(() => {
    const all = [...document.querySelectorAll('*')]
    const stops = [...document.querySelectorAll('a[href], button:not(:disabled), input:not(:disabled), select, textarea, summary, [tabindex="0"]')]
      .filter(el => el.getClientRects().length).map(el => all.indexOf(el))
    return [stops[0], stops.at(-1)]
  })
  const walks = { forward: [], reverse: [] }
  for (const [direction, key, end] of [['forward', next(browserName), last], ['reverse', back(browserName), first]]) {
    for (let i = 0; i < 300; i++) {
      await page.keyboard.press(key)
      await settle(page)
      const found = await page.evaluate(obscured)
      walks[direction].push(found)
      if (found.at === end || found.at < 0) break
    }
  }
  return { ...walks, first, last }
}

// A stop is clear when its whole indicator shows between the chrome and the bottom of the window,
// or, where it is taller than that room, when its start and the top of its indicator show.
const unclear = stops => stops.filter(stop => stop.name && (stop.reach <= 0 || stop.above > 0.5 || (stop.fits ? stop.below > 0.5 : stop.above < -1.01)))
  .map(({ name, above, below, fits, reach }) => name + (reach ? '' : ' (no indicator)') + (fits ? '' : ' (taller than the room)') + ' above ' + Math.round(above) + ' below ' + Math.round(below))

test('every stop the keyboard reaches in either direction shows its whole indicator between the chrome and the window’s bottom', async ({ page, browserName }) => {
  test.setTimeout(240_000)
  // With a doubled root on both sides of the navigation's change and at 320px, then at the default size, and once in dark forced colours.
  const light = { colorScheme: 'light', forcedColors: 'none' }
  for (const [root, width, height, media] of [['200%', 320, 680, light], ['200%', 816, 390, light], ['200%', 817, 390, light], ['', 375, 667, light],
    ['', 1280, 800, light], ['200%', 320, 680, { colorScheme: 'dark', forcedColors: 'active' }]]) {
    await page.setViewportSize({ width, height })
    await page.emulateMedia(media)
    const walks = await traverse(page, browserName, root)
    const label = (root || '100%') + ' ' + width + 'x' + height + ' ' + Object.values(media).join(' ')
    const forward = walks.forward.map(stop => stop.at)
    const reverse = walks.reverse.map(stop => stop.at)
    // Both walks cover every stop, in source order one way and its reverse the other, from the bar to the last control.
    expect(forward.length, label).toBeGreaterThan(40)
    expect(forward.every((at, i) => i === 0 || at > forward[i - 1]), label).toBe(true)
    expect([forward[0], forward.at(-1)], label).toEqual([walks.first, walks.last])
    expect(reverse, label).toEqual(forward.slice(0, -1).reverse())
    expect.soft(unclear(walks.forward), label + ' forward').toEqual([])
    expect.soft(unclear(walks.reverse), label + ' reverse').toEqual([])
  }
})

// Without scripting there are no animation frames to wait for, and WebKit can scroll a moment after focus moves. Wait
// until the page and the focused element have held still for three intervals of 20ms.
async function still(page) {
  let last, same = 0
  for (let i = 0; i < 25 && same < 3; i++) {
    await page.waitForTimeout(20)
    const now = await page.evaluate(() => scrollY + ' ' + document.activeElement.scrollTop)
    same = now === last ? same + 1 : 0
    last = now
  }
  expect(same, 'native focus scrolling settled').toBe(3)
}

// Every field the reader can reach, as positions in the document, with or without a label.
const fields = () => {
  const all = [...document.querySelectorAll('*')]
  return [...document.querySelectorAll('main :is(input, select, textarea):not(:disabled)')].filter(el => el.getClientRects().length).map(el => all.indexOf(el))
}

test('without scripting, Tab and Shift+Tab show each field and the button beside its name whole between the chrome and the window’s bottom', async ({ browser, browserName }) => {
  test.setTimeout(300_000)
  // Only the browser scrolls here. It reveals a text field's caret rather than its box. Each layout cut the textarea in at
  // least one engine with the root's scroll padding alone, by up to 84px. At 1024 by 768px with doubled text, room that
  // moved #name up left Firefox's Button partly hidden, and Firefox does not scroll to a control that mostly shows.
  const bare = await browser.newPage({ javaScriptEnabled: false })
  const light = { colorScheme: 'light', forcedColors: 'none' }
  for (const [root, width, height, media] of [['200%', 816, 390, light], ['200%', 817, 390, light], ['200%', 320, 680, light],
    ['', 1280, 950, light], ['200%', 1024, 768, light], ['125%', 375, 667, { colorScheme: 'dark', forcedColors: 'active' }]]) {
    const label = (root || '100%') + ' ' + width + 'x' + height + ' ' + Object.values(media).join(' ')
    await bare.setViewportSize({ width, height })
    await bare.emulateMedia(media)
    await bare.goto(guide)
    await bare.evaluate(root => document.documentElement.style.fontSize = root, root)
    await openAll(bare)
    const reachable = await bare.evaluate(fields)
    // From the last chapter link through main, then back to the navigation.
    await bare.locator('.nav a').last().focus()
    const walks = { forward: [], reverse: [] }
    for (const [direction, key] of [['forward', next(browserName)], ['reverse', back(browserName)]]) {
      for (let i = 0; i < 200; i++) {
        await bare.keyboard.press(key)
        await still(bare)
        const stop = await bare.evaluate(obscured)
        if (!stop.name) {
          // Leaving the guide's last control, focus can rest outside main before Shift+Tab returns to it.
          if (direction === 'forward' || walks.reverse.length) break
          continue
        }
        walks[direction].push(stop)
      }
    }
    for (const [direction, stops] of Object.entries(walks)) {
      // Each field takes focus once in each direction, including those with no label of their own.
      expect(stops.filter(stop => stop.field).map(stop => stop.at).sort((a, b) => a - b), label + ' ' + direction + ' fields').toEqual(reachable)
      const checked = stops.filter(stop => stop.field || stop.name === 'Button in #html')
      expect(checked.map(stop => stop.name), label + ' ' + direction).toEqual(expect.arrayContaining(['name in #html', 'Button in #html', 'message in #html', 'email in #inputs', 'Large in #inputs']))
      expect.soft(unclear(checked), label + ' ' + direction).toEqual([])
    }
  }
  await bare.close()
})

test('without scripting, typing in a field and returning to it keep the caret in view, and an empty or newly typed field shows whole', async ({ browser, browserName }) => {
  test.setTimeout(300_000)
  // Room for the lines below an empty textarea's caret once scrolled the field about 90px under the chrome as soon as the
  // reader typed three lines. A filled field reveals its caret wherever it is, so on return the field may still be cut
  // where the browser alone has always cut it, but the caret shows.
  const bare = await browser.newPage({ javaScriptEnabled: false })
  // The focused field and its indicator against the chrome and the window's bottom, and the caret's line in a textarea.
  const field = async () => ({ ...await bare.evaluate(obscured), ...await bare.evaluate(() => {
    const el = document.activeElement, style = getComputedStyle(el), box = el.getBoundingClientRect()
    if (el.tagName !== 'TEXTAREA') return {}
    const [nav, main] = [document.querySelector('.nav').getBoundingClientRect(), document.querySelector('main').getBoundingClientRect()]
    const top = document.querySelector(nav.right <= main.left + 0.5 ? '.bar' : '.nav').getBoundingClientRect().bottom
    const line = parseFloat(style.lineHeight), row = el.value.slice(0, el.selectionStart).split('\n').length - 1
    const y = box.top + el.clientTop + parseFloat(style.paddingTop) + row * line - el.scrollTop
    // The short lines never wrap. Check the line against the window, and the text within it against
    // the field's own scrollport, which can clip some of the leading above or below the text.
    const leading = (line - parseFloat(style.fontSize)) / 2
    const start = box.top + el.clientTop
    return { row, caret: { above: Math.max(top - y, start - y - leading),
      below: Math.max(y + line - document.documentElement.clientHeight, y + line - leading - start - el.clientHeight) } }
  }) })
  const caretShows = (stop, label) => expect(stop.caret.above <= 0.5 && stop.caret.below <= 0.5, label + ' caret ' + JSON.stringify(stop)).toBe(true)
  for (const [width, height, root] of [[320, 680, 200], [320, 390, 200], [817, 390, 200], [1280, 950, 100], [816, 390, 200], [390, 590, 125],
    [1280, 390, 200], [390, 420, 200], [816, 440, 200], [817, 500, 200], [800, 390, 150], [320, 840, 200], [1024, 768, 200]]) {
    const label = width + 'x' + height + ' ' + root + '%'
    await bare.setViewportSize({ width, height })
    await bare.goto(guide)
    await bare.evaluate(root => document.documentElement.style.fontSize = root + '%', root)
    const message = bare.locator('#message')
    // An empty message, reached with Tab, then three lines typed into it.
    await bare.locator('#city').focus()
    await bare.keyboard.press(next(browserName))
    await expect(message).toBeFocused()
    await still(bare)
    expect.soft(unclear([await field()]), label + ' empty').toEqual([])
    await bare.keyboard.type('One\nTwo\nThree')
    await still(bare)
    const typed = await field()
    expect.soft(unclear([typed]), label + ' typed').toEqual([])
    caretShows(typed, label + ' typed')
    // Away and back with Shift+Tab, then the caret at the first and last lines, then back with Tab.
    await bare.keyboard.press(next(browserName))
    await bare.keyboard.press(back(browserName))
    await expect(message).toBeFocused()
    await still(bare)
    caretShows(await field(), label + ' back')
    for (const [key, row] of [['ArrowUp', 0], ['ArrowDown', 2]]) {
      for (let i = 0; i < 3; i++) await bare.keyboard.press(key)
      await still(bare)
      const stop = await field()
      expect(stop.row, label + ' ' + key).toBe(row)
      caretShows(stop, label + ' ' + key)
    }
    await bare.keyboard.press(back(browserName))
    await bare.keyboard.press(next(browserName))
    await expect(message).toBeFocused()
    await still(bare)
    caretShows(await field(), label + ' forward')
    // WebKit can put the caret back at the start on Tab. Append in every engine so the last
    // line requires scrolling inside the field.
    await message.evaluate(el => el.setSelectionRange(el.value.length, el.value.length))
    await bare.keyboard.type('\nFour\nFive\nSix')
    await still(bare)
    await expect(message).toHaveValue('One\nTwo\nThree\nFour\nFive\nSix')
    const long = await field()
    expect(long.row, label + ' last line').toBe(5)
    expect(await message.evaluate(el => el.scrollTop), label + ' scrolled inside').toBeGreaterThan(0)
    caretShows(long, label + ' long')
    await bare.keyboard.press(next(browserName))
    await bare.keyboard.press(back(browserName))
    await expect(message).toBeFocused()
    await still(bare)
    caretShows(await field(), label + ' long back')
    // A single-line field keeps its whole indicator while the reader types and after Shift+Tab returns to it.
    const name = bare.locator('#name')
    await bare.locator('#html a[href="#colours"]').focus()
    await bare.keyboard.press(next(browserName))
    await expect(name).toBeFocused()
    await bare.keyboard.type('Ada Lovelace')
    await still(bare)
    expect.soft(unclear([await field()]), label + ' name typed').toEqual([])
    await bare.keyboard.press(next(browserName))
    await bare.keyboard.press(back(browserName))
    await expect(name).toBeFocused()
    await still(bare)
    expect.soft(unclear([await field()]), label + ' name back').toEqual([])
  }
  await bare.close()
})

test('the page moves for the keyboard only by what is hidden, and never for a pointer, a scrolling region or the reader', async ({ page, browserName }) => {
  const scrollY = () => page.evaluate(() => scrollY)
  // A control that already shows in full takes focus without moving the page.
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto(guide)
  do await page.keyboard.press(next(browserName))
  while (!await page.evaluate(() => !!document.activeElement.closest('main')))
  await settle(page)
  expect(await scrollY()).toBe(0)
  expect(unclear([await page.evaluate(obscured)])).toEqual([])
  // Typing in a field keeps the page where it was. Within the root's scroll padding of the top, the browser would move it to reveal the caret.
  await page.locator('#message').evaluate(el => el.scrollIntoView({ block: 'center' }))
  await page.locator('#message').click()
  const typing = await scrollY()
  await page.keyboard.type('Hello')
  await settle(page)
  expect(await page.locator('#message').inputValue()).toBe('Hello')
  expect(await scrollY()).toBe(typing)

  await page.setViewportSize({ width: 816, height: 390 })
  await page.evaluate(() => document.documentElement.style.fontSize = '200%')
  // The guide puts the reader back after the text changes. Scroll only once it has.
  await settle(page)
  // Place a control partly under the bar, or partly past the bottom of the window, and use it with the pointer.
  const place = (selector, edge, by) => page.evaluate(([selector, edge, by]) => {
    const box = document.querySelector(selector).getBoundingClientRect()
    // The bar, and the navigation where it is a strip above the chapters.
    const chrome = Math.max(...[...document.querySelectorAll('.bar, .nav')].map(part => part.getBoundingClientRect())
      .filter(part => part.left < box.right && part.right > box.left).map(part => part.bottom))
    scrollBy(0, edge === 'top' ? Math.round(box.top - chrome + by) : Math.round(box.bottom - innerHeight - by))
    const after = document.querySelector(selector).getBoundingClientRect()
    // The middle of the part that shows.
    return { x: after.left + after.width / 2, y: (Math.max(after.top, chrome) + Math.min(after.bottom, innerHeight)) / 2 }
  }, [selector, edge, by])
  for (const [selector, edge] of [['#message', 'top'], ['#name', 'bottom'], ['#email', 'top'], ['#buttons .button.is-large', 'bottom']]) {
    await page.evaluate(() => document.activeElement.blur())
    const point = await place(selector, edge, 12)
    const before = await scrollY()
    await page.mouse.click(point.x, point.y)
    await settle(page)
    await settle(page)
    // WebKit on macOS leaves a clicked button unfocused, as Safari does. Every engine focuses a field.
    const focused = await page.evaluate(selector => document.activeElement === document.querySelector(selector), selector)
    if (!selector.includes('button')) expect(focused, selector).toBe(true)
    expect(await scrollY(), selector).toBe(before)
  }
  // Dragging a slider moves its value and not the page.
  const slider = await place('#gap', 'bottom', 8)
  const dragging = await scrollY()
  await page.mouse.move(slider.x, slider.y)
  await page.mouse.down()
  await page.mouse.move(slider.x + 60, slider.y, { steps: 4 })
  await page.mouse.up()
  await settle(page)
  expect(await page.locator('#gap').inputValue()).not.toBe('1')
  expect(await scrollY()).toBe(dragging)

  // The arrow keys scroll the table's region inside itself, and reading on leaves the focused region behind.
  const region = page.getByRole('region', { name: 'Editions' })
  await region.evaluate(el => el.closest('.example').querySelector('.copy').focus())
  await page.keyboard.press(back(browserName))
  await expect(region).toBeFocused()
  await settle(page)
  const steady = await scrollY()
  // WebKit animates scrolling while the key is held. A quick press can end before the first frame.
  const left = await region.evaluate(el => el.scrollLeft)
  await page.keyboard.down('ArrowRight')
  try {
    await expect.poll(() => region.evaluate(el => el.scrollLeft)).toBeGreaterThan(left)
  } finally {
    await page.keyboard.up('ArrowRight')
  }
  await settle(page)
  expect(await scrollY()).toBe(steady)
  await page.evaluate(() => scrollBy(0, 300))
  const reading = await scrollY()
  await settle(page)
  await settle(page)
  expect(await scrollY()).toBe(reading)
  await expect(region).toBeFocused()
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
  for (const [root, width, columns] of [['', 800, 2], ['', 801, 2], ['', 1280, 2], ['', 390, 1], ['200%', 320, 1], ['200%', 801, 1], ['200%', 1030, 1], ['200%', 1700, 2]]) {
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
