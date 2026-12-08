// Keyboard and zoom checks (Phase 6 finishing, Dirk 2026-12-08 item 4). Browser-assisted "manual" checks:
// Tab order and visible focus on the main screens, dialog focus trap and focus return, ⋯ menus by keyboard,
// Settings save and discard by keyboard, 200 % zoom and 200 % text size without lost content.
// It does not replace a screen reader test (NVDA / VoiceOver) or Windows high contrast; see RELEASE_READINESS.
// Usage: node e2e/keyboard.cjs http://127.0.0.1:8796/ <out-dir>   (an app with sample data, English)
const { chromium } = require('playwright')
const fs = require('fs')

const BASE = process.argv[2] || 'http://127.0.0.1:8796/'
const OUT = process.argv[3] || 'e2e-out'
fs.mkdirSync(OUT, { recursive: true })
const results = []
const check = (name, ok, detail = '') => {
  results.push({ name, ok, detail })
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' :: ' + detail : ''}`)
}

async function ready(page, route) {
  await page.goto('about:blank') // a real page load: focus starts at the top as after opening the app
  await page.goto(BASE + route)
  await page.waitForLoadState('networkidle')
  await page.waitForFunction(() => !document.body.innerText.includes('Loading'), null, { timeout: 8000 }).catch(() => {})
}

// what has focus, and whether it is visibly marked (outline or box-shadow differs from the unfocused state)
const focusInfo = (page) => page.evaluate(() => {
  const el = document.activeElement
  if (!el || el === document.body) return null
  const cs = getComputedStyle(el)
  const marked = (c) => (c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) >= 2) || (c.boxShadow && c.boxShadow !== 'none')
  // a search field inside a framed box marks the box (.inv-search:focus-within)
  const ring = marked(cs) || (el.parentElement && el.parentElement.matches(':focus-within') && marked(getComputedStyle(el.parentElement)))
  const r = el.getBoundingClientRect()
  const name = (el.getAttribute('aria-label') || el.innerText || el.getAttribute('title') || el.value || el.tagName).trim().replace(/\s+/g, ' ').slice(0, 40)
  return { tag: el.tagName.toLowerCase(), name, ring: !!ring, top: Math.round(r.top + scrollY), left: Math.round(r.left), inView: r.bottom > 0 && r.top < innerHeight, inDialog: !!el.closest('[role=dialog],[role=alertdialog]'), inMenu: !!el.closest('[role=menu]') }
})

async function tabWalk(page, n) {
  const seen = []
  for (let i = 0; i < n; i++) {
    await page.keyboard.press('Tab')
    const f = await focusInfo(page)
    if (f) seen.push(f)
  }
  return seen
}

;(async () => {
  const browser = await chromium.launch()
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
  const bikes = await (await page.request.get(BASE + 'api/bikes')).json()

  // 1. Tab order and visible focus on the main screens
  for (const route of ['#/', `#/bikes/${bikes[0].id}`, '#/maintenance', '#/rides', '#/inventory', '#/settings/general', '#/todo']) {
    await ready(page, route)
    await page.evaluate(() => { document.activeElement?.blur(); window.scrollTo(0, 0) })
    const seen = await tabWalk(page, 30)
    const noRing = seen.filter((f) => !f.ring)
    check(`focus visible on every Tab stop ${route}`, seen.length > 5 && noRing.length === 0, noRing.slice(0, 4).map((f) => `${f.tag} "${f.name}"`).join(', '))
    check(`focused element scrolled into view ${route}`, seen.every((f) => f.inView), seen.filter((f) => !f.inView).slice(0, 3).map((f) => f.name).join(', '))
    // reading order: the header comes first, then the page; within the page Tab never jumps back up a lot
    const first = seen[0]?.name ?? ''
    check(`first Tab stop is the skip link or the header ${route}`, /skip|bike log|home/i.test(first), first)
    let back = 0
    for (let i = 1; i < seen.length; i++) if (seen[i].top < seen[i - 1].top - 300) back++
    check(`Tab order follows the page top to bottom ${route}`, back <= 1, `${back} big jumps back up`)
  }

  // 2. Dialog: focus moves in, Tab stays in, Escape closes, focus returns to the opener
  await ready(page, '#/')
  const opener = page.getByRole('button', { name: /^Log\b/ }).first()
  await opener.focus()
  await page.keyboard.press('Enter')
  await page.waitForSelector('.sheet', { timeout: 5000 })
  await page.waitForTimeout(100)
  let f = await focusInfo(page)
  check('dialog: focus moves into the dialog', !!f?.inDialog, f?.name)
  const walk = await tabWalk(page, 25)
  check('dialog: Tab stays inside (25 presses)', walk.every((x) => x.inDialog), walk.filter((x) => !x.inDialog).map((x) => x.name).join(', '))
  await page.keyboard.down('Shift')
  const back = await tabWalk(page, 25)
  await page.keyboard.up('Shift')
  check('dialog: Shift+Tab stays inside', back.every((x) => x.inDialog))
  await page.keyboard.press('Escape')
  await page.waitForTimeout(150)
  // Escape may ask "Discard what you entered?" if a field was preselected and changed: answer Discard
  if (await page.locator('[role=alertdialog]').count()) await page.keyboard.press('Escape')
  await page.waitForTimeout(150)
  f = await focusInfo(page)
  check('dialog: Escape closes it', (await page.locator('.sheet').count()) === 0)
  check('dialog: focus returns to the button that opened it', /^Log\b/.test(f?.name ?? ''), f?.name)

  // 2b. Confirmation: Cancel focused first, Enter on it keeps everything
  await ready(page, '#/settings/backup')
  const restore = page.locator('.menu-wrap button[aria-haspopup=menu]').first()
  if (await restore.count()) {
    await restore.focus()
    await page.keyboard.press('Enter')
    await page.waitForTimeout(100)
    f = await focusInfo(page)
    check('⋯ menu: opening by keyboard puts focus on the first item', !!f?.inMenu, f?.name)
    await page.keyboard.press('ArrowDown')
    const f2 = await focusInfo(page)
    check('⋯ menu: arrow keys move between items', !!f2?.inMenu && f2.name !== f?.name, `${f?.name} → ${f2?.name}`)
    await page.keyboard.press('Escape')
    await page.waitForTimeout(100)
    f = await focusInfo(page)
    check('⋯ menu: Escape closes it and focus returns to ⋯', (await page.locator('[role=menu]').count()) === 0 && /actions/i.test(f?.name ?? ''), f?.name)
    await page.keyboard.press('Enter')
    await page.waitForTimeout(100)
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    await page.waitForTimeout(100)
    check('⋯ menu: Tab past the last item closes it', (await page.locator('[role=menu]').count()) === 0)
    // the Restore item asks first: Cancel has focus, Escape answers no
    await restore.focus()
    await page.keyboard.press('Enter')
    await page.waitForTimeout(100)
    const item = page.locator('[role=menu] button', { hasText: /Restore/ }).first()
    if (await item.count()) {
      await item.focus()
      await page.keyboard.press('Enter')
      await page.waitForSelector('[role=alertdialog]', { timeout: 3000 })
      await page.waitForTimeout(100)
      f = await focusInfo(page)
      check('confirmation: Cancel is focused first', f?.inDialog && /cancel/i.test(f.name), f?.name)
      await page.keyboard.press('Escape')
      await page.waitForTimeout(150)
      check('confirmation: Escape cancels', (await page.locator('[role=alertdialog]').count()) === 0)
    }
  } else check('backup ⋯ menu present', false, 'no backups listed')

  // 3. Settings save and discard by keyboard
  await ready(page, '#/settings/general')
  const field = page.getByLabel(/Time zone/).first()
  await field.focus()
  const orig = await field.inputValue()
  await page.keyboard.press('ControlOrMeta+a')
  await page.keyboard.type('Europe/Paris')
  await page.keyboard.press('Escape') // close the suggestion list, if any
  await page.waitForTimeout(150)
  const bar = page.locator('.savebar')
  check('settings: a change by keyboard shows the save bar', await bar.isVisible())
  // Tab reaches Discard and Save
  let reached = { discard: false, save: false }
  for (let i = 0; i < 60 && !(reached.discard && reached.save); i++) {
    await page.keyboard.press('Tab')
    const g = await focusInfo(page)
    if (/^discard/i.test(g?.name ?? '')) reached.discard = true
    if (/^save/i.test(g?.name ?? '')) reached.save = true
  }
  check('settings: Tab reaches Discard and Save', reached.discard && reached.save, JSON.stringify(reached))
  await page.locator('.savebar button', { hasText: /^Discard/ }).focus()
  await page.keyboard.press('Enter')
  await page.waitForTimeout(200)
  if (await page.locator('[role=alertdialog]').count()) {
    await page.locator('[role=alertdialog] button:not(.confirm-cancel)').last().focus()
    await page.keyboard.press('Enter')
    await page.waitForTimeout(200)
  }
  check('settings: Discard by keyboard puts the saved value back', (await field.inputValue()) === orig && !(await bar.isVisible()))
  await field.focus()
  await page.keyboard.press('ControlOrMeta+a')
  await page.keyboard.type('Europe/Paris')
  await page.keyboard.press('Escape')
  await page.waitForTimeout(150)
  await page.keyboard.press('ControlOrMeta+a')
  await page.keyboard.type(orig)
  await page.keyboard.press('Escape')
  await page.waitForTimeout(150)
  check('settings: typing back to the saved value hides the save bar', !(await bar.isVisible()))
  // save by keyboard: change, Tab to Save, Enter; the value is stored; then put it back the same way
  for (const v of ['Europe/Paris', orig]) {
    await field.focus()
    await page.keyboard.press('ControlOrMeta+a')
    await page.keyboard.type(v)
    await page.keyboard.press('Escape')
    await page.locator('.savebar button', { hasText: /^Save/ }).focus()
    await page.keyboard.press('Enter')
    await page.waitForTimeout(400)
    const tz = (await (await page.request.get(BASE + 'api/settings')).json()).timezone
    check(`settings: Save by keyboard stores ${v}`, tz === v, tz)
  }

  // 4. 200 % zoom (a 1280 px window at 200 % = 640 CSS px) and 200 % text size
  const zoom = await browser.newPage({ viewport: { width: 640, height: 400 }, deviceScaleFactor: 2 })
  const text = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  await text.addInitScript(() => document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = '200%' }))
  for (const [label, p] of [['zoom 200 %', zoom], ['text 200 %', text]]) {
    for (const route of ['#/', `#/bikes/${bikes[0].id}`, '#/maintenance', '#/rides', '#/inventory', '#/settings', '#/settings/maintenance', '#/settings/backup']) {
      await ready(p, route)
      if (label === 'text 200 %') await p.evaluate(() => { document.documentElement.style.fontSize = '200%' })
      await p.waitForTimeout(100)
      const r = await p.evaluate(() => {
        const sw = document.documentElement.scrollWidth - document.documentElement.clientWidth
        // text that is cut off: an element whose content is wider than its box and hides the rest
        const cut = []
        for (const el of document.querySelectorAll('main *, header *, nav *')) {
          const cs = getComputedStyle(el)
          if (!el.childElementCount && el.innerText?.trim() && el.clientWidth > 2 && cs.clip !== 'rect(0px, 0px, 0px, 0px)' && cs.clipPath === 'none' && (cs.overflow === 'hidden' || cs.overflowX === 'hidden') && cs.textOverflow !== 'ellipsis' && el.scrollWidth > el.clientWidth + 2) cut.push(el.innerText.trim().slice(0, 25))
        }
        return { sw, cut: cut.slice(0, 5) }
      })
      check(`${label}: no sideways scrolling ${route}`, r.sw <= 1, `${r.sw}px`)
      check(`${label}: no clipped text ${route}`, r.cut.length === 0, r.cut.join(' | '))
    }
    await p.screenshot({ path: `${OUT}/${label.replace(/\W+/g, '-')}-settings-backup.png` })
    // a dialog at this size: its buttons can be reached
    await ready(p, '#/')
    if (label === 'text 200 %') await p.evaluate(() => { document.documentElement.style.fontSize = '200%' })
    const log = p.getByRole('button', { name: /^Log\b/ }).first()
    if (await log.count()) {
      await log.click()
      await p.waitForSelector('.sheet')
      const foot = await p.evaluate(() => {
        const b = document.querySelector('.sheet-foot')?.getBoundingClientRect()
        return b ? { top: b.top, bottom: b.bottom, h: innerHeight } : null
      })
      check(`${label}: dialog buttons stay on screen`, !!foot && foot.top >= 0 && foot.bottom <= foot.h + 1, JSON.stringify(foot))
      const body = await p.evaluate(() => { const b = document.querySelector('.sheet-body'); return b ? { sh: b.scrollHeight, ch: b.clientHeight, oy: getComputedStyle(b).overflowY } : null })
      check(`${label}: dialog content scrolls when it does not fit`, !!body && (body.sh <= body.ch + 1 || /auto|scroll/.test(body.oy)), JSON.stringify(body))
      await p.screenshot({ path: `${OUT}/${label.replace(/\W+/g, '-')}-dialog.png` })
    }
  }

  fs.writeFileSync(`${OUT}/keyboard-report.json`, JSON.stringify(results, null, 1))
  const failed = results.filter((r) => !r.ok)
  console.log(`\n${results.length - failed.length}/${results.length} keyboard and zoom checks passed`)
  await browser.close()
  process.exit(failed.length ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(2) })
