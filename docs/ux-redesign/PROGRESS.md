# Redesign progress

| Phase | Status | PR | Approved by Dirk |
|---|---|---|---|
| 0 Discovery and planning | Done | #75 | 2026-12-06, all recommendations |
| 1 Foundation | **Done, waiting for review** | #75 | |
| 2 Daily work (Home, Maintenance, logging, incidents) | not started | | |
| 3 Rides | not started | | |
| 4 Workshop (Bikes, Bike, Groupset, Part, part changes) | not started | | |
| 5 Inventory and records | not started | | |
| 6 Settings, print, final regression | not started | | |

## Phase 0 (2026-12-06)

**Done:** read the redesign spec, the GUI handover and its screenshots, the project guide and style notes;
analysed `frontend/src` (routes, tabs, query parameters, 49 dialogs, 9 native confirmations, 8 in-place
forms, CSS, tests); wrote `IMPLEMENTATION_PLAN.md`, `FEATURE_INVENTORY.md`, `DESIGN_SYSTEM.md`,
`DESIGN_DECISIONS.md` and this file.

**Baseline test results on main `1de77e2`** (cloud Linux, Python 3.13, Node with Playwright Chromium):

| Check | Result |
|---|---|
| `pytest -q backend/tests` | 356 passed |
| `npx tsc -b` | OK |
| `npx eslint .` | OK |
| `npx vite build` | OK |
| `node e2e/smoke.cjs` (fresh data dir, `--no-sample`) | 191/191 passed |

No baseline failures. Baseline screenshots: the 222 images of the GUI handover pack
(project files `bike-log/gui-handover/screenshots/`, English, 1280 px and 390 px). German baseline
screenshots and the extra widths are taken by `e2e/screens.cjs` at the start of Phase 1 before any change.

**Result:** plan approved by Dirk on 2026-12-06 with all recommendations (D-01 … D-08).

## Phase 1: foundation (2026-12-06)

**What changed (frontend only; no backend, API or data change):**

- **Design tokens** in `frontend/src/styles/tokens.css`: light grey page, white surfaces, deeper orange
  `#C2410C` (D-03), navy brand, status colours with tinted backgrounds, type scale, spacing, radius, shadows.
  The old token names (`--ink`, `--muted`, `--line` …) are aliases, so every screen took the new look at once.
- **CSS split into layers** (`@layer tokens, base, pages, components, shell, print`): `base.css`,
  `components.css` (buttons, badges, chips, tabs, tables, cards, stats, dialogs, confirm, menu,
  breadcrumbs, states), `shell.css` (app frame), `pages.css` (screen rules moved unchanged, to be
  rewritten screen by screen), `print.css`. `index.css` only imports them.
- **App frame** (`App.tsx`): top bar Home · Bikes · Maintenance · Rides · Inventory with Settings at the
  right (D-01, D-04); phone: header with the section name and a Settings gear (D-07), bottom bar with five
  outline icons; version number moved out of the bar (it stays in Settings → Diagnostics); compact
  sample-data notice; red version-mismatch bar kept; skip link; toast in a live region.
- **Icons**: `components/ui/Icon.tsx`, 26 outline icons copied from Lucide (ISC), no new package (X-01).
- **Dialogs** (`Sheet` in `components/ui.tsx`): the button at the bottom now shows what it does (e.g.
  "Save", "Add ride", "Close incident") instead of "OK" (D-02); focus moves into the dialog, Tab stays
  inside, focus returns afterwards; Escape = Cancel; still no close on an outside click; new explicit
  `primaryAction` prop for dialogs migrated in later phases (old automatic mode kept until then).
- **Own confirmation dialog** (`components/ui/confirm.ts` + `ConfirmHost.tsx`) instead of the browser's
  pop-ups: all 9 `window.confirm` and the 1 `window.prompt` replaced (discard input, delete bike/part/log
  entry, remove note/broken spoke, restore backup, import export, disconnect Strava, undo work session).
  Each names the object and consequence; Cancel is focused; destructive ones are red.
- **Phones**: 44 px buttons, 16 px text in fields (no zoom on iPhone), tabs in one scrollable row instead
  of several rows.
- German for every new text (32 entries); 13 German entries that are no longer used removed.
- `e2e/screens.cjs`: screenshots of 27 screens and 3 dialogs at 390/768/1024/1440/1920 px (German at 390
  and 1440) plus a sideways-scroll check at 320 px.

**Tests:**

| Check | Result |
|---|---|
| `pytest -q backend/tests` | 356 passed |
| `tsc -b`, `eslint .`, `vite build` | OK (no warnings from eslint) |
| `scripts/i18n_check.py` | 0 missing German |
| `e2e/smoke.cjs` | 191/191 |
| `e2e/export_import.cjs` | 3/3 |
| `e2e/sample.cjs` | all passed |
| `e2e/screens.cjs` overflow at 320 px | none (before: German Inventory was 331 px wide) |

Test changes (same strength, adapted to the new dialogs): browser `dialog` handlers replaced by a
`confirmYes()` helper that presses the app's own confirmation; phone check looks for `.bottombar`;
sample check follows the new banner link "Start with your own bikes".

**Screenshots:** project files `bike-log/ux-redesign/phase-1/` (before | after pairs at 390 and 1440 px,
three German phone pairs, and a zip with all "after" screens). Note: the "before" pictures show a red
"screens built from an older state" bar; that is an artefact of how the old build was started for the
pictures, not part of the app.

**Self-review (fixed):** tabs wrapped into two or three rows on phones (now one scrollable row); the "✓"
on a selected chip was read as part of its name by screen readers (now decorative only).

**Known, left for later phases on purpose:** reminder rows still have three equal buttons (Phase 2);
the rides table is still a squeezed table on phones (Phase 3); the bike header still shows odometer and
shifting before tasks, and many tabs (Phase 4); Inventory's nine tabs (Phase 5); dialog buttons say
"Save" where the form says "Save" (they become "Log hot wax" etc. when each form moves to `primaryAction`).

## Phase 2: daily work (P0 + P1) and bike photos (2026-12-06)

Dirk's review of phase 1: conditionally approved; phase 2 = P0 (mobile rides) + P1 (garage overview, task
rows, one Log action, "Record maintenance"). Wireframes shown first (/mnt/project-files/bike-log/ux-redesign/
phase-2-wireframes/); Dirk's answers: German "Wartungsarbeit erfassen"; explanations two lines as the spec
says; bike photo wanted now (backend change approved: DECISIONS 156); PR 75 merged.

Done:
- Home: page head (Print to-do list, Record maintenance), garage cards (photo, overdue / due / open
  incidents, km small), Needs attention (max 5, link to Maintenance), Open incidents, Coming up (+ "n need a
  first entry" link), then rides, shopping list, chains, brakes. Snoozed / first entry / up to date: Maintenance.
- Task rows (everywhere: Home, Maintenance, bike page, part page): action, part · bike, urgency line from
  `remaining_km` / `days_left`, two-line why + more, one Log (or Swap / Wax / Replace), ⋯ menu. Phone hides
  the status badge where the urgency line says the same.
- Maintenance: To do / Service log tabs, bike picker + chips with counts, grouped by bike, `?show=` links.
- Rides: phone activity list by month (≤ 760 px), Select / Done mode with a selection bar (fixed at the
  bottom on phones, replacing the tabs), desktop bike cell is a button that becomes the picker, chips for
  All rides / To review / No bike / Removed rides (old `?tab=` links work).
- Bike photo: bike page Add / Change / Remove photo; shown on garage cards, Bikes list, bike page.

Tests: pytest 365 passed (9 new in test_bike_photo.py, upgrade tests include migration 0026); tsc, eslint,
vite build clean; i18n 0 missing; e2e smoke 197/197 (new: urgency line, no pickers until clicked, no tick
boxes until Select, phone activity list and select bar); sample all passed; export_import all passed.
Screenshots 390 / 768 / 1440 in EN and DE (Home, Maintenance, Rides, Rides select mode, task ⋯ menu,
bike page): /mnt/project-files/bike-log/ux-redesign/phase-2/. No horizontal overflow on any of them.

Known gaps / next: incident rows still the phase-1 look (P3); bike and part pages beyond the photo (P2);
Bikes list still shows prices (D-08, P2); PHP version has no photos.

### Phase 2 finishing (Dirk's review, 2026-12-06 evening)

Approved with corrections; done: phone filter sheet (FilterBar), task rows action → part · bike → urgency +
measurement with the calculation folded, safety checks first, Home summary counts + 3 tasks + incident ⋯ menu,
tablet rides list (≤ 1024 px) and a clearer selection bar, German wording shorter, bike breadcrumb, Snoozed
screenshot (the script snoozes one reminder on a scratch copy). Tests: e2e smoke 199/199, sample and
export/import pass, i18n 0 missing. Screens: /mnt/project-files/bike-log/ux-redesign/phase-2b/.

## Phase 3: bike workspace and part pages (2026-12-06)

Wireframes approved by Dirk 2026-12-06 23:22 with refinements (compact header off Overview, no FAB over
content, collapsible groups + attention filter, keep state on back, chain page as the blueprint, 3-chain
scenario, recording and replacement rules, safety via existing severity only).

Done:
- Bike page: 5 sections (Overview, Components, Rides and incidents, Service history, Costs), old `?tab=`
  values mapped; full header on Overview, compact elsewhere; ⋯ menu: Edit bike (odometer, shifting, photo),
  photo, Print to-do list, Retire or delete…; new bike without parts: "Set up the parts" card.
- Overview: parts that need work (safety first, 4 + "Show all"), all reminders folded, open incidents,
  chain on the bike with quick jobs, part-group tiles with status, recently done.
- Components: grouped list with depth, status pill and km per part, group summaries with counts, "Needs
  attention" filter (`?show=attention`), state and scroll kept, one Change parts menu (with reasons for
  disabled items), chain rotation below.
- Part page: header with where/stats, Record card first (due jobs, then routine), Service status, then the
  type cards (tire and tube, charging, repairs, chain, spokes), service history, details (brand/model,
  tire setup, pressure, price, serial, warranty, compatibility) and the folded history cards. Everything
  else in the ⋯ menu.
- Chain rotation: one row per chain (own km, wax state, wear), Put on with a km preview, empty state.
- Log sheet: due chips, preselected due parts, tick list per part, required fields visible, More details
  folded, open reminders for this job, action-named save, busy guard, status in the success message.
- Replace: live "What happens" (dry run), new vs one you already have, backdating hint, `Replace {label}`.

Tests: pytest 365 passed; tsc, eslint, vite build clean; i18n 0 missing; e2e smoke 199/199 (updated to
the new places: Change parts menu, ⋯ menus, part groups, spokes and pressure on part pages, Edit bike);
sample all passed; export_import all passed.

Limitations / not done: the log sheet's reminder preview lists open reminders, it is not a server dry run;
group tiles count parts with reminders only; PHP version unchanged; Inventory pages are Phase 4/5.

