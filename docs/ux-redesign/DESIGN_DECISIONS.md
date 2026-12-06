# Design decisions

Numbered decisions for the redesign. **Status:** `proposed` (waiting for Dirk) · `approved` · `changed`.
Earlier owner decisions that the redesign touches are quoted so nothing is reversed silently.

## 1. Questions for Dirk (needed before Phase 1)

| ID | Question | Spec says | My recommendation | Why | Status |
|---|---|---|---|---|---|
| D-01 | Desktop navigation: top bar or left sidebar? | Sidebar 208–224 px on desktop. | **Keep a (cleaner) top bar.** | Five destinations + Settings fit easily in a top bar; a sidebar takes ~220 px from every page, and the widest content we have (rides table, timeline, km sources) needs that width. It also keeps Dirk's 2026-11-01 choice. Phone: bottom bar with 5 items + Settings gear in the header, as the spec says. | approved 2026-12-06 |
| D-02 | Dialog button text: "OK" or the action ("Log hot wax", "Swap chain", "Delete bike")? | Action-specific labels. | **Show the action name** in the orange button; keep Cancel left and the button at the bottom exactly as Dirk decided on 2026-12-06. | "OK" does not say what will happen (logging vs. replacing vs. deleting). The layout Dirk asked for (always Cancel + confirm at the bottom, no outside-click close) stays. Short labels in German are checked at 390 px. | approved 2026-12-06 (replaces the "OK" wording) |
| D-03 | Accent colour: darker orange `#C2410C` instead of `#f4511e`? | `#C2410C` with navy brand. | **Yes.** | White text on `#f4511e` is 3.48:1 and fails WCAG AA; `#C2410C` is 5.18:1 and still clearly orange. Navy `#1B3A57` from the logo becomes the identity colour. Still always light. | approved 2026-12-06 |
| D-04 | Rename "Overview" to "Home" (German "Start")? | Yes, URL stays `#/`. | **Yes.** | It is the place you start; "Overview" is also used for the bike's first section. | approved 2026-12-06 |
| D-05 | Bike page 7 tabs → 5 (Overview · Components · Service · Rides · History); Inventory 9 tabs → 4 (Stock · Parts · Supplies · Records) with second-level choices; Rides views in the URL. | Yes, with old links mapped. | **Yes**, with every old `?tab=` link opening the same content (FEATURE_INVENTORY §1). | Fewer, clearer places; nothing removed. | approved 2026-12-06 |
| D-06 | Does the redesign also cover the PHP version (`php/`)? | Not mentioned. | **No, React app only for now.** Later, the PHP CSS could reuse the tokens in a separate small project. | The PHP app is server-rendered with its own templates; doing both doubles the work and the risk. | approved 2026-12-06 |
| D-07 | Settings on phone: gear in the header instead of a 6th bottom tab? | Yes. | **Yes.** | Six tiny tabs crowd the bar; Settings is rarely used. | approved 2026-12-06 |
| D-08 | Purchase price and running cost on the Bikes list cards? | Remove, show in Bike › Costs only (privacy rule §9.12). | **Remove from the list**, keep everything in Costs. | Handover rule "prices only on detail views". Single user, so this is about screenshots/sharing, not access. | approved 2026-12-06 |

## 2. Where this plan differs from the spec (and why)

| ID | Spec | This plan | Reason |
|---|---|---|---|
| X-01 | "Lucide if already available or approved". | Copy ~30 Lucide SVG paths into one `Icon` component instead of adding `lucide-react`. | No new runtime dependency (brief: avoid unnecessary dependencies). ISC licence allows it with attribution. |
| X-02 | Test matrix 320/390/430/768/1024/1280/1440 px, EN+DE, every screen, many datasets. | Screenshots at Dirk's five widths (390, 768, 1024, 1440, 1920) in EN, plus DE at 390 and 1440; automated overflow check at 320. Special datasets built by the screenshot script through the API. | Keeps each phase reviewable; covers the risky cases (narrow + German). |
| X-03 | Sheet migration not described technically. | New explicit `Sheet` footer API; the current DOM-scanning "auto OK" stays as a fallback and is removed in Phase 6. | The current mechanism (MutationObserver finds the form's orange button) cannot show action labels reliably or manage focus. Migrating 49 dialogs at once is too risky. |
| X-04 | Phase 1 "old pages still function". | Phase 1 also restyles all old pages through the tokens (whole app gets the new look at once), structure changes come later. | Avoids months of two visual styles side by side in the app Dirk uses every day. |
| X-05 | Spec suggests a review step for swaps/groupset/corrections. | Review step only where a Preview API already exists (swaps, removals, corrections, starting km). Simple installs stay one step. | Spec itself says not to force a wizard and not to simulate effects; this makes that concrete. |
| X-06 | Spec §7.6 calls the groups "Stock / Parts / Supplies / Records". | Same, but Chains also gets a direct link from Home (chain rotation is a weekly task for Dirk). | The app has a full chain rotation and wax workflow; the chain summary on Home already links there and should keep doing so. |
| X-07 | Spec removes the per-row bike dropdown on Rides. | Desktop keeps a compact bike select on each row (shown as text until clicked); phone uses the bulk selection mode. | Reassigning a ride's bike after a sync is a common fix; a per-row control on desktop is the fastest way. Spec's concern (accidental change while scrolling) is solved by not rendering a live `<select>` until clicked. |

## 3. Decisions already made by Dirk that the redesign keeps

- Always light, no dark mode (2026-11-01).
- Dialogs never close on an outside click; Cancel asks before discarding (2026-12-06).
- Folded `<details>` sections and less on screen (preference).
- One "Close incident" button with "What did you do?" (2026-12-06).
- English + German; every new text gets a German entry (2026-11-15).
- Production rule: never break existing data (2026-11-14). The redesign changes no data.
- Print to-do list at `#/todo` (2026-12-06).

## 4. Decision log

| Date | ID | Decision | By |
|---|---|---|---|
| 2026-12-06 | — | Phase 0 docs created; no code changed. | Claude |
| 2026-12-06 | D-01…D-08 | Plan approved with all recommendations (top bar, action-named dialog button, accent #C2410C, Home, 5 bike / 4 inventory sections, no PHP, Settings gear on phone, no prices on Bikes list). | Dirk |
