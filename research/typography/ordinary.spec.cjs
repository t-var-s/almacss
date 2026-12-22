// Lists, quotations and figures on plain HTML. Exploratory checks for the owner's decision on the roadmap.
// Each candidate is added to Alma's base layer in memory. The stylesheet and the guide on disk stay unchanged.
// Assertions hold what the report states. Everything else is logged as one JSON line per observation.
// Set ALMA_ORDINARY_SHOTS to a directory outside the repository to also save screenshots of the guide trial.
const { test, expect } = require('../../tests/fixture.cjs')
const { pathToFileURL } = require('node:url')
const { join } = require('node:path')
const { mkdirSync, readFileSync } = require('node:fs')

// The baseline at fb39752, before lists, quotations and figures had Alma defaults.
// File requests in Firefox bypass Playwright routing. Replace the link in its original position.
const baseline = readFileSync(join(__dirname, 'ordinary-base.css'), 'utf8')
// The pinned stylesheet has no table rules, so the guide's table example returns to its inline scrolling region and
// the table examples that came with the class are removed, as the guide was when this study was pinned.
const pin = page => page.locator('link[rel="stylesheet"][href$="alma.css"]').evaluate((link, css) => {
  const style = document.createElement('style')
  style.textContent = css
  link.replaceWith(style)
  for (const later of document.querySelectorAll('.table-container:is([aria-label="Papers"], [aria-label="Reservations"])')) later.closest('.example')?.remove()
  const region = document.querySelector('[aria-label="Editions"]')
  if (region?.matches('.table-container')) {
    region.removeAttribute('class')
    region.setAttribute('style', 'overflow-x: auto')
    region.querySelector('table').removeAttribute('class')
  }
}, baseline)

const shots = process.env.ALMA_ORDINARY_SHOTS
const log = (browserName, topic, row) => console.log(JSON.stringify({ browserName, topic, ...row }))

// Block rhythm and edges. The quotation is marked by a thin rule in the text colour and indented 1em.
const rhythm = `
  :where(ul, ol, blockquote, figure) { margin-block: 0 }
  :where(:is(ul, ol, blockquote, figure):not(:last-child)) { margin-block-end: var(--alma-space) }
  :where(blockquote, figure) { margin-inline: 0 }
  :where(blockquote) { padding-inline-start: 1em; border-inline-start: 2px solid currentColor }`
// The earlier, fainter rule, kept for comparison.
const faint = rhythm.replace('padding-inline-start: 1em; border-inline-start: 2px solid currentColor',
  'padding-inline-start: calc(var(--alma-space) - 0.25rem); border-inline-start: 0.25rem solid color-mix(in srgb, currentColor 25%, transparent)')
// Bulma's content element applied to plain HTML, after Bulma's reset of the same elements.
const bulma = `
  :where(ul, ol, blockquote, figure) { margin: 0; padding: 0 }
  :where(ul, ol) { margin-inline-start: 2em }
  :where(li + li) { margin-block-start: 0.25em }
  :where(:is(ul, ol, blockquote):not(:last-child)) { margin-block-end: 1em }
  :where(:is(ul, ol):not(:first-child)) { margin-block-start: 1em }
  :where(ul ul) { margin-block: 0.25em }
  :where(blockquote) { background: light-dark(hsl(221 14% 96%), hsl(221 14% 14%)); border-inline-start: 5px solid var(--alma-border); padding: 1.25em 1.5em }
  :where(figure:not([class])) { margin-inline: 2em; text-align: center }
  :where(figure:not([class]):not(:first-child)) { margin-block-start: 2em }
  :where(figure:not([class]):not(:last-child)) { margin-block-end: 2em }
  :where(figcaption) { font-style: italic }`
// List gutters, each on its own. Outside markers unless named.
const gutters = {
  browser: '',
  'alma-space': ':where(ul, ol) { padding-inline-start: var(--alma-space) }',
  '2em': ':where(ul, ol) { padding-inline-start: 2em }',
  tapered: ':where(ul, ol) { padding-inline-start: 2em } :where(li > :is(ul, ol)) { padding-inline-start: 1.25em }',
  'bounded 4ch': ':where(ol) { padding-inline-start: min(4ch, 25%) } :where(ul) { padding-inline-start: min(1.25em, 25%) }',
  'bounded 2.5em': ':where(ol) { padding-inline-start: min(2.5em, 25%) } :where(ul) { padding-inline-start: min(1.25em, 25%) }',
  inside: ':where(ul, ol) { padding-inline-start: 0; list-style-position: inside } :where(li > :is(ul, ol)) { padding-inline-start: 1.25em }',
}

const apply = (page, source) => page.evaluate(source => {
  let style = document.querySelector('style[data-candidate]')
  if (!style) { style = document.createElement('style'); style.dataset.candidate = ''; document.head.append(style) }
  style.textContent = `@layer alma.base {${source}\n}`
}, source)

const text = {
  en: {
    intro: 'Crossing the river takes ten minutes. These are the last steps of the visitor guide, numbered as in the printed edition.',
    steps: ['Board the ferry at Cais do Sodré and keep your ticket until you leave the terminal at Cacilhas.',
      'Check the departure board for the next crossing and the platform it leaves from.',
      'If the crossing is cancelled, wait at the shelter for the replacement bus, which leaves every twenty minutes.',
      'Walk to the studio along the river wall.'],
    quote: ['From the upper deck you can see the first patch of light move along the river wall.', 'By the time we turn to face the city, the whole bank is lit up.'],
    who: '— Ana Ferreira, ferry pilot',
    caption: 'Cacilhas to Lisbon, three studies in ochre and green.',
  },
  ar: {
    intro: 'يستغرق عبور النهر عشر دقائق. هذه هي الخطوات الأخيرة من دليل الزائر، مرقّمة كما في النسخة المطبوعة.',
    steps: ['اصعد إلى العبّارة في كايس دو سودري واحتفظ بتذكرتك حتى تغادر المحطة في كاسيلهاش.',
      'راجع لوحة المغادرة لمعرفة الرحلة التالية والرصيف الذي تنطلق منه.',
      'إذا أُلغيت الرحلة، فانتظر في المظلّة الحافلة البديلة التي تنطلق كل عشرين دقيقة.',
      'امشِ إلى المرسم على طول جدار النهر.'],
    quote: ['من السطح العلوي ترى أول بقعة ضوء تتحرك على طول جدار النهر.', 'وحين نستدير نحو المدينة، تكون الضفة كلها قد أضاءت.'],
    who: '— آنا فيريرا، قبطانة عبّارة',
    caption: 'من كاسيلهاش إلى لشبونة، ثلاث دراسات بالمغرة والأخضر.',
  },
}
// Three levels starting at 98 bring the first list into three digits.
const nested = (t, p = '') => `<ol start="98"><li id="${p}n98">${t.steps[0]}<ol><li id="${p}l2">${t.steps[1]}<ol><li id="${p}deep">${t.steps[2]}</li></ol></li></ol></li>
  <li id="${p}n99">${t.steps[1]}</li><li id="${p}n100">${t.steps[3]}</li></ol>`
const picture = '<img id="img" alt="A river at dawn" width="1600" height="400" src="data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 8 2\'%3E%3Cpath fill=\'%23f6c696\' d=\'M0 0h8v2H0z\'/%3E%3C/svg%3E">'
const passage = t => `
  <p id="intro">${t.intro}</p>
  <ol start="98" id="steps"><li id="n98">${t.steps[0]}</li><li>${t.steps[1]}</li></ol>
  <p id="after-list">${t.intro}</p>
  <figure id="quote-figure"><blockquote id="quote"><p id="q1">${t.quote[0]}</p><p id="q2">${t.quote[1]}</p></blockquote><figcaption id="who">${t.who}</figcaption></figure>
  <p id="after-quote">${t.intro}</p>
  <figure id="figure">${picture}<figcaption id="caption">${t.caption}</figcaption></figure>
  <p id="after-figure">${t.intro}</p>
  <article class="card card-content" id="card" style="--alma-color: #e7dffc; --alma-color-text: #29184b"><blockquote id="card-quote"><p>${t.quote[0]}</p></blockquote></article>
  <ol class="steps" id="override"><li id="o1">${t.steps[3]}</li></ol>`
const contexts = {
  bare: p => `<body>${p}</body>`,
  page: p => `<body class="page">${p}</body>`,
  prose: p => `<body class="page"><div class="prose">${p}</div></body>`,
  stack: p => `<body class="page"><div class="stack">${p}</div></body>`,
  card: p => `<body class="page"><article class="card card-content" id="box">${p}</article></body>`,
}
// The fixture has opened the guide, so the cached Allo resolves beside it.
const open = (page, body, { lang = 'en', root = 16, scheme = 'light', font = 'system-ui' } = {}) => page.setContent(`<!doctype html>
  <html lang="${lang}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}" style="font-size: ${root}px; color-scheme: ${scheme}">
  <meta name="viewport" content="width=device-width"><style>${baseline}</style>
  <style>@font-face { font-family: Allo; src: url(dist/Allo.woff2) } body { font-family: ${font} } .steps { padding-inline-start: 3em }</style>${body}`)
  .then(() => page.evaluate(() => document.fonts.ready)).then(() => {})

// Marker ink from screenshots, since a marker cut off at the window's start edge does not make the page scroll.
// Each item is scrolled to the middle of the window first, and an item that is not there fails the check. Only the
// markers are painted. A second screenshot moves the body away from that edge with a transform, which leaves layout
// alone: left to right as far as 4em could reach past the edge, and right to left a shrink to 60% about the item's own top, because Chromium captures
// a page that overflows to the left from the wrong place. That reading is accurate to about 2px.
async function markers(page, ids) {
  await page.addStyleTag({ content: `html.ink { background: #fff !important }
    html.ink *, html.ink *::before, html.ink *::after { color: transparent !important; background: transparent !important;
      border-color: transparent !important; box-shadow: none !important; outline: none !important }
    html.ink li::marker { color: #000 !important } html.ink :is(img, svg) { visibility: hidden }
    html.ink.shift:not([dir=rtl]) body { translate: var(--shift) } html.ink.shift[dir=rtl] body { scale: 0.6; transform-origin: 0 var(--origin) }` })
  const found = {}
  for (const id of ids) {
    const where = await page.evaluate(id => {
      const li = document.getElementById(id)
      // The first line, not the whole item, which can be taller than the window.
      scrollBy(0, li.getBoundingClientRect().top - innerHeight / 2)
      const box = li.getBoundingClientRect(), body = document.body.getBoundingClientRect()
      document.documentElement.style.setProperty('--origin', box.top - body.top + 'px')
      // Only as far as a marker could reach past the edge, so that a marker far from it stays in the window.
      // Move by whole pixels. A fractional translation can change the rasterised edge by a pixel.
      const shift = Math.max(0, Math.ceil(4 * parseFloat(getComputedStyle(li).fontSize) - box.left))
      document.documentElement.style.setProperty('--shift', shift + 'px')
      return { shift, top: box.top, bottom: box.bottom, inView: box.top >= 0 && box.top + parseFloat(getComputedStyle(li).lineHeight) <= innerHeight }
    }, id)
    expect(where.inView, id + ' is not in the window').toBe(true)
    const take = async shift => {
      await page.evaluate(shift => document.documentElement.classList.add('ink', ...(shift ? ['shift'] : [])), shift)
      const shot = (await page.screenshot()).toString('base64')
      await page.evaluate(() => document.documentElement.classList.remove('ink', 'shift'))
      return shot
    }
    const pair = [await take(false), await take(true)]
    // Sampling outside the screenshot gives black pixels that look like marker ink.
    const top = await page.evaluate(id => document.getElementById(id).getBoundingClientRect().top, id)
    expect(Math.abs(top - where.top), id + ' moved during marker capture').toBeLessThan(1)
    found[id] = await page.evaluate(async ({ pair, id, shift }) => {
      const li = document.getElementById(id)
      const width = document.documentElement.clientWidth
      const rtl = getComputedStyle(li).direction === 'rtl'
      const box = li.getBoundingClientRect(), list = li.parentElement.getBoundingClientRect()
      const line = parseFloat(getComputedStyle(li).lineHeight)
      const bodyStart = document.body.getBoundingClientRect().left
      const read = async (shot, top, height, place) => {
        const image = new Image()
        image.src = 'data:image/png;base64,' + shot
        await image.decode()
        const scale = image.width / width
        const canvas = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height })
        const g = canvas.getContext('2d', { willReadFrequently: true })
        g.drawImage(image, 0, 0)
        const data = g.getImageData(0, Math.round(top * scale), canvas.width, Math.max(1, Math.round(height * scale))).data
        let low = Infinity, high = -Infinity
        for (let i = 0; i < data.length; i += 4) if (data[i] < 200) {
          const x = ((i / 4) % canvas.width) / scale
          low = Math.min(low, place(x)); high = Math.max(high, place(x + 1 / scale))
        }
        return low === Infinity ? null : { low, high }
      }
      const seen = await read(pair[0], box.top, line, x => x)
      const whole = rtl ? await read(pair[1], box.top, line * 0.6, x => bodyStart + (x - bodyStart) / 0.6)
        : await read(pair[1], box.top, line, x => x - shift)
      if (!whole) return null
      const outer = rtl ? whole.high - box.right : box.left - whole.low
      const shown = seen ? (rtl ? seen.high - box.right : box.left - seen.low) : -Infinity
      const cut = seen ? outer - shown : outer
      return {
        ink: +outer.toFixed(1), // how far the whole marker reaches before the item's start
        edge: +(rtl ? whole.high : whole.low).toFixed(1), // the marker's outer edge in the window, for other edges to compare
        cut: cut > (rtl ? 2 : 0.5) ? +cut.toFixed(1) : 0, // how much the window cut off
        hang: +Math.max(0, rtl ? whole.high - list.right : list.left - whole.low).toFixed(1), // past its own list's start
      }
    }, { pair, id, shift: where.shift })
    expect(found[id], id + ' has no marker ink').not.toBe(null)
  }
  return found
}
// How far a marker's outer edge lies outside an element's start edge. Positive means it crosses that edge.
const beyond = (page, selector, edge) => page.evaluate(({ selector, edge }) => {
  const box = document.querySelector(selector).getBoundingClientRect()
  return +(getComputedStyle(document.documentElement).direction === 'rtl' ? edge - box.right : box.left - edge).toFixed(1)
}, { selector, edge })
const widths = (page, ids) => page.evaluate(ids => ids.map(id => +document.getElementById(id).getBoundingClientRect().width.toFixed(1)), ids)

test('how far an outside marker reaches before its item', async ({ page, browserName }) => {
  const samples = [['disc', 1], ['decimal', 9], ['decimal', 10], ['decimal', 100], ['decimal', 1000], ['lower-alpha', 27], ['upper-roman', 38]]
  const reach = {}
  await page.setViewportSize({ width: 600, height: 900 })
  for (const font of ['system-ui', 'Allo']) for (const root of [16, 32]) for (const lang of ['en', 'ar']) {
    await open(page, `<body><style>:is(ol, ul) { margin: 0; padding: 0; margin-inline-start: 200px }</style>` +
      samples.map(([type, n]) => `<ol style="list-style-type: ${type}" start="${n}"><li id="${type}-${n}">x</li></ol>`).join(''), { lang, root, font })
    if (font === 'Allo') expect(await page.evaluate(() => document.fonts.check('16px Allo'))).toBe(true)
    const found = await markers(page, samples.map(([type, n]) => `${type}-${n}`))
    const row = Object.fromEntries(Object.entries(found).map(([id, m]) => [id, +(m.ink / root).toFixed(2)]))
    log(browserName, 'reach in em', { font, root, dir: lang === 'ar' ? 'rtl' : 'ltr', ...row })
    for (const [id, em] of Object.entries(row)) reach[id] = Math.max(reach[id] ?? 0, em)
  }
  log(browserName, 'largest reach in em', reach)
  expect(reach['disc-1']).toBeLessThanOrEqual(1.15)
  expect(reach['decimal-9']).toBeLessThanOrEqual(1.15)
  expect(reach['decimal-10']).toBeLessThan(1.8)
  expect(reach['decimal-100']).toBeGreaterThan(2.1)
  expect(reach['decimal-100']).toBeLessThan(2.45)
  expect(reach['decimal-1000']).toBeGreaterThan(2.6)
  expect(reach['upper-roman-38']).toBeGreaterThan(3.4)
})

test('gutters for the nested numbered list on a plain page', async ({ page, browserName }) => {
  test.setTimeout(120_000) // Two screenshots per marker, 756 in each engine.
  const rows = []
  for (const [width, root, lang] of [[320, 32, 'en'], [320, 32, 'ar'], [1280, 16, 'en']]) for (const font of ['system-ui', 'Allo']) {
    await page.setViewportSize({ width, height: 900 })
    for (const place of ['bare', 'page', 'card']) for (const [name, rule] of Object.entries(gutters)) {
      await open(page, contexts[place](nested(text[lang])), { lang, root, font })
      await apply(page, rule)
      const levels = await widths(page, ['n98', 'l2', 'deep'])
      const m = await markers(page, ['n98', 'n100', 'deep'])
      if (place === 'bare' && name.startsWith('bounded')) {
        const clearance = lang === 'ar' ? width - m.n100.edge : m.n100.edge
        expect(clearance).toBeGreaterThan(1)
      }
      const card = place === 'card' ? { n100: await beyond(page, '#box', m.n100.edge), n98: await beyond(page, '#box', m.n98.edge) } : null
      const row = { width, root, lang, font, place, gutter: name, levels, n98: m.n98, n100: m.n100, deep: m.deep, beyondCard: card }
      rows.push(row)
      log(browserName, 'gutter', row)
    }
  }
  const pick = (width, root, lang, font, place, gutter) => rows.find(r => r.width === width && r.root === root && r.lang === lang && r.font === font && r.place === place && r.gutter === gutter)
  for (const font of ['system-ui', 'Allo']) {
    // A three-digit marker at a bare edge with doubled text: cut with the browser's 40px and with 2em, whole when bounded.
    for (const lang of ['en', 'ar']) {
      expect(pick(320, 32, lang, font, 'bare', 'browser').n100.cut).toBeGreaterThan(20)
      expect(pick(320, 32, lang, font, 'bare', '2em').n100.cut).toBeGreaterThan(3)
      for (const name of ['bounded 4ch', 'bounded 2.5em']) {
        expect(pick(320, 32, lang, font, 'bare', name).n100.cut).toBe(0)
        expect(pick(1280, 16, 'en', font, 'bare', name).n100.cut).toBe(0)
      }
      expect(pick(320, 32, lang, font, 'bare', 'inside').n100.cut).toBe(0)
    }
    // In the 198px card, the bounded gutters leave the most room at level three among outside markers, and the top
    // level's three digits spill into the card's padding without crossing the card.
    const card = name => pick(320, 32, 'en', font, 'card', name)
    expect(card('bounded 2.5em').levels[2]).toBeGreaterThan(card('tapered').levels[2])
    expect(card('bounded 2.5em').n100.hang).toBeGreaterThan(0)
    expect(card('bounded 2.5em').beyondCard.n100).toBeLessThan(0)
  }
})

test('the nested list in the guide’s first example, in memory', async ({ page, browserName }) => {
  // In the HTML chapter's first example, on the region's lines and in a card, as a reader's page would hold it.
  const inject = () => page.evaluate(html => {
    document.querySelector('#html .example .page').insertAdjacentHTML('beforeend', html)
  }, nested(text.en, 'r-') + `<article class="card card-content" id="box">${nested(text.en, 'c-')}</article>`)
  const rows = []
  for (const [width, root] of [[320, 32], [1280, 16]]) for (const [name, rule] of Object.entries(gutters)) {
    await page.setViewportSize({ width, height: 900 })
    // Reloading at the previous list's scroll position lets the guide restore that reading position when
    // the root size changes, before the first screenshot. Start each candidate at the top and let the resize observer finish.
    await page.evaluate(() => { history.scrollRestoration = 'manual' })
    await page.reload()
    await pin(page)
    await page.evaluate(root => document.documentElement.style.fontSize = root + 'px', root)
    await inject()
    await apply(page, rule)
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))))
    const m = await markers(page, ['r-n98', 'r-n100', 'c-n98', 'c-n100', 'c-deep'])
    const frame = {}, card = {}
    for (const id of Object.keys(m)) frame[id] = await beyond(page, '#html .example', m[id].edge)
    for (const id of ['c-n98', 'c-n100']) card[id] = await beyond(page, '#box', m[id].edge)
    const row = { width, root, gutter: name, inner: (await widths(page, ['box']))[0] - 2 * 1.5 * root,
      region: await widths(page, ['r-n98', 'r-l2', 'r-deep']), card: await widths(page, ['c-n98', 'c-l2', 'c-deep']),
      beyondFrame: frame, beyondCard: card, hang: { r: m['r-n100'].hang, c: m['c-n100'].hang, deep: m['c-deep'].hang },
      overflow: await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth) }
    rows.push(row)
    log(browserName, 'guide', row)
    expect(row.overflow).toBeLessThanOrEqual(0)
    if (shots) {
      mkdirSync(shots, { recursive: true })
      await page.locator('#box').scrollIntoViewIfNeeded()
      await page.screenshot({ path: join(shots, `${browserName}-guide-${width}-${root}-${name.replace(/\W+/g, '-')}.png`) })
    }
  }
  const at = name => rows.find(r => r.width === 320 && r.gutter === name)
  // The card's text box is 173px at 320px with a doubled root.
  expect(at('browser').inner).toBeCloseTo(173, 0)
  expect(at('tapered').card.map(Math.round)).toEqual([109, 69, 29])
  expect(at('browser').card.map(Math.round)).toEqual([133, 93, 53])
  for (const name of ['bounded 4ch', 'bounded 2.5em']) {
    expect(at(name).card.map(Math.round)).toEqual([130, 97, 73])
    // The top level's three digits spill into the card's padding and stay inside the card.
    expect(at(name).hang.c).toBeGreaterThan(0)
    expect(at(name).beyondCard['c-n100']).toBeLessThan(0)
  }
  // On the region's lines the hundredth marker crosses the example's frame with the browser's 40px.
  expect(at('browser').beyondFrame['r-n100']).toBeGreaterThan(0)
})

test('rhythm and edges on a plain page', async ({ page, browserName }) => {
  const geometry = () => page.evaluate(() => {
    const get = id => document.getElementById(id), box = id => get(id).getBoundingClientRect()
    const rtl = getComputedStyle(document.documentElement).direction === 'rtl'
    const line = box('intro')
    const start = b => {
      const offset = +(rtl ? line.right - b.right : b.left - line.left).toFixed(1)
      return offset === 0 ? 0 : offset // Firefox can round a fractional text edge to negative zero.
    }
    const text = id => { const r = document.createRange(); r.selectNodeContents(get(id)); return start(r.getClientRects()[0]) }
    const gap = (a, b) => +(box(b).top - box(a).bottom).toFixed(1)
    return { overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth, content: +line.width.toFixed(1),
      intoList: gap('intro', 'steps'), afterList: gap('steps', 'after-list'), intoQuote: gap('after-list', 'quote-figure'),
      afterQuote: gap('quote-figure', 'after-quote'), quoted: gap('q1', 'q2'), afterFigure: gap('figure', 'after-figure'),
      figure: start(box('figure')), quote: start(box('quote')), quoteText: text('q1'), who: text('who'), caption: text('caption'),
      img: +box('img').width.toFixed(1), override: start(box('o1')) }
  })
  const rows = []
  for (const [width, root, lang] of [[1280, 16, 'en'], [320, 32, 'ar']]) {
    await page.setViewportSize({ width, height: 900 })
    for (const context of ['bare', 'page', 'prose', 'stack']) for (const [name, rule] of Object.entries({ browser: '', bulma, alma: rhythm })) {
      await open(page, contexts[context](passage(text[lang])), { lang, root })
      await apply(page, rule)
      const g = await geometry()
      rows.push({ width, root, context, name, ...g })
      log(browserName, 'rhythm', { width, root, lang, context, candidate: name, ...g })
      expect(g.overflow).toBeLessThanOrEqual(0)
      // An author's unlayered padding wins. Bulma indents with a margin, so the padding adds to it.
      expect(g.override).toBeCloseTo((name === 'bulma' ? 5 : 3) * root, 0)
    }
  }
  const pick = (context, name) => rows.find(r => r.width === 1280 && r.context === context && r.name === name)
  // The roadmap's gap: a figure 40px in, an attributed quotation 80px in, a picture 80px narrower than the text.
  expect(pick('page', 'browser')).toMatchObject({ figure: 40, quote: 80, intoList: 40, afterList: 16 })
  expect(pick('page', 'browser').content - pick('page', 'browser').img).toBeCloseTo(80, 0)
  expect(pick('prose', 'browser')).toMatchObject({ intoList: 24, afterList: 16 })
  // Bulma's figure rule centres a quotation attributed in a figure.
  expect(pick('page', 'bulma').quoteText).toBeGreaterThan(200)
  for (const context of ['bare', 'page', 'prose', 'stack']) {
    const alma = pick(context, 'alma')
    expect(alma).toMatchObject({ figure: 0, quote: 0, who: 0, caption: 0, intoList: 24, afterList: 24, afterQuote: 24, afterFigure: 24 })
    expect(alma.img).toBeCloseTo(alma.content, 0)
    // The quotation's text starts 1em and the 2px rule in. Its attribution stays on the shared line.
    expect(alma.quoteText).toBeCloseTo(18, 0)
    const rtl = rows.find(r => r.width === 320 && r.context === context && r.name === 'alma')
    expect(rtl).toMatchObject({ figure: 0, quote: 0, who: 0, caption: 0, intoList: 48, afterList: 48, intoQuote: 48, afterQuote: 48, afterFigure: 48 })
    expect(rtl.img).toBeCloseTo(rtl.content, 0)
    expect(rtl.quoteText).toBeCloseTo(34, 0)
  }
})

test('the scope: plain HTML or only inside a prose group', async ({ page, browserName }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  const scoped = rhythm.replaceAll(':where(', ':where(.prose) :where(')
  for (const context of ['page', 'prose']) for (const [scope, rule] of [['plain', rhythm], ['prose only', scoped]]) {
    await open(page, contexts[context](passage(text.en)))
    await apply(page, rule)
    const g = await page.evaluate(() => { const l = document.getElementById('intro').getBoundingClientRect().left
      return { figure: document.getElementById('figure').getBoundingClientRect().left - l, quote: document.getElementById('quote').getBoundingClientRect().left - l } })
    log(browserName, 'scope', { context, scope, ...g })
    expect(g).toEqual(scope === 'prose only' && context === 'page' ? { figure: 40, quote: 80 } : { figure: 0, quote: 0 })
  }
})

test('marking a quotation: contrast on the page, on a tinted card, in both schemes and in forced colours', async ({ page, browserName }) => {
  await page.setViewportSize({ width: 800, height: 900 })
  const read = () => page.evaluate(() => {
    const g = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true })
    const rgb = (colour, under) => { g.fillStyle = `rgb(${under})`; g.fillRect(0, 0, 1, 1); g.fillStyle = colour; g.fillRect(0, 0, 1, 1); return [...g.getImageData(0, 0, 1, 1).data.slice(0, 3)] }
    const lum = c => c.map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0)
    const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return +((x + 0.05) / (y + 0.05)).toFixed(2) }
    const surface = el => { const layers = []; for (let e = el; e; e = e.parentElement) layers.unshift(getComputedStyle(e).backgroundColor)
      return layers.reduce((under, c) => rgb(c, under), [255, 255, 255]) }
    const one = id => { const el = document.getElementById(id), s = getComputedStyle(el), bg = surface(el)
      return { text: ratio(rgb(getComputedStyle(el.querySelector('p')).color, bg), bg),
        rule: s.borderInlineStartStyle === 'none' ? null : ratio(rgb(s.borderInlineStartColor, surface(el.parentElement)), surface(el.parentElement)) } }
    return { page: one('quote'), card: one('card-quote') }
  })
  for (const scheme of ['light', 'dark']) for (const [name, rule] of Object.entries({ bulma, faint, thin: rhythm })) {
    await open(page, contexts.page(passage(text.en)), { scheme })
    await apply(page, rule)
    const found = await read()
    log(browserName, 'quotation', { scheme, candidate: name, ...found })
    if (name === 'bulma' && scheme === 'dark') expect(found.card.text).toBeLessThan(1.5)
    if (name === 'faint') expect(Math.max(found.page.rule, found.card.rule)).toBeLessThan(3)
    // A rule in the text colour has the text's own contrast.
    if (name === 'thin') { expect(found.page.rule).toBe(found.page.text); expect(found.card.rule).toBe(found.card.text) }
  }
  if (browserName === 'webkit') return // WebKit does not paint forced colours under emulation.
  await page.emulateMedia({ forcedColors: 'active' })
  for (const [name, rule] of Object.entries({ bulma, thin: rhythm })) {
    await open(page, contexts.page(passage(text.en)))
    await apply(page, rule)
    const s = await page.evaluate(() => { const s = getComputedStyle(document.getElementById('quote')); return { width: s.borderInlineStartWidth, colour: s.borderInlineStartColor, text: s.color, background: s.backgroundColor } })
    log(browserName, 'forced colours', { candidate: name, ...s })
    expect(parseFloat(s.width)).toBeGreaterThan(0)
    expect(s.colour).toBe(s.text)
  }
})

test('numbering is preserved: the rendered markers match the browser’s', async ({ page, browserName }) => {
  // Real markers compared as pixels: type, start, reversed, value and the nested bullet types. Neighbouring numbers
  // and a deliberately broken type rule show that the comparison can fail.
  const body = `<body><div style="padding-inline-start: 160px">
    <ol type="a" start="3"><li id="a3">x</li><li id="a4">x</li></ol>
    <ol type="I" start="38"><li id="I38">x</li></ol>
    <ol reversed><li id="r3">x</li><li id="r2">x</li><li id="r1">x</li></ol>
    <ol start="98"><li id="s98">x</li><li id="v7" value="7">x</li><li id="v8">x</li></ol>
    <ul><li id="u1">x<ul><li id="u2">x<ul><li id="u3">x</li></ul></li></ul></li></ul></div>`
  const ids = ['a3', 'a4', 'I38', 'r3', 'r2', 'r1', 's98', 'v7', 'v8', 'u1', 'u2', 'u3']
  await page.setViewportSize({ width: 800, height: 900 })
  const glyphs = async rule => {
    await open(page, body)
    await apply(page, rule)
    await page.evaluate(() => document.documentElement.classList.add('ink'))
    await page.addStyleTag({ content: `html.ink *:not(li) { color: transparent } html.ink li { color: transparent } html.ink li::marker { color: #000 }` })
    // A gutter cannot change a number, but a fractional one rasterises the same marker differently, by as much as two
    // neighbouring numbers differ in Firefox. An unlayered rule therefore gives every candidate the same gutter here.
    await page.addStyleTag({ content: ':is(ul, ol) { padding-inline-start: 48px; margin-inline: 0 }' })
    const shot = (await page.screenshot()).toString('base64')
    return page.evaluate(async ({ shot, ids }) => {
      const image = new Image(); image.src = 'data:image/png;base64,' + shot; await image.decode()
      const c = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height })
      const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(image, 0, 0)
      const s = image.width / document.documentElement.clientWidth
      return Object.fromEntries(ids.map(id => {
        const li = document.getElementById(id), b = li.getBoundingClientRect(), h = parseFloat(getComputedStyle(li).lineHeight)
        const x0 = Math.round((b.left - 150) * s), w = Math.round(190 * s), y0 = Math.round(b.top * s), hh = Math.round(h * s)
        const d = g.getImageData(x0, y0, w, hh).data
        let l = w, r = -1, t = hh, bt = -1
        for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4] < 200) { l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); bt = Math.max(bt, y) }
        if (r < l) throw new Error('Missing marker for ' + id)
        const out = []
        for (let y = t; y <= bt; y++) for (let x = l; x <= r; x++) out.push(d[(y * w + x) * 4])
        return [id, { w: r - l + 1, h: bt - t + 1, px: out }]
      }))
    }, { shot, ids })
  }
  // Same size within a pixel and close in shade over the shared area, checked against neighbouring numbers below.
  const difference = (a, b) => {
    if (Math.abs(a.w - b.w) > 1 || Math.abs(a.h - b.h) > 1) return Infinity
    const w = Math.min(a.w, b.w), h = Math.min(a.h, b.h)
    let sum = 0
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) sum += Math.abs(a.px[y * a.w + x] - b.px[y * b.w + x])
    return sum / (w * h)
  }
  const same = (a, b) => difference(a, b) < 30
  const reference = await glyphs('')
  // The comparison tells neighbouring numbers apart.
  for (const [a, b] of [['r3', 'r2'], ['r2', 'r1'], ['v7', 'v8'], ['a3', 'a4']]) {
    log(browserName, 'numbering', { neighbours: a + ' ' + b, difference: +difference(reference[a], reference[b]).toFixed(1) })
    expect(same(reference[a], reference[b])).toBe(false)
  }
  // An inside marker is set in the line and drawn slightly differently, so it is compared with the browser's own inside marker.
  const insideReference = await glyphs(':where(ul, ol) { list-style-position: inside }')
  const differing = async (rule, against = reference) => { const found = await glyphs(rule); return ids.filter(id => !same(found[id], against[id])) }
  for (const [name, rule] of Object.entries({ bulma, rhythm, ...gutters })) {
    const found = await glyphs(rule), against = name === 'inside' ? insideReference : reference
    const changed = ids.filter(id => !same(found[id], against[id]))
    log(browserName, 'numbering', { candidate: name, changed, largest: +Math.max(...ids.map(id => difference(found[id], against[id]))).toFixed(1) })
    expect(changed, name).toEqual([])
  }
  // A type in Alma's layer without Bulma's :not([type]) guard replaces the attribute.
  const typeless = await differing(':where(ol) { list-style-type: decimal }')
  log(browserName, 'numbering', { candidate: 'control', typeless })
  expect(typeless).toEqual(expect.arrayContaining(['a3', 'a4', 'I38']))
})

test('what a candidate would move in the guide and the live studies', async ({ page, browserName }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  const alma = rhythm + gutters['bounded 2.5em']
  // Each figure in the guide's previews: its block margins and its place inside its preview, before and after.
  const figures = () => page.evaluate(() => [...document.querySelectorAll('#page .preview figure')].map(f => {
    const s = getComputedStyle(f), p = f.closest('.preview').getBoundingClientRect(), b = f.getBoundingClientRect()
    return { chapter: f.closest('.chapter').id, parent: f.parentElement.className, margin: [s.marginBlockStart, s.marginBlockEnd].join(' '),
      top: Math.round(b.top - p.top), height: Math.round(p.height) }
  }))
  for (const root of [16, 32]) for (const [name, rule] of Object.entries({ alma, bulma })) {
    await page.reload()
    await pin(page)
    await page.evaluate(root => document.documentElement.style.fontSize = root + 'px', root)
    const before = await figures()
    await apply(page, rule)
    const after = await figures()
    const changed = before.flatMap((f, i) => JSON.stringify(f) === JSON.stringify(after[i]) ? [] : [{ ...f, after: after[i] }])
    log(browserName, 'guide figures', { root, candidate: name, figures: before.length, changed })
    if (name === 'alma') {
      expect(before.length).toBe(2)
      // The first full figure sits in a region that is also a stack, which already clears its margins.
      expect(before[0].margin).toBe('0px 0px')
      expect(changed.map(f => f.parent)).toEqual(['page'])
      expect(changed[0].margin).toBe(`${root}px ${root}px`)
      expect(changed[0].after.margin).toBe('0px 0px')
      expect(changed[0].height - changed[0].after.height).toBe(2 * root)
    }
  }
  // Live studies with lists or figures. A candidate that moves an element here would need the study pinned.
  for (const study of ['layout/page.html?bare', 'layout/rows.html', 'layout/minimum.html']) for (const [name, rule] of Object.entries({ alma, bulma })) {
    const [file, query] = study.split('?')
    await page.goto(pathToFileURL(join(__dirname, '..', file)).href + (query ? '?' + query : ''))
    await pin(page)
    if (file === 'layout/minimum.html') {
      // The initial sample shows buttons. Select the offline photographs without fetching images.
      await page.locator('[name=kind]').selectOption('photo')
      await expect(page.locator('.sample figure')).toHaveCount(24)
    }
    await page.evaluate(() => document.fonts.ready)
    expect(await page.locator('ul, ol, blockquote, figure').count()).toBeGreaterThan(0)
    const rects = () => page.evaluate(() => [...document.body.querySelectorAll('*')].map(el => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(v => Math.round(v * 10) / 10).join() }))
    const before = await rects()
    await apply(page, rule)
    const after = await rects()
    const moved = before.filter((r, i) => r !== after[i]).length
    log(browserName, 'live studies', { study, candidate: name, elements: before.length, moved })
    if (name === 'alma') expect(moved, study).toBe(0)
  }
})
