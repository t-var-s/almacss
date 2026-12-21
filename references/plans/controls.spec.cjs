const { test, expect } = require('../../tests/fixture.cjs')
const { pathToFileURL } = require('node:url')
const { join } = require('node:path')
const { readFileSync } = require('node:fs')

async function openStudy(page) {
  await page.setViewportSize({ width: 1400, height: 900 })
  await page.goto(pathToFileURL(join(__dirname,'controls.html')).href)
  await page.evaluate(() => document.fonts.ready)
}

test('reflow both controls before wrapping the action label', async ({page,browserName})=>{
  await openStudy(page)
  const data = await page.evaluate(()=>{
    const results=[]
    function sweep(sizes,{size='Normal',leading='1.5',root='100%',face='Allo',reader=false}={}) {
      settings.elements.reader.checked=reader
      for (const [k,v] of Object.entries({size,leading,root,face})) settings.elements[k].value=v
      for (const group of ['Field','Buttons']) for (const label of ['short','pt','long','token']) {
        for (const width of sizes) {
          for (const [k,v] of Object.entries({width,label,group})) settings.elements[k].value=v
          results.push({width,label,group,size,root,leading,reader,face,layout:show()})
        }
      }
    }
    sweep([176,200,224,240,320,440,448,474,475,480,640,960])
    sweep([200,320,448,720],{root:'125%'})
    sweep([200,240,320,448,960],{root:'200%'})
    sweep([200,320,448,480],{face:'System'})
    sweep([200,320,448],{size:'Large'})
    sweep([200,320,448],{size:'Small'})
    for (const leading of ['1.2','2']) sweep([200,448,720],{leading})
    for (const root of ['100%','200%']) sweep([200,320,448,720],{root,reader:true})
    return results
  })
  const errors=[]
  for (const {width,label,group,root,leading,size,reader,face,layout} of data) {
    const {minimum:m,prototype,fixed,natural,centre,stretch}=layout
    for (const [key,r] of Object.entries(layout)) {
      if (['prototype','fixed'].includes(key)) continue
      if (r.spill || r.excess>1 || !r.lines) errors.push({key,width,label,group,root,leading,size,reader,face,r})
    }
    if (m.lines>1) expect(m.below).toBe(true)
    if (m.below && group==='Field') expect(m.fieldWidth).toBeCloseTo(width,1)
    if (group!=='Field' || label!=='pt' || size!=='Normal' || face!=='Allo') continue
    if ([200,448,480].includes(width)) console.log(JSON.stringify({browserName,width,root,leading,reader,m,natural,centre,baseline:layout.baseline}))
    if (reader || root!=='100%') continue
    if (width===448 && leading==='1.2') {
      expect(m.button).toBe(40)
      expect(natural.button).toBeLessThan(40)
    }
    if (leading!=='1.5') continue
    if (width===200) {
      expect(prototype.excess).toBeGreaterThan(25)
      expect(fixed.spill).toBe(true)
      expect(m.button).toBe(64)
    }
    if (width===448) {
      expect([m.below,m.lines,m.button]).toEqual([true,1,40])
      expect([centre.below,centre.lines,centre.field,centre.button,centre.offset]).toEqual([false,2,40,64,12])
      expect(stretch.field).toBe(64)
    }
    if ([474,475,480].includes(width)) expect(m.below).toBe(width===474)
  }
  expect(errors.slice(0,3)).toEqual([])
})

test('wrapped button retains keyboard activation, adjacent field accepts edits', async ({page,browserName})=>{
  await openStudy(page)
  await page.evaluate(()=>{
    settings.elements.width.value='200'
    settings.elements.reader.checked=true
    show()
  })
  const field=page.locator('#minimum input')
  const button=page.locator('#minimum button')
  await field.focus()
  await field.selectText()
  await page.keyboard.type('Porto')
  await expect(field).toHaveValue('Porto')
  await page.keyboard.press(browserName==='webkit' && process.platform==='darwin'?'Alt+Tab':'Tab')
  await expect(button).toBeFocused()
  await expect(button).toHaveCSS('outline-style','solid')
  await expect(button).toHaveCSS('outline-width','3px')
  expect(await button.evaluate(b=>{
    const clip=b.closest('.viewport').getBoundingClientRect()
    const r=b.getBoundingClientRect()
    return Math.min(r.left-clip.left,r.top-clip.top,clip.right-r.right,clip.bottom-r.bottom)
  })).toBeGreaterThanOrEqual(6)
  await page.keyboard.press('Space')
  await expect(page.locator('#feedback')).toContainText('Adicionar à minha coleção')
})

test('compare ordinary sizes with the pinned Bulma controls and the guide',async ({page,browserName})=>{
  const font=readFileSync(join(__dirname,'../../dist/Allo.woff2')).toString('base64')
  const guide=await page.locator('#buttons .button, #inputs .input').evaluateAll(nodes=>nodes.map(el=>el.outerHTML))
  await openStudy(page)
  const trial=await page.locator('#sizing').textContent()
  const samples=['is-small','','is-medium','is-large'].map(size=>
    '<div><input class="input '+size+'" value="Lisboa"><button class="button '+size+'">Save</button></div>')
  async function measure(file,enhance=false) {
    const css=readFileSync(join(__dirname,'../..',file),'utf8')
    await page.setContent('<!doctype html><style>'+css+(enhance?trial:'')+
      '@font-face{font-family:Fixture;src:url(data:font/woff2;base64,'+font+');font-weight:100 900}'+
      'body,input,button{font-family:Fixture} .row > div {width:900px} .input{width:300px}</style>'+
      '<div class="row floor">'+samples.join('')+guide.map(el=>'<div>'+el+'</div>').join('')+'</div>')
    return page.evaluate(async ()=>{
      await document.fonts.ready
      if (![...document.fonts].some(f=>f.status==='loaded')) throw Error('Allo unavailable')
      return [...document.querySelectorAll('.button,.input')].map(el=>{
        const {height,width}=el.getBoundingClientRect()
        const style=getComputedStyle(el)
        return [height,width,parseFloat(style.paddingTop),parseFloat(style.paddingLeft)]
      })
    })
  }
  const bulma=await measure('dist/bulma.css')
  // The stylesheet at e91e726. The framework adopted the trial rules in the third implementation step.
  const prototype=await measure('references/plans/prototype.css')
  const actual=await measure('references/plans/prototype.css',true)
  console.log(browserName,'pairs',actual.slice(0,8),'guide examples',guide.length)
  expect(actual.slice(0,8).map(([h])=>h)).toEqual([30,30,40,40,50,50,60,60])
  for (const [i,row] of actual.entries()) for (const [j,value] of row.entries()) {
    expect(Math.abs(value-prototype[i][j])).toBeLessThanOrEqual(1)
    if (i<8) expect(Math.abs(value-bulma[i][j])).toBeLessThanOrEqual(1)
  }
})
