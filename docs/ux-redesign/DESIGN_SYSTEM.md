# Bike Log design system (proposal, Phase 0)

**Status:** approved 2026-12-06 (D-01…D-08). Tokens, frame, icons, dialogs and confirmations built in
Phase 1 (`frontend/src/styles/`, `components/ui/`); other components arrive with the phase that first
uses them. Replaces `docs/ui-style.md` when the redesign is finished.

Principles: the task before the data model · show what matters now, details on demand · a row and a
heading before a card · same words and forms from every entry point · every number explains recorded
data and never certifies safety.

---

## 1. Tokens

All tokens are CSS custom properties in `frontend/src/styles/tokens.css`. Components use tokens only,
never raw colours or pixel values (lint check with a simple grep in the test script).

### 1.1 Colour

| Token | Value | Use | Contrast (checked) |
|---|---|---|---|
| `--canvas` | `#F5F7F9` | page background | |
| `--surface` | `#FFFFFF` | content blocks, sheets, rows | |
| `--surface-subtle` | `#F8FAFC` | table headers, hover, folded summaries | |
| `--text` | `#17212B` | body text | 15.9:1 on white |
| `--text-secondary` | `#526170` | metadata, explanations | 5.9:1 on canvas |
| `--border` | `#DCE2E8` | hairlines between rows, surface edge where needed | decorative |
| `--control-border` | `#7A8793` | inputs, quiet buttons | 3.67:1 (≥ 3:1 for controls) |
| `--brand-navy` | `#1B3A57` | logo, active nav indicator, headings accent | |
| `--accent` | `#C2410C` | the one primary action, selected chip, focus of attention | white text 5.18:1 |
| `--accent-hover` | `#9A3412` | | |
| `--accent-soft` | `#FFF1E8` | selected/active tint | accent text 4.69:1 on it |
| `--link` | `#175E9D` | links | ≥ 5:1 |
| `--focus` | `#155EBA` | 2 px focus ring + 2 px offset | |
| `--due` / `--due-bg` | `#B42318` / `#FEF0EE` | Overdue, Due, Attention, destructive | |
| `--soon` / `--soon-bg` | `#875000` / `#FFF4DC` | Due soon | 6.05:1 |
| `--ok` / `--ok-bg` | `#21683A` / `#EAF6ED` | OK (never "safe") | |
| `--info` / `--info-bg` | `#175E9D` / `#EAF3FF` | info, indoor, wet, snoozed | |
| `--neutral` / `--neutral-bg` | `#526170` / `#EFF2F5` | Need a first entry, unknown, retired | |

Today's values (`#f4511e` accent etc.) map onto these names in Phase 1 so every page changes at once.
Status colours are never the only signal: every badge has a word, every tag text.

### 1.2 Typography

System font stack (no web font: works offline, matches Windows/Segoe UI). `font-variant-numeric:
tabular-nums` on all metrics, tables and km/€ columns.

| Token | Size / line height / weight | Use |
|---|---|---|
| `--type-display` | 28 px (phone 24) / 1.2 / 700 | page title |
| `--type-metric` | 28–32 px / 1.1 / 600 | headline numbers (km, cost) |
| `--type-title` | 20 px / 1.3 / 650 | section heading |
| `--type-subtitle` | 16 px / 1.35 / 600 | row title, dialog title on phone |
| `--type-body` | 15 px / 1.5 / 400 | body, form text (16 px in inputs on phone to avoid iOS zoom) |
| `--type-meta` | 13 px / 1.45 / 400 | metadata, hints, table headers (no uppercase) |
| `--type-tiny` | 12 px / 1.3 / 600 | badges only |

Explanation paragraphs max ~75 characters per line. Markers ≈ ≥ — stay glued to their numbers
(`white-space: nowrap` on the value + unit).

### 1.3 Spacing, size, shape, depth

- Spacing scale `--space-1…10`: 4, 8, 12, 16, 20, 24, 32, 40 px.
- Gutters: phone 16, tablet 24, desktop 32. Content max width 1280 px (reading text 760 px).
- Radius: `--radius-sm` 6 (inputs, buttons, badges), `--radius` 10 (surfaces, sheets on desktop),
  `--radius-lg` 14 (phone bottom sheet top corners).
- Elevation: none on surfaces. `--shadow-overlay` only on sheets, menus, toasts.
- Control height: 40 px desktop, 44 px phone (touch). Row min height 48 px desktop, content-driven on phone.
- Breakpoints: `phone ≤ 760`, `tablet 761–1099`, `desktop ≥ 1100`. Layout by container width, not device.

### 1.4 Motion

150 ms ease-out for menus, disclosure and sheets; none when `prefers-reduced-motion`. No decorative
animation.

## 2. Layout and navigation

| Element | Desktop (≥ 1100) | Tablet | Phone (≤ 760) |
|---|---|---|---|
| App bar | Top bar (D-01): logo, 5 destinations + Settings, active = dark text + accent underline | same, labels may shorten to icons+labels | Slim header: page title (or back link to parent), Settings gear on the right |
| Main nav | in top bar | in top bar | Bottom bar, 5 labeled items (Home, Bikes, Maintenance, Rides, Inventory), 64 px + safe area, hidden while a sheet is open |
| Page header | breadcrumb · title · one primary action · secondary actions · ⋯ | | title · primary action full width or in header; secondary in ⋯ |
| Content | 2 columns where useful (Home: 2/3 + 1/3) | 1 column | 1 column, 16 px gutters |
| Sub-navigation | segmented tabs under the header (max 5) | | one horizontal scrollable row, never wrapping into several rows |

`aria-current="page"` on the active item, skip link to main content, focus moves to the page title on
route change.

## 3. Components

New components live in `frontend/src/components/ui/` (one file each, exported from `ui/index.ts`). The old
`components/ui.tsx` re-exports them during migration.

| Component | Purpose | Notes |
|---|---|---|
| `AppShell` | top bar / bottom bar / banners / main | replaces the frame in `App.tsx` |
| `PageHeader` | title, subtitle, primary action, secondary actions, ⋯ menu | one per page |
| `Section` | heading + optional count + action link + content | replaces most `Card`s; a surface only when it groups rows |
| `Disclosure` | `<details>` with styled summary (title, count, hint) | keeps native keyboard behaviour; open state can be URL-backed when needed |
| `Tabs` | sibling views, URL-backed (`?tab=`) | `role=tablist`; legacy values mapped |
| `FilterBar` | bike select, toggles, search over loaded data | |
| `Button` | variants: `primary` (filled accent, one per view), `secondary` (outline), `quiet` (text), `danger`, sizes `md` / `sm`; `busy` state | renders `<button>`; label always text |
| `IconButton` | icon-only, needs `label` (aria-label + tooltip) | ⋯, back, close-less patterns |
| `ActionMenu` | ⋯ or labelled menu button with menu items; keyboard (arrows, Esc), `role=menu` | always visible on touch |
| `StatusBadge` | Overdue, Due, Due soon, OK, Attention, Snoozed, Need a first entry, Unknown | icon + word + colour |
| `Tag` | small facts: indoor, wet, date only, estimated, low, retired | |
| `Metric` | value + unit + marker + label + optional sub-label | handles ≈ / ≥ / — and screen-reader text |
| `ListRow` | generic row: leading (badge/icon), title, meta lines, trailing actions | base for the rows below |
| `ReminderRow` | status, title, part · bike, explanation (2 lines + "Show full explanation"), forecast, primary action (Log done / Replace), ⋯ (Snooze 7 days, +100 km if eligible) | one component everywhere (spec §6.1) |
| `ReminderGroups` | Due now open; Coming up soon, Snoozed, Need a first entry, Up to date as disclosures with counts; preview mode "Showing 3 of 7" | from `GroupedTasks` |
| `IncidentRow` | type, date, part/body area, description, bike, ride link, state; Close incident / Re-open + ⋯ (Edit, Remove) | |
| `LogRow` | date, action, part, measurement/outcome; ⋯ (Edit, Delete) | |
| `PartRow` / `PartTree` | icon by category, name, position, km with marker, attention count, one contextual action + ⋯ | no nested clickable inside link |
| `StockRow` | product, count/amount or "not tracked", minimum/low, Install one, Stock change | |
| `ResponsiveTable` | table on desktop, stacked rows on phone with chosen primary/secondary columns | for Rides, All parts, km sources, wax cycles, punctures |
| `Sheet` (v2) | dialog: header (title + context line), scrolling body, footer Cancel + action-named primary (D-02); desktop centered 480–760 px, phone full height | explicit `primaryAction={{label, onClick, disabled, busy}}`; focus trap, focus return, Escape = Cancel, no outside close, styled discard confirm. Legacy auto-OK mode kept until all sheets migrate. |
| `Stepper` | 2–3 steps inside a sheet (Identify → Configure → Review) for swaps/groupset/corrections | Back keeps inputs; Review uses the existing Preview API |
| `ConfirmDialog` | names the object and the consequence; Cancel focused; danger variant | replaces `window.confirm` |
| `Field`, `FormFooter`, `ChoiceChips`, `RadioCards` | labels always visible, units as suffix, hints, inline errors + summary | |
| `OptionalFields` | disclosure "Cost, shop and notes" that opens itself when it has values or errors | |
| `Toast` + live region | short confirmation, `role=status`, 5 s, Undo only where the backend supports it | |
| `EmptyState` | icon, one sentence, optional primary action | |
| `Skeleton`, `LoadingState`, `ErrorState` | skeleton rows for lists; error with Try again and kept data | |
| `Icon` | ~30 outline SVGs (Lucide-derived, ISC), 20 px | bike, wrench, chain, tire, wheel, battery, brake, ride, inventory, home, settings, more, plus, check, alert, info, clock, calendar, print, search, chevrons, arrow-left, undo, trash, edit, droplet, snowflake/indoor, link |

## 4. Interaction rules

1. **One primary action per view** (page or sheet). Rows get at most one visible action plus ⋯.
2. **Menus are commands, tabs are places, chips are filters or choices, disclosures fold content.**
   Never one generic clickable `div` for all of them.
3. **Dialogs:** Cancel left, action right, labelled with the verb ("Log hot wax", "Swap chain",
   "Close incident", "Delete bike"). Outside click never closes. Escape = Cancel. Dirty form → styled
   "Discard what you entered?" (Keep editing focused).
4. **Destructive** actions: danger style, confirmation that names the object and where it goes
   ("moved to Removed rides"), Cancel focused.
5. **Feedback:** button shows busy state, then toast with the real server result; errors keep the form
   open with entries kept; no success before the backend confirms.
6. **Progressive disclosure:** optional fields folded; folds open themselves when they contain values or
   errors; never fold a required field.
7. **Explanations visible:** at least two lines of every reminder explanation; full text by an explicit
   button, never only a tooltip.
8. **Touch:** 44 px targets with 8 px between; nothing hover-only.
9. **Long text:** no fixed widths; badges/chips wrap; row actions drop below the text on narrow widths.
10. **Printing:** print CSS hides app bar, bottom bar, filters and buttons; status words in black and white.

## 5. Accessibility baseline (WCAG 2.2 AA)

Contrast ≥ 4.5:1 for text, ≥ 3:1 for controls and large text · visible focus ring everywhere · keyboard
reachable menus, tabs, disclosures, sheets · focus trapped in sheets and returned on close · labels on all
inputs, errors linked with `aria-describedby` · live region for toasts · reflow at 320 px without page-level
horizontal scrolling (data tables may scroll inside their own region) · 200 % zoom · reduced motion.
