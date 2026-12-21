// Observations for discussion. Do not freeze any of these dimensions as assertions.
const { test } = require('../../tests/fixture.cjs')
const { pathToFileURL } = require('node:url')
const { existsSync, readFileSync } = require('node:fs')
const { join } = require('node:path')

test('measure the width studies', async ({ page, browserName }) => {
  const local = file => pathToFileURL(join(__dirname, file)).href
  await page.setViewportSize({ width: 1920, height: 900 })
  await page.goto(local('widths.html'))
  await page.evaluate(() => document.fonts.ready)
  const data = await page.evaluate(() => {
    const el = selector => document.querySelector(selector)
    const w = selector => width(el(selector))
    const defaults = Object.fromEntries(new FormData(tools))
    function set(options) {
      for (const [key, value] of Object.entries({ ...defaults, width: 1440, ...options })) {
        tools.elements.namedItem(key).value = value
      }
      render()
    }
    function lines() {
      const text = el('p[lang]:not([hidden])').firstChild
      const range = document.createRange()
      const rows = new Map()
      for (let i = 0; i < text.length; i++) {
        range.setStart(text, i)
        range.setEnd(text, i + 1)
        const y = Math.round(range.getBoundingClientRect().top)
        rows.set(y, (rows.get(y) || '') + text.data[i])
      }
      return [...rows.values()].map(row => row.trim().length).slice(0, -1)
    }
    const result = { allo: [...document.fonts].some(f => f.family === 'Allo' && f.status === 'loaded'),
      page: [], reading: [], form: [], edges: [], cards: [] }
    for (const cap of ['60rem', '72rem', '84rem', 'none', 'local']) {
      for (const width of [1440, 1920]) {
        set({ cap, width, count: 7 })
        result.page.push([cap, report.value, w('.panorama')])
      }
      for (const action of ['original', 'wrap']) {
        set({ cap, items: 'cards', action })
        result.cards.push([cap, action, report.value, w('.prints button'), rect(el('.prints button')).height])
      }
    }
    for (const font of [defaults.font, 'system-ui', 'Georgia']) {
      for (const reading of ['none', '32em', '52ch']) {
        for (const language of ['en', 'pt', 'ja']) {
          set({ reading, language, font })
          result.reading.push([font.split(',')[0], reading, language, w('.copy'), lines()])
        }
      }
    }
    for (const reading of ['32em', 'global']) {
      set({ reading, cap: '72rem' })
      result.form.push([reading, w('.field p'), w('#reader'), w('#delivery')])
    }
    for (const side of ['columns', 'flex', 'reserve']) {
      for (const width of [816, 817, 823, 824, 880, 887, 888]) {
        set({ width, side, label: 'Guardar alterações e continuar' })
        result.form.push([side, width, w('.fields'), sameLine(el('#mail'), el('.cluster button'))])
      }
    }
    for (const fields of ['together', 'wrap', 'stack']) {
      for (const local of ['1em', '1.25em']) {
        set({ fields, local, width: 824 })
        result.form.push([fields, local, ...['#reader', '#delivery'].map(w)])
      }
    }
    for (const edge of ['once', 'fixed', 'inside', 'double', 'none']) {
      for (const [width, root] of [[320, '200%'], [520, '100%'], [1016, '100%'], [1440, '100%']]) {
        set({ width, root, edge, cap: '72rem' })
        result.edges.push([edge, report.value])
      }
    }
    for (const grid of ['fit', 'fill', 'pairs', 'tight']) {
      for (const count of [2, 4, 6]) {
        set({ grid, count })
        result.page.push([grid, count, report.value])
      }
    }
    return result
  })
  // Real viewports, including controls. Zoom and assistive technology need separate review.
  data.overflow = []
  for (const width of [320, 390, 824, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    data.overflow.push(...await page.evaluate(() => {
      const rows = []
      tools.reset()
      tools.querySelector('details').open = true
      for (const root of ['100%', '125%', '200%']) {
        for (const action of ['original', 'wrap']) {
          tools.elements.root.value = root
          tools.elements.action.value = action
          tools.elements.label.selectedIndex = 2
          tools.elements.items.value = 'cards'
          render()
          rows.push([innerWidth, root, action, document.documentElement.scrollWidth - innerWidth,
            ...['.prints figcaption', '.cluster'].map(selector => {
              const box = document.querySelector(selector)
              return box.scrollWidth - box.clientWidth
            })])
        }
      }
      return rows
    }))
  }
  // Substitute only the outer section and container with Bulma 1.0.4. Keep identical grid children.
  if (existsSync(join(__dirname, '../../dist/bulma.css'))) {
    await page.goto('about:blank')
    const css = readFileSync(join(__dirname, '../../dist/bulma.css'), 'utf8')
    const plain = `
      * { box-sizing: border-box }
      body { margin: 0 }
      .section { padding-inline: min(4%, 1.5rem) }
      .container { max-inline-size: 72rem; margin-inline: auto }
    `
    data.shells = {}
    for (const [name, style] of Object.entries({ bulma: css, continuous: plain })) {
      await page.setContent(`<!doctype html><style>${style}</style>
        <section class="section"><div class="container" style="display:grid;gap:1.5rem;grid-template-columns:repeat(auto-fit,minmax(min(100%,14rem),1fr))">
        ${'<div>Print</div>'.repeat(6)}</div></section>`)
      data.shells[name] = []
      for (const width of [1015, 1016, 1023, 1024, 1215, 1216, 1407, 1408]) {
        await page.setViewportSize({ width, height: 900 })
        data.shells[name].push(await page.locator('.container').evaluate(box =>
          [innerWidth, box.clientWidth, [...box.children].filter(item => item.offsetTop === box.firstElementChild.offsetTop).length]))
      }
    }
  }
  // Compare before attaching the optional font and after the same sample has loaded.
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto(local('widths.html'))
  data.swap = await page.evaluate(async () => {
    const face = [...document.fonts].find(f => f.family === 'Allo')
    if (!face || face.status === 'error') return 'Allo unavailable'
    const trial = new FontFace('Trial', 'url(../../dist/Allo.woff2)', { weight: '100 900' })
    await trial.load()
    host.style.fontFamily = 'Trial, system-ui, sans-serif'
    const sample = () => {
      const p = document.querySelector('p[lang=en]')
      return [width(p), rect(p).height, width(document.querySelector('.panorama'))]
    }
    return ['32em', '52ch'].map(measure => {
      document.querySelector('#host').style.setProperty('--measure', measure)
      document.fonts.delete(trial)
      const before = sample()
      document.fonts.add(trial)
      return [measure, before, sample()]
    })
  })
  console.log(JSON.stringify({ browserName, ...data }))
})

test('compare full, filtered and single-result pages at desktop and ultrawide sizes', async ({ page, browserName }) => {
  const study = pathToFileURL(join(__dirname, 'ultrawide.html')).href
  await page.goto(study)
  await page.waitForFunction(() => [...document.querySelectorAll('output')].every(el => el.value.includes('3440px')))
  await page.selectOption('[name=screen]', '2560 × 1080')
  await page.waitForFunction(() => [...document.querySelectorAll('output')].every(el => el.value.includes('2560px')))
  for (const wide of ['fluid', 'shared', 'local', 'group', 'bounded']) {
    await page.goto(new URL('widths.html?wide=' + wide + '&count=24', study).href)
    await page.evaluate(() => document.fonts.ready)
    for (const [width, height] of [[1440, 900], [2560, 1080], [3440, 1440], [5120, 1440]]) {
      await page.setViewportSize({ width, height })
      const rows = await page.evaluate(() => {
        const get = selector => document.querySelector(selector).getBoundingClientRect()
        const observations = []
        for (const root of ['100%', '125%', '200%']) {
          tools.elements.root.value = root
          for (const count of [24, 6, 2, 1]) {
            tools.elements.count.value = count
            render()
            const visible = [...prints.querySelectorAll('figure:not([hidden])')].map(rect)
            const first = visible[0]
            const button = get('.cluster button')
            const email = get('#mail')
            observations.push({
              wide, viewport: innerWidth, height: innerHeight, root, count,
              columns: visible.filter(box => box.top === first.top).length,
              complete: visible.filter(box => box.bottom <= innerHeight).length,
              firstX: Math.round(first.left), tile: Math.round(first.width), imageHeight: Math.round(get('.prints svg').height),
              firstBottom: Math.round(first.bottom), lastBottom: Math.round(visible.at(-1).bottom),
              filterGap: Math.round(get('.collection-title button').left - get('.collection-title h2').right),
              titleX: Math.round(get('.collection-title h2').left),
              copyX: Math.round(get('.copy').left), copy: Math.round(get('.copy').width),
              panorama: Math.round(get('.panorama svg').height),
              settingsX: Math.round(get('#form h2').left), email: Math.round(email.width),
              saveFromEmailStart: Math.round(button.left - email.left),
              overflow: document.documentElement.scrollWidth - innerWidth,
            })
          }
        }
        return observations
      })
      for (const row of rows) console.log(JSON.stringify({ browserName, ...row }))
    }
  }
})

test('observe the same print card in three placements', async ({ page, browserName }) => {
  await page.setViewportSize({ width: 3440, height: 1440 })
  await page.goto(pathToFileURL(join(__dirname, 'card.html')).href)
  await page.evaluate(() => document.fonts.ready)
  const rows = await page.evaluate(() => {
    const defaults = Object.fromEntries(new FormData(tools))
    function sample(options) {
      for (const [key, value] of Object.entries({ ...defaults, ...options })) {
        tools.elements.namedItem(key).value = value
      }
      show()
      const box = el => el.getBoundingClientRect()
      const [art, copy] = card.children
      const actions = copy.querySelector('.buttons')
      const save = actions.firstElementChild
      return [options, tools.querySelector('output').value, Math.round(box(card).height),
        Math.round(box(save).width - box(actions).width), Math.round(box(save).height),
        Math.round(box(copy).left - box(art).left)]
    }
    const rows = [
      sample({ place: 'split' }), sample({ place: 'grid', size: 1224 }),
      sample({ place: 'grid', size: 1224, minimum: 'reset' }),
      sample({ limit: '' }), sample({}),
    ]
    for (const [root, boundary] of [['100%', 520], ['125%', 650], ['200%', 1040]]) {
      for (const size of [240, 320, boundary - 1, boundary, 720]) {
        rows.push(sample({ root, size }))
        for (const buttons of ['base', 'wrap']) {
          rows.push(sample({ root, size, action: 'Adicionar à minha coleção', buttons }))
        }
      }
    }
    // A constrained host cannot gain height when Details opens.
    slot.style.blockSize = '240px'
    const details = card.querySelector('[aria-expanded]')
    rows.push(sample({ size: 600 }))
    details.click()
    rows.push(sample({ size: 600 }))
    details.click()
    slot.style.removeProperty('block-size')
    // Remove only the container maximum to distinguish centring from filling a block.
    card.style.maxInlineSize = 'none'
    rows.push(sample({}), sample({ limit: '' }))
    return rows
  })
  console.log(JSON.stringify({ browserName, cardRows: rows }))
})
