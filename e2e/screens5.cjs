// Phase 5 screenshots (Inventory, products, shopping list) for review, docs/ux-redesign/PROGRESS.md.
// Run against a COPY of a data directory with sample data (it snoozes, adds a bike and a spare part):
//   (cd backend && python -m bikelog --no-browser --port 8794 --data-dir <copy>)
//   node e2e/screens3.cjs http://127.0.0.1:8794/ <out-dir> [en|de|both]
// Writes <out>/<lang>/<width>/<name>.png at 390, 768 and 1440 px, plus <name>--full.png for pages, and
// <out>/report.txt (sideways scrolling, page errors). Sets the language back to English at the end.
const { chromium } = require('playwright')
const fs = require('fs')
const path = require('path')

const BASE = process.argv[2] || 'http://127.0.0.1:8794/'
const OUT = process.argv[3] || 'screens5-out'
const LANGS = (process.argv[4] || 'both') === 'both' ? ['en', 'de'] : [process.argv[4]]
const WIDTHS = (process.env.WIDTHS || '390,768,1440').split(',').map(Number)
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
  const MODE = process.env.SCREENS_MODE || 'sample'    // sample | empty | large
  const products = await api(probe, 'GET', '/products')
  const chainProd = products.find((p) => p.model === 'CN-M8100')
  if (MODE === 'sample' && chainProd) {
    // the Phase 5 scenario: keep 3 CN-M8100 chains, your own items (one ordered), a stock line item
    await api(probe, 'PATCH', `/products/${chainProd.id}`, { min_spares: 3 })
    const have = await api(probe, 'GET', '/shopping-items')
    if (!have.length) {
      await api(probe, 'POST', '/shopping-items', { description: 'Bar tape', qty: 1, notes: 'black, 3 mm' })
      const it = await api(probe, 'POST', '/shopping-items', { product_id: chainProd.id, qty: 1, notes: 'bike shop, Friday' })
      await api(probe, 'PATCH', `/shopping-items/${it.id}`, { status: 'ORDERED' })
      const line = (await api(probe, 'GET', '/consumables')).find((l) => l.tracking_mode === 'COUNTED')
      if (line) await api(probe, 'POST', '/shopping-items', { consumable_id: line.id, qty: 2 })
    }
  }
  // large: seed first with scripts/seed_large_inventory.py (≈100 parts, 50 products, 20 stock lines, 15 consumables, 20 items)
  const comps = await api(probe, 'GET', '/components')
  const prodId = chainProd?.id ?? (await api(probe, 'GET', '/products')).find((p) => p.min_spares)?.id ?? products[0]?.id
  const pads = products.find((p) => p.component_type === 'BRAKE_PADS')?.id

  const sections = [
    ['01-spares', '#/inventory'],
    ['02-spares-ready', '#/inventory?show=ready'],
    ['03-spares-needs-attention', '#/inventory?show=work'],
    ['04-chains-all', '#/inventory?show=all&type=CHAIN'],
    ['07-consumables', '#/inventory?tab=consumables'],
    ['08-shopping', '#/inventory?tab=shopping'],
    ['09-products', '#/inventory?tab=records'],
    ['10-part-history', '#/inventory?tab=records&seg=history'],
    ['11-part-life', '#/inventory?tab=records&seg=life'],
    ['12-changes-undo', '#/inventory?tab=records&seg=changes'],
    ['13-product-page', `#/inventory/products/${prodId}`],
  ]
  const pages = MODE === 'large' ? sections.map(([n, h]) => [`L${n}`, h]) : MODE !== 'sample' ? [
    [`50-${MODE}-spares`, '#/inventory'],
    [`51-${MODE}-consumables`, '#/inventory?tab=consumables'],
    [`52-${MODE}-shopping`, '#/inventory?tab=shopping'],
    [`53-${MODE}-products`, '#/inventory?tab=records'],
  ] : [
    ['01-spares', '#/inventory'],
    ['02-spares-ready', '#/inventory?show=ready'],
    ['03-spares-needs-attention', '#/inventory?show=work'],
    ['04-chains-all', '#/inventory?show=all&type=CHAIN'],
    ['05-spares-installed', '#/inventory?show=installed'],
    ['06-spares-out-of-use', '#/inventory?show=retired'],
    ['07-consumables', '#/inventory?tab=consumables'],
    ['08-shopping', '#/inventory?tab=shopping'],
    ['09-products', '#/inventory?tab=records'],
    ['10-part-history', '#/inventory?tab=records&seg=history'],
    ['11-part-life', '#/inventory?tab=records&seg=life'],
    ['12-changes-undo', '#/inventory?tab=records&seg=changes'],
    ['13-product-chain', `#/inventory/products/${prodId}`],
    ...(pads ? [['14-product-pads', `#/inventory/products/${pads}`]] : []),
    ['15-old-bookmark-service', '#/inventory?tab=service'],
    ['16-home-shopping', '#/'],
  ]
  const dialogs = MODE === 'large' ? [
    ['L20-add-menu-shopping', '#/inventory?tab=shopping', async (p) => p.locator('.add-menu > button').first().click()],
    ['L21-filter', '#/inventory', async (p) => { if (await p.locator('.inv-tools .fbutton').count()) await p.locator('.inv-tools .fbutton').click() }],
    ['L22-filter-active', '#/inventory?show=ready&type=CHAIN', async () => {}],
    ['L25-shopping-item-menu', '#/inventory?tab=shopping', async (p) => p.locator('.shop-mine .menu-wrap > button').nth(1).click()],
    ['L26-help-tip', '#/inventory', async (p) => p.locator('.help-tip > summary').first().click()],
    ['L27-receive-as-parts', '#/inventory?tab=shopping', async (p) => p.locator('.shop-mine li').filter({ has: p.locator('.st-info') }).first().locator('.btn-log').click()],
    ['L28-receive-into-stock', '#/inventory?tab=shopping', async (p) => p.locator('.shop-mine li').filter({ has: p.locator('a') }).first().locator('.btn-log').click()],
  ] : MODE !== 'sample' ? [] : [
    ['20-add-menu', '#/inventory', async (p) => p.locator('.add-menu > button').first().click()],
    ['21-filter', '#/inventory', async (p) => {
      if (await p.locator('.inv-tools .fbutton').count()) await p.locator('.inv-tools .fbutton').click()
      else await p.locator('.inv-tools select').first().focus()
    }],
    ['22-part-row-menu', '#/inventory', async (p) => p.locator('.inv-table .menu-wrap > button, .inv-list .menu-wrap > button').first().click()],
    ['23-counted-stock-menu', '#/inventory', async (p) => p.locator('.inv-counted .menu-wrap > button').first().click()],
    ['24-add-shopping-item', '#/inventory?tab=shopping', async (p) => {
      await p.locator('.add-menu > button').first().click()
      await p.getByRole('menuitem', { name: new RegExp('^' + T('Item to buy…').replace('…', '')) }).click()
      await p.locator('.sheet input').first().fill(lang === 'de' ? 'Kettenlehre' : 'Chain checker')
    }],
    ['25-shopping-item-menu', '#/inventory?tab=shopping', async (p) => p.locator('.shop-mine .menu-wrap > button').first().click()],
    ['26-receive-into-stock', '#/inventory?tab=shopping', async (p) => p.locator('.shop-mine li').filter({ has: p.locator('.st-warn') }).last().locator('.btn-log').click()],
    ['27-receive-as-parts', '#/inventory?tab=shopping', async (p) => p.locator('.shop-mine li').filter({ has: p.locator('.st-info') }).first().locator('.btn-log').click()],
    ['28-suggestion-menu', '#/inventory?tab=shopping', async (p) => p.locator('.shop-suggest .menu-wrap > button').first().click()],
    ['29-spares-to-keep', `#/inventory/products/${prodId}`, async (p) => p.locator('.product-min .btn-small').click()],
    ['30-add-part-of-product', `#/inventory/products/${prodId}`, async (p) => p.locator('.product-page .page-actions .btn-primary').click()],
    ['31-consumable-bought', '#/inventory?tab=consumables', async (p) => p.locator('.inv-list .inv-acts .btn:visible, td.act .btn:visible').first().click()],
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
