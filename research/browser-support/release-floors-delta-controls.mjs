// Negative controls for release-floors-delta.mjs, see release-floors-delta.md#reproduce.
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const audit = join(here, 'release-floors-delta.mjs')
const [dataPath, target] = process.argv.slice(2)
if (!dataPath || !target) { console.error('usage: node release-floors-delta-controls.mjs data.json /new/output/dir'); process.exit(2) }
const freshDir = target => {
  if (!isAbsolute(target)) throw Error(`output directory must be absolute: ${target}`)
  if (!existsSync(dirname(resolve(target)))) throw Error(`output directory needs an existing parent: ${dirname(resolve(target))}`)
  const parent = realpathSync(dirname(resolve(target)))
  const rel = relative(realpathSync(join(here, '..', '..')), parent)
  if (rel === '' || (!isAbsolute(rel) && rel !== '..' && !rel.startsWith('..' + sep))) throw Error(`output directory must be outside the checkout: ${parent}`)
  const dir = join(parent, basename(resolve(target)))
  if (existsSync(dir)) throw Error(`output directory must not exist yet: ${dir}`)
  mkdirSync(dir)
  return dir
}
let copy
try { copy = join(freshDir(target), 'data.json') } catch (e) { console.error(e.message); process.exit(2) }
const pristine = readFileSync(dataPath, 'utf8')
const timeout = 60000
const run = (path, flags = ['--unpinned']) => {
  const start = Date.now()
  const r = spawnSync(process.execPath, [audit, path, ...flags], { encoding: 'utf8', timeout, maxBuffer: 1 << 26 })
  if (r.error || r.signal) r.stderr = `${r.stderr ?? ''}\ndelta did not finish: ${r.error?.code ?? r.error?.message ?? ''} signal ${r.signal} after ${Date.now() - start}ms (limit ${timeout}ms)`
  return { ...r, stdout: r.stdout ?? '', stderr: r.stderr ?? '' }
}

const owner = (d, key) => Object.values(d.features).find(f => f.status?.by_compat_key?.[key])
const status = (d, key) => owner(d, key).status.by_compat_key[key]
const remove = key => d => { delete owner(d, key).status.by_compat_key[key] }
const duplicate = key => d => { d.features.dialog.status.by_compat_key[key] = status(d, key) }
const move = key => d => { const s = status(d, key); remove(key)(d); d.features.dialog.status.by_compat_key[key] = s }
const set = (key, field, value) => d => { status(d, key)[field] = value }
const support = (key, browser, value) => d => { const s = status(d, key).support; if (value === undefined) delete s[browser]; else s[browser] = value }

const tapLines = ['core and outside tap', 'everything and outside tap']
const fail = (name, edit, reason, flags) => ({ name, edit, reason, flags })
const pass = (name, edit, lines, reason) => ({ name, edit, lines, reason })
const controls = [
  fail('an edited copy without --unpinned', d => { d.control = true }, 'is not the pinned', []),
  fail('popover attribute absent', remove('html.global_attributes.popover'), 'html.global_attributes.popover: missing from data'),
  fail('popover attribute listed twice', duplicate('html.global_attributes.popover'), 'html.global_attributes.popover: listed by more than one feature'),
  fail('popover attribute owned by dialog', move('html.global_attributes.popover'), 'html.global_attributes.popover: belongs to dialog, expected popover'),
  fail(':popover-open only Newly available', set('css.selectors.popover-open', 'baseline', 'low'), 'css.selectors.popover-open: core needs Widely available, data says low'),
  fail('command not Baseline', set('html.elements.button.command', 'baseline', false), 'html.elements.button.command: outside needs at least Newly available, data says false'),
  fail('popover attribute ranged in Firefox', support('html.global_attributes.popover', 'firefox', '≤125'), 'html.global_attributes.popover: no plain firefox version (≤125)'),
  fail('commandfor without Safari on iOS', support('html.elements.button.commandfor', 'safari_ios'), 'html.elements.button.commandfor: no plain safari_ios version (missing)'),
  fail('light-dark() absent, failing the historical audit', remove('css.types.color.light-dark'), 'release-floors.mjs exited 1: css.types.color.light-dark: missing from data'),
  pass('pristine data through --unpinned', () => {}, []),
  pass('outside tap at Safari on iOS 27', support('api.HTMLElement.popover', 'safari_ios', '27'), tapLines),
  pass('outside tap absent', remove('api.HTMLElement.popover'), tapLines, 'api.HTMLElement.popover: missing from data'),
  pass('outside tap listed twice', duplicate('api.HTMLElement.popover'), tapLines, 'api.HTMLElement.popover: listed by more than one feature'),
  pass('outside tap owned by dialog', move('api.HTMLElement.popover'), tapLines, 'api.HTMLElement.popover: belongs to dialog, expected popover'),
  pass('outside tap without Safari on iOS', support('api.HTMLElement.popover', 'safari_ios'), tapLines, 'api.HTMLElement.popover: no plain safari_ios version (missing)'),
  pass('outside tap ranged on iOS', support('api.HTMLElement.popover', 'safari_ios', '≤18.3'), tapLines, 'api.HTMLElement.popover: no plain safari_ios version (≤18.3)'),
  pass('outside tap not Baseline', set('api.HTMLElement.popover', 'baseline', false), tapLines, 'api.HTMLElement.popover: tap needs at least Newly available, data says false'),
  pass('Allo font-display absent', remove('css.at-rules.font-face.font-display'), ['Allo'], 'css.at-rules.font-face.font-display: missing from data'),
  pass('Allo font-display listed twice', duplicate('css.at-rules.font-face.font-display'), ['Allo'], 'css.at-rules.font-face.font-display: listed by more than one feature'),
  pass('Allo font-display owned by dialog', move('css.at-rules.font-face.font-display'), ['Allo'], 'css.at-rules.font-face.font-display: belongs to dialog, expected font-display'),
  pass('Allo font-display without Edge', support('css.at-rules.font-face.font-display', 'edge'), ['Allo'], 'css.at-rules.font-face.font-display: no plain edge version (missing)'),
  pass('details name absent, reported only', remove('html.elements.details.name'), []),
]

const reference = run(dataPath, [])
if (reference.status !== 0) { console.error(`the pinned run failed, controls not run${reference.stderr}`); process.exit(1) }
const estimates = out => out.slice(out.indexOf('\nestimates')).split('\n').slice(2)
const label = l => l.trim().split(/\s{2,}/)[0]
const want = estimates(reference.stdout)

let failed = 0
for (const c of controls) {
  const data = JSON.parse(pristine)
  c.edit(data)
  writeFileSync(copy, JSON.stringify(data))
  const r = run(copy, c.flags)
  const problems = []
  if (c.lines === undefined) {
    if (r.status !== 1) problems.push(`exit ${r.status}, expected 1`)
    if (!r.stderr.includes(c.reason)) problems.push(`no reason ${JSON.stringify(c.reason)}`)
    if (/^estimates|^required|^optional/m.test(r.stdout) || /\b(chrome|edge|firefox|safari) [\d.]+ \d{4}-/.test(r.stdout)) problems.push('printed estimates')
  } else {
    const got = estimates(r.stdout)
    const changed = got.filter((l, i) => l !== want[i]).map(label)
    if (r.status !== 0) problems.push(`exit ${r.status}, expected 0`)
    if (got.length !== want.length || changed.join() !== c.lines.join()) problems.push(`changed [${changed.join('; ')}], expected [${c.lines.join('; ')}]`)
    for (const l of got.filter(l => c.lines.includes(label(l))))
      if (c.reason ? !l.includes(`UNAVAILABLE: ${c.reason}`) || /\d{4}-\d\d/.test(l) : l.includes('UNAVAILABLE')) problems.push(`line ${JSON.stringify(label(l))} is ${l.includes('UNAVAILABLE') ? 'unavailable' : 'estimated'}`)
  }
  console.log(`${problems.length ? 'FAIL' : 'ok  '} ${c.name}${problems.length ? `: ${problems.join(', ')}` : ''}`)
  if (problems.length) failed++
}
console.log(`copy left at ${copy}`)
console.log(failed ? `${failed} of ${controls.length} controls failed` : `all ${controls.length} controls behaved as expected`)
process.exit(failed ? 1 : 0)
