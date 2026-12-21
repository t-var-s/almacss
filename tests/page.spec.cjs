const { test, expect } = require('./fixture.cjs')

const next = browserName => browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab'
const picture = '<img class="is-full" id="picture" alt="" width="1600" height="400" src="data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 8 2\'%3E%3Cpath fill=\'%23f6c696\' d=\'M0 0h8v2H0z\'/%3E%3C/svg%3E">'
const sentence = 'From the upper deck you can see the first patch of light move along the river wall. '

// A page of its own. The fixture has already opened the guide, so the stylesheet resolves beside it.
const open = (page, body) => page.setContent(`<!doctype html><html lang="en"><meta name="viewport" content="width=device-width">
  <link rel="stylesheet" href="alma.css">${body}`)

// Each marked element's inline edges, as distances from the edges of the window.
const edges = page => page.evaluate(() => {
  const width = document.documentElement.clientWidth
  const found = { width, scroll: document.documentElement.scrollWidth - width }
  for (const el of document.querySelectorAll('[id]')) {
    const box = el.getBoundingClientRect()
    found[el.id] = { start: box.left, end: width - box.right, width: box.width, top: box.top, bottom: box.bottom }
  }
  return found
})
const near = (actual, expected, label) => expect(Math.abs(actual - expected), label + ' ' + actual + ' for ' + expected).toBeLessThanOrEqual(0.6)

test('a page region gives its children one inset, one limit and shared lines', async ({ page }) => {
  await open(page, `<body class="page">
    <header class="is-full" id="band"><p id="inband">Tagus Editions</p><div class="is-wide" id="bandwide">Wide</div><div class="is-full" id="bandfull">Full</div></header>
    <h1 id="heading">Light on the Tagus</h1>
    <p id="text">${sentence.repeat(8)}</p>
    <div class="grid" id="grid"><article class="card card-content">First light</article><article class="card card-content">Blue hour</article></div>
    <div class="is-wide" id="wide">Wide</div>
    <div class="container" id="container">Container</div>
    <figure class="is-full" id="figure">${picture}<figcaption id="caption">The estuary seen from Cacilhas.</figcaption></figure>
  </body>`)
  let direction = 'ltr'
  const check = async (label, root, { limit = 72 * root, inset = w => Math.min(0.04 * w, 1.5 * root) } = {}) => {
    const found = await edges(page)
    const edge = inset(found.width)
    const start = Math.max(edge, (found.width - limit) / 2)
    // Everything on the content lines shares one start and one end, inside a full child too.
    for (const id of ['heading', 'text', 'grid', 'inband', 'caption']) {
      near(found[id].start, start, label + id)
      near(found[id].end, start, label + id)
    }
    // A wide child uses the room inside the inset. A full child reaches both edges and adds no inset.
    for (const id of ['wide', 'bandwide']) { near(found[id].start, edge, label + id); near(found[id].end, edge, label + id) }
    for (const id of ['band', 'bandfull', 'figure']) { near(found[id].start, 0, label + id); near(found[id].end, 0, label + id) }
    // A picture wider than the window reaches both edges and stops at its own width.
    near(found.picture.width, Math.min(1600, found.width), label + 'picture')
    near(direction === 'rtl' ? found.picture.end : found.picture.start, 0, label + 'picture')
    // A container centres inside the content lines.
    near(found.container.width, Math.min(60 * root, found.width - 2 * start), label + 'container')
    near(found.container.start, found.container.end, label + 'container')
    expect(found.scroll, label).toBe(0)
  }
  for (const dir of ['ltr', 'rtl']) for (const root of [16, 32]) for (const width of [320, 390, 768, 1200, 1440, 1920, 3440]) {
    direction = dir
    await page.setViewportSize({ width, height: 800 })
    await page.evaluate(([dir, root]) => { document.documentElement.dir = dir; document.documentElement.style.fontSize = root + 'px' }, [dir, root])
    await check(JSON.stringify([dir, root, width]) + ' ', root)
  }

  // The limit and the inset are settings on the region.
  direction = 'ltr'
  await page.setViewportSize({ width: 1440, height: 800 })
  await page.evaluate(() => { document.documentElement.dir = 'ltr'; document.documentElement.style.fontSize = '' })
  const set = (name, value) => page.evaluate(([name, value]) => document.body.style.setProperty(name, value), [name, value])
  await set('--alma-page-limit', '40rem')
  await check('limit 40rem ', 16, { limit: 640 })
  await set('--alma-page-limit', '100%')
  await check('no limit ', 16, { limit: Infinity })
  await set('--alma-page-inset', '2rem')
  await check('inset 2rem ', 16, { limit: Infinity, inset: () => 32 })
  await set('--alma-page-inset', '0px')
  await check('no inset ', 16, { limit: Infinity, inset: () => 0 })
})

test('a page region and a full child can each be a stack', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 800 })
  await open(page, `<body class="page stack">
    <h1 id="heading">Light on the Tagus</h1>
    <p id="text">${sentence.repeat(4)}</p>
    <div class="is-wide" id="wide">Wide</div>
    <figure class="is-full stack" id="figure">${picture}<figcaption id="caption">The estuary seen from Cacilhas.</figcaption></figure>
    <p id="last">Last</p>
  </body>`)
  for (const [gap, distance] of [['', 24], ['1rem', 16]]) {
    await page.evaluate(gap => document.body.style.setProperty('--alma-gap', gap || null), gap)
    const found = await edges(page)
    // The lines hold: the stack's gap separates the rows and adds nothing between the columns.
    for (const id of ['heading', 'text', 'caption', 'last']) { near(found[id].start, 144, id); near(found[id].end, 144, id) }
    near(found.wide.start, 24, 'wide')
    for (const id of ['figure', 'picture']) { near(found[id].start, 0, id); near(found[id].end, 0, id) }
    near(found.text.top - found.heading.bottom, distance, 'heading to text')
    near(found.wide.top - found.text.bottom, distance, 'text to wide')
    near(found.figure.top - found.wide.bottom, distance, 'wide to figure')
    near(found.last.top - found.figure.bottom, distance, 'figure to last')
    // The figure is a stack of its own, with its own gap.
    near(found.caption.top - found.picture.bottom, 24, 'picture to caption')
    expect(found.scroll).toBe(0)
  }
})

test('a full band can stick, and a float works inside a child of the region', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 600 })
  await open(page, `<body class="page">
    <header class="is-full" id="band" style="position: sticky; inset-block-start: 0"><p id="inband">Tagus Editions</p></header>
    <div id="article"><img id="floated" style="float: inline-start" alt="" width="100" height="100" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1 1'/%3E"><p id="beside">${sentence}</p></div>
    <div style="block-size: 3000px"></div>
  </body>`)
  await page.evaluate(() => scrollTo(0, 1200))
  const found = await edges(page)
  near(found.band.top, 0, 'band')
  near(found.band.start, 0, 'band')
  near(found.inband.start, 144, 'in the band')
  await page.evaluate(() => scrollTo(0, 0))
  const still = await edges(page)
  // The text runs beside the float, not below it.
  const firstWord = await page.locator('#beside').evaluate(el => {
    const range = document.createRange()
    range.setStart(el.firstChild, 0)
    range.setEnd(el.firstChild, 4)
    return range.getBoundingClientRect().left
  })
  expect(still.beside.top).toBe(still.floated.top)
  expect(firstWord).toBeGreaterThanOrEqual(144 + 100)
  near(still.floated.start, 144, 'float')
})

test('a prose group stops at its measure and starts where the text starts', async ({ page }) => {
  await open(page, `<body class="page">
    <div class="prose" id="prose"><h1>Light on the Tagus</h1><p id="paragraph">${sentence.repeat(8)}</p>
      <ul><li id="item">${sentence.repeat(4)}</li></ul>
      <p id="key">TAGUS-EDITIONS-ARCHIVE-2026-WINTER-SERIES-BLUEHOUR-0001-PRINTED-BY-HAND-ON-COTTON-PAPER</p></div>
    <p id="free">${sentence.repeat(8)}</p>
  </body>`)
  const read = async () => {
    const found = await edges(page)
    found.inside = await page.locator('#prose').evaluate(el => el.scrollWidth - el.clientWidth)
    return found
  }
  for (const [width, root, measure] of [[1440, 16, 512], [1440, 32, 1024], [3440, 16, 512], [390, 16, 358.8], [320, 32, 294.4]]) {
    await page.setViewportSize({ width, height: 800 })
    await page.evaluate(root => document.documentElement.style.fontSize = root + 'px', root)
    const found = await read()
    const label = JSON.stringify([width, root]) + ' '
    near(found.prose.width, measure, label + 'prose')
    // Start aligned: the group begins on the content line and is not centred.
    near(found.prose.start, found.free.start, label + 'start')
    for (const id of ['paragraph', 'item', 'key']) expect(found[id].end, label + id).toBeGreaterThanOrEqual(found.prose.end - 0.6)
    // A paragraph outside the group keeps the whole content width.
    near(found.free.start, found.free.end, label + 'free')
    expect(found.inside, label).toBe(0)
    expect(found.scroll, label).toBe(0)
  }
  await page.setViewportSize({ width: 1440, height: 800 })
  await page.evaluate(() => document.documentElement.style.fontSize = '')
  // The measure is in em, so it follows the group's own text. A setting on the group replaces it.
  await page.locator('#prose').evaluate(el => el.style.fontSize = '20px')
  near((await read()).prose.width, 640, 'larger text')
  await page.locator('#prose').evaluate(el => { el.style.fontSize = ''; el.style.setProperty('--alma-measure', '20em') })
  near((await read()).prose.width, 320, 'own measure')
})

test('a focus indicator at the edge of a page region shows in full', async ({ page, browserName }) => {
  const reach = control => control.evaluate(el => {
    const style = getComputedStyle(el)
    const reach = parseFloat(style.outlineWidth) + Math.max(0, parseFloat(style.outlineOffset))
    const box = el.getBoundingClientRect()
    const frame = (el.closest('.preview') ?? document.documentElement).getBoundingClientRect()
    return { style: style.outlineStyle, reach, inline: Math.min(box.left - frame.left, frame.right - box.right), block: box.top - frame.top }
  })
  // The guide's first example: the link, wherever its line starts, has room inside the preview.
  for (const width of [1280, 390, 320]) {
    await page.setViewportSize({ width, height: 800 })
    const link = page.locator('#html .page a')
    await link.focus()
    const found = await reach(link)
    expect(found.inline, String(width)).toBeGreaterThanOrEqual(found.reach)
    expect(found.block, String(width)).toBeGreaterThanOrEqual(found.reach)
  }
  // A page whose body is the region, with a link and a button at the very start of a line.
  // The region keeps the inline edges clear. Space above the first line is the author's.
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: 600 })
    // A fresh document each time, so the keyboard starts from the top.
    await open(page, `<body class="page"><p><a href="#" id="link">From the upper deck</a> you can see the river wall.</p>
      <p><button class="button" id="button" type="button">Save</button></p></body>`)
    for (const id of ['link', 'button']) {
      await page.keyboard.press(next(browserName))
      const control = page.locator('#' + id)
      await expect(control).toBeFocused()
      const found = await reach(control)
      expect(found.style).toBe('solid')
      expect(found.reach).toBe(6)
      expect(found.inline, id + width).toBeGreaterThanOrEqual(found.reach)
    }
  }
})

test('paragraphs in a prose group sit one em apart', async ({ page }) => {
  await open(page, `<body class="page">
    <div class="prose" id="prose">
      <p id="a">${sentence.repeat(3)}</p><p id="b">${sentence.repeat(3)}</p>
      <h2 id="heading">Blue hour</h2>
      <p id="lead" style="font-size: 1.25em">${sentence}</p><p id="c">${sentence.repeat(3)}</p>
      <ul id="list"><li>${sentence}</li></ul>
      <p id="d">${sentence}</p>
      <blockquote><p id="q1">${sentence}</p><p id="q2">${sentence}</p></blockquote>
      <article class="card card-content"><p id="k1">${sentence}</p><p id="k2">${sentence}</p></article>
      <div class="stack" id="inner"><p id="s1">${sentence}</p><p id="s2">${sentence}</p></div>
      <p id="y">${sentence}</p><p id="z">${sentence}</p>
    </div>
    <p id="o1">${sentence}</p><p id="o2">${sentence}</p>
    <div class="prose stack"><p id="t1">${sentence}</p><p id="t2">${sentence}</p></div>
  </body>`)
  const gaps = () => page.evaluate(() => {
    const box = id => document.getElementById(id).getBoundingClientRect()
    const between = (a, b) => box(b).top - box(a).bottom
    return { paragraphs: between('a', 'b'), heading: between('b', 'heading'), lead: between('lead', 'c'), list: between('c', 'list'),
      quoted: between('q1', 'q2'), card: between('k1', 'k2'), innerStack: between('s1', 's2'), outside: between('o1', 'o2'), stack: between('t1', 't2'),
      last: parseFloat(getComputedStyle(document.getElementById('z')).marginBlockEnd), end: box('prose').bottom - box('z').bottom }
  })
  const expectGaps = async (expected, label) => {
    const found = await gaps()
    for (const [name, value] of Object.entries(expected)) near(found[name], value, label + ' ' + name)
  }
  // One paragraph after another is 1em away, wherever in the group the two are. Before a heading or a list,
  // and outside the group, a paragraph keeps the 1.5rem of every other block. A layout's gap replaces both.
  await expectGaps({ paragraphs: 16, heading: 24, lead: 20, list: 24, quoted: 16, card: 16, innerStack: 24, outside: 24, stack: 24, last: 0, end: 0 }, 'default')

  // An em follows the text. A larger root moves both distances and larger text in the group moves only its own.
  await page.evaluate(() => document.documentElement.style.fontSize = '20px')
  await expectGaps({ paragraphs: 20, heading: 30, lead: 25, quoted: 20, outside: 30, stack: 30 }, 'root 20px')
  await page.evaluate(() => document.documentElement.style.fontSize = '')
  await page.locator('#prose').evaluate(el => el.style.fontSize = '20px')
  await expectGaps({ paragraphs: 20, heading: 24, lead: 25, innerStack: 24, outside: 24 }, 'larger text')
  await page.locator('#prose').evaluate(el => el.style.fontSize = '')

  // A reader's or an author's own paragraph spacing still wins.
  await page.addStyleTag({ content: 'p { margin-block-end: 2em }' })
  await expectGaps({ paragraphs: 32, outside: 32 }, 'own spacing')
})

test('the guide’s page example shows the three widths and the measure', async ({ page }) => {
  // The chapter's first example. The masthead recipe after it has its own checks.
  const example = page.locator('#page .example:not([data-recipe]) > .preview')
  await expect(example).toHaveCount(1)
  const read = () => example.evaluate(preview => {
    const frame = preview.getBoundingClientRect()
    const box = selector => {
      const b = preview.querySelector(selector).getBoundingClientRect()
      return { start: b.left - frame.left, end: frame.right - b.right, width: b.width, top: b.top, bottom: b.bottom }
    }
    const cards = [...preview.querySelectorAll('.card')].map(card => card.getBoundingClientRect().top)
    const paragraphs = [...preview.querySelectorAll('.prose p')].map(p => p.getBoundingClientRect())
    return { width: frame.width, paragraphs: paragraphs[1].top - paragraphs[0].bottom, prose: box('.prose'), grid: box('.grid'), figure: box('figure'), picture: box('img'), caption: box('figcaption'),
      oneRow: new Set(cards).size === 1, overflow: preview.scrollWidth - preview.clientWidth }
  })
  const found = await read()
  const content = (found.width - 640) / 2
  // Prose at 32em, on content lines limited to 40rem. The grid inside the inset. The picture at both edges.
  near(found.prose.width, 512, 'prose')
  near(found.prose.start, content, 'prose')
  near(found.caption.start, content, 'caption')
  near(found.caption.end, content, 'caption')
  near(found.grid.start, 24, 'grid')
  near(found.grid.end, 24, 'grid')
  expect(found.oneRow).toBe(true)
  for (const part of [found.figure, found.picture]) { near(part.start, 0, 'full'); near(part.end, 0, 'full') }
  near(found.paragraphs, 16, 'paragraphs')
  near(found.grid.top - found.prose.bottom, 24, 'stack')
  near(found.figure.top - found.grid.bottom, 24, 'stack')
  expect(found.overflow).toBe(0)

  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 800 })
    const narrow = await read()
    const inset = 0.04 * narrow.width
    for (const part of [narrow.prose, narrow.grid, narrow.caption]) near(part.start, inset, 'narrow ' + width)
    near(narrow.picture.start, 0, 'narrow picture')
    near(narrow.picture.end, 0, 'narrow picture')
    expect(narrow.overflow).toBe(0)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  }
})
