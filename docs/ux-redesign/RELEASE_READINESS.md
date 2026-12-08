# Release readiness: UX redesign (phases 0–6)

State of the redesign after Phase 6, on branch `claude/project-thread-uyg6vf` (2026-12-08). This is a
readiness report, **not a release**: no version bump, no installer and no published release without Dirk's
explicit OK.

Results are kept apart on purpose: what a machine checked, what a person checked by looking, what is known
not to work or not tested, what blocks a release, and what only Dirk can check on his own PC.

## 1. Automated checks (all run on throwaway data in the cloud container)

| Check | Command | Result |
|---|---|---|
| Backend tests (incl. data-integrity harness, upgrade fixtures, rule scopes, Changes in German) | `cd backend && python -m pytest -q` | 408 passed |
| Rollback with the previous version's own code | `python scripts/check_rollback.py` | all PASS |
| Type check, lint, build | `cd frontend && npx tsc -b && npx eslint . && npx vite build` | OK |
| German texts | `python scripts/i18n_check.py` | 0 missing, 0 unused (frontend 2,167 texts, backend 1,066) |
| End-to-end smoke (whole app, English) | `node e2e/smoke.cjs <fresh --no-sample app>` | 254/254 passed |
| Sample data run | `node e2e/sample.cjs <sample app>` | all passed |
| Full export → import | `node e2e/export_import.cjs <fresh --no-sample app>` | all passed |
| Print (real A4 PDFs, EN + DE, safety first, filters, page numbers, "continued") | `node e2e/print.cjs <fresh --no-sample app>` | 16/16 passed (EN + DE PDFs) |
| Accessibility, automated (axe-core 4, WCAG 2.0/2.1 A+AA and 2.2 AA rules) on 24 screens, computer and phone | `node e2e/a11y.cjs <sample app>` | no serious or critical findings (before the fixes: 31 nodes in 4 rules: name/label mismatch on the ride bike buttons, two small `<summary>` targets, an unfocusable scroll area) |
| Touch targets on a phone (≥ 44 px to the finger) | same script | 0 targets under 44 px (before: at least 50 buttons and selects 28–36 px high) |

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
- Keyboard: Escape closes ⋯ menus and dialogs (code, and the e2e rule-dialog check). The Tab order was not
  walked through by hand.
- **Not done:** a full screen-reader pass (NVDA / VoiceOver), zoom to 200 %, Windows high-contrast mode. The
  automated axe results do not mean the app conforms to WCAG; they only mean the tool found nothing serious.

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
- **Product JSON import** (decision for Dirk): a file exported by Bike Log itself (`exported_by.app ==
  "Bike Log"`) now keeps every spec value exactly as written, with a warning where it does not fit the
  template; before, such a file was refused as a whole. Files from scrapers stay strict. This is a backend
  behaviour change made as a fix; it can be reverted if Dirk prefers the strict behaviour.
- A **.db backup holds records only**: no photo files, no Strava login. Only the full export recovers a lost
  computer. Said in the app and in docs/BACKUP_AND_EXPORT.md.

## 4. Blockers

- None found. Any reproducible data loss would be a blocker; the harness found none after the three fixes
  (DECISIONS 166).

## 5. Checks that need Dirk's own PC

1. Build with `packaging\build.ps1` and install over the current version; the app must start on the existing
   data, make its pre-upgrade backup and show everything as before (bikes, km per part, rules, stock).
2. Rollback once (docs/BACKUP_AND_EXPORT.md → "Going back to the previous version") on a COPY of the data
   folder only.
3. Print the to-do list from Chrome/Edge on his printer (A4) and check the header, page numbers and tick boxes.
4. Strava: connect and sync with the real account.
5. Settings → Backup and restore → Full export (zip), then import it into a second, empty data folder
   (`BikeLog.exe --data-dir D:\temp\bikelog-test`) and check photos and records.
6. German screens with real data (names and notes stay as typed).

## 6. Outstanding decisions

- Keep or revert the lenient import of Bike Log's own product JSON (section 3).
- Release: version number (0.4.0 suggested: new features, no data format break) and timing — only after
  Dirk's review of this PR.
