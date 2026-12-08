// End-to-end: the printable to-do list (Phase 6, DECISIONS 170) against a fresh app started with
// --no-sample. It adds its own bike, parts, a long ride, a crash and an own shopping item, then checks the
// sheet in English and German and prints real A4 PDFs (page numbers and "continued" are checked with
// pdftotext when it is installed). Usage: node e2e/print.cjs http://127.0.0.1:8793/ <out-dir>
const { chromium } = require('playwright')
const { execFileSync } = require('child_process')
const fs = require('fs')
const path = require('path')

const BASE = process.argv[2] || 'http://127.0.0.1:8793/'
const OUT = process.argv[3] || 'e2e-out'
fs.mkdirSync(OUT, { recursive: true })
let failed = 0
function check(name, ok, info = '') {
  if (!ok) failed++
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${info ? ' — ' + info : ''}`)
}
function pdfText(file) {
  try {
    return execFileSync('pdftotext', ['-layout', file, '-'], { encoding: 'utf8' })
  } catch {
    return null
  }
}

;(async () => {
  const browser = await chromium.launch()
  const page = await browser.newPage({ viewport: { width: 1100, height: 1400 } })
  await page.goto(BASE)
  const tok = await page.locator('meta[name="bikelog-token"]').getAttribute('content')
  const H = { 'X-BikeLog-Token': tok }
  const ok = async (r) => {
    if (!r.ok()) throw new Error(`${r.url()} ${r.status()} ${await r.text()}`)
    const j = await r.json()
    return j.result ?? j
  }
  const post = (u, data) => page.request.post(BASE + 'api/' + u, { headers: H, data }).then(ok)
  const patch = (u, data) => page.request.patch(BASE + 'api/' + u, { headers: H, data }).then(ok)

  // a nearly empty app: nothing open, so the sheet says so in one sentence
  await patch('settings', { spare_minimums: '{}' })
  await page.goto(BASE + '#/todo')
  await page.locator('.todo-sheet').waitFor()
  check('empty: one clear sentence instead of an empty page', await page.locator('.todo-empty').isVisible())

  // data: a bike with known parts, one part with unknown history, many km, a crash and an own item
  const bike = await post('bikes', { name: 'Print test bike' })
  const parts = []
  for (const [type, label, slot] of [['CHAIN', 'Test chain'], ['TIRE', 'Front tire'], ['BRAKE_PADS', 'Front pads', 'FRONT_PADS'], ['BRAKE_PADS', 'Rear pads', 'REAR_PADS'], ['CASSETTE', 'Test cassette']])
    parts.push(await post('components', { component_type: type, label, prior_usage: 'NEW', install: { at: '2026-01-01', bike_id: bike.id, ...(slot ? { slot } : {}) } }))
  await post('components', { component_type: 'BOTTOM_BRACKET', label: 'Old BB', install: { at: '2026-01-01', bike_id: bike.id } })   // history unknown
  for (const d of ['2026-03-01', '2026-06-01', '2026-09-01']) await post('rides', { bike_id: bike.id, when: d + 'T09:00', distance: 2500, name: 'Long ride ' + d })
  const crashRide = await post('rides', { bike_id: bike.id, when: '2026-12-01T09:00', distance: 30, name: 'Crash ride' })
  await post(`rides/${crashRide.id}/incidents`, { incident_type: 'CRASH', affected: [], text: 'Slid out on a wet bend.' })
  await post('shopping-items', { description: 'Chain checker', qty: 1 })

  const sheet = page.locator('.todo-sheet')
  const read = async (hash) => {
    await page.goto(BASE + hash)
    await page.reload()          // fresh data and language, not the page already open
    await sheet.waitFor()
    await page.waitForTimeout(300)
    return sheet.innerText()
  }
  let text = await read('#/todo')
  const blocks = await sheet.locator('.todo-block-title > span:first-child').allInnerTexts()
  check('Safety-critical inspections come first', /^safety-critical inspections$/i.test(blocks[0]), blocks.join(' | '))
  const crashRows = await sheet.locator('.todo-row').filter({ hasText: 'Frame and fork inspection' }).count()
  check('the crash inspection is printed once (not again under the bike)', crashRows === 1, String(crashRows))
  check('the number of checks without history is printed', /\d+ checks? ha(s|ve) no history yet/.test(text))
  check('urgency is a word, not only a colour', /OVERDUE|overdue/i.test(text))
  check('rows have a field to write in (Done on / Result / Measured)', (await sheet.locator('.todo-field-label').filter({ hasText: /Done on|Result|Measured/ }).count()) > 3)
  check('shopping list with your own item and a notes box', /Chain checker/.test(text) && (await sheet.locator('.todo-notes').count()) === 1)

  // filters never hide the safety box
  text = await read(`#/todo?bike=${bike.id}&soon=0&incidents=0`)
  check('filters cannot hide safety-critical inspections', /Safety-critical inspections/i.test(text) && /Frame and fork inspection/.test(text))
  check('one bike: no shopping list', !/Chain checker/.test(text))

  // real PDFs in both languages
  for (const lang of ['en', 'de']) {
    await patch('settings', { language: lang })
    for (const [name, hash] of [['all', '#/todo'], ['bike', `#/todo?bike=${bike.id}`]]) {
      await read(hash)
      const file = path.join(OUT, `print-${lang}-${name}.pdf`)
      await page.pdf({ path: file, preferCSSPageSize: true, printBackground: true })
      const t = pdfText(file)
      if (t === null) {
        check(`PDF ${lang} ${name} written (pdftotext missing: text not checked)`, fs.statSync(file).size > 5000)
        continue
      }
      const pages = t.split('\f').filter((x) => x.trim()).length
      const word = lang === 'de' ? 'Seite' : 'Page'
      const numbered = new RegExp(`${word} 1 (of|von) \\d+`).test(t)
      check(`PDF ${lang} ${name}: A4, page numbers, running header`, numbered && /Bike Log · (To-do list|To-do-Liste)/.test(t), `${pages} page(s)`)
      // a later page that starts with rows (not only the notes box) must say which section goes on
      for (const later of t.split('\f').slice(1)) {
        if (!/Done on|Result|Measured|Bought|Erledigt am|Ergebnis|Gemessen|Gekauft/.test(later)) continue
        check(`PDF ${lang} ${name}: a section that goes on says so on the next page`, new RegExp(lang === 'de' ? '\\(Fortsetzung\\)' : '\\(continued\\)').test(later))
      }
      if (lang === 'de') check(`PDF de ${name}: German safety heading`, /SICHERHEITSKRITISCHE PRÜFUNGEN/.test(t))
    }
  }
  await patch('settings', { language: 'en' })
  await browser.close()
  console.log(failed ? `${failed} failed` : 'all passed')
  process.exit(failed ? 1 : 0)
})().catch((e) => {
  console.log('PRINT E2E ABORTED:', e.message)
  process.exit(1)
})
