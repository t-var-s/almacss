const { readFileSync } = require('node:fs')
const css = readFileSync(require.resolve('../alma.css'), 'utf8')
const { test, expect, guide } = require('./fixture.cjs')

const roles = ['', 'is-primary', 'is-info', 'is-success', 'is-warning', 'is-danger']
const group = page => page.locator('#tags .example').first().locator('.tags')
const narrow = page => page.locator('#tags .example').nth(1).locator('.tags')
const standalone = page => page.locator('#tags .example').nth(1).locator('p .tag')

// Each word of a tag's label: the gap after it on the same line, and whether the word was split across lines.
const words = tag => tag.evaluate(el => {
  const found = []
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    for (const match of node.data.matchAll(/\S+/g)) {
      const range = document.createRange()
      range.setStart(node, match.index)
      range.setEnd(node, match.index + match[0].length)
      const rects = [...range.getClientRects()].filter(r => r.width)
      found.push({ word: match[0], left: Math.min(...rects.map(r => r.left)), right: Math.max(...rects.map(r => r.right)),
        top: Math.round(rects[0].top), split: new Set(rects.map(r => Math.round(r.top))).size > 1 })
    }
  }
  const em = parseFloat(getComputedStyle(el).fontSize)
  return found.map((word, i) => ({ ...word, gap: found[i + 1] && found[i + 1].top === word.top ? (found[i + 1].left - word.right) / em : null }))
})

// Where a tag sits, where each line of its label was painted and how it is drawn.
const read = tag => tag.evaluate(el => {
  const box = el.getBoundingClientRect()
  const range = document.createRange()
  range.selectNodeContents(el)
  const lines = [...range.getClientRects()].filter(r => r.width)
  const text = range.getBoundingClientRect()
  const parent = el.parentElement.getBoundingClientRect()
  const style = getComputedStyle(el)
  return {
    width: box.width, height: box.height, left: box.left, right: box.right, top: box.top, bottom: box.bottom,
    lines: new Set(lines.map(r => Math.round(r.top))).size,
    outside: lines.filter(r => r.left < box.left - 0.5 || r.right > box.right + 0.5 || r.top < box.top - 0.5 || r.bottom > box.bottom + 0.5).length,
    pastParent: Math.max(0, box.right - parent.right, parent.left - box.left),
    start: text.left - box.left, end: box.right - text.right,
    fontSize: style.fontSize, fontWeight: style.fontWeight, radius: style.borderTopLeftRadius, shadow: style.boxShadow,
    cursor: style.cursor, borderWidth: style.borderTopWidth, borderStyle: style.borderTopStyle, background: style.backgroundColor,
    margin: style.margin, tabIndex: el.tabIndex,
  }
})

// Horizontal space between each tag and the next on the same line, and the lines the group uses.
const spacing = tags => tags.evaluate(el => {
  const boxes = [...el.children].map(child => child.getBoundingClientRect())
  const gaps = []
  const rows = []
  boxes.forEach((box, i) => {
    if (!rows.some(top => Math.abs(top - box.top) < 1)) rows.push(box.top)
    const next = boxes[i + 1]
    if (next && Math.abs(next.top - box.top) < 1) gaps.push(Math.abs(next.left - box.right) < Math.abs(box.left - next.right) ? next.left - box.right : box.left - next.right)
  })
  const vertical = []
  for (let i = 1; i < rows.length; i++) {
    const above = boxes.filter(b => Math.abs(b.top - rows[i - 1]) < 1)
    const below = boxes.filter(b => Math.abs(b.top - rows[i]) < 1)
    vertical.push(Math.min(...below.map(b => b.top)) - Math.max(...above.map(b => b.bottom)))
  }
  return { gaps, vertical, rows: rows.length, overflow: el.scrollWidth - el.clientWidth }
})

test('a tag is a 24px label in 12px text with Bulma’s proportions, and doubles with the root', async ({ page }) => {
  const tags = group(page).locator('.tag')
  await expect(tags).toHaveCount(7)
  for (const [root, scale] of [['', 1], ['200%', 2]]) {
    await page.evaluate(size => document.documentElement.style.fontSize = size, root)
    for (const tag of await tags.all()) {
      const found = await read(tag)
      const label = root + ' ' + await tag.textContent()
      expect(found.fontSize, label).toBe(12 * scale + 'px')
      expect(found.height, label).toBeCloseTo(24 * scale, 1)
      expect(found.lines, label).toBe(1)
      // 0.75em from each side to the text, the border included.
      expect(found.start, label).toBeCloseTo(9 * scale, 0)
      expect(found.end, label).toBeCloseTo(9 * scale, 0)
      expect(found.radius, label).toBe(6 * scale + 'px')
    }
  }
})

test('a tag reads as a label on the page and not as a button', async ({ page }) => {
  const button = await read(page.locator('#buttons .button').first())
  for (const scheme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme: scheme })
    const found = await read(group(page).locator('.tag').first())
    // Check the owner's neutral mix on the actual example background, including the default dark surface.
    const expected = await group(page).evaluate(el => {
      const probe = document.createElement('span')
      probe.style.backgroundColor = 'color-mix(in oklab, var(--alma-surface) 90%, var(--alma-text))'
      el.append(probe)
      const colour = getComputedStyle(probe).backgroundColor
      probe.remove()
      return colour
    })
    expect(found.background, scheme).toBe(expected)
    const fills = await page.evaluate(({ tag }) => {
      const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
      const luminance = css => {
        ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = css; ctx.fillRect(0, 0, 1, 1)
        const [r, g, b] = [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3).map(v => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4 })
        return 0.2126*r + 0.7152*g + 0.0722*b
      }
      const page = luminance(getComputedStyle(document.querySelector('#tags .example')).backgroundColor)
      const fill = luminance(tag)
      return (Math.max(page, fill) + 0.05) / (Math.min(page, fill) + 0.05)
    }, { tag: found.background })
    expect(fills, scheme).toBeGreaterThanOrEqual(1.15)
    expect(found.shadow, scheme).toBe('none')
    expect(found.cursor, scheme).not.toBe('pointer')
    expect(found.fontWeight, scheme).toBe('400')
    expect(found.tabIndex, scheme).toBe(-1)
    expect(found.height, scheme).toBeLessThan(button.height)
    // A transparent border keeps the shape for forced colours without drawing an edge here.
    expect(found.borderWidth, scheme).toBe('1px')
    await expect(group(page).locator('.tag').first(), scheme).toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)')
  }
  // Pointer and keyboard leave a static tag as it was.
  const tag = group(page).locator('.tag.is-primary')
  const rest = await read(tag)
  await tag.hover()
  expect((await read(tag)).background).toBe(rest.background)
  await page.mouse.down()
  expect((await read(tag)).background).toBe(rest.background)
  await page.mouse.up()
})

test('a tag group wraps its tags 0.5rem apart, and a long label wraps inside its tag', async ({ page }) => {
  for (const [root, scale] of [['', 1], ['200%', 2]]) {
    await page.evaluate(size => document.documentElement.style.fontSize = size, root)
    for (const width of [1280, 390, 320]) {
      await page.setViewportSize({ width, height: 800 })
      const label = root + ' ' + width
      const found = await spacing(group(page))
      for (const gap of found.gaps) expect(gap, label).toBeCloseTo(8 * scale, 0)
      for (const gap of found.vertical) expect(gap, label).toBeCloseTo(8 * scale, 0)
      expect(found.overflow, label).toBe(0)
      // Each tag keeps one line while it fits one, so the group wraps whole tags first.
      for (const tag of await group(page).locator('.tag').all()) {
        const one = await read(tag)
        expect(one.outside, label).toBe(0)
        expect(one.pastParent, label).toBe(0)
      }
    }
    // In 13rem the long label wraps inside its tag, which grows from its 2em minimum.
    const long = await read(narrow(page).locator('.tag').first())
    expect(long.lines, root).toBeGreaterThan(1)
    expect(long.outside, root).toBe(0)
    expect(long.pastParent, root).toBe(0)
    expect(long.height, root).toBeGreaterThan(24 * scale)
    expect((await spacing(narrow(page))).overflow, root).toBe(0)
  }
  await page.evaluate(() => document.documentElement.style.fontSize = '')

  // A word with nowhere to break still stays inside, and so do translations in either direction.
  const tags = narrow(page)
  const texts = [['pt', 'ltr', ['Embarquesemdegrausemtodososcais', 'Bicicletas']], ['de', 'ltr', ['Stufenloser Einstieg an jedem Anleger', 'Fahrräder']],
    ['ar', 'rtl', ['صعود بدون درج في كل رصيف', 'دراجات']]]
  for (const [lang, dir, words] of texts) {
    await tags.evaluate((el, { lang, dir, words }) => {
      el.lang = lang
      el.dir = dir
      words.forEach((word, i) => { el.children[i].textContent = word })
    }, { lang, dir, words })
    for (const root of ['', '200%']) {
      await page.evaluate(size => document.documentElement.style.fontSize = size, root)
      const label = lang + ' ' + root
      for (const tag of await tags.locator('.tag').all()) {
        const found = await read(tag)
        expect(found.outside, label).toBe(0)
        expect(found.pastParent, label).toBe(0)
      }
      expect((await spacing(tags)).overflow, label).toBe(0)
      // A right-to-left group starts at its right edge.
      const [box, first] = await tags.evaluate(el => [el.getBoundingClientRect().toJSON(), el.children[0].getBoundingClientRect().toJSON()])
      if (dir === 'rtl') expect(first.right, label).toBeCloseTo(box.right, 0)
      else expect(first.left, label).toBeCloseTo(box.left, 0)
    }
  }
})

test('words inside a tag keep their spaces around inline elements, and wrap between words when narrow', async ({ page }) => {
  // The guide's tag with emphasis, then one made of two spans with a space between them.
  const emphasis = standalone(page)
  await expect(emphasis.locator('strong')).toHaveText('five')
  await group(page).evaluate(el => {
    const tag = el.appendChild(document.createElement('span'))
    tag.className = 'tag is-success'
    tag.innerHTML = '<span>In</span> <span>stock</span>'
  })
  for (const tag of [emphasis, group(page).locator('.tag').last()]) {
    const found = await words(tag)
    const label = found.map(w => w.word).join(' ')
    expect(new Set(found.map(w => w.top)).size, label).toBe(1)
    // The same words as ordinary inline text in the same font, beside the tag's group, give the spaces to expect.
    const plain = page.locator('#tags-plain')
    await tag.evaluate(el => {
      const copy = Object.assign(document.createElement('span'), { id: 'tags-plain', innerHTML: el.innerHTML })
      copy.style.font = getComputedStyle(el).font
      document.querySelector('#tags .preview').append(copy)
    })
    const expected = await words(plain)
    await plain.evaluate(el => el.remove())
    // Each space between words is a real word space, not zero, and matches ordinary text within half a pixel.
    found.slice(0, -1).forEach((word, i) => {
      expect(word.gap, label + ' after ' + word.word).toBeGreaterThan(0.1)
      expect(word.gap * 12, label + ' after ' + word.word).toBeCloseTo(expected[i].gap * 12, 0)
    })
    // It keeps 24px and Bulma's sides.
    const box = await read(tag)
    expect(box.height, label).toBeCloseTo(24, 1)
    expect(box.start, label).toBeCloseTo(9, 0)
  }
  // The tag's words share the baseline of the text beside it. An empty inline block sits on the baseline of its line.
  const baselines = await emphasis.evaluate(el => {
    const mark = () => Object.assign(document.createElement('span'), { style: 'display: inline-block; inline-size: 0; block-size: 0' })
    const [outside, inside] = [mark(), mark()]
    el.before(outside)
    el.querySelector('strong').after(inside)
    const found = [outside.getBoundingClientRect().top, inside.getBoundingClientRect().top]
    outside.remove()
    inside.remove()
    return found
  })
  expect(baselines[1]).toBeCloseTo(baselines[0], 0)

  // In a narrow space the emphasised label breaks between words and never inside one.
  for (const root of ['', '200%']) {
    await page.evaluate(size => document.documentElement.style.fontSize = size, root)
    await emphasis.evaluate(el => el.parentElement.style.maxInlineSize = '5rem')
    const found = await words(emphasis)
    const box = await read(emphasis)
    expect(new Set(found.map(w => w.top)).size, root).toBeGreaterThan(1)
    expect(found.filter(w => w.split).map(w => w.word), root).toEqual([])
    expect(box.outside, root).toBe(0)
    expect(box.pastParent, root).toBe(0)
  }
})

test('text spacing set by the reader neither clips a tag nor widens its group', async ({ page }) => {
  // WCAG 1.4.12: line height 1.5, letter spacing 0.12em, word spacing 0.16em and paragraph spacing 2em.
  await page.addStyleTag({ content: '* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important } p { margin-block-end: 2em !important }' })
  for (const root of ['', '200%']) {
    await page.evaluate(size => document.documentElement.style.fontSize = size, root)
    for (const width of [1280, 320]) {
      await page.setViewportSize({ width, height: 800 })
      for (const tag of await page.locator('#tags .tag').all()) {
        const found = await read(tag)
        const label = root + ' ' + width + ' ' + await tag.textContent()
        expect(found.outside, label).toBe(0)
        expect(found.pastParent, label).toBe(0)
      }
      for (const tags of [group(page), narrow(page)]) expect((await spacing(tags)).overflow, root + ' ' + width).toBe(0)
    }
  }
})

test('a group’s gap is its own: set it there, and neither a surrounding layout nor an outer group changes it', async ({ page }) => {
  const tags = group(page)
  const gaps = async () => (await spacing(tags)).gaps
  const all = async value => { for (const gap of await gaps()) expect(gap).toBeCloseTo(value, 0) }
  await all(8)
  // A gap on a surrounding section or layout stays there.
  await tags.evaluate(el => el.parentElement.style.setProperty('--alma-gap', '2rem'))
  await all(8)
  await tags.evaluate(el => { el.parentElement.style.removeProperty('--alma-gap'); el.parentElement.classList.add('stack'); el.parentElement.style.setProperty('--alma-gap', '2rem') })
  await all(8)
  // A gap on the group itself applies, including zero and a relative length.
  for (const [value, expected] of [['1rem', 16], ['0', 0], ['1em', 16]]) {
    await tags.evaluate((el, value) => el.style.setProperty('--alma-gap', value), value)
    await all(expected)
  }
  // An author class outside Alma's layers sets the gap too.
  await page.addStyleTag({ content: '.wide-tags { --alma-gap: 1.25rem }' })
  await tags.evaluate(el => { el.style.removeProperty('--alma-gap'); el.classList.add('wide-tags') })
  await all(20)
  // A group inside that group keeps its own 0.5rem.
  const inner = await tags.evaluate(el => {
    const nested = el.appendChild(document.createElement('div'))
    nested.className = 'tags'
    nested.innerHTML = '<span class="tag">Ferry</span><span class="tag">Train</span>'
    const [a, b] = [...nested.children].map(child => child.getBoundingClientRect())
    const found = b.left - a.right
    nested.remove()
    return found
  })
  expect(inner).toBeCloseTo(8, 0)
})

test('a standalone tag sits on its line of text, and tags take no margins beside other items', async ({ page }) => {
  const tag = standalone(page)
  const found = await read(tag)
  expect(found.height).toBeCloseTo(24, 1)
  expect(found.margin).toBe('0px')
  const line = await tag.evaluate(el => {
    const p = el.parentElement
    const range = document.createRange()
    // The words before the tag, without the space that separates them from it.
    range.setStart(p.firstChild, 0)
    range.setEnd(p.firstChild, p.firstChild.data.trimEnd().length)
    const text = range.getBoundingClientRect()
    const box = el.getBoundingClientRect()
    return { gap: box.left - text.right, paragraph: p.getBoundingClientRect().height, after: p.nextElementSibling.getBoundingClientRect().top - p.getBoundingClientRect().bottom,
      lines: new Set([...range.getClientRects()].map(r => Math.round(r.top))).size, top: box.top - p.getBoundingClientRect().top,
      bottom: p.getBoundingClientRect().bottom - box.bottom }
  })
  // One line of text and the tag after a single space, with the paragraph's usual 1.5rem below.
  expect(line.lines).toBe(1)
  expect(line.gap).toBeGreaterThan(2)
  expect(line.gap).toBeLessThan(8)
  expect(line.top).toBeGreaterThanOrEqual(-0.5)
  expect(line.bottom).toBeGreaterThanOrEqual(-0.5)
  expect(line.paragraph).toBeLessThanOrEqual(28)
  expect(line.after).toBeCloseTo(24, 0)

  // Tags add no margins to their gap, and a group in a cluster takes the cluster's gap.
  const tags = group(page)
  for (const child of await tags.locator('.tag').all()) expect((await read(child)).margin).toBe('0px')
  const cluster = await tags.evaluate(el => {
    const row = document.createElement('div')
    row.className = 'cluster'
    el.before(row)
    row.append(el, Object.assign(document.createElement('button'), { className: 'button', textContent: 'Book' }))
    const style = getComputedStyle(el)
    const [a, b] = [el.getBoundingClientRect(), row.lastChild.getBoundingClientRect()]
    return { margin: style.marginBlockStart + ' ' + style.marginBlockEnd, gap: Math.abs(b.top - a.top) < 40 ? b.left - a.right : b.top - a.bottom }
  })
  expect(cluster.margin).toBe('0px 0px')
  expect(cluster.gap).toBeCloseTo(24, 0)
})

for (const path of ['tinted', 'black and white', 'fallback']) {
  test(`tag text keeps 4.5:1 for every role and custom colour in both schemes (${path})`, async ({ page }) => {
    const failures = await page.evaluate(({ path, css }) => {
      const style = document.createElement('style')
      style.textContent = css
      document.querySelector('link[rel=stylesheet]').replaceWith(style)
      const layer = [...style.sheet.cssRules].find(r => r.name === 'alma.components')
      const support = [...layer.cssRules].find(r => r.conditionText?.includes('contrast-color'))
      if (path === 'fallback') layer.deleteRule([...layer.cssRules].indexOf(support))
      else {
        if (!CSS.supports(support.conditionText)) throw Error('Native contrast unavailable')
        const tint = [...support.cssRules].find(r => r.conditionText?.includes('srgb-linear'))
        if (path === 'black and white') support.deleteRule([...support.cssRules].indexOf(tint))
        else if (!CSS.supports(tint.conditionText)) throw Error('Relative colour unavailable')
      }
      // The guide's tags, then one tag for each sample colour, in the group and inside a coloured card.
      const samples = ['black', 'white', '#ee1b0e', '#747474', '#757575', '#767676', '#777777', '#787878', 'oklch(0.6993 0.02 266)']
      for (let l = 30; l <= 90; l += 5) for (const c of [0.05, 0.15]) for (let h = 0; h < 360; h += 30) samples.push(`oklch(${l / 100} ${c} ${h})`)
      const target = document.querySelector('#tags .tags')
      const tags = [...document.querySelectorAll('#tags .tag')]
      for (const sample of samples) {
        const tag = target.appendChild(document.createElement('span'))
        tag.className = 'tag'
        tag.textContent = 'Sample'
        tag.style.setProperty('--alma-color', sample)
        tags.push(tag)
      }
      const card = document.querySelector('#cards .card')
      const inCard = card.appendChild(document.createElement('div'))
      inCard.className = 'tags'
      inCard.innerHTML = ['', 'is-primary', 'is-info', 'is-success', 'is-warning', 'is-danger'].map(role => `<span class="tag ${role}">Label</span>`).join('')
      tags.push(...inCard.children)
      const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
      const luminance = css => {
        ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = css; ctx.fillRect(0, 0, 1, 1)
        const [r, g, b] = [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3).map(v => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4 })
        return 0.2126*r + 0.7152*g + 0.0722*b
      }
      const failures = []
      for (const scheme of ['light', 'dark']) {
        document.documentElement.style.colorScheme = scheme
        for (const tag of tags) {
          const s = getComputedStyle(tag)
          const [a, b] = [luminance(s.color), luminance(s.backgroundColor)]
          const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
          if (ratio < 4.5) failures.push({ scheme, tag: tag.className + ' ' + tag.style.cssText, ratio })
        }
      }
      return { failures, count: tags.length }
    }, { path, css })
    expect(failures.count).toBeGreaterThan(100)
    expect(failures.failures).toEqual([])
  })
}

test('tags share the roles and colour rules of buttons, and a colour stays in its scope', async ({ page }) => {
  const paint = locator => locator.evaluate(el => [getComputedStyle(el).backgroundColor, getComputedStyle(el).color])
  const tags = group(page).locator('.tag')
  for (const scheme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme: scheme })
    // Each role paints the same fill as the button with the same role, and the default tag differs from all of them.
    const fills = []
    for (const role of roles.slice(1)) {
      const [tag] = await paint(group(page).locator('.tag.' + role))
      expect(tag, scheme + role).toBe((await paint(page.locator('#buttons .button.' + role).first()))[0])
      fills.push(tag)
    }
    const [plain] = await paint(tags.first())
    expect(fills, scheme).not.toContain(plain)
    // A custom colour paints its tag.
    const custom = await paint(tags.last())
    expect(custom[0], scheme).not.toBe(plain)
  }
  // A colour on the group reaches every tag, roles included. One on a tag stays there. Text can be chosen.
  const before = await paint(page.locator('#tags .example').nth(1).locator('.tag').last())
  await group(page).evaluate(el => el.style.setProperty('--alma-color', '#f9c87a'))
  const section = await paint(tags.first())
  for (const tag of await tags.all()) {
    if (await tag.evaluate(el => el.style.length)) continue
    expect(await paint(tag)).toEqual(section)
  }
  await tags.first().evaluate(el => el.style.setProperty('--alma-color', '#263469'))
  expect((await paint(tags.first()))[1]).toMatch(/^(rgb\(255, 255, 255\)|color\(srgb-linear 1 1 1\))$/)
  expect(await paint(tags.nth(1))).toEqual(section)
  await group(page).evaluate(el => el.style.setProperty('--alma-color-text', '#29184b'))
  await expect(tags.nth(2)).toHaveCSS('color', 'rgb(41, 24, 75)')
  expect(await paint(page.locator('#tags .example').nth(1).locator('.tag').last())).toEqual(before)

  // A coloured card keeps its colour to itself. Its tags match the same tags on the page.
  await group(page).evaluate(el => { el.removeAttribute('style'); el.querySelector('.tag').removeAttribute('style') })
  const outside = await Promise.all(roles.map(role => paint(group(page).locator(role ? '.tag.' + role : '.tag').first())))
  const inside = await page.locator('#cards .card').first().evaluate((card, roles) => {
    const tags = card.querySelector('.card-content').appendChild(document.createElement('div'))
    tags.className = 'tags'
    tags.innerHTML = roles.map(role => `<span class="tag ${role}">Label</span>`).join('')
    const direct = card.appendChild(document.createElement('span'))
    direct.className = 'tag'
    direct.textContent = 'Direct'
    return [...tags.children, direct].map(el => [getComputedStyle(el).backgroundColor, getComputedStyle(el).color])
  }, roles)
  expect(inside.slice(0, roles.length)).toEqual(outside)
  expect(inside.at(-1)).toEqual(outside[0])
})

test('one author class restyles a tag or a group, before or after Alma', async ({ page }) => {
  const tag = group(page).locator('.tag.is-primary')
  await tag.evaluate(el => el.classList.add('author'))
  await group(page).evaluate(el => el.classList.add('author-group'))
  for (const placement of ['prepend', 'append']) {
    await page.evaluate(placement => {
      document.querySelector('#author')?.remove()
      const style = document.createElement('style')
      style.id = 'author'
      style.textContent = '.author { background: navy; color: white; border-radius: 0; padding: 0; font-size: 1rem } .author-group { gap: 2rem; flex-wrap: nowrap }'
      document.head[placement](style)
    }, placement)
    await expect(tag).toHaveCSS('background-color', 'rgb(0, 0, 128)')
    await expect(tag).toHaveCSS('color', 'rgb(255, 255, 255)')
    await expect(tag).toHaveCSS('border-radius', '0px')
    await expect(tag).toHaveCSS('padding-left', '0px')
    await expect(tag).toHaveCSS('font-size', '16px')
    await expect(group(page)).toHaveCSS('column-gap', '32px')
    await expect(group(page)).toHaveCSS('flex-wrap', 'nowrap')
  }
  // Every tag rule has zero specificity inside Alma's components layer.
  const selectors = await page.evaluate(css => {
    const sheet = new CSSStyleSheet()
    sheet.replaceSync(css)
    const nested = parent => [...parent.cssRules].flatMap(rule => rule.selectorText ? [rule.selectorText] : rule.cssRules ? nested(rule) : [])
    return nested([...sheet.cssRules].find(r => r.name === 'alma.components')).filter(s => /\.tags?\b/.test(s))
  }, css)
  expect(selectors.length).toBeGreaterThan(2)
  for (const selector of selectors) expect(selector).toMatch(/^:where\(.*\)$/)
})

test('forced colours keep a tag’s edge and size', async ({ page, browserName }) => {
  const tag = group(page).locator('.tag').first()
  const rest = await read(tag)
  await page.emulateMedia({ forcedColors: 'active' })
  const painted = await page.locator('#buttons .button').first().evaluate(el => getComputedStyle(el).boxShadow === 'none')
  // Only WebKit may skip. Chromium and Firefox paint forced colours under emulation, so a skip there would hide a failure.
  if (browserName !== 'webkit') expect(painted, browserName + ' paints forced colours').toBe(true)
  test.skip(!painted, 'This engine does not paint forced colours under emulation')
  for (const scheme of ['light', 'dark']) {
    await page.emulateMedia({ forcedColors: 'active', colorScheme: scheme })
    const found = await read(tag)
    expect(found.height, scheme).toBeCloseTo(rest.height, 1)
    expect(found.width, scheme).toBeCloseTo(rest.width, 1)
    expect(found.borderStyle, scheme).toBe('solid')
    expect(found.borderWidth, scheme).toBe('1px')
    // The edge is painted in a system colour that differs from the forced fill.
    const edge = await tag.evaluate(el => [getComputedStyle(el).borderTopColor, getComputedStyle(el).backgroundColor])
    expect(edge[0], scheme).not.toBe('rgba(0, 0, 0, 0)')
    expect(edge[0], scheme).not.toBe(edge[1])
  }
})

test('tags show and keep their size with scripting off, and their notes ask for nothing the script provides', async ({ browser }) => {
  const bare = await browser.newPage({ javaScriptEnabled: false })
  await bare.goto(guide)
  await expect(bare.locator('.nav a[href="#tags"]')).toHaveText('Tags')
  await expect(bare.locator('#tags .tag')).toHaveCount(10)
  for (const tag of await bare.locator('#tags .tags .tag').all()) {
    const found = await read(tag)
    expect(found.outside).toBe(0)
    expect(found.fontSize).toBe('12px')
  }
  expect((await read(bare.locator('#tags .tag').first())).height).toBeCloseTo(24, 1)
  // The notes ask for nothing the script provides.
  expect((await bare.locator('#tags').innerText())).not.toMatch(/copy|pick a colour|drag|slider/i)
  await bare.close()
})
