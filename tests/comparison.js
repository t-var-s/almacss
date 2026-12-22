if (window.comparison) start(window.comparison).catch(error => {
  document.getElementById('status').textContent = 'Could not render the comparison. ' + error.message
})

async function start({ examples, font, bulma, alma }) {
  const byId = id => document.getElementById(id)
  const ink = byId('text')
  const match = byId('match')
  const width = byId('width')
  const fontCSS = `@font-face { font-family: Allo; font-weight: 100 900; src: url(data:font/woff2;base64,${font}) }`
  const style = document.createElement('style')
  style.textContent = fontCSS
  document.head.append(style)

  const headings = '<div class="readout"><span>Button</span><span>Background</span><span>Text</span><span>Contrast</span></div>'
  const palette = headings + examples.palette.map(button =>
    `<div class="readout">${button}<span class="metric"></span><span class="metric"></span><span class="ratio"></span></div>`
  ).join('')
  const sections = [
    ['', [palette]],
    ['Button groups', examples.buttons],
    ['Inputs', examples.inputs],
    ['Cards', examples.cards],
    ['Columns', examples.columns],
    ['HTML elements', examples.html],
  ]
  const markup = sections.map(([title, samples]) =>
    `<div class="sample">${title ? `<div class="caption">${title}</div>` : ''}
      ${samples.map(html => `<div class="space">${html}</div>`).join('')}
    </div>`
  ).join('')

  const canvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
  function colour(css) {
    canvas.fillStyle = css
    canvas.fillRect(0, 0, 1, 1)
    const rgb = [...canvas.getImageData(0, 0, 1, 1).data].slice(0, 3)
    const hex = '#' + rgb.map(c => c.toString(16).padStart(2, '0')).join('').toUpperCase()
    const [r, g, b] = rgb.map(c => c / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
    return { hex, luminance: 0.2126*r + 0.7152*g + 0.0722*b }
  }

  // Counts keyboard reveals in the frames, so a later one or a jump to the colours can cancel a pending one.
  let ticket = 0
  let scheme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  let state = 'rest'
  async function frame(name, css) {
    const holder = document.createElement('div')
    holder.className = 'frame'
    const view = document.createElement('iframe')
    view.title = name
    holder.append(view)
    const loaded = new Promise(resolve => view.onload = resolve)
    view.srcdoc = '<!doctype html><html><head><meta charset="utf-8"></head><body></body></html>'
    byId('panes').append(holder)
    await loaded
    const doc = view.contentDocument
    // Keep source specificity and order. The state buttons replay both
    // frameworks' own button selectors, including nested layer rules.
    const sheet = doc.createElement('style')
    sheet.textContent = css
    doc.head.append(sheet)
    function addStates(group) {
      for (const rule of group.cssRules) {
        if (rule.selectorText?.includes('.button') && /:hover|:active/.test(rule.selectorText)) {
          rule.selectorText = rule.selectorText.replaceAll(':hover', '.demo-hover').replaceAll(':active', '.demo-active')
        } else if (rule.cssRules?.length) addStates(rule)
      }
    }
    addStates(sheet.sheet)
    const shared = doc.createElement('style')
    shared.textContent = fontCSS + byId('frame-css').content.textContent
    doc.head.append(shared)
    doc.body.innerHTML = markup
    for (const link of doc.querySelectorAll('a[href="#colours"]')) {
      link.onclick = event => {
        event.preventDefault()
        // Cancels a pending reveal of the focused link. WebKit may still scroll to a link focused just before,
        // a frame late, so the jump repeats once if that brought the still focused link back into the window.
        ticket++
        byId('panes').scrollIntoView()
        requestAnimationFrame(() => requestAnimationFrame(() => {
          const frame = view.getBoundingClientRect()
          const top = frame.top + link.getBoundingClientRect().top * frame.width / view.offsetWidth
          if (document.activeElement === view && doc.activeElement === link && top >= 0 && top < innerHeight) byId('panes').scrollIntoView()
        }))
      }
    }
    const faces = await doc.fonts.load('500 16px Allo')
    if (!faces.length) throw Error('Allo Friendly failed to load.')
    const buttons = [...doc.querySelectorAll('.button')]
    const rows = [...doc.querySelectorAll('.readout')].slice(1)
    const variants = buttons.filter(button => rows.some(row =>
      row.firstElementChild.className === button.className))
    return { doc, holder, view, buttons, rows, variants }
  }
  const frames = await Promise.all([frame('Bulma 1.0.4', bulma), frame('Alma', alma)])
  const [reference, prototype] = frames

  function measure({ rows, doc }) {
    for (const row of rows) {
      const [button, bg, fg, badge] = row.children
      const computed = doc.defaultView.getComputedStyle(button)
      const background = colour(computed.backgroundColor)
      const text = colour(computed.color)
      const a = background.luminance + 0.05
      const b = text.luminance + 0.05
      const ratio = Math.max(a, b) / Math.min(a, b)
      for (const [cell, swatch] of [[bg, background], [fg, text]]) {
        cell.style.setProperty('--swatch', swatch.hex)
        cell.innerHTML = '<i class="chip"></i>' + swatch.hex
      }
      badge.textContent = ratio.toFixed(2) + ':1'
      badge.classList.toggle('low', ratio < 4.5)
      badge.title = ratio < 4.5 ? 'Below 4.5:1' : 'Meets 4.5:1'
    }
  }

  function align() {
    // Match each section's starting edge without changing the examples.
    const available = reference.holder.clientWidth
    const target = Number(width.value) || available
    const scale = Math.min(1, available / target)
    for (const { view, doc } of frames) {
      view.style.width = target + 'px'
      view.style.transform = `scale(${scale})`
      view.style.marginLeft = Math.max(0, (available - target) / 2) + 'px'
      for (const sample of doc.body.children) sample.style.minHeight = ''
      doc.documentElement.style.removeProperty('--button')
    }
    fitTables()
    // Give every palette button the room of the widest unwrapped one, in both frames.
    const room = Math.max(...frames.flatMap(({ doc, rows }) => rows.map(({ firstElementChild: button }) =>
      button.getBoundingClientRect().width + parseFloat(doc.defaultView.getComputedStyle(button).marginInlineEnd))))
    for (const { doc } of frames) doc.documentElement.style.setProperty('--button', room + 'px')
    for (let i = 0; i < sections.length; i++) {
      const pair = frames.map(({ doc }) => doc.body.children[i])
      const height = Math.max(...pair.map(sample => sample.offsetHeight))
      for (const sample of pair) sample.style.minHeight = height + 'px'
    }
    for (const { view, holder, doc } of frames) {
      const height = doc.body.offsetHeight
      view.style.height = height + 'px'
      holder.style.height = Math.ceil(height * scale) + 2 + 'px'
    }
  }

  // A table that overflows its region by little more than its cell padding scrolls for nothing. Each pair of table
  // examples may borrow the same width of the section's gutter in both frames, keeping 6px either side for a focus
  // ring, when that lets one of the tables fit.
  function fitTables() {
    const groups = frames.map(({ doc }) => [...doc.querySelectorAll('.space:has(> .table-container)')])
    for (const host of groups.flat()) host.style.marginInline = ''
    // Read every pair before writing any, so one layout serves them all.
    const plans = groups[0].map((host, i) => {
      const room = host.getBoundingClientRect().left - 6
      const pair = groups.map(group => group[i])
      const need = pair.map(box => Math.ceil((box.firstElementChild.scrollWidth - box.clientWidth) / 2))
      return [pair, parseFloat(host.ownerDocument.defaultView.getComputedStyle(host).marginLeft), Math.max(0, ...need.filter(px => px <= room))]
    })
    // The borrowed width adds to the gutter's own whole-pixel margin.
    for (const [pair, margin, extra] of plans) if (extra) for (const box of pair) box.style.marginInline = margin - extra + 'px'
  }

  function paint(hovered = -1, pressed = false) {
    document.documentElement.style.colorScheme = scheme
    for (const button of document.querySelectorAll('[data-theme]')) {
      button.setAttribute('aria-pressed', button.dataset.theme === scheme)
    }
    for (const button of document.querySelectorAll('[data-state]')) {
      button.setAttribute('aria-pressed', button.dataset.state === state)
    }
    for (const { doc, buttons } of frames) {
      doc.documentElement.dataset.theme = scheme
      doc.documentElement.style.colorScheme = scheme
      buttons.forEach((button, index) => {
        const live = state === 'rest' && hovered === index
        button.classList.toggle('demo-hover', !button.disabled && (live || state !== 'rest'))
        button.classList.toggle('demo-active', !button.disabled && ((live && pressed) || state === 'active'))
      })
    }
    const root = prototype.doc.documentElement
    root.style.removeProperty('--alma-primary')
    if (match.checked) {
      const primary = reference.doc.querySelector('.readout .is-primary')
      // Use the resting swatch even when previewing hover or pressed.
      const copy = primary.cloneNode(true)
      copy.classList.remove('demo-active', 'demo-hover')
      reference.doc.body.append(copy)
      root.style.setProperty('--alma-primary', reference.doc.defaultView.getComputedStyle(copy).backgroundColor)
      copy.remove()
    }
    for (const button of prototype.variants) {
      button.style.removeProperty('--alma-color-text')
      if (ink.value === 'auto') continue
      const text = ink.value === 'plain'
        ? (colour(prototype.doc.defaultView.getComputedStyle(button).color).hex === '#FFFFFF' ? 'white' : 'black')
        : ink.value
      button.style.setProperty('--alma-color-text', text)
    }
    for (const f of frames) measure(f)
    byId('mode').textContent = ink.value === 'auto' && !match.checked ? 'Source' : 'Preview'
  }
  for (const { doc, buttons } of frames) {
    const other = frames.find(frame => frame.doc !== doc)
    const inputs = other.doc.querySelectorAll('input')
    doc.querySelectorAll('input').forEach((input, i) => {
      input.oninput = () => { inputs[i].value = input.value }
    })
    buttons.forEach((button, index) => {
      button.onpointerenter = event => paint(index, event.buttons === 1)
      button.onpointerdown = () => paint(index, true)
      button.onpointerup = () => paint(index)
      button.onpointerleave = button.onpointercancel = () => paint()
    })
  }
  for (const button of document.querySelectorAll('[data-theme]')) {
    button.onclick = () => { scheme = button.dataset.theme; paint() }
  }
  for (const button of document.querySelectorAll('[data-state]')) {
    button.onclick = () => { state = button.dataset.state; paint() }
  }
  // A stop reached with the keyboard in a frame shows its whole focus ring between the frame's sticky name and the
  // bottom of the window. The browser scrolls it into view first, a frame late in WebKit, unaware of the name.
  // The page then moves by what is still hidden, at the frame's scale. A stop too tall for that room shows its
  // start. The name's height stands for its stuck position, since it may still be moving. A pointer moves nothing,
  // and a jump to the colours in the meantime cancels the move.
  let pointer = false
  for (const target of [document, ...frames.map(({ doc }) => doc)]) {
    target.addEventListener('pointerdown', () => { pointer = true }, true)
    target.addEventListener('keydown', () => { pointer = false }, true)
  }
  frames.forEach(({ doc, view }, index) => doc.addEventListener('focusin', ({ target }) => {
    if (!pointer) reveal(doc, view, index, target)
  }))
  function reveal(doc, view, index, target) {
    const mine = ++ticket
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (mine !== ticket || document.activeElement !== view || doc.activeElement !== target || !target.matches(':focus-visible')) return
      const style = doc.defaultView.getComputedStyle(target)
      // Bulma 1.0.4 rings a focused button or field with a shadow of --bulma-focus-shadow-size, 0 0 0 0.1875em.
      const ring = target.matches('.button, .input, .textarea, .select select') &&
        /^0 0 0 ([\d.]+)em$/.exec(style.getPropertyValue('--bulma-focus-shadow-size').trim())
      const reach = Math.max(ring ? ring[1] * parseFloat(style.fontSize) : 0,
        style.outlineStyle === 'none' ? 0 : parseFloat(style.outlineWidth) + Math.max(0, parseFloat(style.outlineOffset)))
      const frame = view.getBoundingClientRect()
      const scale = frame.width / view.offsetWidth
      const box = target.getBoundingClientRect()
      // The frame clips any ring past its own edges.
      const top = Math.max(frame.top, frame.top + (box.top - reach) * scale)
      const bottom = Math.min(frame.bottom, frame.top + (box.bottom + reach) * scale)
      const edge = document.querySelectorAll('#panes > .label')[index].getBoundingClientRect().height
      const room = document.documentElement.clientHeight
      if (top < edge || bottom - top > room - edge) scrollBy(0, Math.floor(top - edge))
      else if (bottom > room) scrollBy(0, Math.ceil(bottom - room))
    }))
  }
  ink.onchange = match.onchange = () => paint()
  width.onchange = align
  addEventListener('resize', align)
  paint()
  align()
  byId('status').hidden = true
}
