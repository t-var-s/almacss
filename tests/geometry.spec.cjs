const { test, expect, guide } = require('./fixture.cjs')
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
    await open(page)
    await page.setViewportSize({ width: 480, height: 800 })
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
}
