# Redesign progress

Roadmap as agreed with Dirk on 2026-12-07 (use these names everywhere; the plan's original split into
"Daily work / Rides / Workshop" was changed while working: rides went into Phase 2, the bike and part
pages became Phase 3).

| Phase | Status | PR | Approved by Dirk |
|---|---|---|---|
| 0 Discovery and planning | Complete | #75 | 2026-12-06, all recommendations |
| 1 Design foundation | Complete | #75 | 2026-12-06 (conditionally; refinements in Phase 2) |
| 2 Home, maintenance and rides | Approved | #76 | 2026-12-06 22:43 |
| 3 Bicycles and components | Approved | #77 | 2026-12-07 06:43 (finishing refinements below) |
| 4 Maintenance workflows and finishing | Approved | #77 | 2026-12-07 09:56 (finishing refinements below) |
| 5 Inventory, spare parts and records | Conditionally approved; finishing (5b) built, waiting for review | (after #77) | 2026-12-07 16:10 (conditionally) |
| 6 Settings, printing and final regression | Planned | | |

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

### Phase 3 approval and finishing (2026-12-07)

Dirk approved Phase 3 on 2026-12-07 ("keep the design system and architecture, do not reopen approved
decisions"). Finishing done:
- Bike Overview in two columns from 1200 px (maintenance + incidents left, chain + part groups right);
  one column below, unchanged on phones.
- A part on a bike keeps the bike context: from the bike the trail is Bikes › bike › Components › part; opened
  directly (bookmark, new tab) the part page sets the same trail once it knows its bike (crumbs.ts `setHome`).
  Back returns to Components with groups and scroll as they were.
- "Already ridden before / Add km from before" left the part header: Details card line "Km from before Bike
  Log" + ⋯ menu ("Add km from before" or "Starting km").
- Chain rotation: on the bike, then waxed and ready, then needing work; button "Install" (German "Montieren";
  "Install" is "Montieren" everywhere). No change to rotation logic.
- Checks: "Overdue" badge + "due now" line → the line follows the status ("overdue", or "97 km overdue" for
  the liquid-wax window rule, with "397 of 250–300 km"). New unused parts: a NEW part starts at a known 0 km,
  so its reminders are OK with the full interval left ("0 km since new part … 1,000 km left"); a part with
  unknown history shows "insufficient information". German date fields and decimal comma tested (e2e, de-DE
  browser + German app). Service history Edit/Delete in a ⋯ menu per entry. Replace on a phone keeps "What
  happens" in view above the buttons (sticky).

## Phase 4: maintenance workflows (2026-12-07, approved 09:56)

Scope from Dirk: the generic Record maintenance dialog and a review of the remaining maintenance and
incident dialogs; component dialogs from Phase 3 are not redesigned again; no new backend preview (accepted
limitation).

Done:
- **Record maintenance** (components/LogMaintenance.tsx): "What did you do?" shows **Due now** (jobs due on
  this bike, with the due parts ticked), **Often / Suggested** (most logged on this bike or part, then the
  quick jobs; at most six) and **All actions (n)**, which opens a search field and the jobs grouped by kind
  (Inspections, Measurements, Wax and lube, Cleaning, Service, Repairs, Charging), each group folded. Picking a
  job folds the list to the job + **Change action**; then parts (tick / untick each), date, checklist,
  measurement, result, the open reminders for this job, and "More details" folded. No wizard: everything
  stays on one sheet.
- Required: an inspection needs its result (shown as buttons, not a dropdown); a measurement needs its value
  (decimal comma or point). The reason is shown above the buttons while Save is off.
- Save labels: "Save inspection", "Save measurement", "Save hot wax", "Save cleaning", "Save repair", "Save
  service", "Save charge" (German "Kontrolle speichern" …). Busy guard against double saves; a failed save
  keeps every entry; the dialog closes back where it was opened and that page reloads its status.
- Review of the other dialogs: Wax chains uses the same tick list as Record maintenance, no future date, "Then
  install on the bike"; Edit entry: one save at a time, "Save changes", measurement shown with the decimal
  comma in German, no future date. Close incident and Report incident were checked and kept (Phase 2 design).

Tests: e2e smoke 216/216 (17 new: two-column overview, direct-open breadcrumb, Components crumb, back keeps
folded groups, short pick list, choice folds the list, required result, "Save inspection", failed save keeps
entries, no double save, German placeholder/label/decimal + backdated date, backdated replacement preview and
history without overlap, chain order, Install keeps every chain's km and wax cycles).

Known limitations: the reminder preview in the log sheet lists open reminders (no server dry run, accepted);
"Often" is counted from the last 200 events of the bike or part; PHP version unchanged.


### Phase 4 approval and finishing (2026-12-07)

Dirk approved Phase 4 at 09:56 and asked for four small corrections, done before Phase 5:
- **Navigation context**: a part page opened from a bike keeps **Bikes** active in the top bar and phone tabs
  (the breadcrumb trail's first step decides, `crumbs.ts` setRoot/useRoot); opened from Inventory it keeps
  **Inventory**. Same part page in both cases.
- **Replace dialog on phones and tablets**: the sheet body scrolls on its own between a fixed header and
  footer; Cancel and Replace stay in view at 360×640, 390×420 (keyboard open, viewport
  `interactive-widget=resizes-content`) and 768×1024; "What happens" sticks above the buttons at most a quarter
  of the screen high and scrolls inside; while it recalculates it is dimmed and says "updating…"; with an error
  it says "No preview: see the message below." instead of staying on "Working it out…".
- **Several parts in one inspection or measurement**: the dialog says "This result is saved for all n ticked
  parts. If one of them looks different, untick it and record it on its own." (no multi-result editor).
- **Dates inside sentences** from the backend (spare chain "since hot wax on …", reminder explanations,
  forecasts, chain rotation, Print list) are shown in the normal date format (`datesIn` in format.ts). Unknown
  condition, unused parts and parts without maintenance requirements keep their own wording.

Tests: e2e smoke 223/223 (7 new: nav context from bike and from Inventory, Replace layout at 390×844,
360×640, 390×420 and 768×1024, multi-part note, no ISO dates in chain texts).


## Phase 5 (2026-12-07): Inventory, spare parts and records

Built after Dirk approved the wireframes and three backend extras at 10:54. Four separate commits, each
testable on its own: (1) core Inventory redesign (frontend), (2) spare states and "Preview: " translated in
the backend, (3) spares to keep per product (migration 0027), (4) your own shopping list items (migration
0028); then tests, docs and small layout fixes.

- **Inventory in four sections**: Spare parts, Consumables, Shopping list, Products and records; one Add
  menu (floating on phones); every old `?tab=` link redirects (DECISIONS 162). Phone: no repeated title, four
  short tabs (DE: Ersatzteile · Material · Einkauf · Produkte), compact counts that wrap, search and Filter
  on one row, filter chips in the filter sheet.
- **Spare parts**: readiness from existing state only; unknown condition never "Einbaubereit"; "ready" is
  not a compatibility check; counted stock (amounts) apart from individual parts (km).
- **Products and records**: product list with search, type filter and JSON export; product page with shared
  specs, each part with its own km, compatibility, costs, no product km; part history, part life, changes
  with Undo.
- **Spares to keep per product** (DECISIONS 163): eligible spares only; one shopping row per need where
  product, stock line and type minimums overlap.
- **Your own shopping list items** (DECISIONS 164): To buy → Ordered (↔) → Bought; ordering adds no stock;
  received once through the normal purchase; automatic suggestions in a separate dashed card; items shown on
  Home and on the printable to-do list.

Tests: pytest 385 (20 new: test_inventory_phase5, test_product_minimums, test_shopping_items, incl.
migration 0027/0028 upgrades and export/restore of the new data); e2e smoke 234/234 (11 new Phase 5
checks: old bookmarks, counted vs individual, product page with installed/repair/retired parts, product
minimum, suggestion to own list, duplicate refused, To buy/Ordered/back, Bought without product, receive
into stock once, phone 390 layout of all four sections); sample and export/import e2e pass; i18n 0
missing. Screenshots EN/DE 390/768/1440 (360 PNGs: sample, empty and large inventory) in
/mnt/project-files/bike-log/ux-redesign/phase-5/ (script e2e/screens5.cjs, `SCREENS_MODE=empty|large`).

Known limitations: lists stay client-side (server paging/search not approved); the product JSON export
does not carry "spares to keep" (personal setting; the full export does); a shopping item without a
product or stock line is ticked off without adding anything to the inventory; stock-line units come from
the stock line itself (sample data says "tubes" in German too); PHP version unchanged.

### Phase 5 review and finishing (5b, 2026-12-07)

Dirk conditionally approved Phase 5 at 16:10 (structure, data model, products, shopping workflow and the two
database additions approved) and asked for finishing refinements, all done (DECISIONS 165):
- **No floating Add**: on phones the Add menu is in the header next to Settings ("+ ▾" below 370 px).
- **One Add for the shopping list** (Add → Item to buy…); clearer words: Ordered, on its way → Received… /
  Bought… → Received; Cancel order; Done, nothing to add to the inventory. Logic unchanged.
- **Phone navigation**: section tabs and Products and records parts never cut off (4 columns, 2 × 2 grid);
  Filter button shows only "Filter" and how many are set, a "Showing: …" line says what.
- **Dialogs** one field per row up to 430 px (Add part, receive as parts, receive into stock, own item).
- **Help tips** (i) instead of repeated sentences; **German units** (Stück, Satz, Schläuche), "50 g".
- **Large inventory**: `scripts/seed_large_inventory.py` (100 parts, 50 products, 20 stock lines, 15
  consumables, 20 own items, 14 suggestions with product / stock-line / type overlaps).

Tests: pytest 386 (new test_large_inventory: no product, stock line or type asked twice; buying exactly the
suggested amounts empties the list and adds stock exactly once; a second receipt is refused); e2e smoke
234/234; sample and export/import pass; i18n 0 missing. Screenshots EN/DE at 320, 360, 390, 768 and 1440
(sample, empty and large inventory; 810 PNGs, none scrolls sideways) in
/mnt/project-files/bike-log/ux-redesign/phase-5b/.

Remaining limitations: lists stay client-side (no server paging, as decided; 100 parts render without
delay); seed names in the large screenshots are English test data (user values are never translated);
Products and records' "Changes" texts are long sentences from the backend; the PHP version is unchanged.

## Phase 6 (2026-12-08): Settings, print, data integrity, final review

Plan and wireframes approved by Dirk on 2026-12-08 16:31 with all seven decisions and their conditions
(phase-6-plan/PHASE6_PLAN.md). Built in the approved order:

1. **Data-integrity harness first** (DECISIONS 166): fingerprint of stored rows, attachment hashes and
   calculated values at a fixed date/time zone; restart, migration down/up on a copy, backup → restore,
   database-only restore elsewhere, full export into an empty folder, interrupted and refused imports,
   credentials never in backup/export/log, rollback with the previous version (`scripts/check_rollback.py`).
   Three real problems found and fixed: half-done import of attachments, broken photo after a database-only
   restore elsewhere, product JSON own export not importable.
2. **Phase 5 follow-ups and localisation**: Changes history translated when read (DECISIONS 167), German
   toasts, product tools on narrow phones.
3. **Settings categories and save bar** (DECISIONS 168), old links mapped, leave guard incl. browser back.
4. **Maintenance rules** with Bike Log default / your default / overrides / effective use (DECISIONS 169).
5. **Print** on A4 (DECISIONS 170), real PDFs in EN and DE.
6. **Accessibility**: axe-core (test-only) on 24 screens × 2 sizes: no serious findings left; 44 px touch
   targets on phones (invisible hit area, layout unchanged); accessible names on the ride bike buttons;
   change log table focusable.
7. Docs, regression and docs/ux-redesign/RELEASE_READINESS.md.

Screens and PDFs: /mnt/project-files/bike-log/ux-redesign/phase-6/.

### Phase 6 finishing (2026-12-08 evening, Dirk's conditional approval)

Settings, rules, print, the harness, the recovery fixes and the accessibility work were approved; finishing
items only, in PR 79, no new features:

1. **Product JSON round trip kept, narrowed** (DECISIONS 171): the "exported by Bike Log" marker is not
   trusted; it relaxes template conformity only. NaN/Infinity and spec text over 1,000 characters are refused
   in every file. tests/test_product_roundtrip.py (29 tests: legacy values, external strict, forged marker,
   invalid types, structure/identity/limits, failed import changes nothing).
2. **Crash wording** (DECISIONS 172): "do not ride the bike again until …" / "Inspect before the next ride",
   EN + DE, backend and frontend; logic unchanged.
3. **Backup and export wording** (DECISIONS 173) the same in the app and the docs; receipts are text
   references.
4. **Keyboard and zoom checks** (`e2e/keyboard.cjs`, 81 checks); ⋯ menus fixed for keyboard use.
5. Regression and docs; Windows build and acceptance steps on a data copy: RC_ACCEPTANCE.md.
