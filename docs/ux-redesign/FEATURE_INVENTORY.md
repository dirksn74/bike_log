# Feature inventory and regression checklist

**Purpose:** the complete list of what the React app can do today (main `1de77e2`, v0.3.0). During the
redesign every row must stay reachable and working. Each phase fills in **New place** and ticks **OK** after
checking it in the running app (and names the e2e check if one exists).

Sources: the code in `frontend/src`, `BIKE-LOG-GUI-HANDOVER.md` §3–6, and `e2e/smoke.cjs`.
**e2e** = covered by an existing automated check in `e2e/smoke.cjs` / `sample.cjs` / `export_import.cjs`
(✓), or only manual (–).

Status legend for **OK**: `[ ]` not yet checked in the redesign · `[x]` checked, still works ·
`[~]` changed on purpose, see `DESIGN_DECISIONS.md`.

---

## 1. Routes and deep links (must all keep working)

| ID | Address | Opens | Code | New place (planned) | Phase | OK |
|---|---|---|---|---|---|---|
| R01 | `#/` | Overview | `pages/Overview.tsx` | Home (same URL) | 2 | [ ] |
| R02 | `#/bikes` | Bikes list | `pages/Bikes.tsx` `BikesPage` | same | 4 | [ ] |
| R03 | `#/bikes/:id` | Bike page, tab *Parts and service* | `BikeDetailPage` | Bike › Overview (+ Components) | 4 | [ ] |
| R04 | `#/bikes/:id?tab=rides` | Bike › Rides | `BikeRides` | Bike › Rides | 4 | [ ] |
| R05 | `#/bikes/:id?tab=incidents` | Bike › Incidents | `BikeIncidents` | Bike › Service › Incidents | 4 | [ ] |
| R06 | `#/bikes/:id?tab=maintenance` | Bike › Maintenance (log + brake circuits) | `BikeDetailPage` | Bike › Service › Log | 4 | [ ] |
| R07 | `#/bikes/:id?tab=timeline` | Bike › Timeline | `Timeline` | Bike › History › Timeline | 4 | [ ] |
| R08 | `#/bikes/:id?tab=costs` | Bike › Costs | `CostCard`, `Bundles` | Bike › History › Costs | 4 | [ ] |
| R09 | `#/bikes/:id?tab=history` | Bike › Journal and history | `Journal`, install history, `ChangeLog` | Bike › History › Journal and records | 4 | [ ] |
| R10 | `#/bikes/:id/groupset` | Groupset page | `pages/Groupset.tsx` | same | 4 | [ ] |
| R11 | `#/maintenance` | Maintenance | `pages/Maintenance.tsx` | same | 2 | [ ] |
| R12 | `#/rides` | Rides (tab state not in URL today) | `pages/Rides.tsx` | Rides, view in `?tab=` | 3 | [ ] |
| R13 | `#/rides?open=:id` | Ride dialog over the Rides page | `RideDetailView` | Ride detail (same URL) | 3 | [ ] |
| R14 | `#/inventory` | Inventory › Available spares | `pages/Inventory.tsx` | Inventory › Stock › Available | 5 | [x] Phase 5: `#/inventory` → Spare parts (show=spares) |
| R15 | `#/inventory?tab=service` | Needs prep / repair | `ItemList` | Stock › Needs prep | 5 | [x] Phase 5: → `?show=work` (Needs attention) |
| R16 | `#/inventory?tab=installed` | Installed | `ItemList` | Parts › Installed | 5 | [x] Phase 5: → `?show=installed` |
| R17 | `#/inventory?tab=shopping` | Shopping list | | Stock › Shopping | 5 | [x] Phase 5: Shopping list section (Your list + automatic suggestions) |
| R18 | `#/inventory?tab=history` | History (work sessions, Undo) | `Sessions` | Records › Changes | 5 | [x] Phase 5: → `?tab=records&seg=changes` |
| R19 | `#/inventory?tab=life` | Part life | `PartLife` | Records › Part life | 5 | [x] Phase 5: → `?tab=records&seg=life` |
| R20 | `#/inventory?tab=chains` | Chains | | Parts › Chains | 5 | [x] Phase 5: → `?show=all&type=CHAIN` |
| R21 | `#/inventory?tab=supplies` | Supplies | `StockLines` | Supplies | 5 | [x] Phase 5: → `?tab=consumables` |
| R22 | `#/inventory?tab=all` | All parts table | | Parts › All | 5 | [x] Phase 5: → `?show=all` |
| R23 | `#/inventory/:id` | Part page | `ComponentDetailPage` (in Inventory.tsx) | Part page (own file) | 4 | [ ] |
| R24 | `#/inventory/:id?do=replace` | Part page with Replace open | | same | 4 | [ ] |
| R25 | `#/settings` | Settings (one long page) | `pages/Settings.tsx` | `#/settings/<category>` (phone: category list) | 6 | [x] |
| R26 | `#/settings?section=intervals` | scrolls to Service intervals | `ServiceIntervals.tsx` | → `#/settings/maintenance` (also `spares`, `lists` → workshop, `backups` → backup, `strava` / `?strava=` → rides) | 6 | [x] |
| R27 | `#/settings?section=fresh-start` | scrolls to Fresh start | `FreshStart.tsx` | → `#/settings/start-over` | 6 | [x] |
| R28 | `#/todo`, `#/todo?bike=:id` | Printable to-do list | `pages/TodoPrint.tsx` | same (A4 layout, DECISIONS 170) | 6 | [x] |
| R29 | other query flags: `?add`, `?soon`, `?incidents`, `?shopping`, `?strava`, `?message`, `?private`, `?bike` | prefill / messages (e.g. Strava callback, print options) | various | same meaning | all | [ ] |
| R30 | unknown route | "Page not found." | `App.tsx` | styled empty state | 1 | [x] |
| R31 | Browser back/forward, reload on every route; breadcrumb trail (`crumbs.ts`) | | `Breadcrumbs.tsx` | breadcrumbs desktop, back link phone | 1 | [x] |

## 2. App frame

| ID | Feature | Where today | e2e | New place | OK |
|---|---|---|---|---|---|
| G01 | Main navigation: Overview, Bikes, Maintenance, Rides, Inventory, Settings | top bar; phone bottom bar (6 icons) | ✓ | desktop top bar / phone bottom bar (5) + Settings in phone header; Overview is called Home (D-04) | [~] |
| G02 | Logo + name links to Overview | top bar | – | same | [x] |
| G03 | Version number `v0.3.0+…` | top bar right | – | Settings › Diagnostics (Phase 1) | [~] |
| G04 | Red **version mismatch** bar (screens vs backend build) | under top bar, `role=alert` | – | same, cannot be dismissed | [x] |
| G05 | **Sample data** banner with link to Settings › Fresh start | under top bar | ✓ sample | compact one-line notice, expandable | [x] |
| G06 | **Demo mode** banner | under top bar | – | compact notice | [x] |
| G07 | Toast (5 s, click to close, `role=status`) | bottom | ✓ | Toast + live region | [x] |
| G08 | Boot screen "Starting Bike Log" / error with Try again | `App.tsx` | – | same, styled | [x] |
| G09 | Language from settings, timezone applied to dates | `App.tsx`, `format.ts` | ✓ | same | [x] |
| G10 | Server mode: Google login page, Account card in Settings | backend page, `Settings.tsx` | – (pytest) | same, check styling | [ ] |
| G11 | Second-start warning / older copy running | backend | – | unchanged | [ ] |

## 3. Shared patterns (one component each)

| ID | Pattern | Today | Used on | e2e | OK |
|---|---|---|---|---|---|
| P01 | Reminder row: status badge, title + part link + bike, 2-line explanation, "more", forecast line, Log done, Snooze 7 days, +100 km (km rules only), Replace… for tire replacement | `TaskList.tsx` | Overview, Maintenance, Bike, Groupset, Part | ✓ | [ ] |
| P02 | Reminder groups: Due now (open), Coming up soon, Snoozed, Need a first entry, Up to date (folded with counts); footer "never confirm safe" | `GroupedTasks` | same | ✓ | [ ] |
| P03 | Incident row: type, date, part/body area, description, bike, ride link, open/solved, Close incident / Re-open, Edit, Remove | `Incidents.tsx` `IncidentRows` | Overview, Bike, Rides, Ride, Groupset | ✓ | [ ] |
| P04 | Log entry row: date, action, part, product/measurement/outcome/cost, Edit, Delete (confirm), Deleted entries restore | `EventLog.tsx` | Bike, Maintenance, Part, Groupset | ✓ | [ ] |
| P05 | Part tree: folded groups (Groupset, Wheels and tires, Frame), sub-parts, km, wheel quick actions | `Bikes.tsx` `SetupGroups`, `PartTree.tsx` | Bike, Part, Groupset | ✓ | [ ] |
| P06 | Stat block with ≈/≥ markers and sub-labels | various | Bike, Groupset, Part, Ride, Punctures, Costs | ✓ | [ ] |
| P07 | Chips (single choice / multi choice) | various | Record work done, dispositions, conditions, incident damage, journal kind, timeline filter | ✓ | [ ] |
| P08 | Dialog (Sheet): title, scroll body, Cancel + OK/Close, no outside close, Escape = Cancel, discard question | `ui.tsx` `Sheet` | 49 dialogs | ✓ | [x] |
| P09 | Folded sections `<details>` with summary counts | 40 places | everywhere | ✓ | [ ] |
| P10 | Data tables | 15 tables | Rides, All parts, Punctures, km sources, wax cycles, Timeline | ✓ | [ ] |
| P11 | Tabs with count badges | `Bikes`, `Rides`, `Inventory` | | ✓ | [ ] |
| P12 | Empty states (plain sentence) | `Empty` | many | ✓ | [ ] |
| P13 | Loading / error with Try again | `Loading`, `ErrorBox` | all `useApi` users | – | [ ] |
| P14 | Form error that keeps entries ("Your entries are kept…") | `FormError` | all forms | ✓ | [ ] |
| P15 | Change notice / preview notice (mileage impact) | `ChangeNotice` | swaps, corrections, starting km, removals | ✓ | [ ] |
| P16 | Number markers ≈ / ≥ / — / "date only" | `format.ts` | everywhere | ✓ | [ ] |
| P17 | Shop picker (pick or "New shop…") | `ShopPicker.tsx` | cost fields | ✓ | [ ] |
| P18 | Product picker (brand + model, common products) | `ProductPicker.tsx`, `ProductLinker.tsx` | add/edit part, replace | ✓ | [ ] |
| P19 | Mount picker "Where does it go?" | `MountPicker.tsx` | install, add part, install one | ✓ | [ ] |
| P20 | Breadcrumbs | `Breadcrumbs.tsx` | detail pages | ✓ | [x] |

## 4. Screens and operations

### 4.1 Overview (→ Home)

| ID | Feature | e2e | New place | OK |
|---|---|---|---|---|
| O01 | Bike tiles: name, km (≈), "n due"; click → bike | ✓ | Your bikes | [ ] |
| O02 | Upcoming tasks (all bikes), grouped | ✓ | Needs attention preview + link to Maintenance | [ ] |
| O03 | Print to-do list link | ✓ sample | header secondary action | [ ] |
| O04 | Open incidents with Close / Edit / Remove | ✓ | Open incidents section | [ ] |
| O05 | Rides to review | ✓ | Home section / Rides › To review | [ ] |
| O06 | Recent rides (folded, 8 rides, All rides link) | – | Recent rides (3 + link) | [ ] |
| O07 | Shopping list + Spares at home (low pill) | ✓ | side summary | [ ] |
| O08 | Chains summary (n chains, ready to install, where) | – | side summary | [ ] |
| O09 | Brakes summary (circuits, fluid status) | – | side summary | [ ] |
| O10 | Empty app state | ✓ | first-steps empty state | [ ] |

### 4.2 Bikes list

| ID | Feature | e2e | OK |
|---|---|---|---|
| B01 | Bike cards: name, km, rides, estimated note, due pill | ✓ | [ ] |
| B02 | Initial price and running cost on card (to move to Costs, see decision D-08) | – | [ ] |
| B03 | Add bike dialog (name, maker, model, price, bought on/from, shifting, starting odometer + estimate, Strava gear id) | ✓ | [ ] |
| B04 | Retired bikes folded list + Restore bike | ✓ | [ ] |
| B05 | Empty state | ✓ | [ ] |

### 4.3 Bike page

Phase 3 locations: BK01/BK04 header (Record maintenance; icon on phone compact header); BK02/BK03 ⋯ → Edit
bike; BK05 ⋯ → Retire or delete…; BK06 Overview "Parts that need work" + "All reminders of this bike",
Print in ⋯; BK07 Components (groups); BK08 tire setup / pressure / spokes on the wheel and tire pages,
Install a tire / tube hints on bare wheel rows; BK09 Overview "Set up the parts" + Change parts → Groupset;
BK10–BK20 Change parts menu; BK21 Components → Chain rotation (Install dialog); BK22/BK23 Rides and
incidents; BK24/BK25/BK27 Service history; BK26 Costs.

| ID | Feature | e2e | OK |
|---|---|---|---|
| BK01 | Header: name, km/rides/time stats with markers | ✓ | [ ] |
| BK02 | Odometer line, **Mark as known**, **Change odometer** (inline) | ✓ | [ ] |
| BK03 | Shifting dropdown (Not set / Electronic / Mechanical) | – | [ ] |
| BK04 | **Record work done** (bike context) | ✓ | [ ] |
| BK05 | **Retire or delete** dialog (retire, take parts off and store, date; delete with typed name) | ✓ | [ ] |
| BK06 | Service status (bike reminders) + Print to-do list for this bike | ✓ | [ ] |
| BK07 | Installed now tree: Groupset / Wheels and tires / Frame, sub-parts, km | ✓ | [ ] |
| BK08 | Wheel rows: tire setup, pressure note **Add pressure**, spokes **Add spokes** / **Broken spoke…**, **Change** tire/tube, **Log inspection** | ✓ | [ ] |
| BK09 | Add groupset (new bike without groupset) | ✓ | [ ] |
| BK10 | Group wheels into a wheelset | – | [ ] |
| BK11 | Manage parts › Swap chain | ✓ | [ ] |
| BK12 | Manage parts › Swap wheelset / Swap wheels | – | [ ] |
| BK13 | Manage parts › Swap tire (Which one? → form) | ✓ | [ ] |
| BK14 | Manage parts › Swap tube | ✓ | [ ] |
| BK15 | Manage parts › Swap another part | – | [ ] |
| BK16 | Manage parts › Rotate tires | ✓ | [ ] |
| BK17 | Manage parts › Change a groupset part | – | [ ] |
| BK18 | Manage parts › Replace whole groupset (template, crank, rings, cassette, rotors, BB, keep/replace) | ✓ | [ ] |
| BK19 | Manage parts › Install a part (new / from storage, Where does it go?) | ✓ | [ ] |
| BK20 | Manage parts › Remove a part (Which one? → disposition) | ✓ | [ ] |
| BK21 | Chain rotation card: current chain, waxed/ready, Wax chains, Put on, Add a chain to rotate with, Other chains, rotation history | ✓ | [ ] |
| BK22 | Rides tab: summary line + table, tags, ride link | ✓ | [ ] |
| BK23 | Incidents tab (open + solved, all incident actions) | ✓ | [ ] |
| BK24 | Maintenance tab: Recent maintenance (Edit/Delete) + Brake circuits | ✓ | [ ] |
| BK25 | Timeline tab: filter chips with counts, km columns, "+ up to n km that day", Export CSV | ✓ | [ ] |
| BK26 | Costs tab: bike purchase price dialog, running cost breakdown, total, €/km, Frame price, cost entries, bundles (Show parts, Edit, Take out, Void), Group parts as a bundle | ✓ | [ ] |
| BK27 | Journal and history tab: Journal (Note/Issue, Add note, Resolved, Edit, Remove, Show all), Installation history, Change log | ✓ | [ ] |

### 4.4 Groupset page

| ID | Feature | e2e | OK |
|---|---|---|---|
| GS01 | Title, explanation, stats (km since, ride time, parts, need attention) | ✓ | [ ] |
| GS02 | Replace whole groupset link; "change single parts" link | ✓ | [ ] |
| GS03 | Parts list (folded, sub-parts as links) | ✓ | [ ] |
| GS04 | Service tasks, Incidents, Maintenance log, Journal | ✓ | [ ] |

### 4.5 Maintenance

| ID | Feature | e2e | OK |
|---|---|---|---|
| M01 | Record work done with Bike picker | ✓ | [ ] |
| M02 | Bike filter; "Also list reminders that are up to date" | ✓ | [ ] |
| M03 | Grouped reminders with all row actions | ✓ | [ ] |
| M04 | Recently logged (Edit / Delete / Deleted entries restore) | ✓ | [ ] |
| M05 | Service intervals link → Settings `?section=intervals` | – | [ ] |
| M06 | Empty state | ✓ | [ ] |

### 4.6 Rides and ride detail

| ID | Feature | e2e | OK |
|---|---|---|---|
| RD01 | Add ride (bike or Unknown, date, optional time, distance empty = unknown, km/mi, minutes, name, type, setup, "not sure") | ✓ | [ ] |
| RD02 | Sync Strava button (only when connected) + result/errors | – | [ ] |
| RD03 | Bike filter, Only rides to review | ✓ | [ ] |
| RD04 | Table: checkbox, date, name link, bike dropdown per row, distance, tags | ✓ | [ ] |
| RD05 | Bulk bar: n selected, Bike for selected rides, Clear | ✓ | [ ] |
| RD06 | Remove rides sheet (count, km, part km change) | ✓ | [ ] |
| RD07 | No bike view (assign) | ✓ | [ ] |
| RD08 | Removed rides view, Restore, Restore rides (bulk) | ✓ | [ ] |
| RD09 | Incidents view: filters bike / type / Open only | ✓ | [ ] |
| RD10 | Punctures: stats, By inner tube, By tire, per product | ✓ | [ ] |
| RD11 | Ride detail head: name, date / date only, distance, time, bike, source, trainer setup, removed notice | ✓ | [ ] |
| RD12 | Conditions not set / Dry / Wet (saves at once; wet → liquid-wax top-up) | ✓ | [ ] |
| RD13 | Notes: Add notes | ✓ | [ ] |
| RD14 | Ride incidents + Add incident (14 types, type-specific damage, flats per wheel tube/tire, body areas, stock hint, Already solved) | ✓ | [ ] |
| RD15 | Distance and time stats (ride, bike total, year, month) + Show details (km per part) | ✓ | [ ] |
| RD16 | Edit ride (in place), Remove ride, Zwift workout info | ✓ | [ ] |
| RD17 | Empty state | ✓ | [ ] |

### 4.7 Inventory

| ID | Feature | e2e | OK |
|---|---|---|---|
| I01 | Add part (incl. groupset type, How many?) | ✓ | [x] P5 |
| I02 | Import JSON (Check files, Templates for scripts) | – | [x] P5 |
| I03 | Add spare stock | ✓ | [x] P5 |
| I04 | Add supply | ✓ | [x] P5 |
| I05 | Spare stock rows: Stock change (Bought / Returned / Correct / Used, qty, packages, €, date, shop), Install one (bike, mounted on, date) | ✓ | [x] P5 |
| I06 | Individual spares list | ✓ | [x] P5 |
| I07 | Needs prep / repair (badge) | ✓ | [x] P5 |
| I08 | Installed with type filter | – | [x] P5 |
| I09 | Shopping list (badge), suggestions only | ✓ | [x] P5 |
| I10 | History: work sessions with steps and Undo | ✓ | [x] P5 |
| I11 | Part life per type/product, parts without brand folded | ✓ | [x] P5 |
| I12 | Chains: status, where, km, last wear | ✓ | [x] P5 |
| I13 | Supplies: amount or "not tracked", spent €, Stock change | ✓ | [x] P5 |
| I14 | All parts table (installed, stored, retired) | ✓ | [x] P5 |
| I15 | Empty state | ✓ | [x] P5 |
| I16 | Phase 5: Inventory = Spare parts / Consumables / Shopping list / Products and records; one Add menu (Part…, Counted stock…, Consumable…, Import products); old `?tab=` links mapped (DECISIONS 162) | ✓ | [x] P5 |
| I17 | Phase 5: Product list (search, type, Export JSON) and product page (`#/inventory/products/:id`): shared specs, each part with its own km, compatibility, costs; no product km | ✓ | [x] P5 |
| I18 | Phase 5 extra: Spares to keep per product (product page), eligible spares only, one shopping row per need (DECISIONS 163) | ✓ | [x] P5 |
| I19 | Phase 5 extra: your own shopping list items, To buy → Ordered (↔) → Bought, received once via the normal purchase; suggestions separate and dashed (DECISIONS 164) | ✓ | [x] P5 |
| I20 | Phase 5: spare states and "Preview: " come translated from the backend (no frontend workaround) | pytest | [x] P5 |

### 4.8 Part page

Phase 3 locations: PT02/PT04/PT05 ⋯ menu (Install stays a button for spares); PT03 Record card first;
PT06 header; PT07 Service status (Add a rule in ⋯); PT09/PT21 Details card; PT10 Tire and inner tube card
+ Spokes card (Add spokes, Broken spoke…); all other cards kept, in the order Record, status, type cards,
service history, details, history.

| ID | Feature | e2e | OK |
|---|---|---|---|
| PT01 | Header: name (+ mark), type, Where (installed / stored / repair / retired) | ✓ | [ ] |
| PT02 | Replace (installed) / Install (spare), `?do=replace` | ✓ | [ ] |
| PT03 | Record work done (part-type actions) | ✓ | [ ] |
| PT04 | Edit details (name, brand/model picker, price, bought on/from, mark, serial, warranty, notes) | ✓ | [ ] |
| PT05 | More…: Remove / Move, Send away for repair, Back from repair, Change status / Stop using (IN_USE), Starting km, Retire, Delete (no history only) | ✓ | [ ] |
| PT06 | Stats lifetime km (marker), rides, hours; "Add km from before"; Brand and model Change/Set; groupset link; bundle share | ✓ | [ ] |
| PT07 | Service status for this part incl. OK; Add a rule for this part; rule Edit; "Not for this setup" rules | ✓ | [ ] |
| PT08 | Chain: rotation and wax cycles table, current wax state, next due | ✓ | [ ] |
| PT09 | Tire: pressure note (Add pressure), tire age | ✓ | [ ] |
| PT10 | Wheel: Tire and inner tube (Install a tire, Install an inner tube, Replace tube, Replace tire, earlier tubes), Spokes (details, broken-spoke counter, Broken spoke…, remove broken spoke) | ✓ | [ ] |
| PT11 | Brake circuit: fluid / bleed status | – | [ ] |
| PT12 | Battery: charging card (Charged), charge history | – | [ ] |
| PT13 | Frame: frame history card, repairs with shop/cost/receipt | ✓ | [ ] |
| PT14 | Parts on it (sub-parts) | ✓ | [ ] |
| PT15 | Maintenance log (Edit/Delete) | ✓ | [ ] |
| PT16 | Timeline with km · CSV export (folded) | ✓ | [ ] |
| PT17 | Installation history + Correct (Preview mileage impact, Record was wrong: void it) | ✓ | [ ] |
| PT18 | Where the kilometres come from (ledger table, folded) | ✓ | [ ] |
| PT19 | Properties + Edit properties (in place) | ✓ | [ ] |
| PT20 | Journal (Add note) and Change log | ✓ | [ ] |
| PT21 | Compatibility tags (verified / unverified per bike) | – | [ ] |
| PT22 | Repairs / service orders (send away, back, cost, receipt) | ✓ | [ ] |

### 4.9 Settings

| ID | Feature | e2e | OK |
|---|---|---|---|
| S01 | Language English / Deutsch (applies at once; unsaved values of other forms kept) | ✓ | [x] |
| S02 | Timezone (searchable list, validated), import start date, default tire setup, broken spokes before re-lacing, indoor setup; one save bar per form (only changed keys) | ✓ | [x] |
| S03 | Maintenance rules: grouped default rules, search + filter, Bike Log default vs your default, overrides, "Applies to N", Edit dialog, Restore Bike Log default, Save default rule | ✓ | [x] |
| S04 | Spares to keep: minimum per type, Add a part type, "Now" column, save bar | ✓ | [x] |
| S05 | Lists (Shops): Rename, Merge, Hide, Add (Workshop and inventory) | ✓ | [x] |
| S06 | Import rides (CSV): template download, file, Import (idempotent), columns folded (Import and export) | ✓ | [x] |
| S07 | Strava: status, app details (secret write-only), Connect, Sync, Re-read, Disconnect (⋯), "only known bikes" in "Which rides come in" | ✓ | [x] |
| S08 | Backup and restore: Back up now, list with dates/reasons, ⋯ Download / Restore…, Upload backup, what a database backup holds, Full export (zip); Import a full export in Import and export | ✓ export_import | [x] |
| S09 | Start over (Fresh start): backup first, also clear Strava, type RESET, Reset; Undo/Restore | ✓ smoke + sample | [x] |
| S10 | Diagnostics: version / schema / commit, Download log, Refresh | ✓ smoke (log, no secret) | [x] |
| S11 | Account (server mode only): in About Bike Log | – | [x] |
| S12 | Leave guard: links, top menu, browser back ask "Leave without saving?"; reload/close get the browser's question | ✓ | [x] |
| S13 | Backup, export and Start over texts say the same thing (database backup = records incl. receipt references, no attachment files; full export = records + attachment files + CSV, not the Strava login) | ✓ review EN/DE | [x] |
| S14 | Settings save bar by keyboard: change, Tab to Discard / Save, Discard restores, Save stores | ✓ keyboard | [x] |
| A01 | Keyboard: Tab order top to bottom, visible focus, dialogs trap and return focus, ⋯ menus (Enter, arrows, Escape, Tab out closes) | ✓ keyboard | [x] |
| A02 | 200 % zoom and 200 % text size: no sideways scrolling or clipped text, dialog buttons reachable | ✓ keyboard | [x] |
| P01 | Product JSON: own export reads back with legacy spec values (warnings); external files strict; forged marker relaxes template rules only; refused file changes nothing | ✓ pytest | [x] |
| R29 | Crash check: "Inspect before the next ride" / explanation "do not ride the bike again until …" (EN + DE) | ✓ sample + pytest | [x] |

### 4.10 Print

| ID | Feature | e2e | OK |
|---|---|---|---|
| TD01 | Bike filter, Coming up soon / Open incidents / Shopping list toggles, Print, Back to overview | ✓ print | [x] |
| TD02 | A4 sheet: safety-critical inspections first (never filtered, never repeated), per-bike tables (Due now / Coming up soon / Open incidents), urgency in words, field per row, shopping list, notes box, unknown-history count, page numbers, running header, "(continued)" | ✓ print (real PDFs EN/DE) | [x] |

## 5. Confirmations (native `window.confirm` today, to become `ConfirmDialog`)

| ID | Confirmation | Code | OK |
|---|---|---|---|
| C01 | Discard what you entered? | `ui.tsx` Sheet | [x] |
| C02 | Replace ALL data with this export? | `ImportExport.tsx` | [x] |
| C03 | Remove this journal note? | `Journal.tsx` | [x] |
| C04 | Remove this broken spoke? | `Spokes.tsx` | [x] |
| C05 | Delete log entry (restorable) | `EventLog.tsx` | [x] |
| C06 | Disconnect Strava? | `StravaSettings.tsx` | [x] |
| C07 | Restore a backup? | `Settings.tsx` | [x] |
| C08 | Delete part for good (entered by mistake) | `Inventory.tsx` | [x] |
| C09 | Delete bike for good | `Bikes.tsx` | [x] |

## 6. In-place forms (decide: stay inline or become a sheet, consistently)

| ID | Form | Where | Planned | OK |
|---|---|---|---|---|
| F-I1 | Close incident ("What did you do?") | incident rows | sheet (Phase 2) | [ ] |
| F-I2 | Edit incident | incident rows | sheet (Phase 2) | [ ] |
| F-I3 | Add incident | ride detail | step inside ride detail (Phase 3) | [ ] |
| F-I4 | Edit ride | ride detail | step inside ride detail (Phase 3) | [ ] |
| F-I5 | Change odometer | bike header | sheet inside Bike details (Phase 4) | [ ] |
| F-I6 | Add pressure | tire / wheel | small sheet (Phase 4) | [ ] |
| F-I7 | Edit properties | part page | sheet (Phase 4) | [ ] |
| F-I8 | Rename list entry | Settings › Lists | stays inline (short, single field) | [ ] |

## 7. Dialog list (49 sheets): checked through the screens above

Add bike · Retire or delete bike · Record work done (bike / maintenance / part) · Log: reminder · Edit log entry ·
Swap chain / wheelset / wheels / tire / tube / another part · Change a groupset part · Rotate tires ·
Replace whole groupset / Add a groupset · Install a part · Install {x} · Remove a part · Group wheels into a
wheelset · Spokes · Broken spokes · Add part · Import products from JSON · Add spare stock · Add supply ·
Stock change · Install from stock · Wax chains · Replace {part} · Replace the part that is there · Install a
tire / inner tube · Remove / Move {part} · Stop using / Status of {part} · Send away for repair · Back from
repair · Edit {part} · Starting mileage · Retire {part} · Add a rule for this part · Edit rule · Correct
installation record · Purchase price · Frame purchase · Group parts as a bundle · Bundle · Add ride · Ride ·
Remove rides · Settings rule edit.

## 8. Invariants (checked in every phase)

- [ ] ≈ / ≥ / — / date-only markers everywhere, screen-reader text says "estimated", "at least", "not recorded".
- [ ] Every reminder shows its explanation (≥ 2 lines, full text on demand); no "safe" wording or green "safe" visual.
- [ ] "Need a first entry" / insufficient information stays visible and neutral.
- [ ] Log done resets only its rule; Snooze and +100 km record no maintenance.
- [ ] No calculations in the frontend; values and explanation texts come from the API.
- [ ] Nothing with history is hard-deleted; texts say where things go.
- [ ] Prices, serial numbers, receipts, storage locations only on detail views.
- [ ] Dialogs: Cancel + action button at the bottom, no outside-click close, Escape = Cancel, discard question.
- [ ] German: no clipped or overlapping text at 390 px.
- [ ] Print works (A4, black and white).
- [ ] All old URLs in §1 open the same content.
