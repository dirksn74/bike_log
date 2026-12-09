# Release readiness: UX redesign (phases 0–6)

State of the redesign after Phase 6 and its finishing round, on branch `claude/project-thread-uyg6vf`
(PR 79, 2026-12-08). Phase 6 is conditionally approved and 0.4.0 accepted in principle. This is a readiness
report, **not a release**: no version bump, no installer and no published release without Dirk's explicit
OK. The Windows build and acceptance steps for his PC are in RC_ACCEPTANCE.md.

Results are kept apart on purpose: what a machine checked, what a person checked by looking, what is known
not to work or not tested, what blocks a release, and what only Dirk can check on his own PC.

## 1. Automated checks (all run on throwaway data in the cloud container)

| Check | Command | Result |
|---|---|---|
| Backend tests (incl. data-integrity harness, upgrade fixtures, rule scopes, Changes in German) | `cd backend && python -m pytest -q` | 437 passed (408 before the finishing round; +29 product JSON round trip, crash wording EN/DE) |
| Rollback with the previous version's own code | `python scripts/check_rollback.py` | all PASS |
| Type check, lint, build | `cd frontend && npx tsc -b && npx eslint . && npx vite build` | OK |
| German texts | `python scripts/i18n_check.py` | 0 missing, 0 unused (frontend 2,167 texts, backend 1,068) |
| End-to-end smoke (whole app, English) | `node e2e/smoke.cjs <fresh --no-sample app>` | 254/254 passed |
| Sample data run | `node e2e/sample.cjs <sample app>` | all passed (now also: the crash check says "Inspect before the next ride") |
| Full export → import | `node e2e/export_import.cjs <fresh --no-sample app>` | all passed |
| Print (real A4 PDFs, EN + DE, safety first, filters, page numbers, "continued") | `node e2e/print.cjs <fresh --no-sample app>` | 16/16 passed (EN + DE PDFs) |
| Accessibility, automated (axe-core 4, WCAG 2.0/2.1 A+AA and 2.2 AA rules) on 24 screens, computer and phone | `node e2e/a11y.cjs <sample app>` | no serious or critical findings (before the fixes: 31 nodes in 4 rules: name/label mismatch on the ride bike buttons, two small `<summary>` targets, an unfocusable scroll area) |
| Touch targets on a phone (≥ 44 px to the finger) | same script | 0 targets under 44 px (before: at least 50 buttons and selects 28–36 px high) |
| Keyboard and zoom (browser-assisted manual checks, see section 2) | `node e2e/keyboard.cjs <sample app>` | 81/81 passed |

What the data-integrity harness covers (DECISIONS 166): every stored row, attachment file hashes and
references, receipt references, effective rules, km per part, chain histories, stock and shopping states,
all at a fixed date (2026-12-01 12:00) and time zone (Europe/Berlin), compared before and after: restart,
migrations 0026–0028 down and up (on a copy), backup → restore, database-only restore on a "new computer"
without the photo files, full export imported into a separate empty data folder, an import interrupted while
copying files (nothing half done), refused/foreign files (nothing changes), restore while a Strava sync runs,
credentials never in a backup, export, diagnostics log or screenshot.

## 2. Manual checks (looked at by Claude in screenshots and PDFs, not by a tool)

- Settings in all categories, EN and DE, at 390, 768 and 1440 px, incl. save bar, leave question, rule edit
  dialog and the backup ⋯ menu (phase-6/screens/).
- Printed to-do list PDFs EN/DE: short (sample), long (large inventory, 6 pages), one bike, empty, nothing
  open, only checks without history (phase-6/pdf/).
- German wording of the new screens (no English left in German screens apart from user values and sample
  names, which are never translated).
- Backup, export and Start over wording read side by side in EN and DE against docs/BACKUP_AND_EXPORT.md
  (DECISIONS 173): "database backup" = every record, receipt references included, no attachment files;
  "full export" = records + attachment files (bike photos, files put into attachments/ by hand) + CSV copy,
  without the Strava login, logs and older backups. Nothing calls a database backup a "full backup" or a
  full export "everything".

### Keyboard, focus and zoom (2026-12-08, Dirk's item 4)

Done in a real Chromium, driven by keyboard events only (`e2e/keyboard.cjs`, 81 checks, report and
screenshots in phase-6/a11y-manual/). What each check means, and what it found:

| Area | What was checked | Result |
|---|---|---|
| Tab order | 30 Tab presses on Home, a bike page, Maintenance, Rides, Inventory, Settings → General, Print to-do list: the first stop is "Skip to content" / the header, then the page from top to bottom | pass on all 7 screens |
| Visible focus | every Tab stop has a 2 px focus ring (search fields: the framed box gets it) and is scrolled into view | pass |
| Dialogs | opened with Enter: focus moves into the dialog, Tab and Shift+Tab stay inside (25 presses each), Escape closes it, focus returns to the button that opened it | pass |
| Confirmations | Cancel has focus first, Escape answers Cancel | pass |
| ⋯ menus | before: opening by keyboard left focus on ⋯, arrow keys did nothing, and Tab out left the menu open over the page. **Fixed** (MoreMenu.tsx): Enter / Space / ↓ opens with focus on the first item, ↑ ↓ Home End move, Tab out closes, Escape closes and returns focus to ⋯; after choosing an item, a dialog it opens returns focus to ⋯ | pass after the fix |
| Settings save bar | a change typed by keyboard shows the bar; Tab reaches Discard and Save; Discard puts the saved value back; typing the saved value again hides the bar; Save by keyboard stores the value (time zone round trip) | pass |
| 200 % zoom | a 1280 px window at 200 % (640 CSS px): Home, bike page, Maintenance, Rides, Inventory, Settings, Maintenance rules, Backup: no sideways scrolling, no clipped text; a dialog keeps its buttons on screen and scrolls its content | pass |
| 200 % text size | the same screens at 1280 px with the root font size doubled | pass |

Still **not done** (documented follow-ups, not blockers): a screen-reader pass with NVDA (Windows) or
VoiceOver (iPhone), and Windows high-contrast mode. The ⋯ menus are announced as menus but their items are
plain buttons (no menuitem roles); a screen-reader pass should decide whether that needs changing. The axe
results do not mean the app conforms to WCAG; they only mean the tool found nothing serious.

## 3. Known limitations (accepted or to decide)

- **Strava** is tested only against a fake Strava; the real connection is still untested.
- **PHP web version** is out of scope and unchanged.
- **Performance with a large inventory** (4 bikes, ~130 parts, 50 products, 20 own shopping items):
  `/api/overview` takes about 1.0 s in the container; a screen opened and reloaded took 0.6–3.0 s in total (headless Chromium, container). Phase 6 added no server
  work except the read-only rule details (`/api/rules` 9 ms). The reminder calculation itself was not
  changed or optimised.
- **PDF text layer**: the first copy of a section's "(continued)" header is hidden under the section title on
  paper but still in the PDF's text (copy-paste or search shows it once more).
- **Page numbers and running header** use CSS page margin boxes: Chrome/Edge (current versions) print them;
  other browsers may print without them. Bike Log opens in the default browser.
- **Explanations in the print** are the full reminder explanations; long ones make the list longer.
- **Product JSON import** (decided by Dirk 2026-12-08: keep, with limits; DECISIONS 171): a file that says
  it was exported by Bike Log keeps spec values that do not fit the template, with a warning. The marker is
  not trusted: only template conformity is relaxed, every structural, type, identity and size check stays,
  and a refused file imports nothing. Exact list in docs/BACKUP_AND_EXPORT.md → Product JSON.
- **Receipts** are text references ("Receipt or reference"), not files. Bike Log has no receipt upload. A
  file put into `attachments/` by hand travels with a full export (checked byte for byte), not with a
  database backup.
- A **.db backup holds records only**: no photo files, no Strava login. Only the full export recovers a lost
  computer. Said in the app and in docs/BACKUP_AND_EXPORT.md.

## 4. Blockers

- None found. Any reproducible data loss would be a blocker; the harness found none after the three fixes
  (DECISIONS 166).

## 5. Checks that need Dirk's own PC

All of these are written out step by step, with the exact PowerShell commands, in **RC_ACCEPTANCE.md**.
The new build runs only on a copy of the data folder; the production database is never opened by it.

1. Build with `packaging\build.ps1` (without `-Install`) and start `dist\BikeLog\BikeLog.exe --data-dir
   <copy>`; the app must upgrade the copy, make its pre-upgrade backup and show everything as before (bikes,
   km per part, photos, rules, stock).
2. Rollback once with the installed previous version on its own copy.
3. Print the to-do list from Chrome/Edge on his printer (A4) and check the header, page numbers and tick boxes.
4. Strava: connect and sync with the real account.
5. Settings → Backup and restore → Full export (zip), then import it into a second, empty data folder
   (`BikeLog.exe --data-dir D:\temp\bikelog-test`) and check photos and records.
6. German screens with real data (names and notes stay as typed).

## 6. Outstanding decisions

- Release: version 0.4.0 is accepted in principle. Changing the version, the release notes and the public
  installer wait for Dirk's explicit OK after the RC acceptance checklist (RC_ACCEPTANCE.md) is done.
- No further feature phase is planned.
