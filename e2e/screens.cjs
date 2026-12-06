// Screenshots of every main screen for visual review (UX redesign, docs/ux-redesign/).
// Run against the real app started on a NEW data directory WITH sample data:
//   (cd backend && python -m bikelog --no-browser --port 8791 --data-dir <fresh dir>)
//   node e2e/screens.cjs http://127.0.0.1:8791/ <out-dir> [en|de|both] [quick]
// Takes each screen at 390, 768, 1024, 1440 and 1920 px (German at 390 and 1440 only), waits until the
// data has loaded, and writes <out>/<lang>/<width>/<name>.png (first screen) and <name>--full.png
// (whole page, at 390 and 1440). Also opens a few key dialogs, and checks that no page scrolls sideways
// at 320 px (report in <out>/overflow.txt). Changes nothing in the data except the language setting,
// which it sets back to English at the end.
const { chromium } = require('playwright')
const fs = require('fs')
const path = require('path')

const BASE = process.argv[2] || 'http://127.0.0.1:8791/'
const OUT = process.argv[3] || 'screens-out'
const LANGS = (process.argv[4] || 'both') === 'both' ? ['en', 'de'] : [process.argv[4]]
const QUICK = process.argv[5] === 'quick'
const WIDTHS = QUICK ? [390, 1440] : [390, 768, 1024, 1440, 1920]
const FULL = new Set([390, 1440])

async function settle(page) {
  await page.waitForLoadState('networkidle').catch(() => {})
  await page.waitForFunction(() => !document.querySelector('.state-loading, .boot'), null, { timeout: 15000 }).catch(() => {})
  await page.waitForTimeout(150)
}

async function api(page, method, p, data) {
  const token = await page.locator('meta[name="bikelog-token"]').getAttribute('content')
  const r = await page.request.fetch(BASE + 'api' + p, { method, headers: { 'X-BikeLog-Token': token }, data })
  return r.json()
}

;(async () => {
  const browser = await chromium.launch()
  const probe = await browser.newPage()
  await probe.goto(BASE)
  await settle(probe)
  const bikes = await api(probe, 'GET', '/bikes')
  const parts = await api(probe, 'GET', '/components')
  const rides = await api(probe, 'GET', '/rides?limit=5&view=active')
  const b1 = bikes[0]?.id
  const b2 = bikes[1]?.id ?? b1
  const pick = (t) => parts.find((c) => c.component_type === t && c.status === 'ACTIVE')?.id ?? parts.find((c) => c.component_type === t)?.id
  const chain = pick('CHAIN'), tire = pick('TIRE'), wheel = pick('REAR_WHEEL') ?? pick('WHEEL'), pads = pick('BRAKE_PADS'), battery = pick('BATTERY'), frame = pick('FRAME')
  const ride = (rides.items ?? rides)[0]?.id

  const screens = [
    ['01-home', '#/'],
    ['02-bikes', '#/bikes'],
    ['03-bike', `#/bikes/${b1}`],
    ['03-bike--rides', `#/bikes/${b1}?tab=rides`],
    ['03-bike--incidents', `#/bikes/${b2}?tab=incidents`],
    ['03-bike--maintenance', `#/bikes/${b1}?tab=maintenance`],
    ['03-bike--timeline', `#/bikes/${b1}?tab=timeline`],
    ['03-bike--costs', `#/bikes/${b1}?tab=costs`],
    ['03-bike--history', `#/bikes/${b1}?tab=history`],
    ['04-bike-winter', `#/bikes/${b2}`],
    ['05-groupset', `#/bikes/${b1}/groupset`],
    ['06-maintenance', '#/maintenance'],
    ['07-rides', '#/rides'],
    ['08-ride', `#/rides?open=${ride}`],
    ['09-inventory', '#/inventory'],
    ['09-inventory--installed', '#/inventory?tab=installed'],
    ['09-inventory--chains', '#/inventory?tab=chains'],
    ['09-inventory--supplies', '#/inventory?tab=supplies'],
    ['09-inventory--all', '#/inventory?tab=all'],
    ['10-part-chain', `#/inventory/${chain}`],
    ['11-part-tire', `#/inventory/${tire}`],
    ['12-part-wheel', `#/inventory/${wheel}`],
    ['13-part-pads', `#/inventory/${pads}`],
    ['14-part-battery', `#/inventory/${battery}`],
    ['15-part-frame', `#/inventory/${frame}`],
    ['16-settings', '#/settings'],
    ['17-todo', '#/todo'],
  ].filter(([, h]) => !/undefined/.test(h))
  // dialogs: [name, route, button name]
  const dialogs = [
    ['d-log-done', '#/', /^(Log done|Als erledigt erfassen)$/],
    ['d-record-work', `#/bikes/${b1}`, /^(Record work done|Erledigte Arbeit erfassen)$/],
    ['d-add-ride', '#/rides', /^(Add ride|Fahrt hinzufügen)$/],
  ]

  const overflow = []
  for (const lang of LANGS) {
    await api(probe, 'PATCH', '/settings', { language: lang })
    const widths = lang === 'en' ? WIDTHS : WIDTHS.filter((w) => FULL.has(w))
    for (const w of widths) {
      const dir = path.join(OUT, lang, String(w))
      fs.mkdirSync(dir, { recursive: true })
      const page = await browser.newPage({ viewport: { width: w, height: w <= 430 ? 844 : 900 }, deviceScaleFactor: 1 })
      for (const [name, hash] of screens) {
        await page.goto(BASE + hash)
        await page.reload()
        await settle(page)
        await page.screenshot({ path: path.join(dir, `${name}.png`) })
        if (FULL.has(w)) await page.screenshot({ path: path.join(dir, `${name}--full.png`), fullPage: true })
      }
      for (const [name, hash, btn] of dialogs) {
        await page.goto(BASE + hash)
        await page.reload()
        await settle(page)
        const b = page.getByRole('button', { name: btn }).first()
        if (!(await b.count())) continue
        await b.click()
        await page.locator('.sheet').first().waitFor({ timeout: 5000 }).catch(() => {})
        await settle(page)
        await page.screenshot({ path: path.join(dir, `${name}.png`) })
      }
      await page.close()
    }
    // sideways scrolling at 320 px
    const narrow = await browser.newPage({ viewport: { width: 320, height: 700 } })
    for (const [name, hash] of screens) {
      await narrow.goto(BASE + hash)
      await narrow.reload()
      await settle(narrow)
      const sw = await narrow.evaluate(() => document.documentElement.scrollWidth)
      if (sw > 320) overflow.push(`${lang} ${name}: page is ${sw} px wide at 320`)
    }
    await narrow.close()
  }
  await api(probe, 'PATCH', '/settings', { language: 'en' })
  fs.writeFileSync(path.join(OUT, 'overflow.txt'), overflow.join('\n') + '\n')
  console.log(`screens: ${OUT} · overflow at 320 px: ${overflow.length ? '\n' + overflow.join('\n') : 'none'}`)
  await browser.close()
})().catch((e) => {
  console.error(e)
  process.exit(1)
})
