// Phase 3 screenshots (bike workspace and part pages) for review, docs/ux-redesign/PROGRESS.md.
// Run against a COPY of a data directory with sample data (it snoozes, adds a bike and a spare part):
//   (cd backend && python -m bikelog --no-browser --port 8794 --data-dir <copy>)
//   node e2e/screens3.cjs http://127.0.0.1:8794/ <out-dir> [en|de|both]
// Writes <out>/<lang>/<width>/<name>.png at 390, 768 and 1440 px, plus <name>--full.png for pages, and
// <out>/report.txt (sideways scrolling, page errors). Sets the language back to English at the end.
const { chromium } = require('playwright')
const fs = require('fs')
const path = require('path')

const BASE = process.argv[2] || 'http://127.0.0.1:8794/'
const OUT = process.argv[3] || 'screens3-out'
const LANGS = (process.argv[4] || 'both') === 'both' ? ['en', 'de'] : [process.argv[4]]
const WIDTHS = [390, 768, 1440]
const ONLY = process.argv[5] ? new RegExp(process.argv[5]) : null   // optional: only screens whose name matches
const DE = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'frontend', 'src', 'locales', 'de.json'), 'utf8'))
let lang = 'en'
const T = (en) => (lang === 'de' ? DE[en] ?? en : en)
const Tf = (en, vars) => Object.entries(vars).reduce((s, [k, v]) => s.replaceAll(`{${k}}`, v), T(en))

async function settle(page) {
  await page.waitForLoadState('networkidle').catch(() => {})
  await page.waitForFunction(() => !document.querySelector('.state-loading, .boot'), null, { timeout: 15000 }).catch(() => {})
  await page.waitForTimeout(250)
}
async function api(page, method, p, data) {
  const token = await page.locator('meta[name="bikelog-token"]').getAttribute('content')
  const r = await page.request.fetch(BASE + 'api' + p, { method, headers: { 'X-BikeLog-Token': token }, data })
  return r.json()
}
const menuItem = (page, en) => page.getByRole('menuitem', { name: T(en), exact: true }).click()

;(async () => {
  const browser = await chromium.launch()
  // a German browser too (date fields as TT.MM.JJJJ need the browser's own language, not only the page's)
  const browserDe = await chromium.launch({ args: ['--lang=de-DE'], env: { ...process.env, LANG: 'de_DE.UTF-8', LANGUAGE: 'de' } })
  const probe = await browser.newPage()
  await probe.goto(BASE)
  await settle(probe)
  const bikes = await api(probe, 'GET', '/bikes')
  const b1 = bikes.find((b) => b.photo_url)?.id ?? bikes[0].id
  const noPhoto = bikes.find((b) => !b.photo_url && b.id !== b1)?.id ?? bikes[1].id
  let empty = bikes.find((b) => b.name === 'New bike (no parts yet)')?.id
  if (!empty) empty = (await api(probe, 'POST', '/bikes', { name: 'New bike (no parts yet)' })).id
  const comps = await api(probe, 'GET', '/components')
  let fresh = comps.find((c) => c.label === 'Spare brake pads (new)')
  if (!fresh) fresh = await api(probe, 'POST', '/components', { component_type: 'BRAKE_PADS', label: 'Spare brake pads (new)', prior_usage: 'NEW' })
  const chain = comps.find((c) => c.component_type === 'CHAIN' && c.status === 'ACTIVE' && /Ultegra/.test(c.label))?.id
    ?? comps.find((c) => c.component_type === 'CHAIN' && c.location?.kind === 'INSTALLED')?.id

  const pages = [
    ['01-bike-overview', `#/bikes/${b1}`],
    ['02-bike-components', `#/bikes/${b1}?tab=components`],
    ['03-bike-components-attention', `#/bikes/${b1}?tab=components&show=attention`],
    ['04-chain-rotation', `#/bikes/${b1}?tab=components&part=chains`],
    ['05-bike-rides-incidents', `#/bikes/${b1}?tab=rides`],
    ['06-bike-service-history', `#/bikes/${b1}?tab=history`],
    ['07-bike-costs', `#/bikes/${b1}?tab=costs`],
    ['08-old-link-timeline', `#/bikes/${b1}?tab=timeline`],
    ['09-bike-no-photo', `#/bikes/${noPhoto}`],
    ['10-bike-no-parts', `#/bikes/${empty}`],
    ['11-part-chain', `#/inventory/${chain}`],
    ['12-part-no-history', `#/inventory/${fresh.id}`],
  ]
  // dialogs and menus: [name, route, steps]
  const head = (p) => p.locator('.bike-head .menu-wrap > button.btn-icon').first().click()
  const partMore = (p) => p.locator('.part-head .menu-wrap > button.btn-icon').first().click()
  const dialogs = [
    ['20-menu-bike', `#/bikes/${b1}`, async (p) => head(p)],
    ['21-menu-change-parts', `#/bikes/${b1}?tab=components`, async (p) => p.locator('.change-parts > button').click()],
    ['22-menu-part', `#/inventory/${chain}`, async (p) => partMore(p)],
    ['23-edit-bike', `#/bikes/${b1}`, async (p) => { await head(p); await menuItem(p, 'Edit bike') }],
    ['24-log-one-part', `#/inventory/${chain}`, async (p) => p.locator('.part-record button').first().click()],
    ['25-log-due-chips', `#/bikes/${b1}`, async (p) => p.locator('.bike-head .btn-primary').first().click()],
    ['26-log-several-parts', `#/bikes/${b1}`, async (p) => {
      await p.locator('.bike-head .btn-primary').first().click()
      await p.locator('.sheet .chips button').first().click().catch(() => {})
    }],
    ['27-log-backdated', `#/inventory/${chain}`, async (p) => {
      await p.locator('.part-record button').first().click()
      const d = p.locator('.sheet input[type=date]').first()
      await d.fill('2026-11-01')
    }],
    ['28-log-cancel-asks', `#/inventory/${chain}`, async (p) => {
      await p.locator('.part-record button').first().click()
      await p.locator('.sheet input[type=date]').first().fill('2026-11-02')
      await p.locator('.sheet .sheet-foot').getByRole('button', { name: T('Cancel'), exact: true }).click()
      await p.locator('.sheet.confirm').waitFor({ timeout: 3000 })
    }],
    ['29-log-failed-save', `#/inventory/${chain}`, async (p) => {
      await p.route('**/api/maintenance/events', (r) => r.request().method() === 'POST' ? r.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ detail: 'Simulated server error (screenshot test)' }) }) : r.continue())
      await p.locator('.part-record button').first().click()
      await p.locator('.sheet .sheet-foot .btn-primary').last().click()
      await p.waitForTimeout(600)
    }],
    ['30-replace-new', `#/inventory/${chain}`, async (p) => {
      await partMore(p); await menuItem(p, 'Replace…')
      await p.locator('.sheet .pick').last().click()
      await p.locator('.sheet .replace-preview .notice-preview').waitFor({ timeout: 6000 }).catch(() => {})
    }],
    ['31-replace-spare', `#/inventory/${chain}`, async (p) => {
      await partMore(p); await menuItem(p, 'Replace…')
      await p.locator('.sheet .pick').first().click()
      await p.locator('.sheet .replace-preview .notice-preview').waitFor({ timeout: 6000 }).catch(() => {})
    }],
    ['32-replace-backdated', `#/inventory/${chain}`, async (p) => {
      await partMore(p); await menuItem(p, 'Replace…')
      await p.locator('.sheet .pick').first().click()
      await p.locator('.sheet input[type=date]').first().fill('2026-11-01')
      await p.waitForTimeout(900)
      await p.locator('.sheet .replace-preview .notice-preview').waitFor({ timeout: 6000 }).catch(() => {})
      await p.waitForTimeout(1500)
    }],
    ['33-install-waxed-chain', `#/bikes/${b1}?tab=components&part=chains`, async (p) => {
      await p.locator('.rotation-rows li:not(.rotation-on)').first().getByRole('button', { name: T('Install'), exact: true }).click()
    }],
    ['35-log-all-actions', `#/bikes/${b1}`, async (p) => {
      await p.locator('.bike-head .btn-primary').first().click()
      await p.locator('.sheet .log-all-toggle').click()
      await p.locator('.sheet details.action-group').first().evaluate((d) => { d.open = true })
    }],
    ['36-log-search', `#/bikes/${b1}`, async (p) => {
      await p.locator('.bike-head .btn-primary').first().click()
      await p.locator('.sheet .log-all-toggle').click()
      await p.locator('.sheet input[type=search]').fill(lang === 'de' ? 'entl' : 'bleed')
    }],
    ['37-log-after-choice', `#/bikes/${b1}`, async (p) => {
      await p.locator('.bike-head .btn-primary').first().click()
      await p.locator('.sheet .log-sub').last().waitFor()
      await p.locator('.sheet .chips').last().locator('button').first().click()
    }],
    ['38-wax-chains', `#/bikes/${b1}?tab=components&part=chains`, async (p) => p.locator('.rotation-card .card-actions button, .rotation-card header button').first().click()],
    ['39-history-entry-menu', `#/bikes/${b1}?tab=history`, async (p) => p.locator('.event-log .menu-wrap > button').first().click()],
    ['34-snooze-menu', `#/bikes/${b1}`, async (p) => p.locator('.task .menu-wrap > button').first().click()],
  ]

  const report = []
  for (lang of LANGS) {
    await api(probe, 'PATCH', '/settings', { language: lang })
    for (const w of WIDTHS) {
      const dir = path.join(OUT, lang, String(w))
      fs.mkdirSync(dir, { recursive: true })
      const ctx = await (lang === 'de' ? browserDe : browser).newContext({ viewport: { width: w, height: w <= 430 ? 844 : 900 }, deviceScaleFactor: 1, locale: lang === 'de' ? 'de-DE' : 'en-US' })
      for (const [name, hash] of pages) {
        if (ONLY && !ONLY.test(name)) continue
        // a fresh tab per screen, so the breadcrumb trail is the one of a page opened directly
        const one = await ctx.newPage()
        one.on('pageerror', (e) => report.push(`${lang} ${w}: page error ${e.message}`))
        await one.goto(BASE + hash)
        await settle(one)
        if (await one.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)) report.push(`${lang} ${w} ${name}: scrolls sideways`)
        await one.screenshot({ path: path.join(dir, `${name}.png`) })
        await one.screenshot({ path: path.join(dir, `${name}--full.png`), fullPage: true })
        await one.close()
      }
      for (const [name, hash, steps] of dialogs) {
        if (ONLY && !ONLY.test(name)) continue
        const p = await ctx.newPage()
        p.on('pageerror', (e) => report.push(`${lang} ${w}: page error ${e.message}`))
        try {
          await p.goto(BASE + hash)
          await settle(p)
          await steps(p)
          await settle(p)
          await p.screenshot({ path: path.join(dir, `${name}.png`) })
        } catch (e) {
          report.push(`${lang} ${w} ${name}: ${e.message.split('\n')[0]}`)
        }
        await p.close()
      }
      await ctx.close()
    }
  }
  lang = 'en'
  await api(probe, 'PATCH', '/settings', { language: 'en' })
  fs.writeFileSync(path.join(OUT, 'report.txt'), (report.join('\n') || 'no problems') + '\n')
  console.log(report.join('\n') || 'no problems')
  await browser.close()
  await browserDe.close()
})().catch((e) => {
  console.error(e)
  process.exit(1)
})
