// Only the study controls, measurements and source views need JavaScript.
const main = document.querySelector('main')
const width = document.querySelector('#width')
const size = document.querySelector('#size')
const gap = document.querySelector('#gap')
const templates = new Map([...main.querySelectorAll('.preview [style*=grid]')].map(el => [el, el.getAttribute('style')]))
const collection = document.querySelector('#collection .grid')
const studies = [...main.querySelectorAll('.preview')].map(preview => {
  const stage = preview.parentElement
  const measure = document.createElement('div')
  measure.className = 'measure'
  measure.innerHTML = '<output></output><output></output>'
  const source = document.createElement('details')
  source.className = 'source'
  source.innerHTML = '<summary>View HTML</summary><pre><code></code></pre>'
  stage.after(measure, source)
  return { preview, stage, measure, code: source.querySelector('code') }
})

function showSource() {
  for (const { preview, code } of studies) {
    const lines = preview.innerHTML.trimEnd().split('\n').slice(1)
    const indent = lines[0].search(/\S/)
    code.textContent = lines.map(line => line.slice(indent)).join('\n')
  }
}

function measureLayouts() {
  for (const { preview, measure } of studies) {
    const rows = [...preview.querySelectorAll('.columns, .grid, .cluster')].map(layout => {
      const boxes = [...layout.children].map(c => c.getBoundingClientRect())
      const first = boxes.filter(box => box.top === boxes[0].top)
      const widths = first.map(box => Math.round(box.width * 10) / 10)
      const tracks = widths.length > 4 ? widths[0] + ' + ' + (widths.length - 1) + ' × ' + widths[1] : widths.join(' + ')
      const count = new Set(boxes.map(box => box.top)).size
      return tracks + ' px' + (count > 1 ? ' (' + count + ' rows)' : '')
    })
    const [geometry, status] = measure.children
    geometry.textContent = 'First row · ' + rows.join('  /  ')
    const overflow = preview.scrollWidth - preview.clientWidth
    status.toggleAttribute('data-overflow', overflow > 1)
    status.textContent = overflow > 1 ? 'Overflow by ' + overflow + ' px' : 'Fits within ' + preview.clientWidth + ' px'
  }
}

// Keep the example under inspection in view as preceding rows reflow.
function update(change) {
  const top = document.querySelector('.toolbar').getBoundingClientRect().bottom
  const anchor = studies.find(({ stage }) => stage.getBoundingClientRect().bottom > top)?.stage
  const before = anchor?.getBoundingClientRect().top
  change()
  measureLayouts()
  if (anchor && window.scrollY && before < window.innerHeight) {
    window.scrollBy(0, anchor.getBoundingClientRect().top - before)
  }
}

function choose(group, value) {
  for (const button of document.querySelectorAll('[data-' + group + ']')) {
    button.setAttribute('aria-pressed', button.dataset[group] === value)
  }
}

function setVersion(version) {
  const basic = version === 'basic'
  for (const [el, original] of templates) {
    el.setAttribute('style', original)
    if (basic) {
      el.style.removeProperty('grid-template-columns')
      el.style.removeProperty('grid-row')
    }
  }
  collection.className = basic ? 'columns is-multiline' : 'grid'
  for (const card of collection.children) card.classList.toggle('column', basic)
  choose('version', version)
  applyGap()
}

function applyGap() {
  for (const row of main.querySelectorAll('.preview > *')) {
    if (gap.value === '24') {
      row.style.removeProperty('--alma-gap')
      if (!row.getAttribute('style')) row.removeAttribute('style')
    } else row.style.setProperty('--alma-gap', gap.value + 'px')
  }
  showSource()
}

function setTheme(theme) {
  document.documentElement.style.colorScheme = theme
  choose('theme', theme)
}

function applyWidth() {
  main.style.setProperty('--width', width.value + 'px')
  size.value = width.value
}

let requested = width.valueAsNumber
function sizeControls() {
  // Measure the room the stage really gives, which can differ from its serialised padding.
  const { preview } = studies[0]
  const limit = preview.style.width
  preview.style.width = 'auto'
  size.max = width.max = Math.floor(preview.getBoundingClientRect().width)
  preview.style.width = limit
  if (!preview.getAttribute('style')) preview.removeAttribute('style')
  size.min = width.min = Math.min(240, Number(width.max))
  width.value = Math.min(requested, Number(width.max))
  applyWidth()
  measureLayouts()
}
window.addEventListener('resize', sizeControls)

for (const button of document.querySelectorAll('[data-version]')) {
  button.onclick = () => update(() => setVersion(button.dataset.version))
}
for (const button of document.querySelectorAll('[data-theme]')) {
  button.onclick = () => setTheme(button.dataset.theme)
}
width.oninput = () => update(() => {
  requested = width.valueAsNumber
  applyWidth()
})
size.onchange = () => {
  if (Number.isFinite(size.valueAsNumber)) width.value = size.value
  width.oninput()
}
document.querySelector('#fit').onclick = () => update(() => {
  requested = Infinity
  width.value = width.max
  applyWidth()
})
gap.onchange = () => update(applyGap)
main.addEventListener('toggle', measureLayouts, true)

setTheme(matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
applyGap()
// Reveal the controls once their handlers are ready and before measuring the page.
for (const part of document.querySelectorAll('[data-with-script]')) part.hidden = false
for (const part of document.querySelectorAll('[data-without-script]')) part.remove()
sizeControls()
