const { test, expect, guide, withFontPreference } = require('./fixture.cjs')
const { readFileSync } = require('node:fs')

// The default suite stays offline. Run this comparison for Alma releases.
if (process.env.ALMA_COMPARE === '1') {
  test('Bulma 1.0.4 control, card and visible column geometry with Allo Friendly', async ({ page }) => {
    const bulma = readFileSync(require.resolve('../dist/bulma.css'), 'utf8')
    const font = readFileSync(require.resolve('../dist/Allo.woff2'))
    const markup = await page.evaluate(() => [
      document.querySelector('#buttons .is-primary').outerHTML,
      document.querySelector('#email').outerHTML,
      document.querySelector('#columns .preview').innerHTML,
    ].join('\n'))

    async function measure(css) {
      await page.setContent(`<!doctype html><style>${css}
        @font-face { font-family: Fixture; font-weight: 100 900; src: url(data:font/woff2;base64,${font.toString('base64')}) }
        body, input, button { font-family: Fixture }
        body { width: 900px; margin: 40px }
      </style>${markup}`)
      return page.evaluate(async () => {
        await document.fonts.ready
        if (![...document.fonts].some(face => face.status === 'loaded')) throw Error('Fixture font missing')
        const metrics = {}
        for (const [i, node] of [...document.querySelectorAll('.button, .input, .card')].entries()) {
          const box = node.getBoundingClientRect()
          const style = getComputedStyle(node)
          const key = node.className + ' ' + i
          for (const property of ['width', 'height', 'left', 'top']) metrics[key + ' ' + property] = box[property]
          for (const property of ['paddingLeft', 'paddingTop', 'borderTopLeftRadius', 'fontSize', 'lineHeight']) {
            metrics[key + ' ' + property] = parseFloat(style[property])
          }
        }
        return metrics
      })
    }
    const original = await measure(bulma)
    const actual = await measure(readFileSync(require.resolve('../alma.css'), 'utf8'))
    const differences = {}
    for (const [key, value] of Object.entries(original)) {
      if (!(Math.abs(actual[key] - value) <= 1)) differences[key] = { bulma: value, alma: actual[key] }
    }
    expect(differences).toEqual({})
  })

  test('side-by-side examples load Allo and compare the same states in isolation', async ({ page }) => {
    await page.goto(new URL('comparison.html', guide).href)
    await expect(page.locator('#status')).toBeHidden()
    const [bulma, alma] = page.frames().slice(1)
    for (const frame of [bulma, alma]) {
      await expect(frame.locator('.readout .button')).toHaveText(['Primary', 'Info', 'Success', 'Warning', 'Danger'])
      const fonts = await frame.evaluate(() => [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family))
      expect(fonts).toContain('Allo')
      await expect(frame.locator('.button').first()).toHaveCSS('font-family', /Allo/)
    }
    const swatches = frame => frame.locator('.readout .metric').allTextContents()
    const readout = frame => frame.locator('.readout .ratio').allTextContents()
    const state = name => page.locator('[data-state="' + name + '"]').click()
    await page.locator('[data-theme=light]').click()
    const resting = await swatches(bulma)
    const source = await swatches(alma)
    expect(resting[0]).toBe('#00D1B2')
    await alma.locator('.readout .button').first().hover()
    expect((await swatches(bulma))[0]).not.toBe(resting[0])
    expect((await swatches(alma))[0]).not.toBe(source[0])
    await state('hover')
    const hover = await swatches(bulma)
    await state('active')
    const active = await swatches(bulma)
    expect(new Set([resting[0], hover[0], active[0]]).size).toBe(3)
    await state('rest')
    await page.locator('#match').check()
    expect((await swatches(alma))[0]).toBe(resting[0])
    await page.locator('#match').uncheck()
    await page.locator('#text').selectOption('white')
    expect(parseFloat((await readout(alma))[0])).toBeLessThan(4.5)
    expect((await swatches(alma))[1]).toBe('#FFFFFF')
    expect(await swatches(bulma)).toEqual(resting)
    await page.locator('#text').selectOption('plain')
    expect((await swatches(alma))[1]).toBe('#000000')
    await page.locator('#text').selectOption('auto')
    expect(await swatches(alma)).toEqual(source)
    expect(source[1]).not.toBe('#000000')
    for (const scheme of ['light', 'dark']) {
      await page.locator('[data-theme=' + scheme + ']').click()
      for (const name of ['rest', 'hover', 'active']) {
        await state(name)
        expect(await alma.locator('.low').count()).toBe(0)
      }
    }
    await page.locator('[data-theme=light]').click()
    await state('rest')
    expect(await swatches(alma)).toEqual(source)

    for (const size of [900, 390]) {
      await page.locator('#width').selectOption(String(size))
      for (const frame of [bulma, alma]) {
        expect(await frame.evaluate(() => innerWidth)).toBe(size)
        const cols = await frame.locator('.columns').first().locator('.column').evaluateAll(nodes =>
          nodes.map(n => n.getBoundingClientRect().top))
        expect(cols[0] === cols[1]).toBe(size === 900)
      }
    }
    await bulma.locator('#email').fill('alma@example.com')
    await expect(alma.locator('#email')).toHaveValue('alma@example.com')
    await page.setViewportSize({ width: 375, height: 812 })
    await page.locator('#width').selectOption('0')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375)
  })

  // Lists text and controls that cannot be scrolled into view, and scroll containers with nothing to reveal.
  function unreachable() {
    const revealing = new Set()
    function reachable(box, left, right) {
      for (; box !== document.documentElement; box = box.parentElement) {
        const style = getComputedStyle(box)
        if (style.overflowX === 'visible') continue
        const outer = box.getBoundingClientRect()
        const start = outer.left + box.clientLeft
        const end = start + box.clientWidth
        if (style.overflowX === 'auto' || style.overflowX === 'scroll') {
          // Browsers also scroll to show the end padding once content reaches into it.
          if (right > end - parseFloat(style.paddingRight) + 0.5) revealing.add(box)
          const origin = start - box.scrollLeft
          return left >= origin - 0.5 && right <= origin + box.scrollWidth + 1 &&
            reachable(box.parentElement, outer.left, outer.right)
        }
        if (left < start - 0.5 || right > end + 0.5) return false
      }
      return left >= -0.5 && right <= innerWidth + 0.5
    }
    const parts = []
    const text = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    while (text.nextNode()) {
      if (!text.currentNode.data.trim()) continue
      const range = document.createRange()
      range.selectNodeContents(text.currentNode)
      parts.push([text.currentNode.parentElement, text.currentNode.parentElement, range.getClientRects()])
    }
    for (const control of document.querySelectorAll('button, input, select, textarea')) {
      parts.push([control, control.parentElement, [control.getBoundingClientRect()]])
    }
    const lost = parts.filter(([node, container, rects]) => node.checkVisibility({ opacityProperty: true, visibilityProperty: true }) &&
      [...rects].some(rect => rect.width && !reachable(container, rect.left, rect.right)))
      .map(([node]) => node.textContent.trim().slice(0, 24) || node.outerHTML.slice(0, 40))
    const idle = [...document.body.querySelectorAll('*')].filter(box =>
      /auto|scroll/.test(getComputedStyle(box).overflowX) && box.localName !== 'textarea' &&
      (box.scrollHeight > box.clientHeight || box.scrollWidth > box.clientWidth && !revealing.has(box)))
      .map(box => box.outerHTML.slice(0, 40))
    return { lost: [...new Set(lost)], idle }
  }

  // What the readouts show. Parts of a row that fits stay inside the section's padding, and below
  // the headings each part leaves room in its row for a 6px focus ring. Labels stay on one line,
  // the parts after a button clear its focus ring, and the headings line up with the rows.
  function palette() {
    const section = document.querySelector('.sample')
    const style = getComputedStyle(section)
    const start = section.getBoundingClientRect().left + section.clientLeft + parseFloat(style.paddingLeft)
    const end = start + section.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
    const shown = node => node.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && node.getBoundingClientRect().width > 0
    const rows = [...section.querySelectorAll('.readout')]
    const parts = rows.map(row => [...row.children].filter(shown))
    const cells = parts.slice(1).filter(row => row.length)
    const crowded = row => row.scrollWidth > row.clientWidth
    const outside = rows.flatMap((row, i) => parts[i].filter(node => {
      const box = node.getBoundingClientRect()
      const edge = row.getBoundingClientRect()
      const ring = i ? 6 : 0
      return !crowded(row) && (box.left < start - 0.5 || box.right > end + 0.5) ||
        box.top < edge.top + ring - 0.5 || box.bottom > edge.bottom - ring + 0.5
    }).map(node => node.textContent.trim() || node.className))
    const lines = node => {
      const range = document.createRange()
      range.selectNodeContents(node)
      return new Set([...range.getClientRects()].map(rect => Math.round(rect.top))).size
    }
    const crowding = cells.flatMap(([button, ...rest]) => rest.filter(node => {
      const a = button.getBoundingClientRect()
      const b = node.getBoundingClientRect()
      return Math.max(b.left - a.right, b.top - a.bottom) < 6
    }).map(node => button.textContent + ' ' + node.textContent))
    // Columns line up with the headings: the button's start and the ratio's start or end. A row sizes its own
    // last column below 521px, so middle columns may shift by the width its ratio differs from the heading.
    // Once a heading is squeezed to its own text, or a row overflows, their columns follow that text instead.
    const squeezed = cells => cells.slice(1, -1).some(node => {
      const range = document.createRange()
      range.selectNodeContents(node)
      return range.getBoundingClientRect().width >= node.getBoundingClientRect().width - 0.5
    })
    const misaligned = parts[0].length ? parts.slice(1).filter((cells, i) => cells.some((node, j) => {
      const box = node.getBoundingClientRect()
      const heading = parts[0][j].getBoundingClientRect()
      const left = Math.abs(box.left - heading.left)
      if (j && crowded(rows[i + 1])) return false
      if (j === cells.length - 1) return Math.min(left, Math.abs(box.right - heading.right)) > 1.5
      if (j && squeezed(parts[0])) return false
      return left > 1.5 + (j ? Math.abs(cells.at(-1).getBoundingClientRect().width - parts[0].at(-1).getBoundingClientRect().width) : 0)
    })).map(cells => cells[0].textContent) : []
    return {
      headings: parts[0].map(node => node.textContent),
      buttons: cells.filter(([button]) => button.matches('.button')).length,
      metrics: [...section.querySelectorAll('.metric')].filter(shown).map(node => /^#[0-9A-F]{6}$/.test(node.textContent)),
      ratios: [...section.querySelectorAll('.ratio')].filter(shown).map(node => /^\d+\.\d\d:1$/.test(node.textContent)),
      scrolls: section.scrollWidth > section.clientWidth,
      crowded: rows.some(crowded),
      wrapped: cells.filter(([button]) => lines(button) > 1).map(([button]) => button.textContent),
      crowding,
      misaligned,
      outside,
    }
  }

  // Each ratio's distance from the top of the palette, to compare across the frames.
  const ratioTops = () => [...document.querySelectorAll('.ratio')].map(node =>
    node.getBoundingClientRect().top - document.querySelector('.sample').getBoundingClientRect().top)
  function level(tops, where) {
    tops[1].forEach((top, i) => expect(Math.abs(top - tops[0][i]), `ratio ${i + 1} ${where}`).toBeLessThanOrEqual(1))
  }

  async function checkTablePairs(frames) {
    const regions = await Promise.all(frames.map(frame => frame.evaluate(() =>
      [...document.querySelectorAll('.table-container')].map(node => {
        const { left, right, width } = node.getBoundingClientRect()
        return { width, room: Math.min(left, innerWidth - right) }
      }))))
    expect(regions[0]).toHaveLength(3)
    expect(regions[1].map(box => box.width)).toEqual(regions[0].map(box => box.width))
    for (const box of regions.flat()) expect(box.room).toBeGreaterThanOrEqual(6)
  }

  async function open(page) {
    await page.goto(new URL('comparison.html', guide).href)
    await expect(page.locator('#status')).toBeHidden()
    const frames = page.frames().slice(1)
    const width = async () => {
      await page.evaluate(() => new Promise(requestAnimationFrame))
      return frames[0].evaluate(() => innerWidth)
    }
    // Finds a window that makes both frames exactly this wide in Fit.
    async function fit(target) {
      let host = Math.round((2 * target + 10) / 0.94)
      for (let tries = 0; tries < 20; tries++) {
        await page.setViewportSize({ width: host, height: 800 })
        const current = await width()
        if (current === target) return
        host += Math.round((target - current) * 2)
      }
      throw Error('No window gives ' + target + 'px frames')
    }
    return { frames, width, fit }
  }

  test('every text and control in both frames can be reached at narrow and wide widths', async ({ page }) => {
    const { frames, width, fit } = await open(page)
    async function check(scheme) {
      await checkTablePairs(frames)
      for (const state of ['rest', 'hover', 'active']) {
        await page.locator('[data-state="' + state + '"]').click()
        for (const [i, frame] of frames.entries()) {
          const inner = await frame.evaluate(() => innerWidth)
          const where = `${['Bulma', 'Alma'][i]} at ${inner}px, ${scheme}, ${state}`
          expect(await frame.evaluate(unreachable), where).toEqual({ lost: [], idle: [] })
          expect(await frame.evaluate(palette), where).toEqual({
            headings: inner > 356 ? ['Button', 'Background', 'Text', 'Contrast'] : inner > 220 ? ['Button', 'Contrast'] : [],
            buttons: 5,
            metrics: Array(inner > 356 ? 10 : 0).fill(true),
            ratios: Array(5).fill(true),
            scrolls: false,
            crowded: false,
            wrapped: [],
            crowding: [],
            misaligned: [],
            outside: [],
          })
        }
        level(await Promise.all(frames.map(frame => frame.evaluate(ratioTops))), `${scheme}, ${state}`)
      }
    }
    for (const scheme of ['light', 'dark']) {
      await page.locator('[data-theme=' + scheme + ']').click()
      await page.locator('#width').selectOption('0')
      // Frames either side of the readouts' breakpoints and Bulma's 300px minimum, then windows.
      for (const target of [220, 221, 299, 300, 301, 356, 357, 520, 521]) {
        await fit(target)
        await check(scheme)
      }
      for (const host of [320, 480, 540, 541, 860, 861]) {
        await page.setViewportSize({ width: host, height: 800 })
        await width()
        await check(scheme)
      }
      for (const size of ['390', '900']) {
        await page.locator('#width').selectOption(size)
        await check(scheme)
      }
    }
  })

  test('readouts stay apart, level and reachable with enlarged text', async ({ page }) => {
    const { frames, width, fit } = await open(page)
    for (const root of ['125%', '200%']) {
      for (const frame of frames) await frame.evaluate(size => document.documentElement.style.fontSize = size, root)
      await page.evaluate(() => dispatchEvent(new Event('resize')))
      for (const target of [145, 221, 260, 357, 394]) {
        if (target === 145) {
          await page.setViewportSize({ width: 320, height: 800 })
          expect(await width()).toBe(145)
        } else await fit(target)
        await checkTablePairs(frames)
        for (const [i, frame] of frames.entries()) {
          const where = `${['Bulma', 'Alma'][i]} at ${target}px, ${root}`
          expect(await frame.evaluate(unreachable), where).toEqual({ lost: [], idle: [] })
          const { scrolls, crowded, ...rest } = await frame.evaluate(palette)
          expect(rest, where).toEqual({
            headings: target > 356 ? ['Button', 'Background', 'Text', 'Contrast'] : target > 220 ? ['Button', 'Contrast'] : [],
            buttons: 5,
            metrics: Array(target > 356 ? 10 : 0).fill(true),
            ratios: Array(5).fill(true),
            wrapped: [],
            crowding: [],
            misaligned: [],
            outside: [],
          })
          if (target > 220 && target <= 356) expect(scrolls || crowded, where).toBe(false)
          // Only a row whose unwrapped parts cannot fit may scroll the palette.
          if (scrolls) expect(crowded, where).toBe(true)
        }
        level(await Promise.all(frames.map(frame => frame.evaluate(ratioTops))), `at ${target}px, ${root}`)
      }
    }
  })

  test('arrow keys from a link or button scroll a section to its clipped content and back', async ({ page }) => {
    // A 221px frame, as a 480px window gave before the page's width and gap changed.
    await (await open(page)).fit(221)
    const bulma = page.frames()[1]
    const cases = [
      [bulma.locator('a[href="#colours"]'), bulma.locator('p', { hasText: 'Checksum' })],
      [bulma.locator('.sample').nth(2).locator('.button.is-primary'), bulma.locator('.sample').nth(2).locator('.button.is-primary')],
    ]
    for (const [from, target] of cases) {
      await from.focus()
      // Lets native smooth scrolling settle for five frames, then reports where the target ends.
      const reach = () => target.evaluate(async node => {
        const section = node.closest('.sample')
        for (let last, still = 0; still < 5; last = section.scrollLeft) {
          await new Promise(requestAnimationFrame)
          still = section.scrollLeft === last ? still + 1 : 0
        }
        const range = document.createRange()
        range.selectNodeContents(node)
        return { left: section.scrollLeft, revealed: range.getBoundingClientRect().right <= section.getBoundingClientRect().right + 0.5 }
      })
      expect((await reach()).revealed).toBe(false)
      for (let i = 0; i < 40 && !(await reach()).revealed; i++) await page.keyboard.press('ArrowRight', { delay: 40 })
      expect((await reach()).revealed).toBe(true)
      for (let i = 0; i < 40 && (await reach()).left > 0; i++) await page.keyboard.press('ArrowLeft', { delay: 40 })
      expect((await reach()).left).toBe(0)
      await expect(from).toBeFocused()
    }
  })

  // The page around the frames. Reports horizontal page scroll, text or controls out of reach, parts that overlap,
  // a control shown before the one ahead of it in the document, a select narrower than its own options and
  // anything outside the header that belongs to it.
  function surroundings() {
    const shown = node => node.checkVisibility({ opacityProperty: true, visibilityProperty: true })
    const name = node => (node.nodeType === 3 ? node.data : node.localName + ' ' + node.textContent).trim().slice(0, 24)
    const parts = []
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    while (walker.nextNode()) {
      const node = walker.currentNode
      if (!node.data.trim() || node.parentElement.closest('select') || !shown(node.parentElement)) continue
      const range = document.createRange()
      range.selectNodeContents(node)
      for (const rect of range.getClientRects()) if (rect.width) parts.push({ node, rect })
    }
    for (const node of document.querySelectorAll('a, button, select, input, .flower, .diamond, .frame')) {
      if (shown(node) && node.getBoundingClientRect().width) parts.push({ node, rect: node.getBoundingClientRect() })
    }
    const overlaps = []
    for (const [i, a] of parts.entries()) for (const b of parts.slice(i + 1)) {
      if (a.node === b.node || a.node.contains(b.node) || b.node.contains(a.node)) continue
      const x = Math.min(a.rect.right, b.rect.right) - Math.max(a.rect.left, b.rect.left)
      const y = Math.min(a.rect.bottom, b.rect.bottom) - Math.max(a.rect.top, b.rect.top)
      if (x > 0.5 && y > 0.5) overlaps.push(name(a.node) + ' / ' + name(b.node))
    }
    const header = document.querySelector('header').getBoundingClientRect()
    const escaped = parts.filter(({ node, rect }) => document.querySelector('header').contains(node) &&
      (rect.top < header.top - 0.5 || rect.bottom > header.bottom + 0.5)).map(({ node }) => name(node))
    // A later control is shown earlier when it sits on a line above, or on the same line to the left.
    const controls = [...document.querySelectorAll('a[href], button, select, input')].filter(shown)
    const order = controls.slice(1).filter((node, i) => {
      const a = controls[i].getBoundingClientRect()
      const b = node.getBoundingClientRect()
      return b.bottom <= a.top + 0.5 || (b.top < a.bottom && b.bottom > a.top && b.right <= a.left + 0.5)
    }).map(node => name(controls[controls.indexOf(node) - 1]) + ' then ' + name(node))
    const clipped = [...document.querySelectorAll('select')].filter(select => {
      const width = select.getBoundingClientRect().width
      select.style.maxWidth = 'none'
      const natural = select.getBoundingClientRect().width
      select.style.maxWidth = ''
      return natural > width + 0.5
    }).map(name)
    return {
      scroll: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      overlaps: [...new Set(overlaps)], order, clipped, escaped,
    }
  }
  const tidy = { scroll: 0, lost: [], overlaps: [], order: [], clipped: [], escaped: [] }
  async function survey(page) {
    const { lost } = await page.evaluate(unreachable)
    return { lost, ...await page.evaluate(surroundings) }
  }

  // Translated labels, longer than the English ones, with a long word in the title.
  function lengthen() {
    const words = {
      'header a': 'Guia de estilo completo ↗', h1: 'Comparação lado a lado',
      '.intro p': 'O mesmo HTML, composto em Allo Friendly. Procure um contraste de pelo menos 4,5:1 no texto dos botões.',
      '[data-theme=light]': 'Esquema claro', '[data-theme=dark]': 'Esquema escuro',
      '[data-state=rest]': 'Em repouso', '[data-state=hover]': 'Ponteiro por cima', '[data-state=active]': 'Premido',
      '.controls > .tool': 'Estado dos botões', '.tweaks > :nth-child(1)': 'Texto dos botões da Alma',
      '.tweaks > :nth-child(2)': 'Experimentar a cor primária da Bulma', '.tweaks > :nth-child(3)': 'Largura da janela',
      '#text > [value=auto]': 'Escuros tingidos', '#text > [value=plain]': 'Preto ou branco', '#width > [value="0"]': 'Ajustar',
      '#mode': 'Código-fonte original',
      footer: 'As pré-visualizações de cor afetam apenas as variantes de botão mostradas acima. Escolha 900 px para ver colunas.',
    }
    for (const [selector, text] of Object.entries(words)) {
      const node = [...document.querySelector(selector).childNodes].find(node => node.nodeType === 3 && node.data.trim())
      node.data = text
    }
  }

  test('Fit only widens the two equal frames as the window grows, up to the page’s limit', async ({ page }) => {
    const { frames, width } = await open(page)
    const hosts = [539, 540, 541, 542, 859, 860, 861, 862, 1399, 1400, 1401, 1488, 1489, 1490, 1491]
    for (let host = 320; host <= 1920; host += 40) hosts.push(host)
    hosts.sort((a, b) => a - b)
    async function sizes(host) {
      await page.setViewportSize({ width: host, height: 800 })
      await width()
      const inner = await Promise.all(frames.map(frame => frame.evaluate(() => innerWidth)))
      const outer = await page.evaluate(() => [...document.querySelectorAll('.frame')].map(frame => frame.getBoundingClientRect().width))
      return { host, inner, outer }
    }
    // Windows where the next one is narrower, by the frame's box or by the inner width the examples get.
    const shrinks = all => all.slice(1).filter((now, i) => now.outer[0] < all[i].outer[0] - 0.02 || now.inner[0] < all[i].inner[0])
      .map(({ host }) => host)
    const all = []
    for (const host of hosts) {
      const now = await sizes(host)
      expect(now.inner[1], `${host}px`).toBe(now.inner[0])
      expect(Math.abs(now.outer[1] - now.outer[0]), `${host}px`).toBeLessThan(0.02)
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${host}px`).toBe(0)
      all.push(now)
    }
    expect(shrinks(all)).toEqual([])
    expect(all[0]).toMatchObject({ host: 320, inner: [145, 145] })
    // From 1490px the page stops at 1400px with a 28px gap.
    const capped = all.filter(({ host }) => host >= 1490)
    expect(capped.length).toBeGreaterThan(4)
    for (const { host, inner, outer } of capped) expect({ host, inner, outer }).toEqual({ host, inner: [684, 684], outer: [686, 686] })
    expect(all.find(({ host }) => host === 1489).inner).toEqual([684, 684])

    // The former widths and gaps narrowed the frames at 541 and 861px. The same measurement finds that.
    await page.addStyleTag({ content: `.wrap { width: min(92%, 1400px) } .pair { gap: 0 clamp(12px, 2vw, 28px) }
      @media (max-width: 860px) { .wrap { width: 94% } } @media (max-width: 540px) { .pair { gap: 0 6px } }` })
    const before = []
    for (const host of [540, 541, 860, 861]) before.push(await sizes(host))
    expect(shrinks(before)).toEqual([541, 861])
  })

  test('the page around the frames fits without overlap and reads in document order, from 320 to 1920px', async ({ page }) => {
    test.setTimeout(180_000)
    const { width } = await open(page)
    const hosts = [320, 375, 540, 541, 700, 860, 861, 1024, 1280, 1490, 1920]
    for (const long of [false, true]) {
      if (long) await page.evaluate(lengthen)
      for (const root of ['', '125%', '200%']) {
        await page.evaluate(size => document.documentElement.style.fontSize = size, root)
        for (const host of hosts) {
          await page.setViewportSize({ width: host, height: 800 })
          await width()
          expect(await survey(page), `${host}px, root ${root || '100%'}${long ? ', translated' : ''}`).toEqual(tidy)
        }
      }
    }
    // The checks find each earlier problem: Width shown before the checkbox, a header of fixed height
    // under enlarged text, and a long word that cannot break.
    for (const [css, size, found] of [
      ['.tweaks label:nth-child(2) { order: 1 }', '', ['order']],
      ['header .wrap { height: 72px; flex-wrap: nowrap }', '200%', ['escaped', 'overlaps']],
      ['body { overflow-wrap: normal }', '200%', ['scroll', 'lost']],
    ]) {
      await page.evaluate(size => document.documentElement.style.fontSize = size, size)
      const style = await page.addStyleTag({ content: css })
      await page.setViewportSize({ width: 375, height: 800 })
      await width()
      const result = await survey(page)
      for (const key of found) expect(result[key], css).not.toEqual(tidy[key])
      await style.evaluate(node => node.remove())
    }
  })

  test('tabbing follows the document through the controls with a visible ring, in forced colours too', async ({ page, browserName }) => {
    const next = browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab'
    const { width } = await open(page)
    const key = () => page.evaluate(async () => {
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      const node = document.activeElement
      const style = getComputedStyle(node)
      const box = node.getBoundingClientRect()
      const room = Math.min(box.top, innerHeight - box.bottom, box.left, innerWidth - box.right)
      const reach = parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset)
      return { name: node.id || node.dataset.theme || node.dataset.state || node.localName,
        ring: style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) >= 2 && room >= reach - 0.5 }
    })
    for (const forced of ['none', 'active']) {
      await page.emulateMedia({ forcedColors: forced })
      for (const host of [320, 375, 541, 1280]) {
        await page.setViewportSize({ width: host, height: 800 })
        await width()
        await page.locator('header a').focus()
        const seen = []
        for (let i = 0; i < 8; i++) {
          await page.keyboard.press(next)
          seen.push(await key())
        }
        expect(seen, `${host}px, forced colours ${forced}`).toEqual(['light', 'dark', 'rest', 'hover', 'active', 'text', 'match', 'width']
          .map(name => ({ name, ring: true })))
        expect((await survey(page)).order, `${host}px`).toEqual([])
      }
    }
    // At double size the button group and select can fall right across the window edge.
    await page.evaluate(() => document.documentElement.style.fontSize = '200%')
    for (const [width, height, forcedColors] of [[540, 420, 'active'], [540, 430, 'active'], [320, 520, 'none']]) {
      await page.emulateMedia({ forcedColors })
      await page.setViewportSize({ width, height })
      await page.evaluate(() => scrollTo(0, 0))
      await page.locator('header a').focus()
      for (const direction of ['', 'Shift+']) for (let i = 0; i < 8; i++) {
        await page.keyboard.press(direction + next)
        const { name, ring } = await key()
        expect(ring, `${width}×${height} ${direction}${next} to ${name}`).toBe(true)
      }
    }
  })

  // Where the stop with keyboard focus inside a frame sits once scrolling settles: how much of it and its outline
  // the frame's sticky name or the bottom of the window hide. A stop too tall for that room only needs its start.
  function framedStop() {
    return new Promise(resolve => {
      let last, still = 0
      const settle = () => {
        if (scrollY === last && ++still >= 4) return resolve(measure())
        if (scrollY !== last) still = 0
        last = scrollY
        requestAnimationFrame(settle)
      }
      requestAnimationFrame(settle)
    })
    function measure() {
      const view = document.activeElement
      // Past the last stop Firefox leaves the frame's body active while the window itself has lost focus.
      const node = view?.localName === 'iframe' && document.hasFocus() && view.contentDocument.activeElement
      if (!node || node === view.contentDocument.body) return { outside: true }
      const index = [...document.querySelectorAll('iframe')].indexOf(view)
      const style = view.contentWindow.getComputedStyle(node)
      const reach = style.outlineStyle === 'none' ? 0 : parseFloat(style.outlineWidth) + Math.max(0, parseFloat(style.outlineOffset))
      // Outer shadows from the computed value, each a colour then x, y, blur and spread, such as Bulma's focus ring.
      const shadows = style.boxShadow === 'none' ? [] : style.boxShadow.split(/,(?![^(]*\))/).filter(shadow => !/inset/.test(shadow))
        .map(shadow => shadow.replace(/[a-z]+\([^)]*\)/, '').trim().split(/\s+/).map(parseFloat))
      const above = Math.max(reach, ...shadows.map(([, y, blur = 0, spread = 0]) => blur + spread - y))
      const below = Math.max(reach, ...shadows.map(([, y, blur = 0, spread = 0]) => blur + spread + y))
      const frame = view.getBoundingClientRect()
      const scale = frame.width / view.offsetWidth
      const box = node.getBoundingClientRect()
      const top = Math.max(frame.top, frame.top + (box.top - above) * scale)
      const bottom = Math.min(frame.bottom, frame.top + (box.bottom + below) * scale)
      const label = document.querySelectorAll('.label')[index].getBoundingClientRect()
      const room = document.documentElement.clientHeight
      // Only a stop taller than the room below a stuck name may show just its start.
      const hidden = bottom - top > room - label.height ? Math.max(0, label.bottom - top, top - room + 1)
        : Math.max(0, label.bottom - top) + Math.max(0, bottom - room)
      const holder = view.parentElement, inner = view.contentWindow
      return { frame: index, name: node.id || node.textContent.trim().slice(0, 16) || node.localName,
        kind: node.localName, hidden: Math.round(hidden * 100) / 100,
        shifted: holder.scrollTop || holder.scrollLeft || inner.scrollX || inner.scrollY }
    }
  }

  test('keyboard focus in either frame clears the sticky names and the window’s bottom, in both directions', async ({ page, browserName }) => {
    test.setTimeout(240_000)
    const next = browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab'
    const { frames, width } = await open(page)
    // Wide Fit, narrow Fit, both fixed widths scaled down, and doubled text in a short window.
    const cases = [[1280, 720, '', '0'], [375, 720, '', '0'], [1280, 720, '', '900'], [375, 720, '', '390'], [320, 520, '200%', '0']]
    for (const [host, height, root, mode] of cases) {
      await page.setViewportSize({ width: host, height })
      await page.evaluate(size => document.documentElement.style.fontSize = size, root)
      for (const frame of frames) await frame.evaluate(size => document.documentElement.style.fontSize = size, root)
      await page.locator('#width').selectOption(mode)
      await page.evaluate(() => dispatchEvent(new Event('resize')))
      await width()
      for (const direction of ['', 'Shift+']) {
        // Enter from the Width control, or leave from the last stop in Alma with the page at its end.
        if (direction) {
          await frames[1].locator('[tabindex="0"]').last().focus()
          await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight))
        } else {
          await page.evaluate(() => scrollTo(0, 0))
          await page.locator('#width').focus()
        }
        const where = `${host}×${height}, root ${root || '100%'}, width ${mode}, ${direction}${next}`
        const stops = []
        for (let i = 0; i < 200; i++) {
          await page.keyboard.press(direction + next)
          const stop = await page.evaluate(framedStop)
          if (!('frame' in stop)) break
          stops.push(stop)
        }
        // The walk visits real controls in both frames, including the email field and the textarea.
        for (const frame of [0, 1]) for (const kind of ['input', 'textarea', 'button', 'a']) {
          expect(stops.some(stop => stop.frame === frame && stop.kind === kind), `${where} reaches ${kind} in frame ${frame}`).toBe(true)
        }
        expect(stops.filter(stop => stop.name === 'email').length, where).toBe(2)
        expect.soft(stops.filter(stop => stop.shifted).length, `${where} shifts a frame's examples`).toBe(0)
        expect.soft(stops.filter(stop => !Number.isFinite(stop.hidden) || stop.hidden > 0.5).map(({ frame, name, hidden }) => `${['Bulma', 'Alma'][frame]} ${name} ${hidden}`), where).toEqual([])
      }
    }
  })

  test('a jump to the colours right after the keyboard reaches its link still lands at the frames', async ({ page }) => {
    const { frames, width } = await open(page)
    await page.setViewportSize({ width: 375, height: 720 })
    await width()
    const panes = () => page.evaluate(async () => {
      for (let i = 0; i < 6; i++) await new Promise(requestAnimationFrame)
      return Math.round(document.querySelector('#panes').getBoundingClientRect().top)
    })
    for (const frame of frames) for (const how of ['Enter', 'click', 'newer focus']) {
      // Keyboard modality first, as after tabbing, then focus and follow the link at once.
      await page.evaluate(() => scrollTo(0, 0))
      await page.locator('#width').focus()
      await page.keyboard.press('Escape')
      await page.evaluate(async () => { for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame) })
      const link = frame.locator('a[href="#colours"]')
      if (how === 'Enter') {
        await link.focus()
        await page.keyboard.press('Enter')
      } else await link.evaluate((node, newer) => {
        node.focus()
        node.click()
        if (newer) parent.document.querySelector('header a').focus()
      }, how === 'newer focus')
      const where = `${how} in ${frames.indexOf(frame) ? 'Alma' : 'Bulma'}`
      // Focus moved on after the jump stays in view.
      const top = await panes()
      if (how === 'newer focus') expect.soft(await page.evaluate(() => scrollY), where).toBe(0)
      else expect.soft(Math.abs(top), where).toBeLessThanOrEqual(1)
    }
  })

  test('a pointer that focuses a field partly under a name leaves the page where it is', async ({ page }) => {
    const { frames, width } = await open(page)
    await page.setViewportSize({ width: 1280, height: 720 })
    await width()
    // Scroll until the name covers the top half of Bulma's email field, then click its lower part.
    const { x, y } = await page.evaluate(() => {
      const view = document.querySelector('iframe')
      const frame = view.getBoundingClientRect()
      const scale = frame.width / view.offsetWidth
      const box = view.contentDocument.querySelector('#email').getBoundingClientRect()
      const name = document.querySelector('.label').getBoundingClientRect().height
      scrollTo(0, Math.round(scrollY + frame.top + (box.top + box.height / 2) * scale - name))
      return { x: frame.left + (box.left + 20) * scale, y: name + box.height * scale / 4 }
    })
    const before = await page.evaluate(() => scrollY)
    await page.mouse.click(x, y)
    await expect(frames[0].locator('#email')).toBeFocused()
    expect(await page.evaluate(async () => {
      for (let i = 0; i < 6; i++) await new Promise(requestAnimationFrame)
      return scrollY
    })).toBe(before)
  })

  test('each pressed button stays distinct in forced colours without moving its neighbours', async ({ page }) => {
    await open(page)
    await page.setViewportSize({ width: 375, height: 800 })
    // Each button's place in its row, inside any border forced colours add.
    const boxes = () => page.locator('[aria-pressed]').evaluateAll(nodes => nodes.map(node => {
      const { left, top, width, height } = node.getBoundingClientRect()
      const border = parseFloat(getComputedStyle(node).borderTopWidth)
      return [left + border, top + border, width - 2 * border, height - 2 * border].map(value => Math.round(value * 100) / 100)
    }))
    const border = locator => locator.evaluate(node => [getComputedStyle(node).borderTopStyle, parseFloat(getComputedStyle(node).borderTopWidth)])
    await page.locator('[data-theme=light]').click()
    const plain = await boxes()
    await page.emulateMedia({ forcedColors: 'active' })
    expect(await boxes()).toEqual(plain)
    for (const [pressed, other] of [['[data-theme=light]', '[data-theme=dark]'], ['[data-state=rest]', '[data-state=hover]']]) {
      expect(await border(page.locator(pressed))).toEqual(['solid', 2])
      expect((await border(page.locator(other)))[1]).toBe(0)
    }
    await page.locator('[data-state=active]').click()
    expect(await border(page.locator('[data-state=active]'))).toEqual(['solid', 2])
    expect((await border(page.locator('[data-state=rest]')))[1]).toBe(0)
    expect(await boxes()).toEqual(plain)

    const painted = await page.evaluate(() => getComputedStyle(document.querySelector('[aria-pressed=true]')).boxShadow === 'none')
    test.skip(!painted, 'This engine does not paint forced colours under emulation')
    // Photograph Rest pressed and released, with the pointer and the keyboard elsewhere.
    const rest = page.locator('[data-state=rest]')
    const picture = async state => {
      await page.locator('[data-state=' + state + ']').click()
      await page.mouse.move(0, 0)
      await page.evaluate(() => document.activeElement.blur())
      return (await rest.screenshot()).toString('base64')
    }
    expect(await picture('rest')).not.toBe(await picture('hover'))
    // Without the border the two states look the same where the fill takes the group's colour, as in Chromium.
    // Firefox paints the pressed fill in ButtonFace, a faint grey on Canvas.
    await page.addStyleTag({ content: 'button[aria-pressed=true] { border: 0 !important; margin: 0 !important }' })
    await page.locator('[data-state=rest]').click()
    const filled = await rest.evaluate(node => {
      const fill = colour => getComputedStyle(colour).backgroundColor.replace(/rgba?\(([^,]+,[^,]+,[^,)]+).*/, '$1')
      return fill(node) !== fill(node.parentElement)
    })
    if (filled) expect(await picture('rest')).not.toBe(await picture('hover'))
    else expect(await picture('rest')).toBe(await picture('hover'))
  })

  test('a jump to the colours brings both names and the top of both frames into view', async ({ page }) => {
    test.setTimeout(180_000)
    const { width } = await open(page)
    const jump = async from => {
      await page.evaluate(() => scrollTo(0, 0))
      await page.frames()[from].locator('a[href="#colours"]').evaluate(link => link.click())
      return page.evaluate(async () => {
        for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame)
        const names = [...document.querySelectorAll('.label')].map(node => node.getBoundingClientRect())
        const frames = [...document.querySelectorAll('.frame')].map(node => node.getBoundingClientRect())
        return { names: names.map(box => Math.abs(box.top) <= 0.5), hidden: frames.map((box, i) => Math.round((names[i].bottom - box.top) * 100) / 100) }
      })
    }
    const settled = { names: [true, true], hidden: [0, 0] }
    for (const long of [false, true]) {
      if (long) await page.evaluate(lengthen)
      for (const root of ['', '200%']) {
        await page.evaluate(size => document.documentElement.style.fontSize = size, root)
        for (const host of [320, 375, 390, 860, 1280]) {
          await page.setViewportSize({ width: host, height: 720 })
          for (const mode of ['0', '900', '390']) {
            await page.locator('#width').selectOption(mode)
            await width()
            for (const from of [1, 2]) {
              const where = `${host}px, root ${root || '100%'}, width ${mode}, from ${['', 'Bulma', 'Alma'][from]}${long ? ', translated' : ''}`
              const found = await jump(from)
              expect(found.names, where).toEqual(settled.names)
              found.hidden.forEach(hidden => expect(Math.abs(hidden), where).toBeLessThanOrEqual(0.5))
            }
          }
        }
      }
    }
    // Names in a sticky row of their own, above a fixed allowance, hid the frames once they wrapped.
    await page.locator('#width').selectOption('0')
    await page.setViewportSize({ width: 320, height: 720 })
    await page.evaluate(() => {
      const row = document.createElement('div')
      row.className = 'pair'
      row.style.cssText = 'position: sticky; top: 0; z-index: 1'
      row.append(...document.querySelectorAll('#panes > .label'))
      document.querySelector('#panes').before(row)
      document.querySelector('#panes').style.scrollMarginTop = '70px'
    })
    await width()
    expect(Math.max(...(await jump(1)).hidden)).toBeGreaterThan(10)
  })

  test('the page around the frames follows a reader’s default font size', async ({ browserName }) => {
    test.skip(browserName === 'webkit', 'Playwright’s WebKit has no default font size setting to drive')
    test.setTimeout(180_000)
    for (const size of [20, 32]) await withFontPreference(browserName, size, async browser => {
      const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
      const { frames, width } = await open(page)
      for (const long of [false, true]) {
        if (long) await page.evaluate(lengthen)
        for (const host of [320, 540, 860, 1075, 1076, 1280, 1920]) {
          await page.setViewportSize({ width: host, height: 800 })
          await width()
          const where = `${size}px default, ${host}px${long ? ', translated' : ''}`
          const text = await page.evaluate(() => ['html', 'button', 'h1'].map(selector => parseFloat(getComputedStyle(document.querySelector(selector)).fontSize)))
          expect(text[0], where).toBe(size)
          // The compact controls start at 53.75em, which moves with the default.
          expect(text[1], where).toBeCloseTo(size * (host > 53.75 * size ? 0.875 : 0.8125), 1)
          expect(text[2], where).toBeGreaterThanOrEqual(2.25 * size - 0.01)
          expect(await survey(page), where).toEqual(tidy)
          if (host === 320) for (const frame of frames) expect(await frame.evaluate(() => innerWidth), where).toBe(145)
        }
      }
    })
  })
}
