// A table's scrolling region, cell padding, keyboard focus and a button squeezed by a table cell or an automatic grid track.
// Exploratory checks for the owner's decision on the roadmap's table item. The guide on disk and alma.css stay unchanged.
// The stylesheet at 4e580b3 replaces the guide's link in memory, and each candidate is added to Alma's component layer
// after it. Assertions hold what the report relies on, including the known failures. Each observation is one JSON line.
const { test, expect, guide } = require('../../tests/fixture.cjs')
const { join } = require('node:path')
const { readFileSync } = require('node:fs')

// Byte-identical to alma.css at 4e580b3, the state before any table rule.
const before = readFileSync(join(__dirname, '../typography/ordinary-base.css'), 'utf8')
const log = (browserName, topic, row) => console.log(JSON.stringify({ browserName, topic, ...row }))
const next = browserName => browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab'
const back = browserName => 'Shift+' + next(browserName)

// The settled part of the roadmap is a labelled region that scrolls and takes focus, around an ordinary table.
// The region alone, and the region that also gives its content break-word in place of a card's anywhere.
const container = ':where(.table-container) { overflow-x: auto }'
const reset = ':where(.table-container) { overflow-x: auto; overflow-wrap: break-word }'
// Cell padding on Bulma's table class, with collapsed borders. The browser's own is 1px with 2px of border spacing.
const pad = value => `:where(.table) { border-collapse: collapse } :where(.table > :is(thead, tbody, tfoot) > tr > :is(td, th)) { padding: ${value} }`
const cells = {
  browser: '',
  normal: pad('0.5em 0.75em'),
  compact: pad('0.25em 0.5em'),
  '6px': pad('6px'),
  // Never less than the indicator's 6px reach. The compact inline 7px allows a pixel for rounded scroll positions.
  'normal max': pad('max(6px, 0.5em) 0.75em'),
  'compact max': pad('max(6px, 0.25em) max(7px, 0.5em)'),
  'compact max 6': pad('max(6px, 0.25em) max(6px, 0.5em)'),
}
// Room on the region for an indicator that its edge would cut. Alma's indicator is 3px wide and 3px out.
const remedies = {
  none: '',
  room: ':where(.table-container) { padding: 6px }',
  'block room': ':where(.table-container) { padding-block: 6px }',
  bleed: ':where(.table-container) { padding: 6px; margin-inline: -6px }',
  'scroll padding': ':where(.table-container) { scroll-padding: 6px }',
}
// Rules for a squeezed button. The guarded rule leaves a button with element children, such as an icon, alone.
const guarded = scope => `:where(${scope} .button:not(:has(> *))) { display: inline-block; overflow-wrap: break-word }`
const squeeze = {
  existing: container,
  direct: container + ':where(:is(td, th) > .button) { overflow-wrap: break-word }',
  wrapper: reset + guarded('.table-container'),
  unguarded: reset + ':where(.table-container .button) { display: inline-block; overflow-wrap: break-word }',
  'table class': container + ':where(.table) { overflow-wrap: break-word }' + guarded('.table'),
  nowrap: container + ':where(:is(td, th) > .button) { white-space: nowrap }',
  'max-content': container + ':where(:is(td, th) > .button) { min-inline-size: max-content }',
  button: container + ':where(.button) { overflow-wrap: break-word }',
}

// Replace the guide's link where it stands, then add the candidate to Alma's component layer after it. With
// JavaScript disabled Firefox never settles a font promise for Playwright, so it is not asked. The guide loads no web font.
async function prepare(page, { width = 1280, height = 900, root = 16, css = '', fonts = true } = {}) {
  await page.setViewportSize({ width, height })
  await page.evaluate(([before, css, root]) => {
    const link = document.querySelector('link[rel="stylesheet"][href$="alma.css"]')
    if (link) {
      const style = document.createElement('style')
      style.textContent = before
      link.replaceWith(style)
    }
    let candidate = document.querySelector('style[data-candidate]')
    if (!candidate) {
      candidate = document.createElement('style')
      candidate.dataset.candidate = ''
      document.head.append(candidate)
    }
    candidate.textContent = `@layer alma.components {${css}\n}`
    document.documentElement.style.fontSize = root + 'px'
  }, [before, css, root])
  if (fonts) await page.evaluate(() => document.fonts.ready.then(() => {}))
}

// An example of the study's own after the guide's Editions example, so the guide's frame and colours apply.
const place = (page, html, dir = 'ltr') => page.evaluate(([html, dir]) => {
  document.getElementById('study')?.remove()
  const editions = document.querySelector('[aria-label="Editions"]').closest('.example')
  editions.insertAdjacentHTML('afterend', `<div class="example" id="study"><div class="preview" dir="${dir}">${html}</div></div>`)
}, [html, dir])

const checksum = '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08'
const sentence = 'A first edition printed on lightly textured cotton paper with a deckled edge.'
// Focusable things at both ends of both rows, and a checksum that makes the table wider than 600px.
const row = (n, action) => `<tr><td><a href="#html" data-stop="a${n}">${n === 1 ? 'First light' : 'Blue hour'}</a></td><td>${checksum}</td><td>${action(n)}</td></tr>`
const save = n => `<button class="button" type="button" data-stop="b${n}">Save</button>`
const actions = `<table class="table"><thead><tr><th scope="col">Edition</th><th scope="col">Checksum</th><th scope="col">Action</th></tr></thead>
  <tbody>${row(1, save)}${row(2, save)}</tbody></table>`
// The same stops in a table without the class, and in a styled table whose buttons sit in an unstyled child table.
const plain = actions.replace('<table class="table">', '<table>')
const child = actions.replace(/(<button[^>]*>Save<\/button>)/g, '<table><tbody><tr><td>$1</td></tr></tbody></table>')
const stopOrder = ['region', 'a1', 'b1', 'a2', 'b2']
const region = table => `<p><a href="#html" id="probe-before">Before</a></p>
  <div class="table-container" role="region" aria-label="Actions" tabindex="0" data-stop="region">${table}</div>
  <p><a href="#html" id="probe-after">After</a></p>`
// The region at 220px directly in a page region and in a card, and at 600 and 700px in a page region.
const hosts = {
  'page 220': t => `<div class="page" style="--alma-page-inset: 12px; inline-size: 244px">${region(t)}</div>`,
  'card 220': t => `<article class="card" style="inline-size: calc(220px + 2 * var(--alma-space))"><div class="card-content">${region(t)}</div></article>`,
  'page 600': t => `<div class="page" style="--alma-page-inset: 12px; inline-size: 624px">${region(t)}</div>`,
  // At the default size the table is a few dozen pixels wider than this region, so the last buttons start partly in view.
  'page 700': t => `<div class="page" style="--alma-page-inset: 12px; inline-size: 724px">${region(t)}</div>`,
}

// How much of the focused element's indicator the region's edge cuts, another clipping ancestor cuts, and the window's
// inline edges cut. The window's top and bottom are not measured: a tall region is cut there by design.
const indicator = () => {
  const el = document.activeElement
  const cs = getComputedStyle(el)
  const reach = cs.outlineStyle === 'none' ? 0 : parseFloat(cs.outlineWidth) + parseFloat(cs.outlineOffset)
  const r = el.getBoundingClientRect()
  const ring = { left: r.left - reach, right: r.right + reach, top: r.top - reach, bottom: r.bottom + reach }
  const sides = box => ({ left: box.left - ring.left, right: ring.right - box.right, top: box.top - ring.top, bottom: ring.bottom - box.bottom })
  const worst = s => Math.max(0, ...Object.values(s))
  let scrollport = 0, side = null, ancestor = 0
  for (let a = el.parentElement; a && a !== document.documentElement && a !== document.body; a = a.parentElement) {
    const s = getComputedStyle(a)
    if (s.overflowX === 'visible' && s.overflowY === 'visible') continue
    const b = a.getBoundingClientRect()
    const box = { left: b.left + a.clientLeft, top: b.top + a.clientTop }
    box.right = box.left + a.clientWidth; box.bottom = box.top + a.clientHeight
    if (a.matches('[role=region]')) {
      const cut = sides(box)
      scrollport = worst(cut)
      if (scrollport > 0) side = Object.entries(cut).sort((x, y) => y[1] - x[1])[0][0]
    } else ancestor = Math.max(ancestor, worst(sides(box)))
  }
  const inline = Math.max(0, -ring.left, ring.right - document.documentElement.clientWidth)
  return { id: el.dataset.stop || el.id, visible: el.matches(':focus-visible') && cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2,
    scrollport: +scrollport.toFixed(2), side, ancestor: +ancestor.toFixed(2), inline: +inline.toFixed(2) }
}

// Walk from the link before the region to the link after it, and back. Focus scrolls the region before the key press
// returns, so each stop is read straight away.
async function walk(page, browserName) {
  const stops = { forward: [], backward: [] }
  await page.locator('#probe-before').focus()
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press(next(browserName))
    if (await page.evaluate(() => document.activeElement.id === 'probe-after')) break
    stops.forward.push(await page.evaluate(indicator))
  }
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press(back(browserName))
    if (await page.evaluate(() => document.activeElement.id === 'probe-before')) break
    stops.backward.push(await page.evaluate(indicator))
  }
  return stops
}
const worst = stops => stops.reduce((w, s) => ({ scrollport: Math.max(w.scrollport, s.scrollport),
  side: s.scrollport > w.scrollport ? s.side : w.side, ancestor: Math.max(w.ancestor, s.ancestor), inline: Math.max(w.inline, s.inline) }),
  { scrollport: 0, side: null, ancestor: 0, inline: 0 })

// The study's region when there is one, otherwise the guide's.
const state = page => page.evaluate(() => {
  const el = document.querySelector('#study [role=region]') || document.querySelector('[aria-label="Editions"]') ||
    document.querySelector('[role=region]')
  const table = el.querySelector('table')
  return { left: el.scrollLeft, range: el.scrollWidth - el.clientWidth, vertical: el.scrollHeight - el.clientHeight,
    shown: table.offsetWidth > 0 && table.offsetHeight > 0, focused: document.activeElement === el,
    page: document.documentElement.scrollWidth - document.documentElement.clientWidth }
})

// Arrow keys on the focused element until the region reaches the end or the start, or stops moving. Playwright sends
// no key repeat. WebKit scrolls for as long as a key is down, so there the key is held in short presses. Chromium and
// Firefox scroll a step per press, so they take bursts of five presses, as a repeating key would send them.
async function arrow(page, browserName, key, towardsEnd) {
  const read = async () => Math.abs((await state(page)).left)
  const { range } = await state(page)
  const arrived = d => towardsEnd ? d >= range - 1 : d <= 1
  // Read until three readings 16ms apart agree, so an animated scroll has finished.
  const steady = async () => {
    let now = await read()
    for (let same = 0, i = 0; same < 3 && i < 60; i++) {
      await page.waitForTimeout(16)
      const later = await read()
      same = Math.abs(later - now) < 0.01 ? same + 1 : 0
      now = later
    }
    return now
  }
  let best = await read(), presses = 0
  if (browserName === 'webkit') {
    // Holds released before the edge, each followed by a reading. A key held across a reading that a busy machine
    // delayed left WebKit resting 28 to 34px past the end of its range, steady for four seconds. WebKit moves about a
    // pixel per millisecond held, so a hold stops about 120px short, and near the edge each hold is one 40px step.
    for (let idle = 0, i = 0; !arrived(best) && idle < 3 && i < 200; i++) {
      await page.keyboard.down(key)
      await page.waitForTimeout(Math.max(60, (towardsEnd ? range - best : best) - 120))
      await page.keyboard.up(key)
      const now = await steady()
      const better = towardsEnd ? now > best + 0.5 : now < best - 0.5
      idle = better ? 0 : idle + 1
      if (better) best = now
      presses++
    }
  } else {
    for (let still = 0; !arrived(best) && still < 2 && presses < 400;) {
      for (let i = 0; i < 5; i++) await page.keyboard.press(key)
      presses += 5
      const now = await steady()
      const better = towardsEnd ? now > best + 0.5 : now < best - 0.5
      still = better ? 0 : still + 1
      if (better) best = now
    }
  }
  await steady()
  return { ...(await state(page)), presses }
}

// Tab into the region from the link before it, then use the arrows to reach the far end and come back.
async function arrows(page, browserName, dir) {
  await page.locator('#probe-before').focus()
  await page.keyboard.press(next(browserName))
  const start = await state(page)
  const ring = await page.evaluate(indicator)
  const [toEnd, toStart] = dir === 'rtl' ? ['ArrowLeft', 'ArrowRight'] : ['ArrowRight', 'ArrowLeft']
  const end = await arrow(page, browserName, toEnd, true)
  const home = await arrow(page, browserName, toStart, false)
  return { start, ring, end, home }
}

// The region scrolled, reached its end, and came back to its start, or past an edge while WebKit bounces.
function expectEnds(keys, dir, label) {
  expect(keys.start.focused, label).toBe(true)
  expect(keys.start.shown, label).toBe(true)
  expect(keys.ring.visible, label).toBe(true)
  expect(keys.end.left * (dir === 'rtl' ? -1 : 1), label).toBeGreaterThanOrEqual(keys.start.range - 1)
  expect(keys.end.left * (dir === 'rtl' ? -1 : 1), label).toBeGreaterThan(Math.abs(keys.start.left) + 10)
  expect(keys.home.left * (dir === 'rtl' ? -1 : 1), label).toBeLessThanOrEqual(1)
}

test('the region scrolls with the keyboard to both ends and shows its own focus indicator', async ({ page, browserName }) => {
  test.setTimeout(120_000)
  for (const dir of ['ltr', 'rtl']) for (const [name, root] of [['page 220', 16], ['page 220', 32], ['card 220', 16], ['card 220', 32], ['page 600', 16], ['page 600', 32]]) {
    await prepare(page, { root, css: reset + cells.normal })
    await place(page, hosts[name](actions), dir)
    const keys = await arrows(page, browserName, dir)
    log(browserName, 'arrows', { host: name, dir, root, range: keys.start.range, end: keys.end.left, home: keys.home.left,
      presses: keys.end.presses + keys.home.presses })
    expect(keys.start.range, name).toBeGreaterThan(40)
    expectEnds(keys, dir, `${name} ${dir} ${root}`)
    expect(keys.start.page).toBe(0)
  }
})

test('a control’s focus indicator against the region’s edge, by cell padding and remedy', async ({ page, browserName }) => {
  test.setTimeout(300_000)
  const found = {}
  const sizes = { 'page 220': [10, 12, 16, 32], 'card 220': [16, 32], 'page 600': [16, 32], 'page 700': [16] }
  for (const dir of ['ltr', 'rtl']) for (const [name, roots] of Object.entries(sizes)) for (const root of roots)
  for (const [padding, cellCSS] of Object.entries(cells)) for (const [remedy, remedyCSS] of Object.entries(remedies)) {
    if (remedy !== 'none' && !['normal', 'compact', '6px'].includes(padding)) continue
    await prepare(page, { root, css: reset + cellCSS + remedyCSS })
    await place(page, hosts[name](actions), dir)
    const stops = await walk(page, browserName)
    const all = [...stops.forward, ...stops.backward]
    const result = { controls: worst(all.filter(s => s.id !== 'region')), region: worst(all.filter(s => s.id === 'region')), ...(await state(page)) }
    found[[name, dir, root, padding, remedy].join(' ')] = { ...result, padding, remedy }
    // The exact stops in order both ways, each with an indicator, a table that shows and a page that does not scroll.
    const label = [name, dir, root, padding, remedy].join(' ')
    expect(stops.forward.map(s => s.id), label).toEqual(stopOrder)
    expect(stops.backward.map(s => s.id), label).toEqual([...stopOrder].reverse())
    expect(all.every(s => s.visible), label).toBe(true)
    expect(result.shown, label).toBe(true)
    expect(result.page, label).toBe(0)
    expect(result.region.scrollport + result.region.ancestor, label).toBe(0)
  }
  // One line per host, direction and size: the largest cut for each padding and remedy, with the side it was on.
  const groups = {}
  for (const [key, r] of Object.entries(found)) {
    const head = key.split(' ').slice(0, 4).join(' ')
    ;(groups[head] ??= {})[`${r.padding}/${r.remedy}`] = r.controls.scrollport ? `${r.controls.scrollport} ${r.controls.side}` : 0
  }
  for (const [head, cuts] of Object.entries(groups)) log(browserName, 'indicator', { case: head, range: found[`${head} normal none`].range, cuts })
  const cut = (...key) => found[key.join(' ')].controls.scrollport
  // The tables in page regions scroll, so the edges are tested where they move.
  expect(found['page 220 ltr 16 normal none'].range).toBeGreaterThan(100)
  // Known failures without room on the region: the browser's cells, compact cells at the default size and standard
  // cells at a 10px root.
  expect(cut('page 220', 'ltr', 16, 'browser', 'none')).toBeGreaterThanOrEqual(3)
  expect(cut('page 220', 'ltr', 16, 'compact', 'none')).toBeGreaterThanOrEqual(1.5)
  expect(cut('page 220', 'ltr', 10, 'normal', 'none')).toBeGreaterThanOrEqual(0.5)
  expect(cut('page 220', 'ltr', 16, 'normal', 'none')).toBe(0)
  // Cells of exactly 6px lose a fraction in Chromium right to left at 10 and 12px.
  // So do compact cells with only 6px at their sides, which is why the candidate keeps 7px there.
  if (browserName === 'chromium') for (const root of [10, 12]) for (const padding of ['6px', 'compact max 6'])
    expect(cut('page 220', 'rtl', root, padding, 'none'), padding).toBeGreaterThan(0.3)
  // Everywhere focus brings the control fully into view, room on the region and cells of at least 6px with 7px at
  // the sides keep every indicator whole.
  for (const [key, result] of Object.entries(found)) {
    if (key.startsWith('page 700')) continue
    if (result.remedy === 'room' || ['normal max', 'compact max'].includes(result.padding) && result.remedy === 'none')
      expect(result.controls.scrollport, key).toBe(0)
  }
  // Known gap: Chromium and Firefox do not scroll a button that starts partly in view, so no padding helps.
  if (browserName !== 'webkit') expect(cut('page 700', 'ltr', 16, 'normal', 'room')).toBeGreaterThan(30)
})

// Cell padding protects only the cells it styles. Room on the region protects whatever the region holds.
test('a table the cell padding does not style', async ({ page, browserName }) => {
  const found = {}
  for (const dir of ['ltr', 'rtl']) for (const root of [10, 16]) for (const [content, table] of Object.entries({ plain, child }))
  for (const [name, css] of Object.entries({ 'normal max': cells['normal max'], room: cells.normal + remedies.room })) {
    await prepare(page, { root, css: reset + css })
    await place(page, hosts['page 220'](table), dir)
    const stops = await walk(page, browserName)
    if (content === 'child') {
      const inner = page.locator('#study table table td').first()
      expect(await inner.evaluate(cell => getComputedStyle(cell).paddingTop)).toBe('1px')
    }
    const key = [content, dir, root, name].join(' ')
    expect(stops.forward.map(s => s.id), key).toEqual(stopOrder)
    expect(stops.backward.map(s => s.id), key).toEqual([...stopOrder].reverse())
    found[key] = worst([...stops.forward, ...stops.backward].filter(s => s.id !== 'region')).scrollport
    log(browserName, 'unstyled', { content, dir, root, remedy: name, cut: found[key] })
  }
  for (const dir of ['ltr', 'rtl']) for (const root of [10, 16]) {
    expect(found[`plain ${dir} ${root} normal max`]).toBeGreaterThanOrEqual(3)
    expect(found[`plain ${dir} ${root} room`]).toBe(0)
    expect(found[`child ${dir} ${root} normal max`]).toBe(0)
    expect(found[`child ${dir} ${root} room`]).toBe(0)
  }
})

// A button partly in view takes focus without scrolling the region in Chromium and Firefox. The arrow keys still move
// the region while the button keeps focus, which reveals it and its indicator.
test('the arrow keys reveal a focused button that starts partly in view', async ({ page, browserName }) => {
  for (const dir of ['ltr', 'rtl']) {
    await prepare(page, { css: reset + cells.normal + remedies.room })
    await place(page, hosts['page 700'](actions), dir)
    await page.locator('[data-stop="a2"]').focus()
    await page.keyboard.press(next(browserName))
    const focused = await page.evaluate(indicator)
    const before = await state(page)
    const end = await arrow(page, browserName, dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight', true)
    const revealed = await page.evaluate(indicator)
    log(browserName, 'partly in view', { dir, cut: focused.scrollport, after: revealed.scrollport, left: before.left, end: end.left, range: end.range })
    expect(focused.id).toBe('b2')
    expect(revealed.id).toBe('b2')
    if (browserName !== 'webkit') expect(focused.scrollport).toBeGreaterThan(30)
    expect(end.left * (dir === 'rtl' ? -1 : 1)).toBeGreaterThan(Math.abs(before.left) + 10)
    expect(revealed.scrollport).toBe(0)
  }
})

// The guide's Editions example, with its inline style restored explicitly and with the candidate classes, so the
// comparison survives the class landing in the guide. Both versions are checked to differ. The guide's later table
// examples came with the class and have no inline style to restore, so they are removed as before the class landed.
const editions = (page, { candidate, dir }) => page.evaluate(([candidate, dir]) => {
  for (const later of document.querySelectorAll('.table-container:is([aria-label="Papers"], [aria-label="Reservations"])')) later.closest('.example')?.remove()
  const region = document.querySelector('[aria-label="Editions"]')
  const table = region.querySelector('table')
  if (candidate) { region.removeAttribute('style'); region.className = 'table-container'; table.className = 'table' }
  else { region.setAttribute('style', 'overflow-x: auto'); region.removeAttribute('class'); table.removeAttribute('class') }
  region.dataset.stop = 'region'
  region.parentElement.dir = dir
  if (!document.getElementById('probe-before')) {
    region.insertAdjacentHTML('beforebegin', '<p><a href="#html" id="probe-before">Before</a></p>')
    region.insertAdjacentHTML('afterend', '<p><a href="#html" id="probe-after">After</a></p>')
  }
  region.scrollLeft = 0
  region.scrollIntoView({ block: 'center' })
  return { table: table.offsetWidth, inline: region.hasAttribute('style'), classed: region.matches('.table-container'),
    overflow: getComputedStyle(region).overflowX }
}, [candidate, dir])

for (const script of [true, false]) {
  test(`the guide’s Editions region ${script ? 'with' : 'without'} scripting`, async ({ page, browser, browserName }) => {
    test.setTimeout(300_000)
    let context
    if (!script) {
      context = await browser.newContext({ javaScriptEnabled: false })
      page = await context.newPage()
      await page.goto(guide)
      expect(await page.evaluate(() => document.querySelector('[data-with-script]').hidden)).toBe(true)
    }
    for (const [width, height, root] of [[320, 700, 16], [320, 700, 32], [1280, 900, 16], [1280, 900, 32]]) for (const dir of ['ltr', 'rtl']) {
      const widths = {}
      for (const version of ['inline style', 'candidate']) {
        const candidate = version === 'candidate'
        await prepare(page, { width, height, root, css: candidate ? reset + cells.normal : '', fonts: script })
        const setup = await editions(page, { candidate, dir })
        widths[version] = setup.table
        const label = `${width} ${root} ${dir} ${version}`
        expect(setup, label).toMatchObject({ inline: !candidate, classed: candidate, overflow: 'auto' })
        const stops = await walk(page, browserName)
        expect(stops.forward.map(s => s.id), label).toEqual(['region'])
        expect(stops.backward.map(s => s.id), label).toEqual(['region'])
        const both = [...stops.forward, ...stops.backward]
        const ring = worst(both)
        expect(both.every(s => s.visible), label).toBe(true)
        expect(ring.ancestor + ring.inline, label).toBe(0)
        const range = (await state(page)).range
        let keys
        if (range > 0) {
          keys = await arrows(page, browserName, dir)
          expectEnds(keys, dir, label)
        }
        const after = await state(page)
        log(browserName, 'editions', { script, width, root, dir, version, table: setup.table, range, end: keys?.end.left, home: keys?.home.left })
        expect(after.shown, label).toBe(true)
        expect(after.page, label).toBe(0)
        expect(after.vertical, label).toBe(0)
        // Only the wide, unscripted example at default text size fits without scrolling.
        if (width === 1280 && root === 16 && !script) expect(range, label).toBe(0)
        else expect(range, label).toBeGreaterThan(100)
      }
      // The candidate's cell padding widens the table, so the two versions cannot quietly become the same.
      expect(widths.candidate - widths['inline style']).toBeGreaterThan(40)
    }
    await context?.close()
  })
}

// A card gives its content anywhere. Inside a region that keeps it, the table shrinks instead of scrolling.
test('a table inside a card', async ({ page, browserName }) => {
  const found = {}
  for (const root of [16, 32]) for (const [rule, css] of Object.entries({ container, reset })) {
    await prepare(page, { root, css: css + cells.normal })
    await place(page, hosts['card 220'](actions))
    found[`${rule} ${root}`] = await page.evaluate(() => {
      const region = document.querySelector('#study [role=region]')
      let split = 0
      const words = []
      for (const cell of region.querySelectorAll('td, th')) {
        const walker = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT)
        // Text in a cell, not in a button, which keeps its own anywhere.
        for (let node; (node = walker.nextNode());) if (!node.parentElement.closest('.button')) for (const m of node.textContent.matchAll(/\S+/g)) {
          const range = document.createRange()
          range.setStart(node, m.index); range.setEnd(node, m.index + m[0].length)
          if (new Set([...range.getClientRects()].filter(q => q.width > 0.5).map(q => Math.round(q.top))).size > 1) { split++; words.push(m[0]) }
        }
      }
      return { height: region.offsetHeight, range: region.scrollWidth - region.clientWidth, split, words: words.slice(0, 4).join(' '),
        card: region.closest('.card').offsetHeight }
    })
    log(browserName, 'card', { rule, root, ...found[`${rule} ${root}`] })
  }
  // With the card's anywhere the checksum and the headings split and the table fits at 16px. At 32px most cells take
  // one letter per line.
  expect(found['container 16'].range).toBe(0)
  expect(found['container 16'].split).toBeGreaterThan(0)
  expect(found['container 32'].split).toBeGreaterThan(5)
  expect(found['container 32'].height).toBeGreaterThan(3 * found['reset 32'].height)
  // With break-word the table keeps its words and scrolls.
  for (const root of [16, 32]) {
    expect(found[`reset ${root}`].split).toBe(0)
    expect(found[`reset ${root}`].range).toBeGreaterThan(100)
  }
})

// Squeezed buttons. Each case is a host with a control in it, measured in one pass per candidate and text size.
const labels = { en: 'Save draft', pt: 'Guardar rascunho', fr: 'Enregistrer le brouillon', de: 'Zwischenspeichern' }
const controls = {
  button: l => `<button class="button" type="button">${l}</button>`,
  link: l => `<a class="button" href="#html">${l}</a>`,
  submit: l => `<input class="button" type="submit" value="${l}">`,
  native: l => `<button type="button">${l}</button>`,
}
const inRegion = (table, width = 220) => `<div class="table-container" role="region" aria-label="Case" tabindex="0" style="inline-size: ${width}px">${table}</div>`
const beside = (c, style = '') => `<table class="table"${style}><tbody><tr><td class="neighbour">${sentence}</td><td>${c}</td></tr></tbody></table>`
const fixed = ' style="table-layout: fixed; inline-size: 220px"'
const squeezeHosts = {
  // The roadmap's case: a 220px region with the standard padding and collapsed borders.
  'table 220': c => inRegion(beside(c)),
  'group in cell': c => inRegion(beside(`<div class="buttons">${c}<button class="button" type="button">Publish</button></div>`)),
  'card table': c => `<article class="card" style="inline-size: calc(220px + 2 * var(--alma-space))"><div class="card-content">${inRegion(beside(c), 220)}</div></article>`,
  // A fixed layout, where the cell no longer grows for its longest word, with and without the region.
  'fixed in region': c => inRegion(beside(c, fixed)),
  'fixed table': c => beside(c, fixed),
  // Automatic tracks in an author's grid, and a block outside any layout.
  'grid auto auto': c => `<div style="display: grid; grid-template-columns: auto auto; column-gap: 0.75rem; inline-size: 220px"><p class="neighbour">${sentence}</p>${c}</div>`,
  'grid 1fr auto': c => `<div style="display: grid; grid-template-columns: 1fr auto; column-gap: 0.75rem; inline-size: 220px"><p class="neighbour">${sentence}</p>${c}</div>`,
  'block 120': c => `<div style="inline-size: 120px">${c}</div>`,
}
// A button with an icon and a span, which an unguarded inline-block would turn into inline content.
const icon = '<button class="button" type="button" style="gap: 0.4em"><svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><rect width="20" height="20" fill="currentColor"/></svg><span>Save draft</span></button>'
const iconHosts = { 'icon fixed 220': inRegion(beside(icon, fixed)), 'icon auto 360': inRegion(beside(icon), 360) }

// Lines, width and what escapes, for the first control of every case.
const measureControls = () => [...document.querySelectorAll('#study [data-case]')].map(box => {
  const el = box.querySelector('.button, button, input')
  const r = el.getBoundingClientRect()
  const cs = getComputedStyle(el)
  const words = node => {
    const found = []
    for (const m of node.textContent.matchAll(/\S+/g)) {
      const range = document.createRange()
      range.setStart(node, m.index); range.setEnd(node, m.index + m[0].length)
      if (new Set([...range.getClientRects()].filter(q => q.width > 0.5).map(q => Math.round(q.top))).size > 1) found.push(m[0])
    }
    return found
  }
  // Spill is text past the button's border, which shows outside it. Crowding is text in its padding.
  let lines, spill, crowd = 0, broken = []
  if (el.tagName === 'INPUT') {
    lines = Math.round((el.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)) / parseFloat(cs.lineHeight))
    // WebKit reports 1px more than the client width for a submit input even when it fits.
    spill = Math.max(0, el.scrollWidth - el.clientWidth - 1)
  } else {
    const text = [...el.childNodes].find(n => n.nodeType === 3)
    const range = document.createRange()
    range.selectNodeContents(text)
    const t = range.getBoundingClientRect()
    const tops = new Set([...range.getClientRects()].filter(q => q.width > 0.5).map(q => Math.round(q.top)))
    lines = tops.size
    spill = Math.max(0, r.left - t.left, t.right - r.right)
    crowd = Math.max(0, r.left + parseFloat(cs.borderLeftWidth) + parseFloat(cs.paddingLeft) - t.left,
      t.right - (r.right - parseFloat(cs.borderRightWidth) - parseFloat(cs.paddingRight)))
    broken = words(text)
  }
  // Compare grids and blocks with their actual host, not the wider example containing it.
  const cell = (el.closest('td') || box.firstElementChild).getBoundingClientRect()
  const scroller = box.querySelector('.table-container')
  const neighbour = box.querySelector('.neighbour')?.firstChild
  return { case: box.dataset.case, display: cs.display, wrap: cs.overflowWrap, lines, width: +r.width.toFixed(1),
    spill: +spill.toFixed(1), crowd: +crowd.toFixed(1), broken: broken.join(' '),
    outside: +Math.max(0, cell.left - r.left, r.right - cell.right).toFixed(1),
    scroll: scroller ? scroller.scrollWidth - scroller.clientWidth : null, neighbourSplit: neighbour ? words(neighbour).length : 0 }
})
// The icon, the label and the space between them.
const measureIcons = () => [...document.querySelectorAll('#study [data-icon]')].map(box => {
  const b = box.querySelector('.button'), svg = b.querySelector('svg').getBoundingClientRect(), span = b.querySelector('span')
  const s = span.getBoundingClientRect(), r = b.getBoundingClientRect()
  const range = document.createRange()
  range.selectNodeContents(span)
  return { case: box.dataset.icon, display: getComputedStyle(b).display, width: +r.width.toFixed(1), height: +r.height.toFixed(1),
    gap: +(s.left - svg.right).toFixed(1), middle: +((svg.top + svg.bottom) / 2 - (s.top + s.bottom) / 2).toFixed(1),
    lines: new Set([...range.getClientRects()].filter(q => q.width > 0.5).map(q => Math.round(q.top))).size }
})

test('a button squeezed by a table cell or an automatic grid track', async ({ page, browserName }) => {
  const found = {}, icons = {}
  for (const root of [16, 32]) for (const [candidate, css] of Object.entries(squeeze)) {
    await prepare(page, { root, css: css + cells.normal })
    const html = Object.entries(squeezeHosts).flatMap(([host, wrap]) => Object.entries(controls).flatMap(([kind, control]) =>
      Object.entries(labels).map(([lang, label]) => `<div data-case="${host}|${kind}|${lang}" lang="${lang}" style="margin-block: 12px">${wrap(control(label))}</div>`))).join('')
      + Object.entries(iconHosts).map(([name, h]) => `<div data-icon="${name}" style="margin-block: 12px">${h}</div>`).join('')
    await place(page, html)
    // One line per candidate, size and host: lines, width, spill, crowding and the region's scroll for each control and label.
    const lines = {}
    for (const row of await page.evaluate(measureControls)) {
      const [host, kind, lang] = row.case.split('|')
      found[[candidate, root, host, kind, lang].join(' ')] = row
      ;(lines[host] ??= {})[`${kind} ${lang}`] = `${row.lines}L ${row.width} s${row.spill} c${row.crowd} o${row.outside} r${row.scroll} n${row.neighbourSplit} ${row.display}`
    }
    for (const [host, cases] of Object.entries(lines)) log(browserName, 'squeeze', { candidate, root, host, cases })
    for (const row of await page.evaluate(measureIcons)) {
      icons[`${candidate} ${root} ${row.case}`] = row
      log(browserName, 'icon', { candidate, root, ...row })
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), candidate).toBe(0)
  }
  const at = (...key) => found[key.join(' ')]
  const kinds = ['button', 'link', 'submit']
  // The existing rule splits Save draft inside its words in the roadmap's table.
  expect(at('existing', 16, 'table 220', 'button', 'en').lines).toBeGreaterThanOrEqual(4)
  expect(at('existing', 16, 'table 220', 'button', 'en').broken).not.toBe('')
  // Both break-word rules keep whole words in the roadmap's table without the region scrolling.
  for (const candidate of ['direct', 'wrapper']) for (const lang of ['en', 'pt']) for (const kind of kinds) {
    const row = at(candidate, 16, 'table 220', kind, lang)
    expect(row.lines, `${candidate} ${kind} ${lang}`).toBeLessThanOrEqual(2)
    expect(row.spill + row.crowd + row.outside + row.scroll, `${candidate} ${kind} ${lang}`).toBe(0)
  }
  // The wrapper's rule reaches a group in a cell, where the direct rule misses.
  for (const kind of kinds) {
    expect(at('wrapper', 16, 'group in cell', kind, 'pt').lines, kind).toBeLessThanOrEqual(2)
    expect(at('wrapper', 16, 'group in cell', kind, 'pt').scroll, kind).toBe(0)
  }
  expect(at('direct', 16, 'group in cell', 'button', 'en').broken).not.toBe('')
  // In a fixed layout inside the region the guarded rule applies, and the long word wraps inside its control.
  // The direct rule lets the same word leave its button.
  for (const kind of ['button', 'link']) {
    const row = at('wrapper', 16, 'fixed in region', kind, 'de')
    expect(row, kind).toMatchObject({ display: 'inline-block', wrap: 'break-word', spill: 0, crowd: 0 })
    expect(row.lines, kind).toBeGreaterThanOrEqual(2)
    expect(at('direct', 16, 'fixed in region', kind, 'de').spill, kind).toBeGreaterThan(0)
  }
  // At 32px the 64px control leaves its label almost no room. The guarded rule still keeps it on the button, and
  // crowds the padding more than the existing rule, which centres the letters.
  for (const lang of ['en', 'pt', 'de']) {
    const a = at('wrapper', 32, 'fixed in region', 'button', lang), b = at('existing', 32, 'fixed in region', 'button', lang)
    expect(a.spill, lang).toBe(0)
    expect(a.crowd, lang).toBeGreaterThan(b.crowd)
    expect(at('direct', 32, 'fixed in region', 'button', lang).spill, lang).toBeGreaterThan(0)
  }
  // Outside a region the wrapper's rule does nothing: grids, blocks and a fixed table keep the existing result.
  for (const root of [16, 32]) for (const host of ['grid auto auto', 'grid 1fr auto', 'block 120', 'fixed table'])
  for (const kind of kinds) for (const lang of Object.keys(labels)) {
    const a = at('wrapper', root, host, kind, lang), b = at('existing', root, host, kind, lang)
    expect(a, `${root} ${host} ${kind} ${lang}`).toEqual(b)
  }
  for (const host of ['grid auto auto', 'grid 1fr auto']) {
    const local = at('wrapper', 32, host, 'button', 'de')
    const global = at('button', 32, host, 'button', 'de')
    expect(global.lines).toBeLessThan(local.lines)
    expect(global.outside).toBeGreaterThan(local.outside + 200)
  }
  // A card's anywhere no longer splits the neighbour's words inside the region.
  expect(at('existing', 32, 'card table', 'button', 'en').neighbourSplit).toBeGreaterThan(0)
  expect(at('wrapper', 32, 'card table', 'button', 'en').neighbourSplit).toBe(0)
  // Known harm of the global change: a long word outside any layout leaves its button.
  expect(at('button', 16, 'block 120', 'button', 'de').spill).toBeGreaterThan(0)
  expect(at('existing', 16, 'block 120', 'button', 'de').spill).toBe(0)
  // nowrap and max-content keep one line by making the region scroll.
  expect(at('max-content', 16, 'table 220', 'button', 'pt').scroll).toBeGreaterThan(40)
  expect(at('nowrap', 16, 'table 220', 'button', 'pt').scroll).toBeGreaterThan(40)
  // The guard leaves a button with an icon exactly as it was. Without the guard the icon's gap is lost.
  for (const name of Object.keys(iconHosts)) for (const root of [16, 32]) {
    const { case: _a, ...a } = icons[`wrapper ${root} ${name}`]
    const { case: _b, ...b } = icons[`existing ${root} ${name}`]
    expect(a, `${name} ${root}`).toEqual(b)
    expect(icons[`unguarded ${root} ${name}`].display, `${name} ${root}`).toBe('inline-block')
  }
  expect(Math.abs(icons['unguarded 16 icon auto 360'].gap - icons['existing 16 icon auto 360'].gap)).toBeGreaterThan(2)
})

// Natural sizing in an author's compositions, author overrides and nested content.
test('the region in nested compositions, under author overrides and with nested content', async ({ page, browserName }) => {
  const table = `<table class="table"><tbody><tr><td>First light</td><td>Cotton</td><td>${checksum}</td></tr></tbody></table>`
  const wrap = `<div class="table-container" role="region" aria-label="Case" tabindex="0">${table}</div>`
  const nests = {
    'flex item': `<div style="display: flex; gap: 1rem"><nav style="flex: none">Menu</nav>${wrap}</div>`,
    'inside a flex item': `<div style="display: flex; gap: 1rem"><nav style="flex: none">Menu</nav><div>${wrap}</div></div>`,
    'inside a flex item, min 0': `<div style="display: flex; gap: 1rem"><nav style="flex: none">Menu</nav><div style="min-inline-size: 0">${wrap}</div></div>`,
    'grid auto track': `<div style="display: grid; grid-template-columns: auto 1fr; gap: 1rem"><nav>Menu</nav><div>${wrap}</div></div>`,
    'columns > div': `<div class="columns"><div><div>${wrap}</div></div><div>Notes</div></div>`,
    'grid > div': `<div class="grid"><div><div>${wrap}</div></div></div>`,
    'stack > div': `<div class="stack"><div>${wrap}</div></div>`,
    'cluster > region': `<div class="cluster">${wrap}<span>Notes</span></div>`,
    'cluster > div': `<div class="cluster"><div>${wrap}</div><span>Notes</span></div>`,
    'cluster > div, min 0': `<div class="cluster"><div style="min-inline-size: 0">${wrap}</div><span>Notes</span></div>`,
  }
  const found = {}
  for (const root of [16, 32]) for (const [rule, css] of Object.entries({ container, reset, 'table class': container + ':where(.table) { overflow-wrap: break-word }', 'reset bleed': reset + remedies.bleed })) {
    if (rule === 'reset bleed' && root !== 16) continue
    await prepare(page, { width: 700, root, css: css + cells.normal })
    // One composition at a time, so the document's overflow belongs to that composition alone.
    for (const [nest, html] of Object.entries(nests)) {
      await place(page, `<div data-nest style="inline-size: 320px">${html}</div>`)
      const row = await page.evaluate(() => {
        const box = document.querySelector('#study [data-nest]'), region = box.querySelector('.table-container')
        return { host: box.scrollWidth - box.clientWidth, range: region.scrollWidth - region.clientWidth,
          vertical: region.scrollHeight - region.clientHeight,
          document: document.documentElement.scrollWidth - document.documentElement.clientWidth }
      })
      found[`${rule} ${root} ${nest}`] = row
      log(browserName, 'nesting', { rule, root, nest, ...row })
      expect(row.vertical, `${rule} ${root} ${nest}`).toBe(0)
    }
  }
  const at = key => found[key]
  for (const root of [16, 32]) {
    // Known failures under either rule: an item that keeps its automatic minimum takes the table's minimum.
    for (const rule of ['container', 'reset']) for (const nest of ['inside a flex item', 'grid auto track'])
      expect(at(`${rule} ${root} ${nest}`).host, `${rule} ${root} ${nest}`).toBeGreaterThan(100)
    // The reset's counterexample: a cluster's item no longer passes anywhere to the table, and keeps its own minimum.
    expect(at(`reset ${root} cluster > div`).host).toBeGreaterThan(100)
    expect(at(`table class ${root} cluster > div`).host).toBeGreaterThan(100)
    expect(at(`container ${root} cluster > div`).host).toBe(0)
    // Where the parent lets the region shrink, the reset scrolls locally and the host keeps its width.
    for (const nest of ['flex item', 'inside a flex item, min 0', 'columns > div', 'grid > div', 'stack > div', 'cluster > region', 'cluster > div, min 0']) {
      expect(at(`reset ${root} ${nest}`), `${root} ${nest}`).toMatchObject({ host: 0, document: 0 })
      expect(at(`reset ${root} ${nest}`).range, `${root} ${nest}`).toBeGreaterThan(100)
    }
  }
  // A negative margin pushes even the good cases 6px past their host.
  expect(at('reset bleed 16 stack > div').host).toBeGreaterThan(5)

  // Author rules outside Alma's layers replace every candidate declaration. Nested content keeps its own wrapping.
  await prepare(page, { css: squeeze.wrapper + cells.normal + remedies.room })
  await place(page, `<style>.mine { overflow-x: visible; padding: 0 } .mine table { border-collapse: separate } .mine td { padding: 2px }
    .mine .button { display: inline-flex; overflow-wrap: anywhere }</style>
    <div class="table-container" role="region" aria-label="Case" tabindex="0"><table class="table"><tbody><tr>
      <td><p>Notes</p><h4>Heading</h4><div class="card">Card</div><button class="button" type="button">Save</button></td></tr></tbody></table></div>
    <div class="table-container mine" role="region" aria-label="Mine" tabindex="0"><table class="table"><tbody><tr>
      <td><button class="button" type="button">Save</button></td></tr></tbody></table></div>`)
  const styles = await page.evaluate(() => [...document.querySelectorAll('#study .table-container')].map(region => {
    const cs = getComputedStyle(region), t = getComputedStyle(region.querySelector('table')), td = getComputedStyle(region.querySelector('td'))
    const wrap = s => region.querySelector(s) && getComputedStyle(region.querySelector(s)).overflowWrap
    const b = getComputedStyle(region.querySelector('.button'))
    return { overflowX: cs.overflowX, padding: cs.paddingTop, collapse: t.borderCollapse, cell: td.paddingTop + ' ' + td.paddingLeft,
      valign: td.verticalAlign, button: b.display + ' ' + b.overflowWrap, p: wrap('p'), h4: wrap('h4'), card: wrap('.card') }
  }))
  log(browserName, 'overrides', { styles })
  expect(styles[0]).toMatchObject({ overflowX: 'auto', padding: '6px', collapse: 'collapse', cell: '8px 12px', valign: 'middle',
    button: 'inline-block break-word', p: 'break-word', h4: 'anywhere', card: 'anywhere' })
  expect(styles[1]).toMatchObject({ overflowX: 'visible', padding: '0px', collapse: 'separate', cell: '2px 2px', button: 'inline-flex anywhere' })
})

// A region directly in a body with no inset, against the window's edge. The window cuts the region's own indicator
// there, which is the document's clipping and not the region's.
test('a region against the window’s edge', async ({ page, browserName }) => {
  for (const [remedy, remedyCSS] of Object.entries(remedies)) for (const dir of ['ltr', 'rtl']) {
    await page.setViewportSize({ width: 320, height: 600 })
    await page.setContent(`<!doctype html><html dir="${dir}"><style>${before}</style><style>@layer alma.components {${reset + cells.normal + remedyCSS}}</style>
      <body>${region(actions).replace('<p><a href="#html" id="probe-before">', '<p><a href="#x" id="probe-before">')}</body>`)
    const stops = await walk(page, browserName)
    expect(stops.forward.map(s => s.id)).toEqual(stopOrder)
    const own = stops.forward[0]
    const result = await state(page)
    log(browserName, 'edge', { remedy, dir, inline: own.inline, scrollport: own.scrollport, page: result.page })
    expect(own.scrollport).toBe(0)
    expect(own.inline).toBeGreaterThan(remedy === 'bleed' ? 8 : 5)
    expect(result.page > 0).toBe(remedy === 'bleed')
  }
})

// A nested action narrower than the region can still be mostly hidden after Tab. Recreate the 248px
// available in the guide at 320px with doubled text. Test each direction from an unscrolled region.
test('a translated action in a nested table at doubled text', async ({ page, browserName }) => {
  const table = `<table class="table"><thead><tr><th>Edition</th><th>Action</th></tr></thead>
    <tbody><tr><th scope="row">Edição especial</th><td><table><tbody><tr><td>
      <button class="button" lang="pt" type="button" data-stop="save">Guardar rascunho</button>
    </td></tr></tbody></table></td></tr></tbody><tfoot><tr><td>Porto</td><td>1</td></tr></tfoot></table>`
  for (const dir of ['ltr', 'rtl']) for (const forward of [true, false]) {
    await prepare(page, { width: 320, height: 900, root: 32, css: squeeze.wrapper + cells['normal max'] })
    await place(page, `<div style="inline-size: 248px">${region(table)}</div>`, dir)
    await page.locator(forward ? '#probe-before' : '#probe-after').focus()
    if (forward) await page.keyboard.press(next(browserName))
    await page.keyboard.press(forward ? next(browserName) : back(browserName))
    const focus = await page.evaluate(indicator)
    const start = await state(page)
    const button = await page.locator('[data-stop=save]').evaluate(el => el.offsetWidth)
    expect(focus).toMatchObject({ id: 'save', visible: true })
    expect(button + 12).toBeLessThan(248)
    expect(start.page).toBe(0)
    expect(focus.scrollport).toBeGreaterThan(120)
    const end = await arrow(page, browserName, dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight', true)
    const revealed = await page.evaluate(indicator)
    log(browserName, 'nested action', { dir, forward, button, cut: focus.scrollport, after: revealed.scrollport, range: end.range })
    expect(revealed).toMatchObject({ id: 'save', visible: true, scrollport: 0 })
  }
})
