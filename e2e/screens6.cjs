// Phase 6 screenshots: Settings categories, save bar, rules, backup menu, print preview; EN/DE, 390/768/1440.
// Usage: node e2e/screens6.cjs http://127.0.0.1:8796/ <out-dir>   (a COPY of a sample data dir; the language
// setting is switched and put back to English)
const { chromium } = require('playwright')
const fs = require('fs')
const BASE = process.argv[2] || 'http://127.0.0.1:8796/'
const OUT = process.argv[3] || 'screens6'
fs.mkdirSync(OUT, { recursive: true })
const CATS = ['general', 'rides', 'maintenance', 'workshop', 'backup', 'transfer', 'diagnostics', 'about', 'start-over']
;(async () => {
  const b = await chromium.launch()
  for (const lang of ['en', 'de']) {
    for (const w of [390, 768, 1440]) {
      const p = await b.newPage({ viewport: { width: w, height: w === 390 ? 844 : 1000 }, deviceScaleFactor: 1 })
      const tok = async () => { await p.goto(BASE); return p.locator('meta[name="bikelog-token"]').getAttribute('content') }
      const t = await tok()
      await p.request.patch(BASE + 'api/settings', { headers: { 'X-BikeLog-Token': t }, data: { language: lang } })
      const shot = async (name, full = true) => p.screenshot({ path: `${OUT}/${lang}-${w}-${name}.png`, fullPage: full })
      const go = async (hash) => { await p.goto(BASE + hash); await p.reload(); await p.waitForLoadState('networkidle'); await p.waitForTimeout(500) }
      await go('#/settings'); await shot('settings')
      for (const c of CATS) { await go(`#/settings/${c}`); await shot(`settings-${c}`) }
      // save bar while something is unsaved
      await go('#/settings/general')
      await p.locator('input[list="tz-list"]').fill('Europe/London'); await p.waitForTimeout(200); await shot('savebar', false)
      await p.locator('.savebar .btn').first().click()
      // leave question
      await p.locator('input[list="tz-list"]').fill('Europe/Paris')
      await p.locator('.breadcrumbs a').first().click(); await p.waitForTimeout(300); await shot('leave-question', false)
      await p.locator('.sheet.confirm .btn').first().click().catch(() => {})
      await p.locator('.savebar .btn').first().click().catch(() => {})
      // rules: a group open, the edit sheet
      await go('#/settings/maintenance')
      await p.locator('details.interval-group summary').first().click(); await shot('rules-open')
      await p.locator('li[data-rule] .btn').first().click(); await p.waitForTimeout(300); await shot('rule-edit', false)
      await p.keyboard.press('Escape')
      // backup row menu
      await go('#/settings/backup')
      await p.locator('.backup-table .menu-wrap > button').first().click(); await p.waitForTimeout(200); await shot('backup-menu', false)
      // print preview
      await go('#/todo'); await shot('todo-preview')
      await p.close()
    }
  }
  const p = await b.newPage(); await p.goto(BASE)
  const t = await p.locator('meta[name="bikelog-token"]').getAttribute('content')
  await p.request.patch(BASE + 'api/settings', { headers: { 'X-BikeLog-Token': t }, data: { language: 'en' } })
  await b.close()
})()
