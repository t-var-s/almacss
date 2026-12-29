const { execFileSync } = require('node:child_process')
const { readFileSync, writeFileSync } = require('node:fs')
const { join } = require('node:path')
const { pathToFileURL } = require('node:url')
const { chromium } = require('playwright')

const folder = join(__dirname, '../logo')
const guide = join(__dirname, '../styleguide.html')

async function render(src) {
  const mark = new Image()
  mark.src = src
  await mark.decode()
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  const flame = 'M260 592C132 592 0 518 0 398C0 304 91 267 45 173Q79 181 94 222C142 122 447 124 347 0C497 74 315 168 425 217Q429 183 473 168C422 254 520 283 520 391C520 508 402 592 260 592Z'
  const icon = 'M8 16C3 16 0 14 0 10.6C0 8.5 1.7 7.3 1 4.5Q2.2 4.8 2.8 6C4.1 3.2 10.5 3.3 9.2 0C14 .95 10.65 3.7 13.15 5.85Q13.7 4.6 15.15 4.25C14.3 6.5 16 8.1 16 10.8C16 14.1 13 16 8 16Z'

  function draw(size, units, path, { x, y, width }, offsetX = 0, offsetY = 0) {
    canvas.width = canvas.height = size
    ctx.scale(size / units, size / units)
    ctx.translate(offsetX, offsetY)
    ctx.fillStyle = '#ff841f'
    ctx.fill(new Path2D(path))
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(mark, 187, 245, 1560, 996, x, y, width, width * 996 / 1560)
    return canvas.toDataURL().split(',')[1]
  }
  return {
    logo: draw(3840, 600, flame, { x: 46, y: 221, width: 428 }, 40, 4),
    favicon: draw(256, 16, icon, { x: 1.45, y: 5.9, width: 13.2 }),
  }
}

async function build() {
  const source = readFileSync(join(folder, 'source/alma_logo_big.webp'))
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })
    const { logo, favicon } = await page.evaluate(render, 'data:image/webp;base64,' + source.toString('base64'))
    function save(image, size, name) {
      const file = join(folder, name)
      const palette = size <= 600 ? ['+dither', '-colors', '128'] : []
      execFileSync('magick', ['png:-', '-resize', String(size), ...palette, '-strip', '-define', 'webp:lossless=true', file],
        { input: Buffer.from(image, 'base64') })
      return readFileSync(file).toString('base64')
    }
    save(logo, 1920, 'alma_logo_big.webp')
    const small = save(logo, 600, 'alma_logo.webp')
    const tab = save(favicon, 64, 'favicon.png')
    const html = readFileSync(guide, 'utf8')
      .replace(/(<link rel="icon" [^>]+base64,)[^"]+/, '$1' + tab)
      .replace(/(<symbol id="logo" [^>]+><image [^>]+base64,)[^"]+/, '$1' + small)
    if (!html.includes(small) || !html.includes(tab)) throw Error('Missing logo or favicon in the styleguide')
    writeFileSync(guide, html)

    await page.goto(pathToFileURL(join(folder, 'source/preview.html')).href)
    await page.evaluate(async () => {
      await document.images[0].decode()
      for (const weight of [750, 475]) {
        const faces = await document.fonts.load(weight + ' 50px Allo')
        if (!faces.length) throw Error('Missing Allo font')
      }
    })
    await page.screenshot({ path: join(folder, 'preview.png') })
  } finally {
    await browser.close()
  }
}

build()
