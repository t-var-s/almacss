// How a table looks: rules or a grid, compact cells, full width, caption and cell alignment, stripes and hover.
// Exploratory checks for the owner's decision on Bulma's is-bordered, is-striped, is-narrow, is-hoverable and is-fullwidth.
// The guide on disk and alma.css stay unchanged. As in the table study, the stylesheet before any table rule replaces the
// guide's link in memory, and each candidate is added to Alma's component layer after it. Assertions hold what the report
// relies on, including the known failures. Ratios are compared unrounded and rounded only in the log.
const { test, expect } = require('../../tests/fixture.cjs')
const { join } = require('node:path')
const { readFileSync } = require('node:fs')

const before = readFileSync(join(__dirname, '../typography/ordinary-base.css'), 'utf8')
const log = (browserName, topic, row) => console.log(JSON.stringify({ browserName, topic, ...row }))
const next = browserName => browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab'
const back = browserName => 'Shift+' + next(browserName)
const r3 = x => +x.toFixed(3)

// The table study's recommendation, which this study takes as given, including its guarded rule for squeezed buttons.
const base = `:where(.table-container) { overflow-x: auto; overflow-wrap: break-word }
:where(.table) { border-collapse: collapse }
:where(.table > :is(thead, tbody, tfoot) > tr > :is(td, th)) { padding: max(6px, 0.5em) 0.75em }
:where(.table-container .button:not(:has(> *))) { display: inline-block; overflow-wrap: break-word }`
// Only the table's own row groups. A plain table inside a cell keeps the browser's cells.
const cell = '.table > :is(thead, tbody, tfoot) > tr > :is(td, th)'
const mix = (colour, n) => `color-mix(in srgb, ${colour} ${n}%, transparent)`
const lines = {
  token: 'var(--alma-border)', '15%': mix('currentColor', 15), '25%': mix('currentColor', 25), '35%': mix('currentColor', 35),
  opaque: 'color-mix(in srgb, currentColor 25%, var(--_background, var(--alma-page)))',
}
// The economical default: a rule under each row, heavier under the head and over the foot, none under the last row.
const rules = line => `:where(${cell}) { border-block-end: 1px solid ${line} }
:where(.table > thead > tr:last-child > *) { border-block-end-width: 2px }
:where(.table > tfoot > tr:first-child > *) { border-block-start: 2px solid ${line} }
:where(.table > :last-child > tr:last-child > *) { border-block-end-width: 0 }
:where(.table > :is(thead, tbody, tfoot) > tr > th:not([align])) { text-align: start }`
const modifiers = line => `:where(.table.is-bordered > :is(thead, tbody, tfoot) > tr > :is(td, th)) { border: 1px solid ${line} }
:where(.table.is-narrow > :is(thead, tbody, tfoot) > tr > :is(td, th)) { padding: max(6px, 0.25em) max(7px, 0.5em) }
:where(.table.is-fullwidth) { inline-size: 100% }`
// Caption and cell alignment, compared with the browser's centred caption and middle cells.
const alignments = {
  browser: '',
  'caption start': ':where(.table > caption) { text-align: start }',
  top: `:where(${cell}) { vertical-align: top }`,
  both: `:where(.table > caption) { text-align: start } :where(${cell}) { vertical-align: top }`,
}
// Fills for a striped row, a hovered row and a striped row under the pointer. Bulma's are about 2% and 4% darker than its
// page. The inverse of the text colour is the robust alternative.
const inverse = 'color(from currentColor srgb calc(1 - r) calc(1 - g) calc(1 - b))'
const fills = {
  'tint 1': [mix('currentColor', 1), mix('currentColor', 1), mix('currentColor', 2)],
  'tint 2': [mix('currentColor', 2), mix('currentColor', 2), mix('currentColor', 4)],
  inverse: [mix(inverse, 16), mix(inverse, 16), mix(inverse, 32)],
}
// The exact author rule the report teaches, outside any layer, with no hover.
const ledger = '.ledger > tbody > tr:nth-child(even) { background-color: color-mix(in srgb, currentColor 2%, transparent) }'
const striping = ([stripe, hover, both], over = ':hover') => `
:where(.table.is-striped > tbody > tr:nth-child(even)) { background-color: ${stripe} }
:where(.table.is-hoverable > tbody > tr${over}) { background-color: ${hover} }
:where(.table.is-striped.is-hoverable > tbody > tr:nth-child(even)${over}) { background-color: ${both} }`
const appearance = ({ fill = fills['tint 2'], over, line = lines['25%'], extra = '' } = {}) =>
  base + rules(line) + modifiers(line) + (fill ? striping(fill, over) : '') + extra

// Replace the guide's link, or reset the copy already in its place, and remove the rules a colour path lacks. Then add the
// candidate to Alma's component layer and any unlayered author CSS after it.
async function prepare(page, { width = 1280, height = 900, root = 16, css = '', author = '', scheme = 'light', path = 'tinted' } = {}) {
  await page.setViewportSize({ width, height })
  return page.evaluate(([before, css, author, root, scheme, path]) => {
    let style = document.querySelector('style[data-before]')
    if (!style) {
      style = Object.assign(document.createElement('style'), { textContent: before })
      style.dataset.before = ''
      document.querySelector('link[rel="stylesheet"][href$="alma.css"]').replaceWith(style)
    }
    style.textContent = before
    const layer = [...style.sheet.cssRules].find(r => r.name === 'alma.components')
    const support = [...layer.cssRules].find(r => r.conditionText?.includes('contrast-color'))
    if (path === 'fallback') layer.deleteRule([...layer.cssRules].indexOf(support))
    if (path === 'black and white') support.deleteRule([...support.cssRules].findIndex(r => r.conditionText?.includes('srgb-linear')))
    for (const [key, text] of [['candidate', `@layer alma.components {${css}\n}`], ['author', author]]) {
      let el = document.querySelector(`style[data-${key}]`)
      if (!el) { el = document.createElement('style'); el.dataset[key] = ''; document.head.append(el) }
      el.textContent = text
    }
    document.documentElement.style.fontSize = root + 'px'
    document.documentElement.style.colorScheme = scheme
    return [...layer.cssRules].some(r => r.conditionText?.includes('contrast-color'))
  }, [before, css, author, root, scheme, path])
}

const checksums = ['9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08',
  '60303ae22b998861bce3b28f33eec1be758a213c86c93c076dbe9f558c11c752', 'a591a6d40bf420404a011733cfb7b190d62c65bf0bcda32b57b277d9ad9f146e']
// The stress case: the guide's Editions table with a caption, row headings with links, wrapped notes, a checksum that
// holds the table at its narrowest, a plain table in a cell and a foot. Four body rows, so two are striped.
const editions = classes => `<table class="${classes}">
  <caption>Editions in stock</caption>
  <thead><tr><th scope="col">Edition</th><th scope="col">Paper</th><th scope="col">Notes</th><th scope="col">Checksum</th></tr></thead>
  <tbody>
    <tr><th scope="row"><a href="#html">First light</a></th><td>Cotton</td><td>A first edition printed on lightly textured cotton paper with a deckled edge.</td><td>${checksums[0]}</td></tr>
    <tr><th scope="row"><a href="#html">Blue hour</a></th><td>Cotton</td><td>Reprinted from the original plates.</td><td>${checksums[1]}</td></tr>
    <tr><th scope="row"><a href="#html">Low tide</a></th><td><table><tbody><tr><td>Linen</td></tr><tr><td><a href="#html">Swatch</a></td></tr></tbody></table></td><td>Hand-bound.</td><td>${checksums[2]}</td></tr>
    <tr><th scope="row"><a href="#html">Salt marsh</a></th><td>Cotton</td><td>Signed.</td><td>${checksums[0]}</td></tr>
  </tbody>
  <tfoot><tr><th scope="row">Total</th><td colspan="3">Four editions</td></tr></tfoot>
</table>`
// The ordinary case: no checksum, notes that wrap in a narrow region, a button and a plain table in a cell.
const prints = classes => `<table class="${classes}">
  <caption>Prints in stock</caption>
  <thead><tr><th scope="col">Print</th><th scope="col">Size</th><th scope="col">Notes</th><th scope="col">Action</th></tr></thead>
  <tbody>
    <tr><th scope="row"><a href="#html">First light</a></th><td>A3</td><td>Cotton rag with a soft, warm white tone and a deckled edge.</td><td><button class="button" type="button">Reserve</button></td></tr>
    <tr><th scope="row"><a href="#html">Blue hour</a></th><td>A4</td><td>Signed.</td><td><button class="button" type="button">Reserve</button></td></tr>
    <tr><th scope="row"><a href="#html">Low tide</a></th><td><table><tbody><tr><td>A2</td></tr><tr><td>A1</td></tr></tbody></table></td><td>Two sizes.</td><td><button class="button" type="button">Reserve</button></td></tr>
  </tbody>
</table>`

// The guide's own Editions region, with its inline style replaced by the class and the table above in place of its own.
// The ordinary table follows it in the same preview. After the example come the ordinary table again in a wide preview, a
// short table that fits, for full width, and a table with only a body.
const install = (page, { classes = 'table', dir = 'ltr', short } = {}) => page.evaluate(([html, ordinary, dir, short]) => {
  const region = document.querySelector('[aria-label="Editions"]')
  region.removeAttribute('style')
  region.className = 'table-container'
  region.innerHTML = html
  region.parentElement.dir = dir
  document.getElementById('studies')?.remove()
  document.getElementById('ordinary')?.remove()
  const labelled = (label, table) => `<div class="table-container" role="region" aria-label="${label}" tabindex="0">${table}</div>`
  // The ordinary table shares the Editions preview, which the guide's script narrows beside its source.
  region.insertAdjacentHTML('afterend', `<div id="ordinary" style="margin-block-start: 1.5rem">${labelled('Prints', ordinary)}</div>`)
  region.closest('.example').insertAdjacentHTML('afterend', `<div class="example" id="studies"><div class="preview stack" dir="${dir}">
    ${labelled('Prints, wide', ordinary)}
    ${labelled('Papers', `<table class="${short}"><thead><tr><th scope="col">Paper</th><th scope="col">Weight</th></tr></thead>
      <tbody><tr><td>Cotton</td><td>300 g</td></tr><tr><td>Linen</td><td><table><tbody><tr><td>250 g</td></tr></tbody></table></td></tr></tbody></table>`)}
    ${labelled('Body only', `<table class="${short}"><tbody><tr><td>Cotton</td><td>300 g</td></tr><tr><td>Linen</td><td>250 g</td></tr></tbody></table>`)}
  </div></div>`)
  region.scrollLeft = 0
  region.scrollIntoView({ block: 'center' })
}, [editions(classes), prints(classes), dir, short ?? classes])

// Geometry of the regions and the computed borders, padding and alignment of the cells that matter.
const measure = page => page.evaluate(() => {
  const region = document.querySelector('[aria-label="Editions"]')
  const table = region.querySelector(':scope > table')
  const papers = document.querySelector('[aria-label="Papers"]')
  const s = el => getComputedStyle(el)
  const edges = el => ['Top', 'Right', 'Bottom', 'Left'].map(side => parseFloat(s(el)[`border${side}Width`]))
  // The notes heading, whose column is wider than the heading at every size.
  const head = table.tHead.rows[0].cells[2]
  const body = [...table.tBodies[0].rows]
  const inner = table.querySelector('td table td')
  const only = document.querySelector('[aria-label="Body only"] table').rows
  const offset = th => {
    const range = document.createRange(); range.selectNodeContents(th)
    const text = range.getBoundingClientRect(), box = th.getBoundingClientRect(), rtl = s(th).direction === 'rtl'
    return +(rtl ? box.right - parseFloat(s(th).paddingRight) - parseFloat(s(th).borderRightWidth) - text.right
      : text.left - box.left - parseFloat(s(th).paddingLeft) - parseFloat(s(th).borderLeftWidth)).toFixed(1)
  }
  return {
    table: +table.getBoundingClientRect().width.toFixed(1), height: +table.getBoundingClientRect().height.toFixed(1),
    range: region.scrollWidth - region.clientWidth, vertical: region.scrollHeight - region.clientHeight,
    page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    headRow: +table.tHead.rows[0].getBoundingClientRect().height.toFixed(2),
    outer: edges(table), head: edges(head), body: body.map(r => edges(r.cells[1])), foot: edges(table.tFoot.rows[0].cells[1]),
    bodyOnly: [...only].map(r => edges(r.cells[0])),
    padding: s(body[0].cells[1]).padding, headAlign: s(head).textAlign, headOffset: offset(head),
    inner: { edges: edges(inner), padding: s(inner).paddingTop, fill: s(inner.closest('tr')).backgroundColor },
    stripes: body.map(r => s(r).backgroundColor),
    papers: { table: +papers.querySelector('table').getBoundingClientRect().width.toFixed(1), region: papers.clientWidth,
      inner: +papers.querySelector('td table').getBoundingClientRect().width.toFixed(1) },
  }
})

// With separate borders the body already contributes one pixel above the foot. For a grid,
// the table draws two outer edges and each cell draws just its two end edges, even across a span.
const separate = `:where(.table) { border-collapse: separate; border-spacing: 0 }
:where(.table > tfoot > tr:first-child > *) { border-block-start-width: 1px }
:where(.table.is-bordered) {
  border-block-start: 1px solid ${lines['25%']};
  border-inline-start: 1px solid ${lines['25%']};
}
:where(.table.is-bordered > :is(thead, tbody, tfoot) > tr > :is(td, th)) {
  border-block-width: 0 1px;
  border-inline-width: 0 1px;
}`
const candidates = {
  'no appearance': [base, 'table'],
  rules: [appearance(), 'table'],
  grid: [appearance(), 'table is-bordered'],
  separate: [appearance({ extra: separate }), 'table'],
  'separate grid': [appearance({ extra: separate }), 'table is-bordered'],
  narrow: [appearance(), 'table is-narrow'],
  'striped hoverable': [appearance(), 'table is-striped is-hoverable'],
}

test('rules, a grid and compact cells in the Editions example, narrow and wide, enlarged and right to left', async ({ page, browserName }, testInfo) => {
  test.setTimeout(60_000)
  const found = {}
  for (const [width, root] of [[320, 16], [320, 32], [1280, 16], [1280, 32]]) for (const dir of ['ltr', 'rtl']) {
    for (const [name, [css, classes]] of Object.entries(candidates)) {
      await prepare(page, { width, root, css })
      await install(page, { classes, dir })
      const m = found[[width, root, dir, name].join(' ')] = await measure(page)
      const label = [width, root, dir, name].join(' ')
      // Local scrolling as in the table study, whatever the appearance.
      expect(m.page, label).toBe(0)
      expect(m.vertical, label).toBe(0)
      if (width === 320 || root === 32) expect(m.range, label).toBeGreaterThan(100)
      // The plain table in a cell keeps the browser's cells and no fill.
      expect(m.inner, label).toEqual({ edges: [0, 0, 0, 0], padding: '1px', fill: 'rgba(0, 0, 0, 0)' })
      if (width === 1280 && root === 16 && ['rules', 'grid', 'narrow'].includes(name))
        await page.locator('[aria-label="Editions"]').screenshot({ path: testInfo.outputPath(`editions-${name}-${dir}.png`) })
    }
    const at = name => found[[width, root, dir, name].join(' ')]
    const label = `${width} ${root} ${dir}`
    log(browserName, 'geometry', { width, root, dir, ...Object.fromEntries(Object.keys(candidates).map(n => [n,
      { table: at(n).table, height: at(n).height, range: at(n).range, headRow: at(n).headRow, padding: at(n).padding, offset: at(n).headOffset }])) })
    // No rule without the candidate. Rules: 1px under body rows, 2px under the head and over the foot, none at the end.
    expect(at('no appearance').head, label).toEqual([0, 0, 0, 0])
    expect(at('rules').head, label).toEqual([0, 0, 2, 0])
    expect(at('rules').body.map(e => e[2]), label).toEqual([1, 1, 1, 1])
    expect(at('rules').foot, label).toEqual([2, 0, 0, 0])
    // A table with only a body has a rule between its rows and none above or below.
    expect(at('rules').bodyOnly, label).toEqual([[0, 0, 1, 0], [0, 0, 0, 0]])
    // Rules add height and no width. A grid adds a pixel or so per vertical line.
    expect(at('rules').table, label).toBe(at('no appearance').table)
    expect(at('rules').height - at('no appearance').height, label).toBeGreaterThan(4)
    for (const e of [at('grid').head, ...at('grid').body, at('grid').foot]) expect(e, label).toEqual([1, 1, 1, 1])
    expect(at('grid').table - at('rules').table, label).toBeGreaterThan(0)
    expect(at('grid').table - at('rules').table, label).toBeLessThan(6)
    // No doubled inner lines or missing edges under the separate model, including the spanning footer.
    for (const [name, original] of [['separate', 'rules'], ['separate grid', 'grid']]) {
      for (const key of ['table', 'height', 'range'])
        expect(Math.abs(at(name)[key] - at(original)[key]), label + ' ' + name + ' ' + key).toBeLessThanOrEqual(1)
    }
    const grid = at('separate grid')
    expect(grid.outer, label).toEqual(dir === 'ltr' ? [1, 0, 0, 1] : [1, 1, 0, 0])
    for (const e of [grid.head, ...grid.body, grid.foot])
      expect(e, label).toEqual(dir === 'ltr' ? [0, 1, 1, 0] : [0, 0, 1, 1])
    expect(at('separate').foot, label).toEqual([1, 0, 0, 0])
    // Compact cells are narrower and shorter. A head row loses 2px each side at 16px and 8px at 32px.
    expect(at('rules').headRow - at('narrow').headRow, label).toBeCloseTo(root === 16 ? 4 : 16, 0)
    expect(at('rules').table - at('narrow').table, label).toBeGreaterThan(root === 16 ? 20 : 50)
    expect(at('rules').height - at('narrow').height, label).toBeGreaterThan(root === 16 ? 20 : 80)
    // Headings start at the start edge in both directions. Without the rule they are centred.
    expect(at('rules').headAlign, label).toBe('start')
    expect(Math.abs(at('rules').headOffset), label).toBeLessThanOrEqual(1)
    expect(at('no appearance').headOffset, label).toBeGreaterThan(2)
    // Stripes fill the even body rows only, and nothing else changes size.
    expect(at('striped hoverable').stripes.map(c => c !== 'rgba(0, 0, 0, 0)'), label).toEqual([false, true, false, true])
    expect(at('striped hoverable').table, label).toBe(at('rules').table)
    expect(at('striped hoverable').height, label).toBe(at('rules').height)
  }
})

// Where the caption sits, and where each cell's first line sits, for both tables.
const alignment = (page, label) => page.evaluate(label => {
  const region = document.querySelector(`[aria-label="${label}"]`)
  const table = region.querySelector(':scope > table')
  const s = el => getComputedStyle(el)
  const rtl = s(table).direction === 'rtl'
  const view = region.getBoundingClientRect()
  const left = view.left + region.clientLeft, right = left + region.clientWidth
  const range = document.createRange(); range.selectNodeContents(table.caption)
  const text = range.getBoundingClientRect(), box = table.getBoundingClientRect()
  // The top of the first line of text in a cell, a button's label included.
  const first = el => {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
    for (let node; (node = walker.nextNode());) if (node.textContent.trim()) {
      const r = document.createRange(); r.selectNodeContents(node); return r.getClientRects()[0].top
    }
  }
  const rows = [...table.tBodies[0].rows].map(row => {
    const top = row.getBoundingClientRect().top
    const cells = [...row.cells].map(c => ({ offset: first(c) - top, plain: !c.querySelector('table, .button') }))
    const plain = cells.filter(c => c.plain).map(c => c.offset)
    const button = row.querySelector('.button')
    return { spread: Math.max(...plain) - Math.min(...plain), link: cells[0].offset,
      label: button ? first(button) - top - cells[0].offset : null, height: row.getBoundingClientRect().height }
  })
  const inner = table.querySelector('td table')
  const host = inner.closest('td')
  return {
    caption: { visible: Math.max(0, Math.min(text.right, right) - Math.max(text.left, left)) / text.width,
      hidden: text.width - Math.max(0, Math.min(text.right, right) - Math.max(text.left, left)),
      gap: rtl ? box.right - text.right : text.left - box.left, align: s(table.caption).textAlign },
    rows,
    inner: { cell: s(inner.querySelector('td')).verticalAlign, text: s(inner.querySelector('td')).textAlign,
      top: inner.getBoundingClientRect().top - host.getBoundingClientRect().top - parseFloat(s(host).paddingTop) - parseFloat(s(host).borderTopWidth) },
  }
}, label)

test('caption at the start or centred, cells at the top or the middle, in the stress and ordinary tables', async ({ page, browserName }, testInfo) => {
  test.setTimeout(60_000)
  const found = {}
  for (const [width, root] of [[320, 16], [1280, 16], [1280, 32]]) for (const dir of ['ltr', 'rtl']) for (const [name, css] of Object.entries(alignments)) {
    await prepare(page, { width, root, css: appearance({ extra: css }) })
    await install(page, { dir })
    for (const label of ['Editions', 'Prints', 'Prints, wide']) {
      const key = [width, root, dir, name, label].join(' ')
      const m = found[key] = await alignment(page, label)
      log(browserName, 'alignment', { width, root, dir, variant: name, table: label, caption: { visible: r3(m.caption.visible), hidden: r3(m.caption.hidden), gap: r3(m.caption.gap) },
        rows: m.rows.map(r => ({ spread: r3(r.spread), link: r3(r.link), label: r.label === null ? null : r3(r.label), height: r3(r.height) })), inner: m.inner })
      // A nested plain table keeps the browser's middle cells and inherits the outer cell's start alignment either way.
      expect(m.inner.cell, key).toBe('middle')
      expect(m.inner.text, key).toBe('start')
      if (['caption start', 'both'].includes(name)) {
        // Right to left, a fractional scroll position can hide a fraction of a pixel.
        expect(m.caption.hidden, key).toBeLessThan(1)
        expect(Math.abs(m.caption.gap), key).toBeLessThan(1)
      }
      if (['top', 'both'].includes(name)) {
        // Every first line of plain text in a row starts at the same height. A nested table starts at the top of its cell.
        for (const r of m.rows) expect(r.spread, key).toBeLessThanOrEqual(1)
        expect(Math.abs(m.inner.top), key).toBeLessThanOrEqual(1)
        // A button's label sits a control's padding below the link beside it.
        if (label !== 'Editions') for (const r of m.rows) expect(r.label, key).toBeGreaterThan(5)
      }
    }
    if (width === 1280 && root === 16 && ['browser', 'both'].includes(name)) for (const label of ['Editions', 'Prints'])
      await page.locator(`[aria-label="${label}"]`).screenshot({ path: testInfo.outputPath(`${label.toLowerCase()}-${name}-${dir}.png`) })
  }
  const at = (...key) => found[key.join(' ')]
  for (const dir of ['ltr', 'rtl']) {
    // Known failure: in the guide's scripted 1280px preview, a centred caption over the wide table is mostly out of view.
    expect(at(1280, 16, dir, 'browser', 'Editions').caption.visible).toBeLessThan(0.5)
    expect(at(320, 16, dir, 'browser', 'Editions').caption.visible).toBeLessThan(0.1)
    // Middle cells put the row heading of the nine-line note far below the note's first line.
    expect(at(1280, 16, dir, 'browser', 'Editions').rows[0].spread).toBeGreaterThan(50)
    expect(at(320, 16, dir, 'browser', 'Prints').rows[0].spread).toBeGreaterThan(10)
    // Where every cell of a row is one line, middle cells line up the button's label with the link and top cells do not.
    // In the narrow preview the link wraps too, and the label is below the link's first line either way.
    expect(Math.abs(at(1280, 16, dir, 'browser', 'Prints, wide').rows[1].label)).toBeLessThan(2)
    expect(at(1280, 16, dir, 'top', 'Prints, wide').rows[1].label).toBeGreaterThan(5)
    expect(at(1280, 16, dir, 'browser', 'Prints').rows[1].label).toBeGreaterThan(5)
  }
})

test('full width fills a region only when the table fits, and author rules outside a layer replace every declaration', async ({ page, browserName }) => {
  const found = {}
  for (const [width, root] of [[320, 16], [1280, 16], [1280, 32]]) for (const dir of ['ltr', 'rtl']) for (const full of [false, true]) {
    await prepare(page, { width, root, css: appearance() })
    await install(page, { classes: full ? 'table is-fullwidth' : 'table', dir })
    const m = await measure(page)
    found[[width, root, dir, full].join(' ')] = m
    log(browserName, 'full width', { width, root, dir, full, papers: m.papers, editions: m.table, range: m.range })
    const label = `${width} ${root} ${dir} ${full}`
    if (full) {
      expect(m.papers.table, label).toBeCloseTo(m.papers.region, 0)
      // The nested plain table stays as wide as its content.
      expect(m.papers.inner, label).toBeLessThan(m.papers.table / 2)
    } else expect(m.papers.table, label).toBeLessThan(m.papers.region - 50)
    // A table wider than its region scrolls exactly as before. Full width changes nothing there.
    if (full) expect(m.range, label).toBe(found[[width, root, dir, false].join(' ')].range)
  }
  // Unlayered author CSS, with no specificity to spare, replaces borders, padding, alignment, fills and width.
  const author = `.table th, .table td { border: 0; padding: 0; text-align: center; vertical-align: middle }
    .table > caption { text-align: center } .table tbody tr { background-color: transparent } .table.is-fullwidth { inline-size: auto }`
  await prepare(page, { css: appearance({ extra: alignments.both }), author })
  await install(page, { classes: 'table is-bordered is-striped is-hoverable is-fullwidth is-narrow' })
  const m = await measure(page)
  const a = await alignment(page, 'Editions')
  log(browserName, 'author', { head: m.head, padding: m.padding, align: m.headAlign, caption: a.caption.align, stripes: m.stripes, papers: m.papers })
  expect(m.head).toEqual([0, 0, 0, 0])
  expect(m.body.flat().every(w => w === 0)).toBe(true)
  expect(m.padding).toBe('0px')
  expect(m.headAlign).toBe('center')
  expect(a.caption.align).toBe('center')
  expect(a.rows[0].spread).toBeGreaterThan(50)
  expect(m.stripes.every(c => c === 'rgba(0, 0, 0, 0)')).toBe(true)
  expect(m.papers.table).toBeLessThan(m.papers.region - 50)
})

// Colours of a screenshot, read back in the page, so what is painted can be compared with what is computed.
async function pixels(page, clip, points) {
  const shot = (await page.screenshot({ clip })).toString('base64')
  return page.evaluate(async ({ shot, points, clip }) => {
    const bitmap = await createImageBitmap(await (await fetch('data:image/png;base64,' + shot)).blob())
    const canvas = Object.assign(document.createElement('canvas'), { width: bitmap.width, height: bitmap.height })
    const context = canvas.getContext('2d')
    context.drawImage(bitmap, 0, 0)
    const scale = bitmap.width / clip.width
    return points.map(([x, y]) => [...context.getImageData(Math.floor((x - clip.x) * scale), Math.floor((y - clip.y) * scale), 1, 1).data].slice(0, 3))
  }, { shot, points, clip })
}

// The guide's preview, which paints Alma's --alma-page with --alma-text, the guide's own paper and ink as an author's page,
// the surfaces of the accessibility study and the mid greys where Alma's text has least to spare.
const surfaces = [['preview'], ['paper'], ['default', ''], ['lavender', '#e2dbff'], ['navy', '#263469'],
  ...['#747474', '#757575', '#767676', '#777777', '#787878'].map(c => [c, c])]
const mini = (head = true) => `<table class="table is-striped is-hoverable ledger">${head ? '<thead><tr><th scope="col">Edition</th><th scope="col">Paper</th></tr></thead>' : ''}<tbody>
  ${['First light', 'Blue hour', 'Low tide', 'Salt marsh'].map((n, i) => `<tr${i > 1 ? ' class="hover"' : ''}><td><a href="#html">${n}</a></td><td>Cotton</td></tr>`).join('')}</tbody></table>`
// A fixed frame in the guide, with an example and preview of its own, so every surface is painted in one screenshot.
const swatches = (page, head = true) => page.evaluate(([surfaces, mini]) => {
  document.getElementById('swatches')?.remove()
  const cards = surfaces.map(([name, colour]) => colour === undefined
    ? `<div data-surface="${name}" style="padding: 12px${name === 'paper' ? '; background: var(--paper); color: var(--ink)' : ''}">${mini}</div>`
    : `<article class="card" data-surface="${name}"${colour ? ` style="--alma-color: ${colour}"` : ''}><div class="card-content">${mini}</div></article>`)
  document.body.insertAdjacentHTML('beforeend', `<div class="example" id="swatches" style="position: fixed; inset: 0 auto auto 0; z-index: 10; inline-size: 1280px; margin: 0">
    <div class="preview" style="padding: 16px; display: grid; grid-template-columns: repeat(5, 1fr); gap: 16px">${cards.join('')}</div></div>`)
  // The preview's own background and a probe painted with Alma's page token, to show they are the same colour.
  const probe = document.createElement('div'); probe.style.background = 'var(--alma-page)'; document.body.append(probe)
  const result = { height: document.getElementById('swatches').getBoundingClientRect().height,
    preview: getComputedStyle(document.getElementById('swatches')).backgroundColor, token: getComputedStyle(probe).backgroundColor }
  probe.remove()
  return result
}, [surfaces, mini(head)])

// For each surface and body row: where to read the surface, the row's fill and the lines around it, and the computed colours.
const points = page => page.evaluate(() => [...document.querySelectorAll('#swatches [data-surface]')].map(el => {
  const box = el.getBoundingClientRect()
  const rows = [...el.querySelectorAll('tbody tr')]
  const near = y => [Math.floor(y) - 1, Math.floor(y), Math.floor(y) + 1]
  return {
    surface: el.dataset.surface, ground: [box.left + box.width / 2, box.top + 4],
    rows: rows.map(r => {
      const c = r.cells[1].getBoundingClientRect()
      return { fill: [c.left + 3, c.top + 3], above: near(c.top).map(y => [c.left + 3, y]), below: near(c.bottom).map(y => [c.left + 3, y]),
        computed: getComputedStyle(r).backgroundColor, text: getComputedStyle(r.cells[1]).color, link: getComputedStyle(r.querySelector('a')).color }
    }),
  }
}))

// Contrast from sRGB channels, with colours resolved by a canvas. A translucent fill is composited by hand, because a
// canvas would premultiply and round a 2% alpha away.
const colour = page => page.evaluate(() => {
  const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
  window.__rgba = css => {
    let alpha = 1
    const m = css.match(/^(rgba?|color)\((.*)\)$/)
    if (m) {
      const parts = m[2].includes('/') ? m[2].split('/') : null
      if (parts) { alpha = parseFloat(parts[1]); css = `${m[1]}(${parts[0]})` }
      else if (m[1] === 'rgba') { const v = m[2].split(','); alpha = parseFloat(v[3]); css = `rgb(${v.slice(0, 3)})` }
    }
    ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = css; ctx.fillRect(0, 0, 1, 1)
    return [...ctx.getImageData(0, 0, 1, 1).data.slice(0, 3), alpha]
  }
})
const luminance = c => c.slice(0, 3).map(v => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4 })
  .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0)
const ratio = (a, b) => { const [x, y] = [luminance(a), luminance(b)]; return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) }
const near = (a, b, d = 2) => a.every((v, i) => Math.abs(v - b[i]) <= d)
const strongest = (candidates, ground) => Math.max(...candidates.map(p => ratio(p, ground)))

// Read every surface for one candidate. Rows 1 to 4 are plain, striped, hovered, and striped and hovered.
async function sweep(page, height) {
  const at = await points(page)
  const flat = at.flatMap(s => [s.ground, ...s.rows.flatMap(r => [r.fill, ...r.above, ...r.below])])
  const painted = await pixels(page, { x: 0, y: 0, width: 1280, height: Math.ceil(height) }, flat)
  const colours = await page.evaluate(at => at.map(s => s.rows.map(r => [r.computed, r.text, r.link].map(c => window.__rgba(c)))), at)
  let i = 0
  return at.map((s, n) => {
    const ground = painted[i++]
    const rows = s.rows.map((r, k) => {
      const fill = painted[i++], above = painted.slice(i, i + 3), below = painted.slice(i + 3, i + 6)
      i += 6
      const [[fr, fg, fb, fa], text, link] = colours[n][k]
      const expected = ground.map((v, j) => Math.round(v * (1 - fa) + [fr, fg, fb][j] * fa))
      return { fill, alpha: fa, composite: near(fill, expected), opaque: text[3] === 1 && link[3] === 1, painted: !near(fill, ground, 0),
        text: ratio(text, fill), link: ratio(link, fill), stripe: ratio(fill, ground), above: strongest(above, ground), below: strongest(below, ground) }
    })
    return { surface: s.surface, ground, rows }
  })
}
const rowsOf = result => result.flatMap(s => s.rows.map((r, k) => ({ surface: s.surface, row: k + 1, ...r })))

test('the colour of a rule: Alma’s border token against translucent currentColor, and no rule above or below a body', async ({ page, browserName }) => {
  await colour(page)
  const found = {}
  // WebKit paints a translucent collapsed border twice, so the separated model with no spacing is measured beside it.
  const variants = { ...Object.fromEntries(Object.entries(lines).map(([n, line]) => [n, appearance({ fill: null, line })])),
    '25% separate': appearance({ fill: null, extra: separate }) }
  for (const scheme of ['light', 'dark']) for (const path of ['tinted', 'fallback']) for (const [name, css] of Object.entries(variants)) {
    await prepare(page, { scheme, path, css })
    const frame = await swatches(page, false)
    const result = found[[scheme, path, name].join(' ')] = await sweep(page, frame.height)
    // The guide's preview paints exactly Alma's page token.
    expect(frame.preview, scheme).toBe(frame.token)
    log(browserName, 'rules', { scheme, path, line: name, between: Object.fromEntries(result.map(s => [s.surface, r3(s.rows[0].below)])),
      ends: Math.max(...result.map(s => Math.max(s.rows[0].above, s.rows[3].below))) })
    for (const s of result) {
      // A rule between the rows of a table with only a body, and nothing above its first row or below its last.
      if (name !== 'token') expect(s.rows[0].below, `${scheme} ${path} ${name} ${s.surface}`).toBeGreaterThan(1.2)
      expect(s.rows[0].above, `${scheme} ${path} ${name} ${s.surface}`).toBe(1)
      expect(s.rows[3].below, `${scheme} ${path} ${name} ${s.surface}`).toBe(1)
    }
  }
  // The opaque mix avoids WebKit's double painting on Alma's own surfaces.
  for (const scheme of ['light', 'dark']) for (const path of ['tinted', 'fallback']) {
    const reference = found[`${scheme} ${path} 25% separate`]
    for (const [i, s] of found[`${scheme} ${path} opaque`].entries()) {
      if (s.surface === 'paper') continue
      expect(Math.abs(s.rows[0].below - reference[i].rows[0].below), `${scheme} ${path} ${s.surface}`).toBeLessThan(0.06)
    }
  }
  // An author can paint a background without setting an Alma token. On #bfbfbf with black text,
  // the opaque rule assumes a white page and disappears. The translucent one still follows the surface.
  for (const name of ['opaque', '25%']) {
    await prepare(page, { css: appearance({ fill: null, line: lines[name] }) })
    const frame = await swatches(page, false)
    await page.locator('#swatches [data-surface=paper]').evaluate(el => { el.style.background = '#bfbfbf'; el.style.color = 'black' })
    const paper = (await sweep(page, frame.height)).find(s => s.surface === 'paper')
    expect(paper.ground).toEqual([191, 191, 191])
    log(browserName, 'author surface', { line: name, rule: r3(paper.rows[0].below), text: r3(paper.rows[0].text) })
    if (name === 'opaque') expect(paper.rows[0].below).toBeLessThan(1.02)
    else expect(paper.rows[0].below).toBeGreaterThan(1.5)
  }
  // The same sample finds a rule below the last row when there is one, so its absence is measured.
  await prepare(page, { css: appearance({ fill: null }) })
  await swatches(page, false)
  await page.evaluate(() => document.querySelectorAll('#swatches table').forEach(t => t.classList.add('is-bordered')))
  const bordered = await sweep(page, (await page.evaluate(() => document.getElementById('swatches').getBoundingClientRect().height)))
  for (const s of bordered) expect(s.rows[3].below, s.surface).toBeGreaterThan(1.2)
  const pick = (key, surface) => found[key].find(s => s.surface === surface).rows[0].below
  // 25% of currentColor follows each surface. The token is one colour per scheme: fainter on lavender and the light
  // default card, stronger on navy and on the dark page.
  for (const scheme of ['light', 'dark']) for (const surface of ['default', 'lavender', '#767676', 'navy'])
    log(browserName, 'token against 25%', { scheme, surface, token: r3(pick(`${scheme} tinted token`, surface)), '25%': r3(pick(`${scheme} tinted 25%`, surface)) })
  expect(pick('light tinted token', 'lavender')).toBeLessThan(pick('light tinted 25%', 'lavender'))
  // Known failure: in the dark scheme the token nearly matches a mid-grey card, so the rule almost disappears.
  expect(pick('dark tinted token', '#747474')).toBeLessThan(1.1)
  // Separated cells paint 25% between 1.5 and 2.3:1 on every surface, scheme and path, in every engine, so never 3:1.
  // Collapsed, Chromium and Firefox paint the same. WebKit paints the translucent line twice, up to 4.2:1.
  for (const [key, result] of Object.entries(found)) for (const s of result) {
    if (key.endsWith(' 25% separate') || key.endsWith(' 25%') && browserName !== 'webkit') {
      expect(s.rows[0].below, `${key} ${s.surface}`).toBeGreaterThan(1.5)
      expect(s.rows[0].below, `${key} ${s.surface}`).toBeLessThan(2.3)
    }
  }
  if (browserName === 'webkit') expect(pick('light tinted 25%', 'preview')).toBeGreaterThan(pick('light tinted 25% separate', 'preview') + 0.5)
  else expect(Math.abs(pick('light tinted 25%', 'preview') - pick('light tinted 25% separate', 'preview'))).toBeLessThan(0.05)
  expect(pick('light tinted token', 'navy')).toBeGreaterThan(3)
})

test('stripes and hover against text and links on the page, cards, both schemes and every colour path', async ({ page, browserName }, testInfo) => {
  test.setTimeout(60_000)
  await colour(page)
  const found = {}
  const variants = { ...Object.fromEntries(Object.entries(fills).map(([n, f]) => [n, { css: appearance({ fill: f, over: '.hover' }) }])),
    ledger: { css: appearance({ fill: null }), author: ledger } }
  for (const scheme of ['light', 'dark']) for (const path of ['tinted', 'black and white', 'fallback']) for (const [name, v] of Object.entries(variants)) {
    const supported = await prepare(page, { scheme, path, ...v })
    expect(supported).toBe(path !== 'fallback')
    const frame = await swatches(page)
    const result = found[[scheme, path, name].join(' ')] = await sweep(page, frame.height)
    if (path === 'tinted' && ['tint 2', 'inverse'].includes(name)) await page.screenshot({ path: testInfo.outputPath(`surfaces-${name.replace(' ', '')}-${scheme}.png`),
      clip: { x: 0, y: 0, width: 1280, height: Math.ceil(frame.height) } })
    const label = `${scheme} ${path} ${name}`
    // Rows with a fill: all but the first, or the even rows for the author's stripe, which has no hover.
    const filled = name === 'ledger' ? [false, true, false, true] : [false, true, true, true]
    for (const s of result) {
      expect(s.rows.map(r => r.alpha > 0), `${label} ${s.surface}`).toEqual(filled)
      for (const [k, r] of s.rows.entries()) {
        // What is painted is what the computed fill predicts over the painted surface. Text and links are opaque.
        expect(r.composite, `${label} ${s.surface} row ${k + 1}`).toBe(true)
        expect(r.opaque, `${label} ${s.surface} row ${k + 1}`).toBe(true)
        // A tint towards the text always paints a colour of its own. The inverse may not.
        if (name !== 'inverse') expect(r.painted, `${label} ${s.surface} row ${k + 1}`).toBe(filled[k])
      }
    }
    const rows = rowsOf(result)
    log(browserName, 'surfaces', { scheme, path, fill: name,
      failures: rows.filter(r => Math.min(r.text, r.link) < 4.5).map(r => `${r.surface} ${r.row} ${r3(Math.min(r.text, r.link))}`),
      lowest: r3(Math.min(...rows.map(r => Math.min(r.text, r.link)))), linkProxy: r3(Math.min(...rows.map(r => r.link))),
      unpainted: rows.filter(r => r.alpha > 0 && !r.painted).map(r => `${r.surface} ${r.row}`),
      stripes: Object.fromEntries(result.map(s => [s.surface, s.rows.slice(1).map(r => r3(r.stripe))])) })
  }
  const pick = (key, surface, row) => rowsOf(found[key]).find(r => r.surface === surface && r.row === row)
  const low = (key, surface, row) => Math.min(pick(key, surface, row).text, pick(key, surface, row).link)
  for (const scheme of ['light', 'dark']) {
    for (const path of ['tinted', 'black and white']) {
      const key = name => `${scheme} ${path} ${name}`
      // Known failures on the mid greys where Alma's black-or-white text has least to spare. A 2% stripe alone fails
      // on #767676, in the layer or as the author's rule. A 1% stripe and 1% hover fail where they combine to 2%.
      expect(low(key('tint 2'), '#767676', 2)).toBeLessThan(4.5)
      expect(low(key('ledger'), '#767676', 2)).toBeLessThan(4.5)
      expect(low(key('tint 2'), '#757575', 4)).toBeLessThan(4.5)
      expect(low(key('tint 1'), '#757575', 4)).toBeLessThan(4.5)
      expect(low(key('tint 1'), '#767676', 1)).toBeGreaterThanOrEqual(4.5)
      // Count failing greys for each state separately. The affected greys differ across engines.
      for (const [name, expected] of [['tint 1', [0, 1, 1, 3]], ['tint 2', [0, 3, 3, 5]], ['ledger', [0, 3, 0, 3]]]) {
        const failed = rowsOf(found[key(name)]).filter(r => r.surface.startsWith('#') && Math.min(r.text, r.link) < 4.5)
        expect([1, 2, 3, 4].map(n => failed.filter(r => r.row === n).length), key(name)).toEqual(expected)
      }
      // Every other surface passes every fill.
      for (const name of ['tint 1', 'tint 2', 'ledger'])
        for (const r of rowsOf(found[key(name)]).filter(r => !r.surface.startsWith('#')))
          expect(Math.min(r.text, r.link), `${key(name)} ${r.surface} ${r.row}`).toBeGreaterThanOrEqual(4.5)
      // The inverse keeps 4.5:1 on every surface and row sampled. It raises contrast on every coloured card and lowers it
      // on Alma's light page, where the surface is lighter than the inverse.
      for (const r of rowsOf(found[key('inverse')])) {
        expect(Math.min(r.text, r.link), `${key('inverse')} ${r.surface} ${r.row}`).toBeGreaterThanOrEqual(4.5)
        if (r.row > 1 && (['lavender', 'navy'].includes(r.surface) || r.surface.startsWith('#')))
          expect(r.text, `${key('inverse')} ${r.surface} ${r.row}`).toBeGreaterThanOrEqual(pick(key('inverse'), r.surface, 1).text)
      }
      if (scheme === 'light') expect(pick(key('inverse'), 'preview', 2).text).toBeLessThan(pick(key('inverse'), 'preview', 1).text)
    }
    // Where every surface is lightened there is headroom, and every fill passes.
    for (const name of Object.keys(variants)) for (const r of rowsOf(found[`${scheme} fallback ${name}`]))
      expect(Math.min(r.text, r.link), `${scheme} fallback ${name} ${r.surface} ${r.row}`).toBeGreaterThanOrEqual(4.5)
  }
  // A nonzero alpha that paints nothing: the inverse on the light default card, whose black text inverts to its own white.
  expect(pick('light tinted inverse', 'default', 2).alpha).toBeGreaterThan(0)
  expect(pick('light tinted inverse', 'default', 2).painted).toBe(false)
  // Almost nothing on the dark page, and loud on the greys, where a 2% tint is faint.
  expect(pick('dark tinted inverse', 'preview', 2).stripe).toBeLessThan(1.02)
  expect(pick('light tinted inverse', '#767676', 2).stripe).toBeGreaterThan(1.25)
  expect(pick('light tinted tint 2', '#767676', 2).stripe).toBeLessThan(1.1)
})

// The painted focus indicator on striped rows of every surface, measured against the painted fill beside it. The sweep
// above uses the link's colour as a proxy, since the indicator takes the same colour.
test('the painted focus indicator on striped rows of every surface', async ({ page, browserName }) => {
  test.setTimeout(60_000)
  await colour(page)
  const found = []
  for (const scheme of ['light', 'dark']) for (const path of ['tinted', 'fallback']) {
    await prepare(page, { scheme, path, css: appearance({ over: '.hover' }) })
    await swatches(page)
    await page.keyboard.press(next(browserName))
    for (const s of surfaces.map(([n]) => n)) for (const row of [2, 4]) {
      const link = page.locator(`#swatches [data-surface="${s}"] tbody tr:nth-child(${row}) a`)
      await link.evaluate(a => a.focus())
      const ring = await link.evaluate(a => { const r = a.getBoundingClientRect(), c = getComputedStyle(a)
        return { visible: a.matches(':focus-visible'), colour: window.__rgba(c.outlineColor), link: window.__rgba(c.color), x: r.left, y: r.top + r.height / 2 } })
      const clip = { x: Math.floor(ring.x) - 12, y: Math.floor(ring.y) - 6, width: 16, height: 12 }
      const [paint, gap, outer] = await pixels(page, clip, [[ring.x - 4.5, ring.y], [ring.x - 1.5, ring.y], [ring.x - 9, ring.y]])
      found.push({ scheme, path, surface: s, row, visible: ring.visible, painted: near(paint, ring.colour, 2), same: near(ring.colour, ring.link, 0),
        gap: ratio(paint, gap), outer: ratio(paint, outer), proxy: ratio(ring.link, gap) })
    }
  }
  log(browserName, 'focus on surfaces', { lowest: r3(Math.min(...found.map(f => Math.min(f.gap, f.outer)))),
    rows: found.filter(f => f.gap < 5).map(f => `${f.scheme} ${f.path} ${f.surface} ${f.row} ${r3(f.gap)}`) })
  for (const f of found) {
    const label = `${f.scheme} ${f.path} ${f.surface} ${f.row}`
    expect(f.visible && f.painted && f.same, label).toBe(true)
    expect(Math.min(f.gap, f.outer), label).toBeGreaterThanOrEqual(3)
    // The proxy and the painted indicator agree.
    expect(Math.abs(f.proxy - f.gap), label).toBeLessThan(0.1)
  }
})

// Forced colours replace fills and rules with system colours. Only Chromium and Firefox paint them under emulation.
test('stripes, hover and rules in forced colours', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'WebKit reports forced colours under emulation but paints the author’s colours.')
  await colour(page)
  await page.emulateMedia({ forcedColors: 'active' })
  const found = {}
  for (const [name, fill] of Object.entries({ 'tint 2': fills['tint 2'], inverse: fills.inverse })) {
    await prepare(page, { css: appearance({ fill, over: '.hover' }) })
    const result = found[name] = await sweep(page, (await swatches(page)).height)
    log(browserName, 'forced colours', { fill: name, surfaces: result.map(s => ({ surface: s.surface, ground: s.ground,
      stripes: s.rows.map(r => r3(r.stripe)), rule: r3(s.rows[0].below), text: r3(Math.min(...s.rows.map(r => r.text))) })) })
  }
  for (const s of [...found['tint 2'], ...found.inverse]) {
    // Every surface becomes the system canvas and text stays readable.
    expect(near(s.ground, found['tint 2'][0].ground), s.surface).toBe(true)
    for (const r of s.rows) expect(r.text, s.surface).toBeGreaterThanOrEqual(4.5)
    // A rule survives as a line in the system's text colour.
    expect(s.rows[0].below, s.surface).toBeGreaterThan(3)
  }
  // Chromium drops every fill. Firefox keeps the translucent tint, now of the system's text colour, and drops the inverse.
  for (const s of found.inverse) expect(s.rows.map(r => r.painted), s.surface).toEqual([false, false, false, false])
  for (const s of found['tint 2']) {
    if (browserName === 'chromium') expect(s.rows.map(r => r.painted), s.surface).toEqual([false, false, false, false])
    else expect(s.rows[1].painted, s.surface).toBe(true)
  }
})

// A real pointer and a real keyboard in the Editions example, on the first, plain row and the second, striped row.
test('hover follows the pointer, not the keyboard, and focus stays visible on plain and striped rows both ways', async ({ page, browserName }, testInfo) => {
  await colour(page)
  const found = {}
  for (const [name, over] of [['hover', ':hover'], ['hover or focus within', ':is(:hover, :focus-within)']]) {
    await prepare(page, { css: appearance({ over }) })
    await install(page, { classes: 'table is-striped is-hoverable' })
    await page.mouse.move(1, 1)
    const row = n => page.locator('[aria-label="Editions"] > table > tbody > tr').nth(n)
    const read = async n => {
      const r = row(n)
      const box = await r.locator('td').first().boundingBox()
      const [fill] = await pixels(page, { x: Math.floor(box.x), y: Math.floor(box.y), width: 8, height: 8 }, [[Math.floor(box.x) + 3, Math.floor(box.y) + 3]])
      return { fill, computed: await r.evaluate(el => getComputedStyle(el).backgroundColor), cursor: await r.locator('td').first().evaluate(el => getComputedStyle(el).cursor) }
    }
    const rest = [await read(0), await read(1)]
    const hovered = []
    for (const n of [0, 1]) {
      const box = await row(n).locator('td').first().boundingBox()
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
      hovered.push(await read(n))
    }
    await page.mouse.move(1, 1)
    const left = await read(1)
    // The painted indicator around the focused link, against the painted fill of its row in the gap beside it.
    const focus = async n => {
      const link = row(n).locator('th a')
      // Firefox's screenshot of a page at a fractional scroll position shifts these samples by about a pixel.
      await page.evaluate(() => scrollTo(scrollX, Math.round(scrollY)))
      const ring = await link.evaluate(a => { const r = a.getBoundingClientRect(), s = getComputedStyle(a)
        return { focused: a === document.activeElement, visible: a.matches(':focus-visible'), colour: window.__rgba(s.outlineColor), x: r.left, y: r.top + r.height / 2 } })
      const [paint, gap] = await pixels(page, { x: Math.floor(ring.x) - 10, y: Math.floor(ring.y) - 4, width: 12, height: 8 }, [[ring.x - 4.5, ring.y], [ring.x - 1.5, ring.y]])
      return { focused: ring.focused, visible: ring.visible, painted: near(paint, ring.colour, 2), contrast: ratio(paint, gap), fill: (await read(n)).fill }
    }
    await page.locator('[aria-label="Editions"]').focus()
    await page.keyboard.press(next(browserName))
    const first = await focus(0)
    await page.keyboard.press(next(browserName))
    const second = await focus(1)
    await page.locator('[aria-label="Editions"]').screenshot({ path: testInfo.outputPath(`editions-focus-row2-${name.replaceAll(' ', '-')}.png`) })
    // Reverse traversal: on to the third row's link, then back to the second and the first.
    await page.keyboard.press(next(browserName))
    const third = await page.evaluate(() => document.activeElement.textContent)
    await page.keyboard.press(back(browserName))
    const secondBack = await focus(1)
    await page.keyboard.press(back(browserName))
    const firstBack = await focus(0)
    found[name] = { rest, hovered, left, first, second, third, secondBack, firstBack }
    log(browserName, 'pointer and keyboard', { variant: name, rest: rest.map(r => r.fill), hovered: hovered.map(r => r.fill), cursor: hovered[0].cursor,
      first: { ...first, contrast: r3(first.contrast) }, second: { ...second, contrast: r3(second.contrast) },
      back: [r3(secondBack.contrast), r3(firstBack.contrast)], third })
  }
  for (const [name, f] of Object.entries(found)) {
    // The pointer fills a plain row and deepens a striped one. Leaving restores the stripe. The cursor is unchanged.
    expect(f.rest[0].computed, name).toBe('rgba(0, 0, 0, 0)')
    expect(f.hovered[0].computed, name).not.toBe('rgba(0, 0, 0, 0)')
    expect(near(f.hovered[0].fill, f.rest[0].fill, 0), name).toBe(false)
    expect(luminance(f.hovered[1].fill), name).toBeLessThan(luminance(f.rest[1].fill))
    expect(f.left.fill, name).toEqual(f.rest[1].fill)
    expect(f.hovered[0].cursor, name).toBe('auto')
    expect(f.third, name).toBe('Low tide')
    expect(f.firstBack, name).toEqual(f.first)
    expect(f.secondBack, name).toEqual(f.second)
    for (const stop of [f.first, f.second, f.secondBack, f.firstBack]) {
      expect(stop.focused && stop.visible && stop.painted, name).toBe(true)
      expect(stop.contrast, name).toBeGreaterThanOrEqual(3)
    }
  }
  // Hover alone gives the keyboard nothing: the focused rows keep their resting fills. With focus within, the plain row
  // is filled and the striped row deepened.
  const h = found.hover, w = found['hover or focus within']
  expect(h.first.fill).toEqual(h.rest[0].fill)
  expect(h.second.fill).toEqual(h.rest[1].fill)
  expect(near(w.first.fill, w.rest[0].fill, 0)).toBe(false)
  expect(luminance(w.second.fill)).toBeLessThan(luminance(w.rest[1].fill))
  expect(w.second.fill).toEqual(w.hovered[1].fill)
})

// A cell spanning the last two rows starts before the last tr. Removing the last tr's bottom edge
// leaves a partial line under that cell. Drawing separators above the next row avoids the exception.
const fromStart = `:where(.table) { border-collapse: separate; border-spacing: 0 }
:where(${cell}) { border: 0 solid ${lines['25%']} }
:where(.table > :is(thead, tbody, tfoot) > tr + tr > *, .table > tbody + tbody > tr:first-child > *) { border-block-start-width: 1px }
:where(.table > :is(thead + tbody, tfoot) > tr:first-child > *) { border-block-start-width: 2px }
:where(.table.is-bordered) {
  border-block-end: 1px solid ${lines['25%']};
  border-inline-start: 1px solid ${lines['25%']};
}
:where(.table.is-bordered > :is(thead, tbody, tfoot) > tr > :is(td, th)) {
  border-block-start-width: 1px;
  border-inline-end-width: 1px;
}`

test('a heading spanning the final two rows leaves no partial rule when separators start the next row', async ({ page, browserName }) => {
  const cases = { collapsed: appearance(), separate: appearance({ extra: separate }), start: base + fromStart }
  for (const dir of ['ltr', 'rtl']) for (const [name, css] of Object.entries(cases)) {
    await prepare(page, { css })
    const results = await page.locator('[aria-label="Editions"]').evaluate((region, dir) => {
      region.removeAttribute('style')
      region.className = 'table-container'
      region.dir = dir
      const rows = `<thead><tr><th>Edition</th><th>Paper</th><th>Stock</th></tr></thead>
        <tbody><tr><th scope="row">First light</th><td>Cotton</td><td>12</td></tr></tbody>
        <tbody><tr><th scope="rowgroup" rowspan="2">Blue hour</th><td>Linen</td><td>4</td></tr>
          <tr><td>Silk</td><td>2</td></tr></tbody>`
      region.innerHTML = ['table', 'table is-bordered'].map(c => `<table class="${c}">${rows}</table>`).join('')
      return [...region.children].map(t => {
        const [head, first, span, last] = [...t.rows].map(r => getComputedStyle(r.cells[0]))
        const border = s => parseFloat(s.borderBlockStartWidth) + parseFloat(s.borderBlockEndWidth)
        return { width: t.offsetWidth, height: t.offsetHeight, head: border(head), first: border(first),
          span: border(span), last: border(last), bottom: [span, last].map(s => parseFloat(s.borderBlockEndWidth)),
          outer: parseFloat(getComputedStyle(t).borderBlockEndWidth) }
      })
    }, dir)
    const [ruled, grid] = results
    log(browserName, 'row span', { dir, name, ruled, grid })
    expect(ruled.bottom).toEqual(name === 'start' ? [0, 0] : [1, 0])
    if (name === 'start') {
      expect(ruled).toMatchObject({ head: 0, first: 2, span: 1, last: 1, outer: 0 })
      expect(grid).toMatchObject({ head: 1, first: 1, span: 1, last: 1, outer: 1, bottom: [0, 0] })
      expect(grid.width - ruled.width).toBe(4)
      expect(grid.height - ruled.height).toBe(1)
    }
  }
})
