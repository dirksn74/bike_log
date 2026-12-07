# Bike Log UX/UI redesign: implementation plan

**Status:** Phase 0 (discovery and planning). Waiting for Dirk's approval. No app code has been changed.
**Baseline:** main `1de77e2` (version 0.3.0+1de77e2), 6 December 2026.
**Inputs:** `BIKE-LOG-UX-REDESIGN.md` (Dirk's redesign spec, the primary design brief),
`BIKE-LOG-GUI-HANDOVER.md` + 222 screenshots (project files `bike-log/gui-handover/`), the repository,
`docs/ui-style.md`, `docs/PROJECT_GUIDE_FOR_AI_AGENTS.md`, `DECISIONS.md`.

Companion documents in this folder:

| File | Purpose |
|---|---|
| `FEATURE_INVENTORY.md` | Every existing route, tab, dialog and operation. The regression checklist: nothing may disappear. |
| `DESIGN_SYSTEM.md` | Design tokens, shared components and interaction rules the redesign is built from. |
| `DESIGN_DECISIONS.md` | Decisions taken, where this plan differs from the spec, and questions for Dirk. |
| `PROGRESS.md` | Phase status, test results, screenshots, what is next. |

---

## 1. Assessment of the existing application

### 1.1 Architecture (what is there)

| Area | Finding |
|---|---|
| Stack | React 19 + TypeScript 5.8 + Vite 6, `react-router-dom` 6 with `HashRouter`. **Only three runtime dependencies** (react, react-dom, react-router-dom). No UI library, no CSS framework, no icon set. |
| Size | ~14,700 lines of TSX/TS in `frontend/src`. Three very large page files: `pages/Inventory.tsx` (2,105 lines, also holds the whole Part page `ComponentDetailPage`), `pages/Bikes.tsx` (1,570), `pages/Rides.tsx` (1,205). 33 components in `components/`. |
| Styling | One global stylesheet `index.css` (1,628 lines, ~200 class names, 17 tokens on `:root`). Only 4 breakpoints in use (760 px phone, 640 px, print). Plain class names, no CSS modules. Only 1 inline `style={{}}`: styling is already centralised, which makes a token-led redesign feasible. |
| Shared UI | `components/ui.tsx` (170 lines): `StatusBadge`, `Tag`, `Loading`, `ErrorBox`, `Empty`, `Card`, `Field`, `Sheet`, `FormError`, `ChangeNotice`. Used widely: 64 `<Card>`, 49 `<Sheet>`, 40 `<details>`, 15 tables. |
| Data | `useApi(path)` hook (fetch + reload, no cache); `api.ts` adds the per-launch token and a client operation id so retries apply once. 96 `useApi` calls. No global data store. After a mutation, components call `reload()`. |
| Logic | Mileage, reminders, costs, explanations are all computed in Python and arrive as ready data/text. The frontend does formatting only (`format.ts`). This must stay so. |
| Translation | `tr()` / `trn()` from `i18n.ts`, English text is the key, German in `locales/de.json` (1,873 entries). `scripts/i18n_check.py` (and `backend/tests/test_i18n.py`) fail on missing German. |
| Navigation | 10 routes (`App.tsx`). Tabs in the query string: bike `?tab=` (7 values), inventory `?tab=` (9), rides tabs (5, **held in component state, not in the URL**), settings `?section=intervals|fresh-start` (scroll), part `?do=replace`, rides `?open=:id`, todo `?bike=`, plus `?add`, `?soon`, `?incidents`, `?shopping`, `?strava`, `?message`, `?private`. Breadcrumb trail in `crumbs.ts`. |
| Tests | Backend pytest (356+), `tsc`, `eslint`, `vite build`, and three Playwright scripts against the real app: `e2e/smoke.cjs` (185 checks, desktop 1280 + phone 390), `e2e/sample.cjs`, `e2e/export_import.cjs`. The e2e scripts find elements by role and visible text, **and by a few CSS classes** (`.sheet`, `.sheet-foot`, `.sheet-ok`, `.fix-form`, `.pick`, `.task-group`, `data-group`). Baseline results: see `PROGRESS.md`. |

### 1.2 Interface assessment

What is good and must survive (agreeing with spec §2): honest numbers (≈, ≥, —, "date only"), reminder
explanations, "Need a first entry" as a visible neutral state, history never erased, prefilled dates,
grouped reminders, the print list, full German, dialogs that never close on an outside click.

What makes it feel cluttered (my own review of the screenshots and code, agreeing with spec A01–A14):

1. **No hierarchy of actions.** Every reminder row carries three equal buttons (Log done / Snooze 7 days /
   +100 km); every incident row three (Close incident / Edit / Remove). Seven overdue tasks = 21 buttons on
   the home screen. The eye cannot find "the thing to do".
2. **Everything is a card.** White cards with a grey border on a white page, cards inside tabs inside a
   header card. Borders do the work that spacing and type size should do.
3. **Walls of tabs and buttons.** Bike page 7 tabs, Inventory 9 tabs + 4 header buttons, Manage parts
   10 buttons in four groups, Record work done ~11 chips + a dropdown of ~40. On a phone these wrap into
   several rows before any content.
4. **Configuration mixed with everyday use.** Bike header shows odometer formula, Mark as known, Change
   odometer and a Shifting dropdown before any task (phone: the first screen is all configuration).
5. **Tables squeezed onto phones.** Rides, All parts, km sources, wax cycles scroll sideways at 390 px.
6. **Inconsistent overlays.** 49 dialogs, plus 8 in-place forms (Close incident, Edit incident, Add
   incident, Edit ride, Change odometer, Add pressure, Edit properties, Rename list entry) and 9 native
   `window.confirm` boxes. Some flows push the page around while they expand.
7. **Generic "OK".** The dialog footer shows "OK" for every action (the real action name is only a
   tooltip). "OK" does not tell you whether you are logging, replacing or deleting.
8. **Weak typography and contrast.** One weight scale, small grey metadata; white text on the current
   orange `#f4511e` has a contrast of 3.48:1 (fails WCAG AA for normal text, needs 4.5:1).
9. **Emoji/Unicode navigation icons** (◎ 🚲 🔧 ↗ ▤ ⚙) render differently per system and look unfinished.

### 1.3 Technical debt that affects the redesign

| Debt | Why it matters | Plan |
|---|---|---|
| `Sheet` finds the save button by **scanning the dialog's DOM with a MutationObserver**, hides the form's own buttons and mirrors the label into an "OK" button. | Fragile, hard to make accessible (focus, busy state), and it is why the footer can only say "OK". | Phase 1: new explicit footer API (`<Sheet primaryAction={…}>` / `<FormFooter>`). Old automatic mode stays as a fallback so the 49 dialogs can migrate one page at a time. |
| No focus trap / focus return in `Sheet`; `window.confirm` for discard and 8 destructive confirmations. | Accessibility and consistency (spec §6.3). | Phase 1: focus management + `ConfirmDialog`; replace the 9 `window.confirm` calls as their screens are migrated (tests that accept the browser dialog are updated in the same commit). |
| Giant page files (Inventory 2,105 lines including the Part page). | Every phase touches them; merge conflicts and review size. | Split by screen while redesigning (e.g. `pages/Part.tsx` out of `Inventory.tsx`), a pure move first, then the redesign, so diffs stay readable. |
| Ride tabs not in the URL. | Spec requires deep links/back button for every view. | Phase 3: put the ride view into `?tab=` (old links without it keep working). |
| One global CSS file with page-specific rules. | Hard to change one screen without side effects. | Keep plain CSS (no new framework). Split into `styles/tokens.css`, `base.css`, `components.css`, `pages/*.css`, imported in order, using CSS `@layer` so new rules win predictably. |
| e2e tests rely on some class names and the "OK"/tooltip mechanism. | Redesign would break them silently. | Keep those class names as stable test hooks (`.sheet`, `.sheet-foot`, …) and add `data-testid` only where a role/label is not enough. Update the tests deliberately in the same commit as the UI change, never weaken a check. |

### 1.4 Gaps between the spec and the code (verified)

- Spec §9's file list matches the code. The Part page lives in `pages/Inventory.tsx` (`ComponentDetailPage`), not a separate file.
- `?section=` exists only for `intervals` and `fresh-start` (scroll targets). Other settings sections have no anchor yet: adding them is frontend-only.
- Ride tabs (`active/unassigned/removed/incidents/punctures`) are component state, so there are no "legacy tab values" in ride URLs to preserve beyond `?open=`.
- The backend already returns everything the spec's screens need as far as I can see (reminder status/group, explanation, counts, incidents, stock, chain state). **No backend or API change is planned.** If a phase finds a missing field, it is documented and brought to Dirk first (rule from the brief).

---

## 2. Implementation strategy

1. **Foundation before screens.** Tokens, app shell, and the shared primitives (buttons, status badge,
   rows, disclosure, sheet, confirm, menu, toast, empty/loading/error) come first. Screens are then
   rebuilt *from* those primitives. No page gets its own one-off styling.
2. **Restyle in place, then restructure.** Phase 1 changes the look of the whole app at once through the
   tokens and shared classes (old pages keep working and look consistent immediately). Later phases change
   page structure (tabs, grouping, row layout) one area at a time.
3. **Route-preserving navigation.** All existing URLs keep working. New grouped views are a pure UI mapping
   over the old `?tab=` values (table in `FEATURE_INVENTORY.md` §1). Old links resolve to the same content.
4. **Presentation only.** No change to the database, API contracts, calculations, explanations or
   reminder logic. Production rule: no data migration is needed for any phase (frontend only; the one
   existing setting used, `language`, is unchanged).
5. **No new runtime dependencies.** Icons: a small hand-made `Icon` component with ~30 SVG paths copied from
   Lucide (ISC licence, attribution in the file) instead of adding the `lucide-react` package. Menus,
   disclosure, dialogs: native elements (`<dialog>`-like ARIA pattern, `<details>`, `<button>`) plus small
   hooks.
6. **German first-class.** Every new text gets a German entry in the same commit; screenshots in EN and DE.
7. **One phase = one pull request**, reviewed and approved by Dirk before the next starts (per the brief).
   Each PR: tests green, before/after screenshots at 390 / 768 / 1024 / 1440 / 1920 px, updated
   `FEATURE_INVENTORY.md` checklist, `PROGRESS.md`, CHANGELOG `## Unreleased`, project guide and
   `docs/ui-style.md` (which will be replaced by `DESIGN_SYSTEM.md` at the end).

### Visual QA method

A reusable script `e2e/screens.cjs` (added in Phase 1, committed this time, the one used for the handover
was lost) starts from a fresh sample database, waits for real content (no "Loading"), and captures every
main screen and key dialog at the five widths in EN and DE. Additional fixtures for the spec's data cases
(empty app, long names, many parts, everything overdue, long history) are built through the API in the
script, never hardcoded into the app. Each phase PR includes a contact sheet of before/after images in
the project files folder (screenshots are too large for the repo), plus a written self-review.

---

## 3. Recommended implementation sequence

| Phase | Scope | Main files | Gate (Dirk approves) |
|---|---|---|---|
| **0 Discovery** (this) | The five docs, baseline tests, this plan. | `docs/ux-redesign/*` | Plan approved, open questions answered. |
| **1 Foundation** | Tokens (colour, type, spacing, radius, elevation), CSS split into layers, icon set, new app shell (top bar desktop, bottom bar phone with 5 items, Settings in header on phone, compact sample-data banner, version moved to Settings → Diagnostics, red mismatch bar kept), primitives: Button variants, IconButton, StatusBadge, Tag, Disclosure, ActionMenu (⋯), Sheet v2 (explicit footer, action label, focus trap, Escape = Cancel, styled discard confirm), ConfirmDialog, Toast/live region, EmptyState, Skeleton, ErrorState, Field/FormFooter, PageHeader, Section, ListRow, ResponsiveTable. All pages restyled through tokens; no page structure change yet. `e2e/screens.cjs`. | `index.css` → `styles/*`, `App.tsx`, `components/ui.tsx`, new `components/ui/*`, `Breadcrumbs.tsx` | No broken links/forms/German; no horizontal page overflow at 390; e2e green; screenshots. |
| **2 Daily work** | Home (renamed from Overview), Maintenance, **ReminderRow** (one primary action + ⋯ for Snooze/+100 km), grouped reminders, Log done form (action-named Save, optional fields folded), Record work done (common actions + searchable "All actions", no duplicate chip+dropdown), incident rows and Close/Edit/Add incident as focused sheets instead of in-place forms. Phone first. | `Overview.tsx`, `Maintenance.tsx`, `TaskList.tsx`, `LogMaintenance.tsx`, `Incidents.tsx` | Workflows F01, F02, F04 pass; unknown/snoozed/first-entry states visible. |
| **3 Rides** | Rides list (phone list, desktop table), ride views in the URL, bulk bar, ride detail (title first, Dry/Wet one tap, incidents near top, stats lower), Add/Edit ride, Removed, No bike, Punctures phone summary, Strava sync states. | `Rides.tsx`, `Punctures.tsx` | F05, deep links `?open=`, phone row shows title/date/bike/km without sideways scroll. |
| **4 Workshop** | Bikes list, Bike page (Overview / Components / Service / Rides / History with old `?tab=` mapped), "Bike details" fold for odometer + shifting, Manage parts as one menu, Groupset page, Part page (split out of Inventory.tsx), swap/replace/install/remove/rotate/correct flows with a review step where a Preview API already exists. | `Bikes.tsx`, `Groupset.tsx`, Part page, `PartChange.tsx`, `MountPicker.tsx`, `InstallHere.tsx`, `ChainRotation.tsx`, `Spokes.tsx`, `TireSetup.tsx`, `Repairs.tsx` | F03, F06, nested parts, wax cycles, every part-type branch, km provenance reachable in ≤ 2 steps. |
| **5 Inventory and records** | Inventory grouped as Stock / Parts / Supplies / Records (all 9 old tabs reachable), one **Add** menu, stock rows, Timeline, Journal, Change log, Costs, Bundles, cost privacy. | `Inventory.tsx`, `Timeline.tsx`, `Journal.tsx`, `ChangeLog.tsx`, `Bundles.tsx`, `PartLife.tsx`, `EventLog.tsx` | All 9 legacy Inventory tabs reachable; prices only on detail/Costs. |
| **6 Settings, print, release** | Settings index with sections and `?section=` for every section, Fresh start danger zone, print sheet polish, full accessibility pass (keyboard, focus, contrast, 200 % zoom), full regression against `FEATURE_INVENTORY.md`, remove obsolete CSS/code, replace `docs/ui-style.md`. | `Settings.tsx` and its components, `TodoPrint.tsx` | Feature parity matrix complete; A4 print EN/DE; definition of done. |

Phases 2 and 3 are the high-frequency workflows (spec §8) and come before the workshop screens on purpose.

**Updated roadmap (Dirk 2026-12-07; this replaces the table above):** 0 Discovery and planning · 1 Design
foundation · 2 Home, maintenance and rides · 3 Bicycles and components · 4 Maintenance workflows and finishing
· 5 Inventory, spare parts and records · 6 Settings, printing and final regression. Status: docs/ux-redesign/PROGRESS.md.
Rough size: Phase 1 is the largest single step; each later phase is one focused PR.

---

## 4. Proposed design foundation (summary; detail in `DESIGN_SYSTEM.md`)

- **Feel:** "the personal workshop": calm, precise, sporty through the accent and numbers, not through
  decoration. Light only.
- **Canvas and surfaces:** a very light cool grey page (`#F5F7F9`) with white surfaces for content blocks,
  so sections separate by surface and spacing instead of borders on everything. One surface per logical
  block; rows inside are divided by hairlines, not boxes.
- **Colour:** navy brand (`#1B3A57`, from the logo) for identity (logo, active nav marker); a **deeper
  orange `#C2410C`** for the one main action per screen (white text 5.18:1, passes AA; today's `#f4511e`
  fails at 3.48:1). Status colours keep their meaning: due/overdue red, soon amber, ok green, info blue,
  always with a word, never colour alone.
- **Type:** system font stack (no web fonts, works offline). Scale 12 / 13 / 14 / 15 / 16 / 18 / 20 / 24 / 28 / 32 px,
  tabular numbers for all km/time/cost figures, page titles 24 (phone) to 28 px (desktop), metrics 28–32 px.
- **Spacing:** 4 px base (4, 8, 12, 16, 20, 24, 32, 40). Phone gutters 16 px, desktop 24–32 px.
  Content max width 1280 px.
- **Shape and depth:** radius 6 / 10 / 14 px; shadows only on overlays (sheets, menus, toast).
- **Actions:** one filled primary per screen or dialog; row actions as quiet buttons; rare actions in a
  ⋯ menu that is always visible (never hover-only); destructive actions red and confirmed.
- **Touch:** 44 px minimum targets on phones, rows grow with content, no fixed widths (German).
- **Icons:** one outline SVG set (Lucide-derived), 20 px, always with a text label except universal ones
  (⋯, close-less back arrow) which carry an accessible name.

---

## 5. Technical risks and dependencies

| Risk | Likelihood / impact | Mitigation |
|---|---|---|
| Losing a function while regrouping tabs and menus. | Medium / high | `FEATURE_INVENTORY.md` checklist ticked per phase; e2e smoke must stay green; old `?tab=` links tested. |
| e2e tests break on renamed labels/classes and are then "fixed" by weakening them. | High / medium | Keep stable class hooks; update tests in the same commit with an equal or stronger assertion; list every test change in the PR. |
| Sheet v2 migration touches 49 dialogs. | High / medium | Backwards-compatible: old automatic OK mode remains until each dialog is migrated in its phase; removed in Phase 6. |
| German text overflow in new compact layouts (menus, bottom bar labels). | Medium / medium | DE screenshots at 390 px in every phase; no fixed widths; bottom-bar labels are the existing short words (Start, Räder, Wartung, Fahrten, Inventar). Row buttons are the hard case: "Log done" is "Als erledigt erfassen" (21 characters) in German, so row actions must wrap or stack on phones. |
| Visual change surprises Dirk mid-way (he chose the Strava-like orange top-bar look on 2026-11-01). | Medium / medium | Foundation PR shows the whole new look first, before any structural change; decisions listed in `DESIGN_DECISIONS.md`. |
| Parallel feature work in other threads edits the same big files (Bikes/Inventory/Rides). | Medium / high | One phase at a time, small PRs, bring branch up to main before each PR; no unrelated changes reverted. |
| Production users (Dirk, friends via releases) get a half-redesigned app. | Low / medium | Every phase PR is complete and consistent on its own; Phase 1 already gives a coherent look. Releases only when Dirk asks. |
| Print and the self-hosted server mode (Google login page) regress. | Low / medium | Print checked each phase that touches TaskList; server-mode login page checked in Phase 1 shell. |
| Data safety. | Very low | No schema, API or business-logic change in any phase. No migration needed. Backups/export untouched. |

**Dependencies:** none outside the repo. Dirk's answers to the open questions in `DESIGN_DECISIONS.md` §3
are needed before Phase 1 is built (navigation pattern, dialog button labels, accent colour), and the PHP
scope question before anything touches `php/`.

---

## 6. Out of scope

- The PHP + MySQL version in `php/` (server-rendered, separate templates and CSS). The redesign covers the
  React app only, unless Dirk decides otherwise (question in `DESIGN_DECISIONS.md`). Its CSS could later
  reuse the tokens.
- New features (dark mode, photos, charts, readiness scores, notifications, new search API), per spec §11.
- Any backend, database or API change.
