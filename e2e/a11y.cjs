// Automated accessibility checks (Phase 6, decision 5): axe-core (a test-only devDependency of frontend/,
// never in the app bundle) on the main screens, phone and computer, plus a touch-target check (44 × 44 px on
// a phone). This finds what a tool can find; it does not prove WCAG conformance. Manual checks are listed
// separately in docs/ux-redesign/RELEASE_READINESS.md.
// Usage: node e2e/a11y.cjs http://127.0.0.1:8796/ <out-dir>   (an app with sample data)
const { chromium } = require('playwright')
const fs = require('fs')
const path = require('path')

const BASE = process.argv[2] || 'http://127.0.0.1:8796/'
const OUT = process.argv[3] || 'e2e-out'
fs.mkdirSync(OUT, { recursive: true })
const AXE = fs.readFileSync(require.resolve('axe-core/axe.min.js', { paths: [path.join(__dirname, '..', 'frontend')] }), 'utf8')

const ROUTES = ['#/', '#/bikes', '#/maintenance', '#/rides', '#/inventory', '#/inventory?tab=consumables', '#/inventory?tab=shopping', '#/inventory?tab=records',
  '#/settings', '#/settings/general', '#/settings/rides', '#/settings/maintenance', '#/settings/workshop', '#/settings/backup', '#/settings/transfer', '#/settings/about', '#/settings/start-over', '#/todo']

;(async () => {
  const browser = await chromium.launch()
  const report = { routes: [], totals: {} }
  let serious = 0
  for (const [label, vp] of [['computer', { width: 1280, height: 900 }], ['phone', { width: 390, height: 844 }]]) {
    const page = await browser.newPage({ viewport: vp, ...(label === 'phone' ? { isMobile: true, hasTouch: true } : {}) })
    const bikes = await (await page.request.get(BASE + 'api/bikes')).json()
    const parts = await (await page.request.get(BASE + 'api/components')).json()
    const routes = [...ROUTES, ...(bikes[0] ? [`#/bikes/${bikes[0].id}`, `#/bikes/${bikes[0].id}?tab=components`] : []), ...(parts[0] ? [`#/inventory/${parts[0].id}`] : [])]
    for (const r of routes) {
      await page.goto(BASE + r)
      await page.waitForLoadState('networkidle')
      await page.waitForFunction(() => !document.body.innerText.includes('Loading'), null, { timeout: 8000 }).catch(() => {})
      await page.addScriptTag({ content: AXE })
      const res = await page.evaluate(async () => {
        // eslint-disable-next-line no-undef
        const out = await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } })
        return out.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.length, sample: v.nodes.slice(0, 3).map((n) => n.target.join(' ')) }))
      })
      // touch targets on a phone: buttons, links that look like buttons, inputs, selects (not links inside text)
      const small = label !== 'phone' ? [] : await page.evaluate(() => {
        const out = []
        for (const el of document.querySelectorAll('button, [role=button], input:not([type=hidden]), select, a.btn, nav a, .bottombar a')) {
          const box = el.getBoundingClientRect()
          if (!box.width || !box.height || getComputedStyle(el).visibility === 'hidden') continue
          // an invisible ::after that extends the button (shell.css) counts as part of the target
          const a = getComputedStyle(el, '::after')
          const ext = a.content !== 'none' && a.position === 'absolute' ? -(parseFloat(a.top) || 0) - (parseFloat(a.bottom) || 0) : 0
          const r = { width: box.width, height: box.height + Math.max(ext, 0) }
          if (el.closest('.no-touch-check')) continue
          if (el.matches('input[type=checkbox], input[type=radio]')) {
            const lab = el.closest('label')
            const lr = lab ? lab.getBoundingClientRect() : r
            if (lr.height >= 44 || (lab && lr.height >= 24 && lr.width >= 44)) continue
          }
          if (r.height < 44 && r.width < 44) out.push(`${el.tagName.toLowerCase()}${el.className ? '.' + String(el.className).split(' ').join('.') : ''} ${Math.round(r.width)}×${Math.round(r.height)} "${(el.innerText || el.getAttribute('aria-label') || '').trim().slice(0, 30)}"`)
          else if (r.height < 44 && el.tagName !== 'A' && !el.closest('table')) out.push(`${el.tagName.toLowerCase()}${el.className ? '.' + String(el.className).split(' ').join('.') : ''} height ${Math.round(r.height)} "${(el.innerText || el.getAttribute('aria-label') || '').trim().slice(0, 30)}"`)
        }
        return [...new Set(out)].slice(0, 15)
      })
      for (const v of res) {
        report.totals[`${v.id} (${v.impact})`] = (report.totals[`${v.id} (${v.impact})`] ?? 0) + v.nodes
        if (v.impact === 'serious' || v.impact === 'critical') serious += v.nodes
      }
      report.routes.push({ view: label, route: r, violations: res, small_targets: small })
      console.log(`${label.padEnd(8)} ${r.padEnd(40)} axe: ${res.length ? res.map((v) => `${v.id}(${v.impact}×${v.nodes})`).join(', ') : 'none'}${small.length ? ` · small targets: ${small.length}` : ''}`)
    }
    await page.close()
  }
  fs.writeFileSync(path.join(OUT, 'a11y-report.json'), JSON.stringify(report, null, 1))
  console.log('totals', JSON.stringify(report.totals))
  console.log(serious ? `${serious} serious or critical findings` : 'no serious or critical findings')
  await browser.close()
})()
