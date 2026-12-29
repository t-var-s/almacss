// A table and its scrolling region: rules between rows, alignment, the three modifiers, the keyboard and actions on one line.
const { test, expect, guide } = require('./fixture.cjs')
const { readFileSync } = require('node:fs')
const css = readFileSync(require.resolve('../alma.css'), 'utf8')

const next = browserName => browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab'
const back = browserName => 'Shift+' + next(browserName)

// Every cell of a table's own row groups, with its logical borders, padding and alignment.
const cells = table => table.evaluate(t => [...t.querySelectorAll(':scope > :is(thead, tbody, tfoot) > tr > *')].map(cell => {
  const s = getComputedStyle(cell)
  return { text: cell.textContent.trim(), group: cell.parentElement.parentElement.localName,
    top: parseFloat(s.borderBlockStartWidth), bottom: parseFloat(s.borderBlockEndWidth),
    start: parseFloat(s.borderInlineStartWidth), end: parseFloat(s.borderInlineEndWidth),
    left: parseFloat(s.borderLeftWidth), right: parseFloat(s.borderRightWidth),
    padding: s.paddingTop + ' ' + s.paddingInlineStart, valign: s.verticalAlign, align: s.textAlign }
}))
const byText = (rows, text) => rows.find(r => r.text === text)

// Wait until the region's scroll position holds for ten animation frames, which follows an animated keyboard scroll
// however busy the machine is, then report it with the region's range.
const settle = region => region.evaluate(el => new Promise(resolve => {
  let last = el.scrollLeft, same = 0, frames = 0
  const tick = () => {
    const now = el.scrollLeft
    same = Math.abs(now - last) < 0.01 ? same + 1 : 0
    last = now
    if (same >= 10 || ++frames > 600) resolve({ left: now, range: el.scrollWidth - el.clientWidth })
    else requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}))

// Scroll with an arrow key until the region stops moving. WebKit scrolls while a key is held and Playwright sends no
// repeat, so WebKit holds the key. The others take bursts of presses.
async function arrow(page, region, browserName, key) {
  let { left: best } = await settle(region)
  for (let still = 0, i = 0; still < 2 && i < 80; i++) {
    if (browserName === 'webkit') {
      await page.keyboard.down(key)
      await page.waitForTimeout(300)
      await page.keyboard.up(key)
    } else for (let n = 0; n < 5; n++) await page.keyboard.press(key)
    const { left } = await settle(region)
    still = Math.abs(left - best) < 0.5 ? still + 1 : 0
    best = left
  }
  return settle(region)
}

// The focused element, identified by its place among the region's actions, and its own focus indicator against the
// region's visible box and the window's inline edges. The indicator's reach is read from its computed outline.
const ring = page => page.evaluate(() => {
  const el = document.activeElement, s = getComputedStyle(el), container = el.closest('.table-container')
  const visible = el.matches(':focus-visible') && s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2
  const reach = visible ? parseFloat(s.outlineWidth) + parseFloat(s.outlineOffset) : 0
  const box = el.getBoundingClientRect(), r = container.getBoundingClientRect()
  const room = { left: r.left + container.clientLeft, top: r.top + container.clientTop }
  room.right = room.left + container.clientWidth
  room.bottom = room.top + container.clientHeight
  const outer = { left: box.left - reach, right: box.right + reach, top: box.top - reach, bottom: box.bottom + reach }
  const cut = { left: Math.max(0, room.left - outer.left), right: Math.max(0, outer.right - room.right),
    block: Math.max(0, room.top - outer.top, outer.bottom - room.bottom) }
  return { index: [...container.querySelectorAll('a[href], button, input')].indexOf(el), text: el.textContent.trim(), visible, reach,
    fits: outer.right - outer.left <= container.clientWidth, cut, whole: Math.max(cut.left, cut.right, cut.block) <= 0.5,
    window: Math.max(0, -outer.left, outer.right - document.documentElement.clientWidth) }
})

// With focus on an action, press the arrow towards one side a step at a time until that side of its indicator shows,
// focus moves away or the region stops at the end of its range. Returns the last reading.
async function expose(page, region, browserName, side) {
  const key = side === 'left' ? 'ArrowLeft' : 'ArrowRight'
  let now = await ring(page)
  const index = now.index
  for (let i = 0, last = NaN; i < 40 && now.cut[side] > 0.5 && now.index === index; i++) {
    if (browserName === 'webkit') {
      await page.keyboard.down(key)
      await page.waitForTimeout(40)
      await page.keyboard.up(key)
    } else await page.keyboard.press(key)
    const { left } = await settle(region)
    now = await ring(page)
    if (left === last) break
    last = left
  }
  return now
}

test('rules start each following row, with heavier ones around the head and foot, and leave nested plain tables alone', async ({ page }) => {
  // The guide's three examples, then a table with two head rows, three bodies and two foot rows, a body alone,
  // a nested plain table and a heading that keeps its own align attribute.
  await page.locator('[aria-label="Reservations"]').evaluate(el => el.insertAdjacentHTML('afterend', `<div class="table-container" id="case">
    <table class="table" id="groups"><thead><tr><th>A</th><th>B</th></tr><tr><th>C</th><th align="center">D</th></tr></thead>
      <tbody><tr><td>E</td><td>F</td></tr></tbody><tbody><tr><td>G</td><td><table><tbody><tr><td>H</td></tr><tr><td>I</td></tr></tbody></table></td></tr></tbody>
      <tbody><tr><td>J</td><td>K</td></tr></tbody><tfoot><tr><td>L</td><td>M</td></tr><tr><td>N</td><td>O</td></tr></tfoot></table>
    <table class="table" id="body"><tbody><tr><td>P</td></tr><tr><td>Q</td></tr></tbody></table></div>`))
  for (const dir of ['ltr', 'rtl']) {
    await page.evaluate(dir => { for (const el of document.querySelectorAll('#html .table-container')) el.dir = dir }, dir)
    const label = dir
    const editions = await cells(page.locator('[aria-label="Editions"] > table'))
    // A head row, then two body rows of three cells.
    expect(editions.map(c => c.top), label).toEqual([0, 0, 0, 2, 2, 2, 1, 1, 1])
    for (const c of editions) {
      expect([c.bottom, c.start, c.end], label + c.text).toEqual([0, 0, 0])
      expect(c.valign, label).toBe('top')
      expect(c.padding, label).toBe('8px 12px')
    }
    expect(editions.filter(c => c.group === 'thead').every(c => c.align === 'start'), label).toBe(true)

    // A grid: each cell draws its top and inline end, and the table its bottom and inline start. No cell draws a bottom,
    // so the heading spanning the last two rows has no partial line below it.
    const papers = page.locator('[aria-label="Papers"] > table')
    const grid = await cells(papers)
    for (const c of grid) {
      expect([c.top, c.bottom, c.start, c.end], label + c.text).toEqual([1, 0, 0, 1])
      expect(dir === 'rtl' ? [c.left, c.right] : [c.right, c.left], label + c.text).toEqual([1, 0])
      expect(c.padding, label).toBe('6px 8px')
    }
    const table = await papers.evaluate(t => {
      const s = getComputedStyle(t)
      return { model: s.borderCollapse, spacing: s.borderSpacing, bottom: s.borderBlockEndWidth, start: s.borderInlineStartWidth,
        end: s.borderInlineEndWidth, width: t.offsetWidth, room: t.parentElement.clientWidth, caption: getComputedStyle(t.caption).textAlign }
    })
    expect(table).toMatchObject({ model: 'separate', spacing: '0px', bottom: '1px', start: '1px', end: '0px', caption: 'start' })
    expect(table.width, label).toBe(table.room)

    const groups = await cells(page.locator('#groups'))
    const top = text => byText(groups, text).top
    expect(['A', 'C', 'E', 'G', 'J', 'L', 'N'].map(top), label).toEqual([0, 1, 2, 1, 1, 2, 1])
    expect(byText(groups, 'D').align, label).toMatch(/center$/)
    expect(groups.every(c => c.bottom === 0), label).toBe(true)
    expect((await cells(page.locator('#body'))).map(c => c.top), label).toEqual([0, 1])
    // The nested plain table keeps the browser's cells and middle alignment.
    const inner = await page.locator('#groups table td').first().evaluate(td => {
      const s = getComputedStyle(td)
      return [s.paddingTop, s.borderTopWidth, s.verticalAlign]
    })
    expect(inner, label).toEqual(['1px', '0px', 'middle'])
  }

  // The line is a quarter of the text colour, on the page and on a coloured card in either scheme.
  await page.locator('#case').evaluate(el => el.insertAdjacentHTML('afterend',
    '<div class="card" style="--alma-color: #263469"><div class="card-content"><table class="table" id="dark"><tbody><tr><td>R</td></tr><tr><td>S</td></tr></tbody></table></div></div>'))
  for (const scheme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme: scheme })
    for (const selector of ['#body', '#dark']) {
      const [line, expected] = await page.locator(selector + ' tr + tr > td').evaluate(td => {
        const probe = document.body.appendChild(document.createElement('i'))
        const read = colour => { probe.style.color = colour; return getComputedStyle(probe).color }
        const s = getComputedStyle(td)
        const result = [read(s.borderTopColor), read(`color-mix(in srgb, ${s.color} 25%, transparent)`)]
        probe.remove()
        return result
      })
      expect(line, scheme + selector).toBe(expected)
    }
  }
})

test('the guide’s regions scroll locally, the keyboard reaches both ends and reveals each edge of a focused action', async ({ page, browserName }) => {
  test.setTimeout(240_000)
  // Narrow cells where their padding is tightest, at 320px with 16px text, and doubled text in a narrow and a wide window.
  for (const [width, root, narrow] of [[320, 16, false], [320, 16, true], [320, 32, false], [1280, 32, false]]) for (const dir of ['ltr', 'rtl']) {
    const label = `${width} ${root} ${dir} ${narrow ? 'narrow' : ''}`
    await page.setViewportSize({ width, height: 800 })
    await page.goto(guide)
    const region = page.getByRole('region', { name: 'Reservations' })
    await page.evaluate(([root, dir, narrow]) => {
      document.documentElement.style.fontSize = root + 'px'
      const region = document.querySelector('[aria-label="Reservations"]')
      region.dir = dir
      region.querySelector('table').classList.toggle('is-narrow', narrow)
    }, [root, dir, narrow])
    // From the previous example's copy button, Tab reaches the region.
    await page.locator('[aria-label="Papers"]').evaluate(el => el.closest('.example').querySelector('.copy').focus())
    await page.keyboard.press(next(browserName))
    await expect(region, label).toBeFocused()
    const scrollX = await page.evaluate(() => scrollX)
    const towards = dir === 'rtl' ? ['ArrowLeft', 'ArrowRight'] : ['ArrowRight', 'ArrowLeft']
    const end = await arrow(page, region, browserName, towards[0])
    expect(end.range, label).toBeGreaterThan(50)
    expect(Math.abs(end.left), label).toBeGreaterThanOrEqual(end.range - 1)
    // At the end of the range, Tab and Shift+Tab reach each action in order, each with its own visible indicator.
    // Focus can leave an action that starts partly hidden where it was: the browser's own scrolling does not promise
    // to reveal it. With focus still on it, the arrow keys bring an action that fits whole into view, and show each
    // end in turn of one wider than the region.
    const order = [], fits = []
    for (const key of [next(browserName), next(browserName), next(browserName), back(browserName), back(browserName)]) {
      await page.keyboard.press(key)
      await settle(region)
      const stop = await ring(page)
      order.push(stop.index)
      fits.push(stop.fits)
      expect(stop.visible, label + ' ' + stop.index).toBe(true)
      expect(stop.reach, label).toBe(6)
      const name = `${label} action ${stop.index} (${stop.text})`
      if (stop.fits) {
        let now = stop
        for (const side of ['left', 'right']) if (now.cut[side] > 0.5) now = await expose(page, region, browserName, side)
        expect(now, name + JSON.stringify(now.cut)).toMatchObject({ index: stop.index, visible: true, whole: true, window: 0 })
      } else {
        for (const side of ['left', 'right']) {
          const now = await expose(page, region, browserName, side)
          expect(now, name + ' ' + side).toMatchObject({ index: stop.index, visible: true })
          expect(now.cut[side], name + ' ' + side).toBeLessThanOrEqual(0.5)
        }
      }
    }
    expect(order, label).toEqual([0, 1, 2, 1, 0])
    // With doubled text in the narrow window each Reserve a copy is wider than the region and Details fits.
    if (width === 320 && root === 32) expect(fits, label).toEqual([false, true, false, true, false])
    // The last action sits at the region's end. Scrolled there, the cell padding keeps its edge of the indicator
    // inside, and all of it when it fits.
    await page.keyboard.press(next(browserName))
    await page.keyboard.press(next(browserName))
    const last = await arrow(page, region, browserName, towards[0])
    const edge = await ring(page)
    expect(Math.abs(last.left), label).toBeGreaterThanOrEqual(last.range - 1)
    expect(edge.index, label).toBe(2)
    expect(edge.cut[dir === 'rtl' ? 'left' : 'right'], label).toBeLessThanOrEqual(0.5)
    if (edge.fits) expect(edge, label).toMatchObject({ whole: true, window: 0 })
    await region.focus()
    const home = await arrow(page, region, browserName, towards[1])
    expect(Math.abs(home.left), label).toBeLessThanOrEqual(1)
    expect(await page.evaluate(() => [scrollX, document.documentElement.scrollWidth - document.documentElement.clientWidth]), label).toEqual([scrollX, 0])
  }
})

test('small local text keeps the cell padding an indicator needs at the region’s edge', async ({ page, browserName }) => {
  // An author's 8px table at a 16px root. Each cell keeps 6px above and below and 7px at the sides, and compact cells
  // are never wider than standard ones.
  for (const dir of ['ltr', 'rtl']) for (const narrow of [false, true]) {
    const label = `${dir} ${narrow ? 'narrow' : 'standard'}`
    await page.setViewportSize({ width: 320, height: 800 })
    await page.evaluate(([dir, narrow]) => {
      document.getElementById('small')?.remove()
      document.querySelector('[aria-label="Reservations"]').insertAdjacentHTML('afterend', `<div id="small" dir="${dir}" style="inline-size: 272.375px">
        <div class="table-container" role="region" aria-label="Small" tabindex="0"><table class="table${narrow ? ' is-narrow' : ''}" style="font-size: 8px">
          <tbody><tr><td>9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08</td><td><button class="button" type="button">Reserve</button></td></tr></tbody></table></div></div>`)
    }, [dir, narrow])
    const padding = await page.locator('#small td').first().evaluate(td => [getComputedStyle(td).paddingTop, getComputedStyle(td).paddingInlineStart])
    expect(padding, label).toEqual(['6px', '7px'])
    const region = page.getByRole('region', { name: 'Small' })
    await region.focus()
    const end = await arrow(page, region, browserName, dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight')
    expect(Math.abs(end.left), label).toBeGreaterThanOrEqual(end.range - 1)
    await page.keyboard.press(next(browserName))
    await settle(region)
    expect(await ring(page), label).toMatchObject({ index: 0, visible: true, fits: true, whole: true })
  }
})

// Labels that a squeezed table used to wrap: translated, unbroken, wrapped in a span, beside an icon, a link, a submit
// input and a group, in a region beside a long note.
const labels = ['Save draft', 'Guardar rascunho', 'Zwischenspeichern', 'Guardaralteraçõesecontinuaragoramesmo']
const actions = `<table class="table"><tbody>
  <tr><td>A first edition printed on lightly textured cotton paper with a deckled edge.</td><td>${labels.map(l => `<button class="button" type="button">${l}</button>`).join('</td><td>')}</td></tr>
  <tr><td>Signed.</td><td><button class="button" type="button"><span>Enregistrer le brouillon</span></button></td>
    <td><button class="button" type="button" style="gap: 0.4em"><svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8"/></svg><span>Guardar rascunho</span></button></td>
    <td><a class="button" href="#html-tables">Ver todos os detalhes</a></td><td><input class="button" type="submit" value="Enregistrer le brouillon"></td></tr>
  <tr><td>Two actions.</td><td colspan="4"><div class="buttons"><button class="button" type="button">Guardar rascunho</button><a class="button is-primary" href="#html-tables">Zwischenspeichern</a></div></td></tr>
</tbody></table>`
const lineCount = el => {
  const box = el.getBoundingClientRect(), s = getComputedStyle(el)
  const content = { left: box.left + parseFloat(s.borderLeftWidth) + parseFloat(s.paddingLeft) - 0.5, right: box.right - parseFloat(s.borderRightWidth) - parseFloat(s.paddingRight) + 0.5 }
  if (el.localName === 'input') {
    return { lines: Math.round((el.clientHeight - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom)) / parseFloat(s.lineHeight)), outside: Math.max(0, el.scrollWidth - el.clientWidth - 1) }
  }
  // The rectangles of the label's text alone, not of the elements around it.
  const text = []
  for (const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); walker.nextNode();) {
    const range = document.createRange()
    range.selectNodeContents(walker.currentNode)
    text.push(...[...range.getClientRects()].filter(r => r.width && r.height))
  }
  return { lines: new Set(text.map(r => Math.round(r.top))).size,
    outside: Math.max(0, ...text.map(r => Math.max(content.left - r.left, r.right - content.right))) }
}

test('actions in a table keep one line and their whole label, and buttons elsewhere still wrap', async ({ page }) => {
  await page.evaluate(lineCount => { window.lineCount = new Function('return ' + lineCount)() }, lineCount.toString())
  for (const root of [16, 32]) for (const dir of ['ltr', 'rtl']) {
    const label = `${root} ${dir}`
    await page.evaluate(([html, root, dir]) => {
      document.documentElement.style.fontSize = root + 'px'
      document.getElementById('case')?.remove()
      document.querySelector('[aria-label="Reservations"]').insertAdjacentHTML('afterend', `<div id="case" dir="${dir}">
        <div class="table-container" style="inline-size: 220px" role="region" aria-label="Case" tabindex="0">${html}</div>
        <div class="buttons" id="outside" style="max-inline-size: 13rem"><button class="button">Save changes and continue</button></div>
        <table style="inline-size: 220px" id="plain"><tbody><tr><td>A first edition printed on lightly textured cotton paper.</td><td><button class="button">Guardar rascunho</button></td></tr></tbody></table></div>`)
    }, [actions, root, dir])
    const found = await page.evaluate(() => {
      const region = document.querySelector('#case .table-container')
      const controls = [...region.querySelectorAll('.button')]
      const rect = el => el.getBoundingClientRect()
      const overlaps = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5
      return {
        controls: controls.map(el => {
          const box = rect(el), cell = rect(el.closest('td'))
          return { name: el.textContent.trim() || el.value, display: getComputedStyle(el).display, ...lineCount(el),
            pastCell: Math.max(0, cell.left - box.left, box.right - cell.right) }
        }),
        collisions: controls.flatMap((a, i) => controls.slice(i + 1).filter(b => overlaps(rect(a), rect(b))).map(b => a.textContent + ' / ' + b.textContent)),
        range: region.scrollWidth - region.clientWidth,
        page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        outside: { white: getComputedStyle(document.querySelector('#outside .button')).whiteSpace, ...lineCount(document.querySelector('#outside .button')) },
        plain: lineCount(document.querySelector('#plain .button')),
      }
    })
    for (const c of found.controls) {
      expect(c, label + ' ' + c.name).toMatchObject({ lines: 1, outside: 0, pastCell: 0 })
      // A button keeps its flex layout. In a group it is a flex item, which makes it a block-level flex container.
      expect(c.display, label + ' ' + c.name).toMatch(/^(inline-)?flex$/)
    }
    expect(found.collisions, label).toEqual([])
    expect(found.range, label).toBeGreaterThan(500)
    expect(found.page, label).toBe(0)
    // Outside a table container a button still wraps its label: in a narrow group and in a plain table.
    expect(found.outside, label).toMatchObject({ white: 'normal', outside: 0 })
    expect(found.outside.lines, label).toBeGreaterThan(1)
    expect(found.plain.lines, label).toBeGreaterThan(1)
  }
})

test('ordinary words in a cell stay whole in tags, headings, cards and groups, and the region scrolls instead', async ({ page }) => {
  const label = 'Pending approval'
  const contents = {
    text: label,
    tag: `<span class="tag is-warning">${label}</span>`,
    tags: `<div class="tags"><span class="tag">${label}</span><span class="tag">Paid</span></div>`,
    heading: `<h4>${label}</h4>`,
    stack: `<div class="stack"><p>${label}</p><p>Paid</p></div>`,
    cluster: `<div class="cluster"><span>${label}</span></div>`,
    columns: `<div class="columns"><p>${label}</p></div>`,
    card: `<div class="card card-content">${label}</div>`,
  }
  for (const root of [16, 32]) for (const dir of ['ltr', 'rtl']) {
    const found = await page.evaluate(([contents, root, dir]) => {
      document.documentElement.style.fontSize = root + 'px'
      document.getElementById('case')?.remove()
      document.querySelector('[aria-label="Reservations"]').insertAdjacentHTML('afterend', `<div id="case" class="stack" dir="${dir}">${
        Object.entries(contents).map(([kind, html]) => `<div class="table-container" data-kind="${kind}" style="inline-size: 9rem" role="region" aria-label="${kind}" tabindex="0">
          <table class="table"><tbody><tr><td>${html}</td><td>Acknowledgements</td></tr></tbody></table></div>`).join('')}
        <div class="tags" id="outside" style="inline-size: 3rem"><span class="tag">Acknowledgements</span></div></div>`)
      const split = el => {
        const words = []
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
        for (let node = walker.nextNode(); node; node = walker.nextNode()) for (const match of node.data.matchAll(/\S+/g)) {
          const range = document.createRange()
          range.setStart(node, match.index)
          range.setEnd(node, match.index + match[0].length)
          if (new Set([...range.getClientRects()].filter(r => r.width).map(r => Math.round(r.top))).size > 1) words.push(match[0])
        }
        return words
      }
      const outside = document.querySelector('#outside')
      return {
        regions: [...document.querySelectorAll('#case .table-container')].map(el => ({ kind: el.dataset.kind, split: split(el), scrolls: el.scrollWidth > el.clientWidth })),
        page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        outside: { split: split(outside), overflow: outside.scrollWidth - outside.clientWidth },
      }
    }, [contents, root, dir])
    for (const region of found.regions) expect(region, `${root} ${dir}`).toEqual({ kind: region.kind, split: [], scrolls: true })
    expect(found.page, `${root} ${dir}`).toBe(0)
    // Outside a table container a word too wide for its line still breaks inside its tag.
    expect(found.outside, `${root} ${dir}`).toEqual({ split: ['Acknowledgements'], overflow: 0 })
  }
  // One author class on the tag still decides how it breaks.
  await page.addStyleTag({ content: '.breaks { overflow-wrap: anywhere }' })
  const tag = page.locator('#case [data-kind="tag"] .tag')
  await tag.evaluate(el => el.classList.add('breaks'))
  await expect(tag).toHaveCSS('overflow-wrap', 'anywhere')
})

test('one author class replaces each table declaration, and the region stays local in Alma’s layouts', async ({ page }) => {
  await page.evaluate(() => {
    document.head.insertAdjacentHTML('beforeend', `<style>
      .loose { overflow-x: visible; overflow-wrap: anywhere }
      .ledger { border-collapse: collapse; border-spacing: 2px; inline-size: 300px }
      .cell { padding: 2px; vertical-align: middle; text-align: center; border-block-start: 3px dotted red }
      .caption { text-align: center }
      .wraps { white-space: normal; max-inline-size: 100% }
      .row { flex-wrap: wrap }</style>`)
    document.querySelector('[aria-label="Reservations"]').insertAdjacentHTML('afterend', `<div id="mine" class="table-container loose">
      <table class="table is-fullwidth ledger"><caption class="caption">Mine</caption><thead><tr><th class="cell">A</th></tr></thead>
      <tbody><tr><td class="cell"><div class="buttons row"><button class="button wraps">Save</button></div></td></tr></tbody></table></div>`)
  })
  const mine = await page.locator('#mine').evaluate(region => {
    const s = el => getComputedStyle(region.querySelector(el))
    return [getComputedStyle(region).overflowX, getComputedStyle(region).overflowWrap,
      s('table').borderCollapse, s('table').width, s('caption').textAlign, s('th').paddingTop, s('th').verticalAlign, s('th').textAlign,
      s('td').borderTopWidth, s('td').borderTopStyle, s('.button').whiteSpace, s('.button').maxInlineSize, s('.buttons').flexWrap]
  })
  expect(mine).toEqual(['visible', 'anywhere', 'collapse', '300px', 'center', '2px', 'middle', 'center', '3px', 'dotted', 'normal', '100%', 'wrap'])

  // In Alma's layouts, and in a card, the region scrolls inside itself and the host keeps its width.
  const table = await page.locator('[aria-label="Editions"]').evaluate(el => el.outerHTML.replace('aria-label="Editions"', 'aria-label="Nested"'))
  const hosts = {
    columns: `<div class="columns"><div><div>${table}</div></div><div>Notes</div></div>`,
    grid: `<div class="grid"><div><div>${table}</div></div></div>`,
    stack: `<div class="stack"><div>${table}</div></div>`,
    cluster: `<div class="cluster">${table}<span>Notes</span></div>`,
    card: `<div class="card"><div class="card-content">${table}</div></div>`,
  }
  for (const root of [16, 32]) for (const [name, html] of Object.entries(hosts)) {
    await page.setViewportSize({ width: 700, height: 800 })
    const found = await page.evaluate(([html, root]) => {
      document.documentElement.style.fontSize = root + 'px'
      document.getElementById('host')?.remove()
      document.querySelector('[aria-label="Reservations"]').insertAdjacentHTML('afterend', `<div id="host" style="inline-size: 320px">${html}</div>`)
      const host = document.getElementById('host'), region = host.querySelector('.table-container')
      // No ordinary word in the table is split.
      const split = [...region.querySelectorAll('td, th')].filter(cell => !/^[0-9a-f]{64}$/.test(cell.textContent)).some(cell => {
        return [...cell.textContent.matchAll(/\S+/g)].some(m => {
          const r = document.createRange()
          r.setStart(cell.firstChild, m.index)
          r.setEnd(cell.firstChild, m.index + m[0].length)
          return new Set([...r.getClientRects()].map(x => Math.round(x.top))).size > 1
        })
      })
      return { host: host.scrollWidth - host.clientWidth, range: region.scrollWidth - region.clientWidth, split,
        page: document.documentElement.scrollWidth - document.documentElement.clientWidth }
    }, [html, root])
    expect(found, `${root} ${name}`).toMatchObject({ host: 0, page: 0, split: false })
    expect(found.range, `${root} ${name}`).toBeGreaterThan(100)
  }
})

test('the copied table examples work on a page that links only Alma', async ({ page, browserName }) => {
  const sources = await page.locator('#html-tables ~ .example').evaluateAll(examples => examples.slice(0, 3)
    .map(example => example.querySelector('.source code').textContent))
  expect(sources.join('')).toContain('aria-label="Reservations"')
  for (const dir of ['ltr', 'rtl']) {
    await page.setViewportSize({ width: 320, height: 800 })
    await page.setContent(`<!doctype html><html lang="en" dir="${dir}"><style>${css}</style><body class="page">
      <p><a href="#top" id="start">Start</a></p>${sources.join('')}</body></html>`)
    await page.locator('#start').focus()
    // Tab reaches each labelled region in order, then the actions inside the last one.
    const order = []
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press(next(browserName))
      order.push(await page.evaluate(() => document.activeElement.getAttribute('aria-label') || document.activeElement.textContent.trim()))
    }
    expect(order, dir).toEqual(['Editions', 'Papers', 'Reservations', 'Reserve a copy', 'Details', 'Reserve a copy'])
    const region = page.getByRole('region', { name: 'Reservations' })
    await region.focus()
    const end = await arrow(page, region, browserName, dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight')
    expect(end.range, dir).toBeGreaterThan(50)
    expect(Math.abs(end.left), dir).toBeGreaterThanOrEqual(end.range - 1)
    const found = await page.evaluate(() => ({
      page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      heights: [...document.querySelectorAll('.button')].map(b => Math.round(b.getBoundingClientRect().height)),
      papers: document.querySelector('[aria-label="Papers"] table').offsetWidth - document.querySelector('[aria-label="Papers"]').clientWidth,
    }))
    expect(found.page, dir).toBe(0)
    // Each action keeps the one-line 2.5em height.
    expect(found.heights, dir).toEqual([40, 40, 40])
    expect(found.papers, dir).toBe(0)
  }
})
