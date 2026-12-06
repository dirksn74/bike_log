# Redesign progress

| Phase | Status | PR | Approved by Dirk |
|---|---|---|---|
| 0 Discovery and planning | Done | #75 | 2026-12-06, all recommendations |
| 1 Foundation | in progress | | |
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

**Next:** Dirk reviews the plan and answers D-01 … D-08 in `DESIGN_DECISIONS.md`; then Phase 1.
