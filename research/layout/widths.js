const tools = document.querySelector('#tools')
const host = document.querySelector('#host')
const prints = document.querySelector('.prints')
const panel = document.querySelector('.settings form')
const report = tools.querySelector('output')
const editions = [
  ['First light', 'ffd3a4 f6a276 c35a47 fff7d9 2c3849 448486', 226],
  ['Crossing', 'c1e3df 76b6b0 447885 fff5d0 183d57 418aa8', 86],
  ['Low tide', 'fad6cc e8958b b45751 fff2dc 533346 966277', 140],
  ['Sea breeze', 'dae3ac a4ba83 487962 fff8d8 193f44 478e84', 65],
  ['West bank', 'f7be78 e68557 b64f3e fff2be 582f3a a65542', 203],
  ['Blue hour', 'b9c9ee 838ec1 555f95 ffe0b0 282b53 555989', 244],
  ['Moonrise', '73829c 566581 35496a fbeed7 1c2938 35536b', 120],
]
// Repeat the colour studies in numbered editions to simulate a larger catalogue.
for (let i = 0; i < 24; i++) {
  const [title, colours, sun] = editions[i % editions.length]
  const [sky, hill, town, paper, ink, water] = colours.split(' ')
  prints.insertAdjacentHTML('beforeend', `<figure>
    <svg viewBox="0 0 320 200" aria-hidden="true"
         style="background:#${sky};--hill:#${hill};--town:#${town};--paper:#${paper};--ink2:#${ink};--water:#${water}">
      <circle cx="${sun}" cy="${35 + (i % editions.length) * 6}" r="32" fill="#${paper}"/>
      <use href="#river" transform="${i % 2 ? 'translate(320 0) scale(-1 1)' : ''}"/>
    </svg>
    <figcaption>${title} <span> / ${String(i + 1).padStart(2, '0')}</span><button class="button" type="button" lang="pt" hidden>Adicionar à minha coleção</button></figcaption>
  </figure>`)
}

const rect = el => el.getBoundingClientRect()
const width = el => Math.round(rect(el).width)
const sameLine = (a, b) => rect(a).top < rect(b).bottom && rect(b).top < rect(a).bottom

function readings() {
  const first = prints.firstElementChild
  const tracks = [...prints.children].filter(el => !el.hidden && sameLine(first, el)).length
  const action = panel.querySelector('button')
  const mail = panel.querySelector('#mail')
  const copy = host.querySelector('.copy')
  const grid = width(prints)
  const metrics = [width(host) + 'px host']
  if (tools.elements.font.selectedIndex === 0 && ![...document.fonts].some(f => f.family === 'Allo' && f.status === 'loaded')) metrics.push('Fallback font')
  if (tracks) metrics.push(grid + 'px grid', tracks + ' × ' + width(first) + 'px')
  if (width(copy)) metrics.push(width(copy) + 'px prose', width(host.querySelector('.panorama')) + 'px figure')
  if (width(panel)) {
    metrics.push(width(panel.firstElementChild) + 'px in form', sameLine(mail, action) ? 'action beside' : 'action below')
  }
  const overflow = [...host.querySelectorAll('.nested, .copy, .field, .cluster, button, .prints, .prints figcaption'), host]
    .some(el => el.scrollWidth > el.clientWidth + 1)
  const inset = [...host.querySelectorAll('button:not([hidden])')].some(button => {
    const parent = button.parentElement
    const style = getComputedStyle(parent)
    return width(button) > 0 && width(button) > parent.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight) + 1
  })
  if (overflow || inset) metrics.push('Exceeds content area')
  report.toggleAttribute('data-warning', overflow || inset)
  report.value = metrics.join('  ·  ')
}

function render() {
  const values = Object.fromEntries(new FormData(tools))
  const {root, width, cap, font, count, label, side, local, language, scene, reading} = values
  document.documentElement.style.fontSize = root
  host.style.maxInlineSize = width ? Math.max(240, Math.min(5120, Number(width))) + 'px' : 'none'
  host.dataset.cap = cap
  host.style.setProperty('--limit', cap === 'local' ? '60rem' : cap)
  host.style.setProperty('--alma-font', font)
  host.style.fontFamily = font
  host.style.setProperty('--measure', reading === 'global' ? 'none' : reading)
  for (const key of ['edge', 'grid', 'fields', 'action', 'reading', 'align', 'side']) host.dataset[key] = values[key]
  for (const band of host.children) band.hidden = scene !== 'all' && band.id !== scene
  const cards = values.items === 'cards'
  for (const [i, print] of [...prints.children].entries()) {
    print.hidden = i >= Number(count)
    print.classList.toggle('card', cards)
    print.querySelector('figcaption').classList.toggle('card-content', cards)
    print.querySelector('button').hidden = !cards
  }
  for (const el of host.querySelectorAll('.copy, .caption, .settings form')) el.style.fontSize = local
  for (const el of host.querySelectorAll('.copy p[lang]')) el.hidden = el.lang !== language
  panel.parentNode.classList.toggle('columns', side === 'columns')
  panel.previousElementSibling.hidden = side === 'off'
  panel.querySelector('button').textContent = label
  panel.querySelector('button').lang = label.startsWith('Guardar') ? 'pt' : 'en'
  host.querySelector('.copy a').href = scene === 'article' ? '?scene=collection' : '#collection'
  readings()
}

for (const [key, value] of new URLSearchParams(location.search)) {
  const input = tools.elements.namedItem(key)
  if (input instanceof HTMLInputElement || input instanceof HTMLSelectElement &&
      [...input.options].some(option => option.value === value)) input.value = value
}
const wide = new URLSearchParams(location.search).get('wide')
if (['fluid', 'shared', 'local', 'group', 'bounded'].includes(wide)) {
  tools.hidden = true
  host.dataset.wide = wide
  tools.elements.cap.value = wide === 'fluid' ? 'none' : wide === 'shared' ? '72rem' : 'local'
  tools.elements.grid.value = wide === 'local' || wide === 'group' ? 'fill' : 'fit'
  const title = host.querySelector('.collection-title')
  const heading = document.createElement('div')
  heading.append(...title.children)
  const filter = document.createElement('button')
  filter.className = 'button'
  filter.textContent = 'Favourites'
  const updateFilter = () => filter.setAttribute('aria-pressed', tools.elements.count.value === '2')
  updateFilter()
  filter.addEventListener('click', () => {
    tools.elements.count.value = tools.elements.count.value === '2' ? '24' : '2'
    updateFilter()
    render()
  })
  title.replaceChildren(heading, filter)

  if (parent !== window) {
    const send = () => parent.postMessage({ study: 'widths', report: report.value }, '*')
    new MutationObserver(send).observe(report, { childList: true })
  }
}
tools.addEventListener('input', render)
tools.addEventListener('reset', () => requestAnimationFrame(render))
tools.addEventListener('submit', event => event.preventDefault())
new ResizeObserver(readings).observe(host)
render()
document.fonts.ready.then(readings)
