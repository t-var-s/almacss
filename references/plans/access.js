// Cases and measurements for the accessibility study.
// Every remedy is CSS in access.html. This script picks a case, sets flags on the root and measures.
const query = new URLSearchParams(location.search)
const root = document.documentElement
const gallery = document.querySelector('#gallery')

const words = {
  pt: { nav: 'Principal', prints: 'Serigrafias', journal: 'Diário de bordo', signin: 'Iniciar sessão', title: 'Luz sobre o Tejo',
    lead: 'Do convés de cima vê-se a primeira mancha de luz a avançar pelo muro junto ao rio. Chega às janelas da antiga alfândega no momento em que o barco larga do cais.',
    more: 'Ler a entrada do diário', caption: 'De Cacilhas a Lisboa, três estudos em ocre e verde.', search: 'Pesquisar', hint: 'Título ou cor',
    recipient: 'Destinatário', address: 'Morada de entrega', postcode: 'Código postal', orders: 'Encomendas', revenue: 'Receita',
    stock: 'Serigrafias em stock', visitors: 'Visitantes', first: 'Primeira luz', crossing: 'Travessia', tide: 'Maré baixa', add: 'Adicionar à minha coleção' },
  ar: { nav: 'الرئيسية', prints: 'المطبوعات', journal: 'اليوميات', signin: 'تسجيل الدخول', title: 'ضوء على نهر التاجة',
    lead: 'من السطح العلوي يمكنك أن ترى أول بقعة ضوء تتحرك على طول جدار النهر. تصل إلى نوافذ دار الجمارك القديمة في اللحظة التي تغادر فيها العبّارة الرصيف.',
    more: 'اقرأ صفحة اليوميات', caption: 'من كاسيلاس إلى لشبونة، ثلاث دراسات بالأصفر والأخضر.', search: 'ابحث', hint: 'العنوان أو اللون',
    recipient: 'المستلم', address: 'عنوان التسليم', postcode: 'الرمز البريدي', orders: 'الطلبات', revenue: 'الإيرادات',
    stock: 'المطبوعات المتوفرة', visitors: 'الزوار', first: 'الضوء الأول', crossing: 'العبور', tide: 'الجزر', add: 'أضف إلى مجموعتي' },
  ja: { nav: 'メイン', prints: '版画', journal: '日誌', signin: 'ログイン', title: 'テージョ川の光',
    lead: '上のデッキからは、最初の光が川沿いの壁を進んでいくのが見えます。フェリーが桟橋を離れるちょうどその時、古い税関の窓に光が届きます。',
    more: '日誌を読む', caption: 'カシーリャスからリスボンへ、黄土色と緑の三つの習作。', search: '検索', hint: '題名または色',
    recipient: '受取人', address: 'お届け先住所', postcode: '郵便番号', orders: '注文', revenue: '売上',
    stock: '在庫の版画', visitors: '来場者', first: '最初の光', crossing: '横断', tide: '干潮', add: 'コレクションに追加' },
}

function translate(lang) {
  const t = words[lang]
  root.lang = lang
  for (const [attribute, name] of [['i18n', null], ['i18nLabel', 'aria-label'], ['i18nPlaceholder', 'placeholder']]) {
    for (const el of document.querySelectorAll('.case *')) {
      if (!(attribute in el.dataset)) continue
      const key = el.dataset[attribute]
      if (name) { el.dataset[attribute + 'En'] ??= el.getAttribute(name); el.setAttribute(name, t ? t[key] : el.dataset[attribute + 'En']) }
      else { el.dataset.en ??= el.textContent; el.textContent = t ? t[key] : el.dataset.en }
    }
  }
}

// Flags live on the root so a remedy is a selector, never a script.
function set(options = {}) {
  const o = { fix: '', scheme: '', path: '', dir: '', mode: '', lang: 'en', root: '', ctl: '', ...options }
  root.dataset.fix = o.fix.replaceAll(',', ' ')
  root.dataset.path = o.path
  root.dataset.ctl = o.ctl || (root.dataset.case === 'patterns' ? 'agreed' : 'proto')
  root.style.colorScheme = o.scheme
  root.style.fontSize = o.root
  root.style.writingMode = o.mode
  if (o.dir) root.dir = o.dir
  else root.removeAttribute('dir')
  translate(o.lang)
  // The same ordinary content, placed in a page region.
  document.querySelector('[data-edge]')?.classList.toggle('page', root.dataset.fix.split(' ').includes('edge-page'))
}

function show(name) {
  root.dataset.case = name
  document.querySelector('.case')?.remove()
  document.body.prepend(document.querySelector('#case-' + name).content.cloneNode(true))
}

const box = el => el.getBoundingClientRect()
const round = n => Math.round(n * 10) / 10
const shown = el => el && el.getClientRects().length > 0
const label = el => (el.tagName.toLowerCase() + ' ' + (el.getAttribute('aria-label') || el.value || el.textContent || '').trim().slice(0, 28)).trim()

// Colours as the browser paints them, through a canvas, so oklch(), color-mix() and contrast-color() all resolve.
const ink = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
function rgba(colour) {
  ink.clearRect(0, 0, 1, 1)
  // A canvas keeps its last colour when it cannot read the new one. Refuse instead of measuring the wrong thing.
  ink.fillStyle = '#010203'
  ink.fillStyle = colour
  if (ink.fillStyle === '#010203' && !/^#010203$|^rgb\(1, 2, 3\)$/.test(colour)) throw new Error('Unreadable colour: ' + colour)
  ink.fillRect(0, 0, 1, 1)
  return [...ink.getImageData(0, 0, 1, 1).data]
}
function luminance([r, g, b]) {
  const [x, y, z] = [r, g, b].map(v => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4 })
  return 0.2126 * x + 0.7152 * y + 0.0722 * z
}
// One colour painted over another, for a translucent border.
const over = (top, under) => { const a = top[3] / 255; return [0, 1, 2].map(i => Math.round(top[i] * a + under[i] * (1 - a))) }
function ratio(a, b) {
  const [x, y] = [luminance(a), luminance(b)]
  return Math.round((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) * 100) / 100
}
// The first opaque background behind an element.
function surface(el) {
  for (let e = el; e; e = e.parentElement) {
    const c = rgba(getComputedStyle(e).backgroundColor)
    if (c[3] > 250) return c
  }
  return rgba(getComputedStyle(root).colorScheme.includes('dark') && !getComputedStyle(root).colorScheme.includes('light') ? 'black' : 'white')
}

// Contrast of everything a reader has to find in one region: its text, a link, the indicator and each boundary.
function contrast(region) {
  const style = getComputedStyle
  const [p, a, plain, primary, input] = [region.querySelector('p'), region.querySelector('a'), ...region.querySelectorAll('.button'), region.querySelector('.input')]
  const ground = surface(p)
  const ring = rgba(style(a).outlineColor === 'currentcolor' ? style(a).color : style(a).outlineColor)
  // The halo is only painted while focused, so read its colour from the token it uses.
  const halo = root.dataset.fix.split(' ').includes('ring-halo') ? getComputedStyle(document.body).backgroundColor : null
  const fill = el => rgba(style(el).backgroundColor)
  const edge = el => over(rgba(style(el).borderTopColor), fill(el))
  return {
    ground: ground.slice(0, 3).join(' '),
    text: ratio(rgba(style(p).color), ground),
    link: ratio(rgba(style(a).color), ground),
    ring: ratio(ring, ground),
    halo: halo ? ratio(rgba(halo), ground) : null,
    ringOnHalo: halo ? ratio(ring, rgba(halo)) : null,
    buttonEdge: ratio(edge(plain), ground), buttonFill: ratio(fill(plain), ground), buttonText: ratio(rgba(style(plain).color), fill(plain)),
    primaryFill: ratio(fill(primary), ground), primaryEdge: ratio(edge(primary), ground), primaryText: ratio(rgba(style(primary).color), fill(primary)),
    fieldEdge: ratio(edge(input), ground), fieldEdgeInside: ratio(edge(input), fill(input)), fieldFill: ratio(fill(input), ground),
    fieldText: ratio(rgba(style(input).color), fill(input)),
  }
}

// Anything that ends outside the viewport, and how far the page scrolls sideways.
function overflow() {
  const width = root.clientWidth
  let worst = 0
  let culprit = ''
  for (const el of document.querySelectorAll('.case *')) {
    if (!shown(el) || el.closest('svg') && el.tagName !== 'svg') continue
    const b = box(el)
    const past = Math.max(b.right - width, -b.left)
    if (past > worst + 0.5) [worst, culprit] = [past, label(el)]
  }
  return { viewport: width, scroll: root.scrollWidth - root.clientWidth, over: round(worst), culprit }
}

// How far the text of each item runs past the viewport. A box can stay inside while its words do not.
function textPast(scope = document.querySelector('.case')) {
  const range = document.createRange()
  const out = {}
  for (const el of scope.querySelectorAll('[data-item]')) {
    range.selectNodeContents(el)
    const rects = [...range.getClientRects()].filter(r => r.width > 0)
    out[el.dataset.item] = Math.max(0, Math.round(Math.max(...rects.map(r => r.right)) - root.clientWidth))
  }
  return out
}

// Ordinary words split across lines inside an element. A word of twelve letters or fewer should never need it.
function brokenWords(scope = document.querySelector('.case')) {
  const range = document.createRange()
  const broken = []
  const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT)
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!shown(node.parentElement)) continue
    for (const match of node.data.matchAll(/[\p{L}\p{N}]+/gu)) {
      if (match[0].length > 12 || match[0].length < 2) continue
      range.setStart(node, match.index)
      range.setEnd(node, match.index + match[0].length)
      const tops = new Set([...range.getClientRects()].filter(r => r.width > 0).map(r => Math.round(r.top)))
      if (tops.size > 1) broken.push(match[0])
    }
  }
  return broken
}

// Labels drawn outside their own control.
function clipped() {
  const out = []
  const range = document.createRange()
  for (const control of [...document.querySelectorAll('.case .button, .case button')].filter(shown)) {
    range.selectNodeContents(control)
    const [t, b] = [range.getBoundingClientRect(), box(control)]
    if (t.right > b.right + 0.5 || t.left < b.left - 0.5 || t.bottom > b.bottom + 0.5 || t.top < b.top - 0.5) out.push(label(control))
  }
  return out
}

// Where the active element's indicator is drawn and how much of it is cut off, by the viewport or by a clipping ancestor.
function focusRing() {
  const el = document.activeElement
  if (!el || el === document.body) return null
  const style = getComputedStyle(el)
  const reach = style.outlineStyle === 'none' ? 0 : parseFloat(style.outlineWidth) + Math.max(0, parseFloat(style.outlineOffset))
  const b = box(el)
  const ring = { left: b.left - reach, right: b.right + reach, top: b.top - reach, bottom: b.bottom + reach }
  let hidden = Math.max(-ring.left, ring.right - root.clientWidth, -(ring.top + scrollY), 0)
  let by = hidden > 0 ? 'viewport' : ''
  for (let parent = el.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
    const s = getComputedStyle(parent)
    if (s.overflowX === 'visible' && s.overflowY === 'visible') continue
    const p = box(parent)
    const cut = Math.max(s.overflowX === 'visible' ? 0 : Math.max(p.left - ring.left, ring.right - p.right), s.overflowY === 'visible' ? 0 : Math.max(p.top - ring.top, ring.bottom - p.bottom))
    if (cut > hidden) [hidden, by] = [cut, label(parent).slice(0, 20)]
  }
  return { name: label(el), index: [...document.querySelectorAll('*')].indexOf(el), reach, hidden: round(Math.max(0, hidden)), by,
    start: round(b.left), end: round(b.right), top: round(b.top), bottom: round(b.bottom), width: round(b.width), height: round(b.height) }
}

// Geometry of the agreed patterns, as distances from the inline start and end of the viewport.
function geometry() {
  const vertical = getComputedStyle(root).writingMode !== 'horizontal-tb'
  const rtl = getComputedStyle(root).direction === 'rtl'
  const extent = vertical ? root.clientHeight : root.clientWidth
  const edges = el => {
    const b = box(el)
    const [a, z] = vertical ? [b.top, b.bottom] : [b.left, b.right]
    const [start, end] = rtl && !vertical ? [extent - z, a] : [a, extent - z]
    return { start: round(start), end: round(end), size: round(z - a), thick: round(vertical ? b.width : b.height) }
  }
  const pick = selector => [...document.querySelectorAll(selector)].filter(shown).map(edges)
  return {
    extent,
    brand: pick('.brand')[0], title: pick('.prose h1')[0], lead: pick('.prose p')[0], bleed: pick('.bleed')[0], caption: pick('figcaption')[0],
    field: pick('.cluster .input')[0], action: pick('.cluster .button')[0],
    fields: pick('[data-row="fields"] > *'), stats: pick('[data-row="stats"] > *'), cards: pick('.grid > *'), inputs: pick('[data-row="fields"] .input'),
    buttons: pick('.grid .button'),
  }
}

// Reading order against position. Each focusable stop should come after the one before it, down the block axis then along the inline axis.
function order() {
  const vertical = getComputedStyle(root).writingMode !== 'horizontal-tb'
  const rtl = getComputedStyle(root).direction === 'rtl'
  const stops = [...document.querySelectorAll('.case :is(a[href], button:not(:disabled), input:not(:disabled), select, textarea)')].filter(shown)
  const out = []
  for (let i = 1; i < stops.length; i++) {
    const [a, b] = [box(stops[i - 1]), box(stops[i])]
    const [blockA, blockB] = vertical ? [[-a.right, -a.left], [-b.right, -b.left]] : [[a.top, a.bottom], [b.top, b.bottom]]
    const [inlineA, inlineB] = vertical ? [a.top, b.top] : rtl ? [-a.right, -b.right] : [a.left, b.left]
    const below = blockB[0] >= blockA[1] - 1
    const sameLine = blockB[0] < blockA[1] - 1 && blockA[0] < blockB[1] - 1
    if (!(below || (sameLine && inlineB >= inlineA - 1))) out.push(label(stops[i]))
  }
  return { stops: stops.length, disorder: out }
}

window.study = { set, show, contrast, overflow, textPast, brokenWords, clipped, focusRing, geometry, order, rgba, ratio, surface }

const frames = [
  ['Links and focus on a coloured surface', 'The link and the indicator use the page’s focus colour on every surface. Switch Scheme to dark, then Colour path to the one without contrast-color().', [
    ['Prototype', 'surface', '', 760, 520], ['Every card hands on its text colour', 'surface', 'link-inherit', 760, 520],
    ['Only a coloured card does', 'surface', 'link-custom', 760, 520], ['A halo in the page colour', 'surface', 'ring-halo,ring-dark', 760, 520],
    ['A card keeps its colour to itself', 'surface', 'link-custom,card-scope', 760, 520]]],
  ['The field’s boundary', 'In the light scheme the border is the only thing that shows where a field is.', [
    ['Prototype', 'surface', '', 760, 520], ['A darker border token', 'surface', 'border-token', 760, 520],
    ['From the field’s text colour', 'surface', 'border-text', 760, 520], ['From the text colour, buttons too', 'surface', 'border-text-all', 760, 520]]],
  ['A long word on a phone', 'Scroll each frame sideways. Then compare the table.', [
    ['Prototype', 'word', 'wrap-off', 320, 560], ['Agreed · the text group breaks', 'word', '', 320, 560],
    ['All text · break-word', 'word', 'wrap-break', 320, 560], ['All text · anywhere', 'word', 'wrap-anywhere', 320, 560]]],
  ['Ordinary HTML with only the stylesheet', 'Press Tab in each frame. Set Root to 200%.', [
    ['Prototype', 'plain', '', 320, 520], ['Fields and images capped', 'plain', 'field-cap,media-cap', 320, 520],
    ['The same content in a page region', 'plain', 'field-cap,media-cap,edge-page', 320, 520], ['An inset unless a region exists', 'plain', 'field-cap,media-cap,edge-auto', 320, 520]]],
  ['The agreed patterns in other writing', 'Page lines, the text group, a wrapping row and the control rules.', [
    ['English', 'patterns', '', 700, 620], ['Arabic, right to left', 'patterns', '&dir=rtl&lang=ar', 700, 620],
    ['Japanese, vertical', 'patterns', '&mode=vertical-rl&lang=ja', 700, 620], ['Japanese, vertical, logical sizes', 'patterns', 'logical&mode=vertical-rl&lang=ja', 700, 620]]],
  ['Forced colours and print', 'Turn on a contrast theme or print preview. The checks emulate both.', [
    ['Prototype', 'components', '', 760, 460], ['A card edge in forced colours', 'components', 'card-edge', 760, 460]]],
]

if (query.has('case')) {
  show(query.get('case'))
  set(Object.fromEntries(query))
} else {
  gallery.hidden = false
  const tools = gallery.querySelector('form')
  const draw = () => {
    const extra = [...new FormData(tools)].filter(([, v]) => v).map(([k, v]) => `&${k}=${encodeURIComponent(v)}`).join('')
    document.querySelector('#frames').innerHTML = frames.map(([title, note, list]) => `<h2>${title}</h2><p>${note}</p><div class="frames">` +
      list.map(([caption, name, fix, width, height]) => `<figure><figcaption>${caption}</figcaption><iframe title="${caption}" width="${width}" height="${height}"
        src="access.html?case=${name}&fix=${fix}${extra}"></iframe></figure>`).join('') + '</div>').join('')
  }
  tools.addEventListener('input', draw)
  draw()
}
