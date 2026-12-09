# Decisions and assumptions

Reversible decisions made without asking, so work could continue. Each says what to change if
you disagree. Dates are 2026-10-24 unless noted.

## Stack and runtime
1. **Stack as agreed**: Python 3.13, FastAPI, Pydantic, SQLAlchemy 2.1, SQLite, Alembic; React 19 +
   TypeScript + Vite served by the backend. All mileage, reminder and stock logic lives in Python
   services; the UI only displays it.
2. **One launcher, local only**: `python -m bikelog` (or `BikeLog.exe`) binds to 127.0.0.1, default port
   8765 (falls back to a free port), opens the browser. Mutations need a per-launch token
   (`X-BikeLog-Token`) and the Host header is checked (DNS rebinding). No CORS.
3. **Data outside the install folder**: `%LOCALAPPDATA%\BikeLog` on Windows, `~/.local/share/bikelog`
   elsewhere, or `BIKELOG_DATA_DIR`. A data folder inside the install folder is refused.
4. **Backups**: a backup before every schema upgrade, a daily backup on start (kept: last 10), manual
   backup/export/restore. Restore takes a safety backup first.
5. **Demo data only in demo mode**: `--demo` uses a separate `demo/` database. Seeding refuses a
   database that already has data.

## Time and mileage
6. **Times**: stored as UTC; date-only entries mean the start of the local day (Europe/Berlin by
   default, changeable in Settings; changing it recomputes ordering and all usage).
7. **Installation periods are start-inclusive, end-exclusive.** A ride on the day of a date-only part
   change goes to the part installed that day and is flagged "ambiguous change date" until you confirm
   the equipment on the ride. Add a clock time to avoid the flag.
8. **Usage is never accumulated**: `usage_contribution` is rebuilt per ride from rides, installations,
   explicit ride equipment and usage profiles, so repeating an operation cannot double-count.
9. **Starting mileage** has an effective date and an estimate flag; rides before that date are treated
   as already inside it. Unknown prior use shows totals as "≥" (a minimum); estimates as "≈".
10. **Direct-drive trainer profile** removes wheels (and what is mounted on them: tires, tubes,
    cassette, rotors) and brake pads from VirtualRide/trainer rides. Editable per profile.
11. **Explicit ride equipment** works per bike-level slot (e.g. which chain or wheel was used); parts
    mounted on that part follow it.

## Maintenance
12. Rules list the actions that reset them. Liquid wax never postpones hot wax; a bleed never resets
    the 2-year fluid interval; snoozing records no maintenance. A logged reset/cycle action clears
    obsolete snoozes.
13. A maintenance entry dated the same day as a ride counts as done *before* that ride when both are
    date-only (open question: say if you prefer "after").

## Spare parts and replacement (Dirk's specs of 22:45, 22:47 and 22:49)
14. **Three tracking modes**: individual items are components (own identity and history); counted
    stock and bulk supplies are stock lines (`consumable` table, `tracking_mode` COUNTED or BULK).
    The table keeps its old name to avoid a risky rebuild of existing data.
15. **Never both stock and installed**: identical unused parts are a quantity per product. Installing
    one (from Replace or "Install one") creates its individual component *in the same transaction* as
    the stock decrease. Individually tracked spares of the same product are shown next to the count.
16. **Removed-item outcomes**: Stored spare, Awaiting inspection/repair, Retired, Discarded, Sold/given
    away. Out-of-use outcomes keep the component and all history (the database refuses deletes). Default
    suggestions per type: bar tape, pads, quick links → Discarded; tubes → Awaiting repair; others → Stored.
17. **A part awaiting repair cannot be installed** until a repair is logged (a successful outcome such as
    "Repaired" returns it to the spares automatically) or its status is changed.
18. **Work sessions**: each user action (replace, move, install, remove, log maintenance, stock change)
    is one work session that groups its separate transactions. Undo works per session and is refused
    when later records depend on it. Parts created by an undone session stay as "record of an undone
    operation" so nothing disappears.
19. **Costs count once**: only purchases (and returns) carry money; using stock never does. A part
    bought during a replacement carries its price; a part drawn from stock has no own price.
20. **Stock units**: one unit is one usable item (a tube, one pad set for one caliper, one rotor, one
    chain, one quick link, one bar tape package). Packages are recorded separately on the purchase.
21. **Compatibility** is stored per product and bike, verified or not. Spares are labelled "verified
    fit", "listed, not verified", "same product" or "not recorded".
22. **Shopping list** is suggestions only, from optional minimum stock. Nothing is ordered.
23. **Inner tubes and quick links** were added as component types (tube on a wheel, quick link on a chain).

## Imports and Strava
24. Source identity `(source kind, account, reference)` is unique in the database. The Strava export
    CSV and the API use the same identity.
25. Imports never change inclusion: excluded rides stay excluded. Local edits are stored as overrides
    and survive re-imports.
26. **Strava API connector is isolated and off by default** (`BIKELOG_ENABLE_STRAVA=1`). Your earlier
    choice (permanent storage at your own risk) is supported, but no live connection was ever made; see
    docs/strava.md for the exact blockers.

## Groupsets (Dirk's request of 2026-10-25)
28. **Groupset templates are data** (`bikelog/groupset_templates/`), one module per groupset, checked by a
    test for every option combination. Importing creates products (reused by maker + model) and one
    component per part in a single work session, so it can be undone in one step.
29. **Occupied positions are kept by default**: the new part becomes a spare unless you choose Replace.
    Wheel-mounted parts (cassette, rotors) go on the installed wheels, or become spares without wheels.
30. **Ultegra Di2 R8100 data is unverified**: taken from retailer listings because shimano.com was not
    reachable here. The app shows a warning; correct the template after checking Shimano's spec pages.
    Di2 wires are offered but unticked (lengths depend on the frame); the charging cable is a tool, not a part.

## Costs and journal (Dirk's requests of 2026-10-25)
31. **Initial cost** is the bike's purchase price (with date). **Running cost is never typed in or
    stored**: it is added up each time from part prices, stock used and service costs, so corrections and
    undo change it automatically.
32. **Each euro is counted once**: a part's price counts for the bike it was *first* installed on (moving
    it later does not move the cost; parts on a wheel/crankset follow that part's bike). Spares never
    installed count for no bike. A part drawn from stock has no own price; its share is the stock line's
    average purchase price, marked ≈. A product's reference price is information only, never spent money.
33. Parts that came with the bike: leave their price empty (they are inside the purchase price). The
    bike page lists how many installed parts have no price.
34. A cost on a maintenance entry logged for several parts is one fee, stored on the first entry only.
35. **Journal**: dated notes (Note or Issue, issues can be marked resolved) on a bike or a part. A part's
    entries also record its bike, so they show in the bike journal. Notes written on maintenance entries
    (symptom, work done, notes) appear in the same journal, read-only, so there is one place to read what
    happened. Entries can be edited or removed (voided, never deleted).

## JSON product import (2026-10-25)
36. **One template per part type**, generated from `product_specs.py` (JSON Schema + example + agent
    instructions); a test keeps the shipped files in sync. Spec fields are optional; unknown spec keys are
    kept and reported, so a template never blocks useful data.
37. **Files are all-or-nothing** with every error listed by path. Products are matched by type + maker +
    model: re-import is a no-op, changed values update (file wins, app-only keys kept). Items are spares
    matched by label. Only euro prices; scraped data is unverified unless the file says `verified: true`.
38. The command-line import writes a backup first and needs the app closed, like the other commands.

## Strava in Settings (2026-10-25)
39. Strava is set up entirely from Settings: app details (secret write-only, stored only in `strava.env`),
    browser OAuth with the callback on this app (`http://localhost:<port>/api/strava/callback`, single-use
    `state`, 15 min), sync in a background thread after a backup. The command-line commands stay. Changing the Client ID
    drops the old tokens. **Changed 2026-10-25 (Dirk): disconnecting keeps every ride**; it only stops
    syncing and revokes access. Dirk does not want mass deletes.

## Rides area (Dirk's request of 2026-10-25)
40. **Removing a ride never deletes it.** "Remove ride" moves it to Rides → *Removed rides*: it counts no
    km, keeps its source identity, so Strava sync, Re-read and CSV import never bring it back, and it can
    be restored. There is no bulk delete.
41. **The bike of a ride is yours to decide.** Pick a bike (or "no bike") per ride in the list, or tick
    several rides and assign them together. The choice is stored as a ride override, so it survives
    sync and Re-read; the list shows "changed by you · strava: X" with Strava's value. Rides without a
    bike are listed under *No bike* and count for no part.
42. **Sync looks back 30 days** (was 3) so gear changed on Strava for recent rides is picked up. Older
    changes come in with *Re-read all since start date*. Your own bike choice always wins.

## Reminders, tire setup, change log, logs (Dirk's requests of 2026-10-25)
43. **Tube or tubeless lives on the wheel** (`component.tire_setup`: TUBE, TUBELESS, TUBULAR or not set).
    A wheelset moved to another bike keeps its setup; the tire and tube on the wheel follow it. Set it on
    the bike page (wheel row) or the wheel's page.
44. **Sealant reminder is time-based**: top up every 3 months (changeable per part or per type, warning
    14 days before); a top-up or renewal resets it. It runs only when the tire's wheel is tubeless
    (`service_rule.requires_setup`); otherwise it shows "Not for this setup" and stays out of the to-do
    list. Brake fluid (24 months) was already time-based and is now tested end to end.
45. **Change log is automatic and separate from the journal**: every created part/bike, every changed
    field (old → new), every install/remove/correction is written by a database-session hook, with time,
    who (you in the app, Strava sync, CSV import, JSON import, demo) and the operation. It cannot be edited
    or deleted (triggers). It starts with this version; older history is in the installation and
    maintenance lists. Product (catalogue) edits are not in it yet.
46. **Diagnostics**: refused actions, operations, imports, syncs and unexpected errors (with traceback)
    go to the rotating log; Settings → Diagnostics shows and downloads it, redacting secrets again on
    the way out.
47. **Headset and power meter** are part types (a power meter can sit on the bike or on the crankset).
    Headset service default: 5000 km or 12 months. Power meter actions: zero offset, battery, firmware;
    no default reminder (add a time-based one per part if wanted).

48. **Every build says which code it is**: the backend commit (git, or `build_commit.txt` written by
    the PyInstaller spec) and the screens' commit (`frontend/dist/build-info.json` from Vite) are shown
    in Settings and by `--version`. A mismatch shows a red bar; the spec refuses to bundle a stale
    `frontend/dist`; a second start warns when an older copy is still running. Reason: Dirk saw the old
    Strava panel after updating (2026-10-25).
49. **One build script and commit-named installers**: `packaging/build.ps1` does pull → packages →
    tests → screens → exe → installer and stops at the first failure; installers are named
    `BikeLog-<version>-<commit>-setup.exe` (superseded by 50: the name now carries the version).
50. **Semantic versioning with one source**: `bikelog.__version__` (MAJOR.MINOR.PATCH) is the only place
    the number is written; Vite, the PyInstaller spec (exe file properties, `build_version.txt`) and the
    installer read it. The tagged release commit (`vX.Y.Z`) shows the plain number; other builds append
    the commit (`0.2.0+abc1234`, semver build metadata). `scripts/release.py` bumps, dates CHANGELOG.md,
    commits and tags on the feature branch; tags may be pushed, main is never touched. 0.1.0 = the first
    Windows build (untagged); 0.2.0 = first tagged release.
51. **Purchase bundles**: a groupset bought as one bundle (one price, shop, date) is a `purchase_bundle`
    with member parts that carry no own price, so the money is counted once, for the bike most members
    were first installed on. Per-part shares are shown as estimates only. Later replacements (pads,
    rotor, chain) are separate parts with their own price; originals stay members. Wrong bundles are
    voided, never deleted; undoing the import voids its bundle. Existing parts can be grouped later
    (bike page → Group parts as a bundle). Reason: Dirk bought his Ultegra group as a bundle (2026-10-25).
52. **Bundle parts kept as spares at import**: per item, "spare" puts it in storage although a bike is
    chosen (e.g. the BSA bottom bracket that does not fit the TIME NXR). It stays a bundle member.
53. **Km from before** is the part's starting mileage (value, "as of" date, estimate flag). The part
    page offers it when none is set and defaults the date to the day the part was first installed, so
    rides from then on count on top (e.g. wheels with a few thousand km on a bike with 150 km).
54. **Fresh start without losing anything**: Settings → Fresh start needs the typed word RESET, writes a
    backup named `…-kept-before-reset.db` that is never pruned, then empties the database in place (drop
    all tables/views/triggers in one exclusive transaction, migrate again, default rules) so it works
    while the app runs and on Windows (no rename of an open file). Strava app details and login
    (`strava.env`) are kept by default, with a tick box to clear them too. Any backup can be restored
    from Settings; a restore first writes a `…-kept-before-restore.db` backup. (Dirk 2026-10-25.)
55. **Ride incidents are journal issues**: an incident is a journal ISSUE with `ride_id` and
    `incident_type` (FLAT/CRASH/DEFECT/OTHER), dated on the ride, on the affected part (or the ride's
    bike). No separate table, so incidents get resolve/void/no-delete for free and show in every journal.
    A part's journal includes entries of parts mounted below it on that date. (Dirk 2026-10-25.)
56. **Dry/wet is local ride data** (`ride.conditions`), an editable field outside SOURCE_FIELDS, so a
    Strava re-sync or CSV re-import never overwrites it.
57. **Assemblies are parent installations**: wheelset → wheels → tire/tube/hub/spokes/rim tape/sensor,
    hub → bearings, rear derailleur → pulleys, crankset → chainrings, chain → quick link. Km flow down the
    parent chain, each part keeps its own km and starting mileage (a new tire on a 2,000 km wheel starts
    at 0). A bike has either two wheels or a wheelset. The crank spindle is not a part: on Hollowtech II
    it is part of the drive-side crank.
58. **Carry-over at replace**: child parts can move to the new part in the same work session; the
    default is on unless the child's own limit (PARENT_COUNT) is reached.
59. **Quick links by number of chains** (PARENT_COUNT, default 2): Connex/KMC/Shimano say reusable a few
    times, no km figure; counting chains served is what can be tracked.
60. **Ride-hour rules**: interval_hours/warn_hours count moving time since the last action; rides with
    no time are listed, not guessed. Used for charging: Assioma PRO RS-1 spec ≥60 h (up to 160 h after
    firmware), default 50 h (80 h since decision 77); Magene sensor ~500 h per retailers, default 400 h or 12 months (months are
    Dirk's guess). Di2 BT-DN300 ~1000 km per retailers, default 800 km. All PERSONAL/unverified.
61. **Charge rules start as "insufficient information"** until the first Charged is logged, because the
    state of charge at install is unknown. Lever coin-cell rule exists but is off by default (Dirk's
    the rule only matters for wireless levers such as ST-R8170; switch it on per part).
62. **Bike-level rules** live in `service_rule` with component_type "BIKE" (default) or `bike_id` (per
    bike), and maintenance events with a bike and no part. Reason: torque check, frame inspection and
    Di2 system checks concern the whole bike, not one part (coverage review 2026-10-25). Without a logged
    check they show "not enough info" instead of guessing from the purchase date.
63. **Torque re-check is part of the bike's torque check**, not one reminder per part: parts with a
    torque spec fitted after the last torque check and ridden since make it due, listed by name. Reason:
    a groupset import would otherwise raise 20 reminders at once.
64. **Measurements set the outcome only when none is picked**; a typed outcome wins. Limits are per action
    (Shimano pads/rotors MANUFACTURER, chain 0.5 % shop guidance; 0.4 % warning personal) and only apply
    when the unit matches.
65. **Setup-dependent rules** (tubeless, mechanical shifting, electronic shifting) stay in the catalog for
    other users and are NOT_APPLICABLE (hidden) where the setup does not match. Dirk: Di2 only, discs only,
    never tubeless. Wheels without a setting use the default tire setup (TUBE); bikes without a shifting
    setting count as electronic once a battery is fitted.
66. **Shoes are rider gear, not mounted parts**: put "in use" with a date (disposition IN_USE, history
    kept), they and their cleats count every ride that has a bike while in use, whatever the bike. Two
    pairs in use at once both count; store one to stop it.
67. **Event-based checks** (crash → frame/hanger, worn chain → cassette/chainrings, wet ride → re-wax,
    bed-in after fitting) are computed from the history on read, like every other reminder, and clear
    when the matching check is logged after the event.
68. **Unknown CSV bike names are kept, not guessed**: the ride gets no bike, is marked uncertain with
    "csv: NAME (no bike with this name)", and the import summary lists the names. Adding a bike with that
    name and importing again assigns the rides and clears the note. No fuzzy matching.
69. **"At least" instead of a guess**: km since a service done before a "km from before" date are a lower
    bound, because the km between the service and that date are inside the starting value.
70. **Rides inside a bike's starting km are not counted as rides** in the bike's ride count (shown apart),
    so rides and km agree. A ride before the purchase date is flagged, never moved or dropped.
71. **Part names carry no bike name** unless the plain name is taken (parts move between bikes; the
    database keeps labels unique per type, including records of undone imports).
72. **Groupset templates stay data, with shared building blocks** (`_shared.py`) for repeated parts
    (brakes, rotors, chain + quick link, AXS batteries). SRAM parts are named by product name where
    retailers disagree on part numbers; nothing is marked verified without the maker's own documentation.
73. **SRAM AXS batteries are parts of the derailleurs** (BATTERY may mount on a derailleur) and the
    template gives them a per-part charge rule in ride hours (55 h; SRAM: about 60 h).
74. **Sample data only in a database the app has just created**: the launcher checks that the file did
    not exist before opening it, and `seed_sample` refuses a database with any bike, part or ride. The whole
    database is flagged (`sample_data` setting) and every record is logged with source SAMPLE; Fresh start
    drops everything, flag included. Built from code with a fixed random seed (same sample every time),
    dates relative to the first start. Command-line runs (backup, export, Strava, product import) never seed.
75. **The yearly full service is one bike-level reminder with a checklist**, not a bundle of the per-part
    rules: logging it records which jobs were done (in `work_done`) and resets only itself, because a job
    like a brake bleed has its own interval and its own record on the part.
76. **Tire pressure is a free-text note on the tire** (`component.pressure_note`), not a number with
    units or a reminder: riders write "4.8 bar", "70 psi" or "4.5 wet". It lives on the tire, so it moves
    with the tire.
77. **Assioma pedal charge every 80 ride hours** (Dirk, 2026-10-26; Favero quotes 60 h, up to about 160 h
    with newer firmware). Changed defaults are applied by migration only to rows still at the old default.
78. **An incident affecting several things is one incident, stored as one journal issue per affected
    thing** (shared `incident_group`), so every part keeps the incident in its own journal and history,
    while the ride shows and edits it as one. Counts on the ride count incidents, not entries.
79. **What an incident can affect is data** (`catalog.INCIDENT_OPTIONS`), resolved against the parts on the
    bike on the ride date. When no such part is recorded, the position or body area is offered by name and
    saved as text (`affected`), so a flat can be logged even before tires are entered.
80. **Removing an incident voids it** (reason "incident removed") and Restore brings it back; unticking
    a part while editing voids only that part's entry. Nothing is deleted.
81. **Bike page groups are a display choice, not data**: "Installed now" is grouped by part category in
    the screen only (groupset = drivetrain, brakes, controls and the shifting battery), so no grouping has
    to be kept in sync when parts move. Groups start folded; due reminders stay in sight.
82. **Lint upgrades keep the same rules**: with eslint-plugin-react-hooks 7 only `rules-of-hooks` and
    `exhaustive-deps` are on (as with v5), not the React Compiler rules. esbuild's postinstall (it checks
    the platform binary) is approved by `allowScripts` written by `npm install-scripts approve esbuild`.
83. **Swaps are shortcuts to Replace, not a new operation**: Manage parts → Swap chain / wheels / wheelset
    / tire opens the existing Replace dialog for the installed part of that type, so spares, stock, the
    old part's outcome and carried-over parts behave exactly as before. A spare that already has parts in
    a position (a stored wheelset with its wheels) keeps them: those children of the old part are not
    ticked to move, and replace() refuses to carry a part into a taken position.
84. **A flat names the tube and/or the tire per wheel**: FLAT options are front/rear tube and front/rear
    tire (catalog.INCIDENT_OPTIONS); choices carry `wheel` and `damage` so the form asks "tube only" or
    "tube and tire" per wheel. Wheels set (or defaulting) to tubeless or tubular offer no tube. Older
    incidents on "Front tire"/"Rear tire" by name keep their text and still edit.
85. **Spares to keep are per part type, not per product**: setting `spare_minimums` (JSON, default
    {"INNER_TUBE": 2, "TIRE": 1}; 0 removes a type) is checked against counted stock of that type plus
    stored individual spares, whatever the brand. Below it, the type goes on the shopping list with the
    per-line minimums. Suggestions only; nothing is ordered.
86. **Overview shows what to act on and folds the rest**: Upcoming tasks keeps OVERDUE/DUE/ATTENTION
    open and folds DUE_SOON, SNOOZED and INSUFFICIENT_INFO; chains, brakes and recent rides are one folded
    line each.
87. **Incident = what happened, repair = what you did** (Dirk 2026-10-26): repairs are stored per affected
    entry (journal_entry.repair REPLACED/REPAIRED, repair_text, repaired_on, repair_session_id; migration
    0012). Each fix is one work session holding the replace, stock use, install or TUBE_PATCH event;
    undoing that session (Undo fix, or Inventory → History) clears the repair and reopens the incident.
    The incident is solved, on the latest fix date, only when every affected entry has a repair.
88. **Tubes default to stock items**: replacing an untracked tube position uses one unit of a counted
    INNER_TUBE stock line (no new part). Tires taken from stock, stored spares and newly bought tires are
    installed on the wheel at that position when the wheel is recorded. Body areas and whole-bike
    incidents have no Fix; Solved stays for those.
89. **One "Where does it go?" list, built by the backend** (spares.mount_targets, GET /api/mount-targets):
    every bike position and every part of a parent type (on active bikes, and off any bike), with the
    path (wheelset › wheel) and the occupant. Types with parent types go only on a part, except wheels,
    batteries, power meters and sensors (catalog.ON_BIKE_TOO), which may also sit on the bike itself.
90. **Broken spokes count on the wheel, not as a service rule**: SPOKE_REPLACE events on a wheel since its
    last WHEEL_RELACE (or since the spoke set was fitted) are counted by maintenance.spoke_info; the
    "Re-lace" item is computed (like the hanger-after-crash item) with the threshold in the setting
    spoke_relace_after (default 3), so no service_rule table rebuild was needed. A "Broken spoke"
    incident is fixed on the wheel (repairs._fix_spoke), never by replacing the wheel.
91. **The groupset is a view, not a stored record** (services/assemblies.py): it is the parts in groupset
    positions on the bike now (categories Drivetrain, Brakes, Controls and BATTERY, the same grouping as
    "Installed now"), plus groupset-type parts mounted on a non-groupset part (cassette and rotors on the
    wheels). Parts are swapped one at a time (chains every few thousand km, pads, cassette), so a stored
    groupset would need its own install/remove history and could drift from what is really on the bike.
    As a view a new chain joins by being installed and the old one leaves by being removed, with nothing
    to keep in sync. The name comes from the purchase bundle (groupset import), otherwise the most common
    maker; the price stays on the bundle (DECISIONS 51). Its km are bike km since the earliest groupset
    part still on it was installed; each part keeps its own km. Wheelsets stay a real part (they carry
    wheels and move between bikes as one). Part trees come from `assemblies.tree` (open installations).
92. **Chain rotation keeps almost nothing of its own** (services/chains.py, migration 0013): only
    component.rotation_bike_id (set when a chain first goes on a bike, or by hand) and component.mark.
    "On / waxed, ready / dirty" comes from maintenance.chain_row (hot wax and wear events); the prompt
    comes from the hot-wax rule of the chain on the bike (DUE_SOON or worse: swap to the ready chain that
    rested longest, or wax when none is ready); the timeline from installations and WAX_HOT events. A swap
    is inv.replace (old chain stored, keeps its km) in its own work session, so Undo works as everywhere.
    The hot-wax task of a rotation chain carries the prompt (`rotation`) and hides "Log done".
93. **Swaps and waxes from the rotation count after that day's rides**: a date alone means the start of
    the day, which would move that day's rides to the new chain. The one-click swap sends the current time;
    the Wax chains form sends the end of the chosen day (now, for today).
94. **Groupset actions follow how a bike is built** (Dirk 2026-10-26): Add groupset is a first-setup
    shortcut (Installed now, only while the bike has no groupset parts); afterwards a groupset is changed
    part by part (Change parts → Change a groupset part = normal Replace) or as a whole (Replace whole
    groupset = the same import with occupied positions replaced, old parts stored with their km).
    Manage parts is grouped Add / Remove / Change; Remove a part reuses RemoveForm.
95. **Delete only what has no history; everything else is retired** (inv.delete_bike / retire_bike /
    restore_bike): a bike counts as empty when it has no rides, installations, maintenance events,
    journal entries or usage (inv.bike_history_counts), which matches the trg_bike_no_delete trigger.
    Deleting removes its own settings rows (starting km, bike rules, snoozes, compatibility), unlinks work
    sessions and chain rotations, writes a DELETED change-log row, and adds its Strava gear id to the
    setting strava_ignored_gear, which the gear mapper skips so a sync never re-creates it. Retiring can
    take the parts off into storage in one work session.
96. **Frame and fork are parts; the bike is the build** (Dirk 2026-10-26, services/frames.py, migration
    0014): catalog types FRAME and FORK, component.warranty_until, disposition WARRANTY_RETURN.
    `ensure_frames` gives every active bike both parts (on create, at start-up, after imports and Strava
    sync) installed at the bike's first day (purchase, creation, first ride or starting km, whichever is
    earliest) with the bike's STARTING adjustment copied. While that automatic installation (note
    AUTO_NOTE) is the part's only one it follows the bike's start back when older rides arrive; a real
    swap is never touched. Automatic installations do not count as bike history (delete stays possible),
    frame/fork are left out of unpriced-part warnings (they came with the bike) and of change notices when
    other parts changed. Retire with parts off keeps them on the bike. `frame_history` lists bike-level
    FRAME_INSPECT events and CRASH incidents inside the part's installation periods.
97. **Sending a part away is a service order, for any part** (Dirk 2026-10-26, services/service_orders.py,
    migration 0015): service_order keeps where the part came from (bike or parent part and slot), shop,
    reason, linked incident, and the return (outcome, cost, receipt, notes, replacement). Sending removes
    it with outcome AWAITING_SERVICE (no km while away). Four outcomes are kept apart: REPAIRED_PAID,
    REPAIRED_WARRANTY, REPLACED_WARRANTY (new part created in the return session; old part
    WARRANTY_RETURN, keeps its km), NOT_REPAIRED (stored or discarded). The cost is a REPAIR maintenance
    event with the bike it came from, so bike costs count it once. Putting it back replaces a part fitted
    meanwhile (stored). The linked incident's entries for the part (or the whole-bike entry) get the fix;
    it is solved when every entry is fixed. Both steps are work sessions; undo voids or reopens the order
    (clear_for_session). Rides on a bike that had a frame/fork but has none that day get NO_FRAME/NO_FORK
    flags; the bike is not blocked (the ride date may simply be wrong).
98. **Frame and fork are one piece** (Dirk 2026-10-26): only FRAME is added automatically (type name
    "Frame and fork"); FORK stays as an optional separate part type so existing data keeps working.
    frames.drop_auto_forks (run by ensure_frames) removes a fork whose only record is the automatic
    installation (no other installation, work, journal, status, repair, price, serial, warranty, product,
    note or mark): its usage rows and starting km go with it. No NO_FORK ride flag.
99. **Part life and forecasts are computed, never stored** (Dirk 2026-10-27; services/part_life.py,
    maintenance._forecast). A part is finished when its disposition is out of use for good (OUT_OF_USE);
    its life runs from the first installation to the last removal (else the retire date); km, hours and
    certainty come from component_usage, so starting values and uncertain rides show as ≈ / ≥. Parts
    never installed are left out; frame/fork too. The forecast uses the subject's km (or ride hours) over
    the last 28 days, or since the reminder's count started if that is later; it needs at least 3 rides
    and 7 days, otherwise it says why there is none. It is a separate `forecast` field: status and
    explanation still go by the km actually ridden. A months limit that comes first is named.
100. **Look and feel: sporty activity-feed style, our own branding** (Dirk 2026-11-01, "make our app look
    similar to strava.com"). Top bar with text navigation (bottom tab bar on phones), light grey page, flat
    white cards, one orange accent (`--accent`) for the main action, active tab/nav and chips, blue links,
    big stat numbers with small grey labels. A similar feel, not a clone: own logo, name and colour values;
    no fonts, icons or assets from another app. Only CSS and the page skeleton changed. docs/ui-style.md.
101. **Always light, white page** (Dirk 2026-11-01: "the background color is still dark, change it to
    white"). No dark mode: the `prefers-color-scheme: dark` block is gone and `:root` sets
    `color-scheme: light`; `--bg` is white.

102. **A groupset can be added from Add part too** (Dirk 2026-11-01): "Groupset" is a pseudo-type at the
    top of Add part's type list (not a component type: a groupset stays a view of its parts, DECISIONS
    91) and renders the same GroupsetImport as the bike page, with the bike picker (or none = spares).

103. **Maintenance log entries can be edited and deleted** (Dirk 2026-11-01: "edit and delete buttons
    to remove log entries"). Delete is a void like everywhere else (no hard deletes): `voided_at` +
    reason "deleted", its supply transactions are voided with it (stock comes back), reminders and costs
    no longer see it, and Restore un-voids both. An entry taken back by Undo of its work session cannot
    be restored on its own (use the session). Edit changes only the descriptive fields (date, cost,
    symptom, work done, outcome, measurement, notes); which part, which action and which supplies were
    used are fixed: delete and record again. Changed, deleted and restored entries write change-log rows
    (ENTRY_CHANGED / ENTRY_DELETED / ENTRY_RESTORED) on the part, or on the bike for a whole-bike entry.
    Add part has Save / Cancel, both returning to the Inventory list (Dirk: "so the view goes back to
    the inventory screen").

104. **Breadcrumbs follow the way you came** (Dirk 2026-11-01: "how do i go back?"). Shown on every page
    below a main menu item (part, bike, groupset pages), above the page. Each page you open from another
    page is added; a main menu item starts a new trail; opening a page that is already in the trail (a
    crumb, the browser's back button) cuts the trail there. The tab you were on is a crumb of its own
    (Inventory › Installed, TIME NXR › Rides) so going back opens that tab. Opened directly, or straight
    from the main page it lives under, a page gets the trail of where it lives (Bikes › bike › Groupset).
    At most 7 steps (older middle steps drop). Logic in `frontend/src/crumbs.ts` (pages name themselves
    with `useCrumb`), shown by `components/Breadcrumbs.tsx`; trail and names kept in sessionStorage for
    the browser tab only.

105. **Same name for a second identical part** (Dirk 2026-11-01: a spare bottom bracket with the same
    label was refused). Every physical part is its own record, so a name already used by a part of that
    type no longer blocks Add part: `inventory.free_label` saves it as "name (2)", "(3)", … (the same
    numbering replacements and groupset imports already used). Labels stay unique per type, so every
    list, picker and import still tells the parts apart. Renaming onto a name in use is still refused,
    with a hint.

106. **Pick lists, shops first** (Dirk 2026-11-01: where a part was bought, a dropdown of shops, and a
    place in Settings to manage such lists). Records keep the shop name as text in their own column
    (`shop` on bike, component and consumable_txn, new in migration 0016; `merchant` on bundles and
    `shop` on service orders already existed). `pick_list_item` holds the names on offer per list.
    A before_flush hook (`services/picklists.py`) stores every name as the list spells it, adds new
    names, follows merges and unhides a hidden name used again, so typing never creates near-duplicates.
    Rename and merge rewrite the records through the ORM (change log rows); merged and hidden entries
    stay (no deletes). A new list = one entry in `LISTS` naming its columns; API, hook and Settings →
    Lists pick it up. Text instead of a foreign key keeps every existing record, import and export as it
    was.

107. **One short way to install a tire** (Dirk 2026-11-01: "installing tires is clumsy and broken").
    Before, a tire went on only through bike → Manage parts → Install a part, and only if it was already
    in storage; a stored part's own page had no Install, and "Swap tire" was greyed out until a tire was
    on. `components/InstallHere.tsx` asks where (positions from `/api/mount-targets`, now with `under`
    = only positions on that part or parts mounted on it, and `occupied_id` / `parent_type` per target),
    a spare from storage or a new part (created and installed in one call), and the date. Used for
    "Install a tire" (wheelset/wheel page, bike page) and "Install" on a stored part's page. A taken
    position offers "Change it" = the normal Replace of the part that is there.

108. **A wheelset always has a front and a rear wheel** (Dirk 2026-11-01: "nothing where I can select
    front or back"). `services/wheels.py` `ensure_wheels` adds "<wheelset> front wheel" / "rear wheel"
    inside a wheelset that never had a wheel in that position, installed from the wheelset's first day
    with its starting km; run when a wheelset is added (API) and at every start. Install a tire offers
    new / used (km from before → prior usage RECORDED with a starting value, an estimate) / spare, and
    "Move the front tire to the rear wheel" / "Swap front and rear" through the existing move (swap)
    service. Installs dated today happen now (a tire taken off earlier today frees the position first).
109. **Broken spokes are logged on the wheel** (Dirk 2026-11-01: "a way to log when a spoke breaks ... and
    when it got replaced ... an alert when the 3rd spoke broke"). A break is a "Broken spoke" incident on
    the wheel (`services/spokes.py`: log_broken, mark_replaced, remove_broken; API
    `/api/components/{wheel}/broken-spokes`), replaced through the incident fix (repairs.fix → SPOKE_REPLACE
    event, stock use, undo). `maintenance.spoke_breaks` lists breaks (incidents plus SPOKE_REPLACE events
    logged on their own, not double counted: an event whose work session fixed a spoke incident on this
    wheel belongs to it). The count since lacing now counts breaks, not replacements; at the limit
    (default 3) the reminder reads "Replace the wheel (or re-lace it)", and an unreplaced spoke is
    ATTENTION. The spokes' install date defaults to the wheel's purchase date (`laced_on`).
110. **Di2 wires and junction boxes are groupset parts** (Dirk 2026-11-01: "the di2 wires are part of the
    groupset"). New types DI2_WIRES (slot DI2_WIRES) and DI2_JUNCTION (slot DI2_JUNCTION), category
    Controls, so `assemblies.in_groupset` and the bike page's Groupset group include them. Groupset
    templates use DI2_WIRES. Migration 0017 retypes existing OTHER parts (and their products) that sit in
    the DI2_WIRES slot or are named Di2 wire / EW-SD… (wires) or junction / EW-JC… / EW-RS910 (junction);
    the bike-level "Inspect Di2 wires" reminder is unchanged. 12-speed Di2 (R9200, R8100, R7150, GRX
    RX825) has no junction box: charging is at the rear derailleur port (Dirk 2026-11-01), so
    DI2_JUNCTION is named "(11-speed Di2)" and no 12-speed template adds one.
111. **Part properties are edited in the app** (Dirk 2026-11-01: Cockpit and wheelset properties).
    `meta.component_types[].specs` sends each type's fields (product_specs.fields_for: type fields,
    torque, weight / colour / material). Add part (`components/Properties.tsx` SpecInputs, `specs.ts`)
    saves them as the part's own specs; the part page's Properties card shows own values over product
    values and edits them with notes (PATCH keeps spec keys that are not fields of the type). New type
    COCKPIT (category Cockpit, slot COCKPIT, torque) for one-piece / semi-integrated bar and stem;
    integration is an enum. Wheelset: rim_outer_width_mm, internal_width_mm (label "Rim inner width"),
    rim_depth_front_mm / rim_depth_rear_mm (front and rear can differ, Dirk), tire_size_range (text).
    fields_for drops a common field (weight, colour, material) when the type has its own with that key.
112. **Install a part creates new parts too** (Dirk 2026-11-01). `InstallForm` (Bikes.tsx) offers "A new part"
    (Inventory's `ComponentForm` with `bikeId`: mount targets of this bike only, a position required,
    "Save and install" → one POST /components with install) or "A part from storage" (`InstallStored`).
    Default: storage when there are stored parts, else new.
113. **The frame in Costs** (Dirk 2026-11-01). `costs.first_frame` = the bike's earliest FRAME installation.
    No bike purchase price and a priced, non-bundle first frame → that price is the initial cost
    (`initial_source` FRAME, not in parts). With a bike purchase price the first frame is INCLUDED (not
    counted). A later frame counts as a part (PART) for the bike it was first installed on. `cost_detail.frame`
    carries the row; the Costs card shows it with a "Frame price" sheet (PATCH components/{id} price, date,
    shop). Bundle items carry `groupset` (link to /bikes/{id}/groupset) or `component_id`.

114. **A wheel's built-in parts are included in a priced wheelset** (Dirk 2026-11-01). `costs.BUILT_INTO_WHEEL`
    (wheels, hub, hub bearings, spokes, rim, rim tape) without own price, inside (now or before, any level) a
    part with a price or a live bundle (`_in_priced_parent`), are not listed as "no price". Parts bought on
    their own (tire, tube, cassette, rotor) still are.

115. **Groupset as a tree under Installed now** (Dirk 2026-11-01). `SetupGroups` (Bikes.tsx) splits the GROUPSET
    rows by the catalog category of each top-level part (`GROUPSET_SUBS`: Drivetrain, Controls shown as
    "Shifting and controls" with the battery, Brakes) into nested `details.setup-sub`, folded like the rest.
    Frontend only; e2e helpers unfold `details.setup-sub` too. Header rows have no links (Dirk): "Groupset N parts ·
    name" like "Wheels and tires N parts · …"; the groupset page link is inside the unfolded group.

116. **Who did the work** (Dirk 2026-11-01). `maintenance_event.shop` (migration 0018), on every entry of a
    batch, editable (EDITABLE), in the SHOP pick list's columns (rename/merge follow). Empty = done yourself.
    LogMaintenance and EventLog's Edit use ShopPicker ("Done by a bike shop (optional)"); Costs SERVICE items
    read "Action (Shop)".

117. **Puncture statistics** (Dirk 2026-11-01). services/punctures.py, GET /api/reports/punctures, Rides tab
    Punctures (components/Punctures.tsx). One puncture = one wheel of a live FLAT incident. Tube/tire = the
    damaged part of the incident, else the one on that wheel that day (`_wheel_of` via installations, the
    removal day included). Model = product maker+model, else the label without " (n)". Stock tubes have no
    record: a flat on an unrecorded tube is the stock line the previous fix on that bike+wheel put in
    (ConsumableTxn USE of the fix's work session, note ": front …"/": rear …"), km = bike ride km between.
    Computed on each call, nothing stored. Logging stays where it was: the ride → Add incident → Flat tire.

118. **Ride notes** (Dirk 2026-11-01). `ride.notes` existed (API, not shown). Now: `rides.RIDE_NOTES_MAX` = 2000,
    trimmed, longer is refused; not a SOURCE_FIELD, so Strava/CSV re-sync never touches it. UI: `RideNotes`
    section on the ride (Rides.tsx), snippet in the ride list.

119. **Strava: known bikes only** (Dirk 2026-11-01). Setting `strava_known_bikes_only` ("0"/"1", editable; PATCH
    /api/settings). On: `_gear_mapper(create=False)` still links a same-name bike without gear id but never
    creates one; an activity with no resolved bike and no RideSource yet is skipped (count
    SKIPPED_UNKNOWN_BIKE, cursor still advances). Already imported rides keep being updated. Re-read
    (rescan) picks skipped rides up once the bike exists. UI: switch in StravaSettings (shown connected or not).
121. **Screen order** (Dirk 2026-11-01). Main screens go: needs doing → current state → history. Reminder grouping
    is one component, `GroupedTasks` (components/TaskList.tsx): OVERDUE/DUE/ATTENTION open (plus DUE_SOON,
    except on the overview where `foldSoon` folds it), SNOOZED / INSUFFICIENT_INFO / the rest in
    `details.task-group` (data-group soon/snoozed/first/ok). Used by Overview, Maintenance and the bike page.
    Explanations clamp to two lines (`Why`, ResizeObserver decides whether "more" shows); the full text stays in
    the DOM. Part page: rare actions in `details.more-menu`; ledger in `details[data-group=ledger]`. Overview
    bike tiles `.bike-strip`. No endpoint or function was removed.

120. **GitHub Releases for friends** (Dirk 2026-11-01). `.github/workflows/release.yml` on `windows-latest`,
    started by a pushed tag `vX.Y.Z` or by Run workflow (the cloud cannot push tags, Dirk prefers buttons). The
    version comes only from `__init__.py`; the workflow tags locally before PyInstaller so the build is the plain
    release version, and `gh release create --target <sha>` creates the remote tag. Before publishing it installs
    the setup silently, starts the app, adds a bike, installs again over it and checks the bike is kept (this is
    the CI proof of "updating keeps data"). Release text = docs/INSTALL.md + the version's CHANGELOG part (folded),
    so friends can read it without repo access. Optional other target repo (`RELEASES_REPO` + `RELEASES_TOKEN`)
    because releases of a private repo are not downloadable by others. Replaces packaging/ci/windows-build.yml.example.

122. **Lubrication entries are product only** (Dirk 2026-11-02). LogMaintenance hides Amount and Cost for actions
    of kind LUBRICATE (hot wax, liquid wax, lube) and lists only WAX/LUBE/OTHER supplies; hints link to
    Inventory → Supplies and Settings → Lists (ShopPicker `hint`). The API still accepts amount and cost.
123. **Change log shows names, not ids** for bike references (`changelog._BIKE_FIELDS`: rotation_bike_id);
    `entries` turns a bare id stored earlier into the bike's name when shown.
124. **Bulk remove / restore rides** (Dirk 2026-11-02). `rides.remove_rides` / `restore_rides` (POST
    /api/rides/remove and /api/rides/restore, `ride_ids`, dry_run, op id) loop the single-ride exclude/restore,
    so the rules stay identical: soft, restorable, never re-imported, km recalculated. The UI sheet runs a dry
    run first to show the part km change. In Removed rides only user-removed rides (not "deleted at source")
    can be ticked. No hard delete.
125. **Inner tubes are tracked parts once a wheel is recorded** (Dirk 2026-11-02: "install a tube and from that
    point on the mileage should be counted"). `repairs.replace_at_position` draws a part from stock
    (`stock.draw_component`, label = the stock name unless it has a product) or creates a new one for tubes as
    for tires, installed at `<day>T23:59` for a date alone (after that day's rides). Without a recorded wheel it
    stays a stock use (punctures still infer the model from the last fix). InstallHere has a "From stock"
    source (POST /api/consumables/{id}/install). `punctures._collect` ignores parts put in by the flat's own fix.
126. **Puncture stats per tube / tire, not per model sum** (Dirk 2026-11-02). `punctures._by_model` returns per
    model `punctures` and `items` (component_id, label, km, punctures, km_per_puncture, in_use); stock tubes without
    a record are one item "From stock (no record of its own)" with the inferred km. Replaces DECISIONS 117's
    summed "km per puncture per model".
127. **Wheel page: Tire and inner tube** (`wheels.tire_and_tube`, `tire_tube` in GET /api/components/{id} for
    FRONT_WHEEL/REAR_WHEEL): per kind current + history from installations on that wheel; km_here = counted
    usage between install and removal, km_total, punctures = FLAT incident groups on that part, ended = removal
    reason + disposition. Parts drawn from stock without a product take the stock line's name (`stock._stock_label`).
128. **Delete a bike for good** (Dirk 2026-11-02). The history tables are append-only by database triggers
    (maintenance, journal, change log, bike with rides), so `services/bike_purge.py` does not wipe rows: it sets
    `bike.deleted_at` (migration 0019), status RETIRED, frees the name ("X (deleted <date>)"), clears and ignores
    the Strava gear, excludes its rides, takes its parts off into storage (or RETIRED) with a CORRECTION of the km
    they did on it, and every list hides it (`/api/bikes`, `list_rides`, `all_incidents`, punctures). The API
    (POST /api/bikes/{id}/purge, confirm_name) takes a kept backup first. Retired bikes are off the overview.
129. **Tires and inner tubes share names; chains get letters** (`catalog.SAME_NAME_TYPES`, `LETTER_TYPES`;
    `inv.free_label`, `_next_label`). Migration 0020 rebuilds `component` (SQLite cannot drop a table constraint):
    the unique (type, label) becomes a partial unique index without TIRE/INNER_TUBE; existing "(n)" suffixes are
    removed for tires/tubes and become letters for chains. `migrate.upgrade_database` now runs migrations with
    foreign keys off and `PRAGMA foreign_key_check` before the commit (SQLite's documented rebuild procedure).
130. **Defect tube / tire and install from a wheel**: `tire_and_tube` rows carry `defect` (a FLAT entry on the
    part with no repair or "Nothing yet"); InstallHere opened on a wheel page lists only that wheel (`under`
    = the wheel), and an occupied position explains "already has X … Replace X".
131. **Chains offered for a rotation** (Dirk 2026-11-02: "no stored chain … but there should be 2 chains"): a
    chain joins the rotation of the first bike it goes on and stayed there after coming off, so it was never
    offered on another bike; chains in counted stock were not offered at all. The picker now offers every
    active chain on no bike (one from another bike's rotation says "moves here"), and chain stock lines
    ("from stock, N left": one unit is taken out of stock and gets its own record). Chains not offered are
    listed folded under "Other chains" with where they are (on another bike, retired).
132. **The mark is part of the name** (Dirk 2026-11-02: renaming a chain to the same name with mark "A" was
    refused; "list it in the system as Shimano XT CN-M8100 12-fach Kette [A] … same logic to tires").
    `component.label` stays the one name shown everywhere and is now "name [mark]"
    (`inventory.with_mark`, `strip_mark`, `name_of`); no new column, so every list, picker and report shows
    the mark without changes. Uniqueness per type (not tires/tubes) therefore means name + mark. A second chain
    of the same name gets the next free letter as its mark (a chain without a mark counts as A); this replaces
    the "(B)" suffixes of 129 (migration 0021 turns "Name (B)" into "Name [B]" with mark B and appends existing
    marks). Marks are at most 20 characters (checked when changed) and contain no brackets. Other part types
    still get "(2)" for a repeated name without a mark.
133. **Hot wax after a liquid-wax top-up** (Dirk 2026-11-02: "300km hot wax, followed by a liquid wax top-up,
    then a fresh hot wax after another 200km … sometimes … a liquid wax top-up and then a fresh hot wax after
    200km"). This replaces "a top-up never postpones the hot wax" (acceptance 2 of the brief, now changed): the
    hot-wax rule has `after_top_up_km` (default 200, migration 0022 sets it on every WAX_HOT rule); with a
    top-up after the last hot wax the hot wax is due at (km at the top-up + after_top_up_km), otherwise at
    interval_km. So a top-up can bring the hot wax forward or move it later. Empty = old behaviour.
    `chains.chain_history` lists `top_ups` [{date, at_km}] per cycle and, for the current one,
    km_since_top_up / hot_wax_due_at_km / hot_wax_left_km; the rotation timeline has kind TOP_UP.
134. **Service intervals and charging** (Dirk 2026-11-02 batch). Most of the batch existed: bar tape is a part
    type (product = brand + model, price, bought on/from, install date; km and now ride hours on the part
    page), "Add km from before" gives pedals their km from a previous bike, brake fluid is the BRAKE_FLUID rule
    on each hydraulic brake circuit (24 months), and the charge reminders were set on 2026-10-26 (Assioma
    80 h; Di2 BT-DN300 800 km). Researched again: BT-DN300 about 1,000 km per charge on most retailer pages
    (front shifting uses most), Assioma PRO RS at least 60 h, 160 h after Favero's 2026 firmware update; both
    retailer-sourced, not verified with the makers, so the defaults keep a margin. New: Settings → Service
    intervals edits the type defaults (PATCH /api/rules/{id}; GET /api/rules adds `own_values`, the number of
    part/bike overrides), and `maintenance.charge_history` (component detail `charging`) lists charges with
    km / ride hours / rides / days between them.
135. **One row per wax application** (Dirk 2026-11-02, table agreed in chat before building).
    `chains.wax_applications(comp)` (component detail `chain.wax`): applications newest first with n (oldest =
    1), type, product (the event's supply), at_km (km since the last hot wax; hot wax = 0; top-up before any
    hot wax = none), ridden_km and days_on while it was the latest, active, ended_by {n, type}, and next_due
    on the active row only (after a hot wax: top-up window and hot wax; after a top-up: hot wax, from
    chain_history's due km). `current` feeds the "Current:" line. chain_history stays for the API and rotation.

136. **No personal name in the shared app** (Dirk 2026-11-02). Publisher / CompanyName = "Bike Log" in
    bikelog.iss and bikelog.spec; the release workflow comment uses `<owner>`. Dirk may rename his GitHub
    account to hide his real name; nothing in the code depends on the owner name except docs/clone URLs.

137. **Wet ride asks for a liquid wax top-up** (Dirk 2026-11-02: "if it rains and i flag a ride as wet, will i
    get a reminder to use liquid wax top up?"). Before, a wet ride made the hot wax due. Now `_cycle_status`
    of the WAX_LIQUID rule is DUE with "Top-up recommended: wet ride on <date>" when a wet ride came after the
    last top-up (or the hot wax) of the cycle, even outside the 250–300 km window and even if a top-up was
    done earlier in the cycle; `_add_wet_ride` skips WAX_HOT while that rule is on. A top-up logged with a date
    only sorts at 23:59:59 that day (`_event_sort`), so the wet ride's km stay before it and the hot wax falls
    due after_top_up_km after the top-up, not after the start of the day.

138. **Self-hosted server mode, single user, Google sign-in** (Dirk 2026-11-02: "i want to host it online, as
    cheap as possible. but with a google account login"; reverses "desktop-only for now"). Same app and
    SQLite database started with `--server`: Google OpenID Connect (scope `openid email`, no Google API
    access), allowlist `BIKELOG_ALLOWED_EMAILS` checked again on every request, HMAC-signed session cookie
    (30 days), CSRF token derived from the session, Host check against the public domain. Everyone on the
    allowlist shares one database; the multi-user design of the 2026-10-26 assessment is NOT built.
    Deployment: Docker Compose (bikelog + Caddy for Let's Encrypt), cloned from the private repo with a
    read-only fine-grained token, nightly `bikelog-update` from main (opt-in). Off-server backups = Hetzner
    server backups + Download in Settings. Location: Germany (Hetzner). Dirk asked about hosting outside the
    EU "so i dont get into trouble with strava": server location changes neither the Strava API terms (they
    bind the developer) nor GDPR (household exemption for own data; and it follows the EU resident anyway),
    so the choice is cost and latency. New databases on a server start empty (no sample); data moves by
    uploading a desktop backup (Settings → Backups → Bring data from another computer → Restore).

139. **PHP + MySQL multi-user web version, separate from the Python app** (Dirk 2026-11-02: "make a php
    version of the software. and remove the strava stuff for now. we add rides manually via a form. and add
    user management ... it needs to be secure. and i need an admin page"; then "we need to use mysql"; on the
    decision card he chose "Full feature match" over a lean first release). Built in `php/` of the same
    repository: plain PHP 8.1+ without framework or Composer (runs on cheap shared hosting, upload by FTP),
    MySQL/MariaDB through PDO prepared statements, server-rendered forms, `?r=<route>` URLs (no rewrite
    rules needed). Every bike table has `user_id` and every query filters on it. Accounts: Argon2id,
    email confirmation, reset links (SHA-256 stored, single use, 1 h), invitations, rate limits in MySQL,
    audit log, admin role; deleting an account is a real delete (GDPR), everything else is voided, not
    deleted. Catalog shared with Python through `scripts/export_php_catalog.py` → `php/app/catalog.json`.
    Simplifications in the base (to be closed by the full port): date-only installations and rides (no
    times), no usage profiles (indoor rides skip wheels/tires/tubes/rotors/pads), CYCLE_WINDOW rules become
    an interval at the window end with the window as warning, PARENT_COUNT rules not yet, no cached totals.
    Rides on a maintenance day count as after it (reminder slightly early, never late). The Python desktop
    app and its server mode (138) stay unchanged.
    Round 2 (migration 002) follows the desktop rules: work sessions make a groupset import or an incident
    fix undoable in one step (parts it created are deleted, installs voided, removals reopened); removed
    parts get a disposition (STORED, AWAITING_SERVICE, DISCARDED ...; discarded/sold/retired retire the
    part); counted stock is a consumable line with `tracking_mode = COUNTED` and a part type, and taking one
    out creates an individual part in the same transaction; spare minimums, spoke limit and default tire
    setup are per-user settings (`user_settings`); incidents are journal entries sharing `incident_group`,
    one per affected part or position; punctures list each tire or tube with its own km, never summed per
    model. The auto frame part does not stop a bike without other history from being deleted.
    Round 3a (migration 003) adds the rule kinds CYCLE_WINDOW and PARENT_COUNT and the hot-wax
    after_top_up_km, and converts the base release's stand-in (liquid wax as "interval 300, warn 50") into
    the 250–300 km window. With dates only, a wet ride counts against a wax from the next day on (a wax
    logged on a day was done after that day's ride), as in the desktop app.
    Round 3b (migration 004): costs follow costs.py (a part counts for the bike it was first fitted to, a
    bundle once for the bike most of its parts went on, stock at its average purchase price as an estimate,
    services from maintenance cost; a part drawn from stock is linked by `from_stock_txn_id` and has no own
    price). Sending away and the return are work sessions, so Undo voids the order or reopens it. The pace
    forecast uses the last 28 days (at least 3 rides over 7 days) and is planning help only.
    Round 4a (migration 005): the product import is a port of product_import.py with the same format and
    rules; spec fields come from product_specs.py through catalog.json (scripts/export_php_catalog.py).
    Checked files wait up to an hour in `storage_dir/imports` under a random token, so "Import" needs no
    second upload. Shop names and the change log hang on two hooks in `Db::insert` / `Db::updateOwned`
    (`Db::$beforeWrite`, `Db::$afterWrite`, set by `ChangeLog::register()`); raw `Db::run` statements
    bypass them, so removals, voids and undo write an explicit `ChangeLog::note`. The change log is
    information only, never used for totals.
    Round 4b: per-user backups are gzipped exports in `user_backups` (newest 20 kept). A restore checks the
    whole file first (every reference must point to a row in the file, required fields present), then in
    one transaction stores a copy, deletes the user's rows and inserts the file's rows with new ids above
    each table's current maximum (`UserBackups::TABLES` lists every reference column; change_log.entity_id
    follows its entity). It never re-adds default rules, so a rule the user deleted stays deleted. Fresh
    start = copy, delete, default rules. "Indoor" is the desktop app's DIRECT_DRIVE_TRAINER usage profile
    (wheels, cassette, tires, rotors, pads excluded); ride start times were already there.
    Round 5a (migration 006): a part's km come from "usage periods" (Domain::usagePeriods): fitted on a bike
    (minus rides that set that wheel position to something else in ride_equipment), worn by the rider
    (shoes with disposition IN_USE, as allocation.py's rider index), or picked for a ride; parts hanging on
    another part inherit its periods. All periods are OR-ed into one query, so a ride counts once. A ride
    left out of the km (rides.excluded_reason) counts nowhere (Domain::COUNTED). CSV import identity is
    (source_kind, source_ref); a ride imported before is never touched again (local edits win, removed
    stays removed), a simplification of imports.py which updates source values under local overrides.
    Round 5b (migration 007): `Workshop` (php/app/workshop.php) ports inventory.replace, group_wheels,
    spares.replace_options/compatibility and maintenance.brake_overview/charge_history. A replace is one work
    session: carried children are taken off the old part and refitted on the new one; a carried child whose
    position the chosen spare already fills stays on the old part (the desktop app refuses instead; the web
    form says which ones stayed). ensureWheels runs after a wheelset replace, so a new wheelset only gets
    wheel records when the wheels did not move over. Fits live in `product_bike_fit` (VERIFIED/UNVERIFIED,
    SAME_PRODUCT and UNKNOWN are derived). Charge gaps use Domain::rideUsage with an until date (rides on
    the day of a charge count after it). A voided entry and its supply use get the same voided_at so a
    restore brings back exactly those; an entry voided by an undo cannot be restored.
140. **English and German in the PHP web version** (Dirk 2026-11-03: "we also need to be able to switch
    languages. we need the whole app in german aswell"). The English text in the code is the translation
    key: `t('English {placeholder}', [...])`, German in `php/app/lang/de.php` (informal "du"); a missing
    German text falls back to English instead of failing. Language order: users.lang (migration 008, set by
    the DE/EN switch in the top bar or My settings) → cookie `bikelog_lang` (visitors) → Admin setting
    `default_language` → Accept-Language → English. The command line (tests, tools) is always English, so
    existing tests keep checking English texts. Catalog names (part types, actions, slots, labels) are
    translated where they are shown; German noun plurals come from `plural:<English>` keys. What users type
    is stored and shown as typed; rule names created by the app in English are translated on display. Kept
    in English on purpose: the per-field messages of the product JSON check, the script instructions
    (AGENT_INSTRUCTIONS.md, schemas, examples) and the CSV column names, because they are read by scripts
    and developers. `php/tools/i18n_keys.php` lists every key; test_95 fails on a missing German text, wrong
    placeholders, an unused German entry or English UI text left on a German page. Numbers on screen use a
    decimal comma in German; number fields accept both. The Python desktop app stays English only for now.

141. **Existing data is production data; full export and import in the app** (Dirk 2026-11-14: "i need to be
    able to export the current state of the data ... and if you add new features or if we change anything,
    we need to make sure that we migrate existing data because the app is live now and in full
    production"). Rule for every change, written into PROJECT_GUIDE section 0: schema changes only by new
    migrations that carry existing rows over (never edit a released migration, never drop a person's data);
    each release gets an upgrade fixture made by that version's own code (scripts/make_upgrade_fixture.py →
    backend/tests/fixtures/upgrade/), and test_upgrade_real_data.py upgrades every fixture at start, through
    Restore and through Import, checking rows, uuids, references and km per part. PHP: test_96_upgrade.php
    builds a database at migration 005 from data written by commit 181ce22 and runs the newer migrations;
    data files carry `schema` and UserBackups::FILE_UPGRADES repeats a migration's data changes on older
    files. Export/import builds on what existed (backup.py export zip, reset.py restore) instead of a second
    format: the zip keeps the SQLite database (the only complete, typed copy; stable ids are the uuid
    columns) and adds checksum, row counts and CSV copies for reading. Import is two steps (upload + check,
    then replace) like "Bring data from another computer". Safe order: check everything → unpack → upgrade
    the UNPACKED copy (foreign keys off, references checked) → kept backup of the current data and
    attachments → swap in with the SQLite backup API (the file stays in place while the app runs, which
    Windows needs). The same fix went into Restore, which had migrated the live file with foreign keys on and
    failed for backups older than migration 0020. Strava login (strava.env) is never in an export.
    Rows the app removes at start on purpose (DECISIONS 98: automatic forks) are the only allowed drop.
142. **Timeline of a bike and of a part, with km and CSV export** (Dirk 2026-11-14: "a time line view where
    i can see what we did on a bike. what maintenance events happened at what mileage. and i also want that
    for each component ... a list view that i can export as a csv"). One list built from the records that
    exist (maintenance events incl. checks and supplies used, installations, journal notes/issues, incidents,
    starting values and corrections, dispositions, purchase); no new table, nothing cached. The km at each
    entry are derived in Python only (`services/timeline.py`): the bike's odometer at that instant (starting
    value + included rides before it; before the starting value it is counted back and marked ≈) and, for a
    part, its own lifetime km across every bike (starting value + corrections + counted contributions before
    it). Each km carries KNOWN / ESTIMATED (≈) / MINIMUM (≥) / MISSING. A date-only entry means the start of
    its local day (end of day for a liquid-wax top-up, DECISIONS 137); km ridden later that day are given as
    `same_day_km` instead of inventing a time. On the bike timeline a part off and another on in the same
    place at the same instant is one "Replaced" row; parts put on a part (tire on a wheel) show while that
    part was on the bike; three or more part changes of one work session on one day fold into one line.
    Deleted / corrected records are never hidden from the data: they come back with `voided` and the reason,
    and the screen shows them on request. CSV = the filtered list, oldest first, UTF-8 with BOM, one row per
    entry with stable record ids (`maintenance_event:12`, uuid where the table has one), dates as local dates
    and an empty time for date-only entries; style "excel" (semicolon, decimal comma, what Excel expects on
    a German Windows) is the default, "standard" (comma, decimal point) for other tools. Bike page: new tab
    Timeline; part page: folded "Timeline with km · CSV export" (loaded only when opened). PHP version:
    `php/app/timeline.php` + route `timeline` (bike= / part=, &format=csv), dates only, so an entry counts from
    the start of its day; a PHP bike has no starting odometer, so its km are a minimum (≥).

143. **English and German in the Python app** (Dirk 2026-11-15: "we need a german version of the app. in the
    settings should be an option to change the language"). Same approach as the PHP version (140): the English
    text in the code is the key, `locales/de.json` maps it to German, a missing entry shows English (never an
    error), placeholders in `{braces}` are filled after translating, `trn(one, many, n)` picks singular or
    plural. Screens: `frontend/src/i18n.ts` (`tr`, `trn`, `lc`, `codeText` for codes via `code:XXX` entries,
    `unitWord` via `unit:` / `plural:` entries, `locale` for German number and date formats) with
    `frontend/src/locales/de.json`. Backend: `bikelog/i18n.py` (`tr`, `trn`, `num` 1.234,5, `dec`, `lc`,
    `code_text`, `unit_word`) with `bikelog/locales/de.json` (bundled in the Windows build); every JSON answer
    also goes through `translate_payload`, which translates a string under a label-like key ("name", "label",
    "explanation", "notes" …) only when it is exactly a dictionary key, so the catalog (part types, actions,
    default rules and their notes) stays English in the code and in the database. The choice is ONE setting
    for the whole app: app_setting key `language` ("en"/"de"); no row = English, so no migration is needed and
    every older database reads English (tested in test_upgrade_real_data). The backend reads it at start and
    at the start of every request, and writes it into the page (`<meta name="bikelog-lang">`), so the screens
    know it before the first one is drawn; changing it in Settings → Language saves it and reloads the page.
    English output is unchanged byte for byte. Not translated: text stored in records stays in the language
    it was written in (work-session titles and notes written while German is on are German); user data
    (names, labels, notes you typed) is never changed; CSV column headers and record ids stay English and
    stable (the CSV's entry titles follow the language); log files stay English. A default rule whose German
    name is shown in its edit form and then saved keeps that German name. `scripts/i18n_check.py` (also run
    by test_i18n.py) fails when a tr()/trn() text has no German entry or other placeholders.

144. **Rotate tires; wheel-mounted parts in the bike's installation history** (Dirk 2026-11-15, after a rear
    flat: rear tire binned, front tire to the rear, new tire on the front). `repairs.rotate_tires` (POST
    /api/bikes/{id}/rotate-tires {move_from, at, source, old_outcome}) does three steps at ONE moment in ONE
    work session: remove the tire on the other wheel (outcome, default discarded), `inv.move` the tire from
    `move_from` there, and `replace_at_position` puts the new tire (stock, spare, new with label/price) on
    `move_from`. Why one endpoint and this order: "Swap front and rear" followed by replacing the swapped tire
    on the same day fails ("removal must be later", a date-only removal is midnight and earlier than the
    swap), so the safe order is remove → move → install; a date alone becomes 23:59 of that day (after the
    day's rides, like Swap tube), today becomes now. `inv.bike_installation_history` now also returns
    installations on a part while that part was on the bike (same rule as the bike timeline, `_root_bike`),
    with `on_label`; part installation periods without rides report 0 km instead of null ("unknown").
    The Manage parts buttons pick their form by a key, not by the translated label (the German "Swap tube"
    opened the wrong form). The bike's change log adds the installation rows of parts on parts (they are
    stored with component_id only, bike_id null, and rows can never be updated): `changelog._nested_rows`
    picks them for `inv.nested_installations` of the bike, matching the INSTALLED / REMOVED row by the
    installation's own date in its text, so older rows show up too. No schema change, no migration.
145. **Part names need not be unique; several identical spares at once** (Dirk 2026-11-15: "i need to be able
    to enter 15 inner tubes into the inventory in one go"; then a rename failed with "UNIQUE constraint failed:
    component.component_type, component.label" and he wants names not unique, the internal id is the key).
    Migration 0023 drops the partial unique index `uq_component_type_label` (0020) and adds a plain index
    `ix_component_type_label`; no row changes (downgrade numbers duplicates "(2)" back). `free_label` returns
    the typed name for every type; chains still get the next letter on create (Dirk likes letters). The rename
    500 came from the IntegrityError handler reading `comp.label` after the failed flush (PendingRollbackError);
    that handler is gone with the constraint. Quantity: `inventory.create_components` makes N separate
    components (never one row with a count: each physical part has its own km, DECISIONS 129 and the
    punctures rule), shared fields copied, price per piece or total split evenly in cents. Why not counted
    stock (Inventory → Stock): that keeps an anonymous count until a part is installed; Dirk asked for parts
    in the inventory, and both count toward the spares to keep. Why not a purchase bundle: a bundle's price
    counts for the bike most parts went on, wrong for spares that end up on different bikes. Quantity is
    refused with an install (one by one), a mark or a serial number. PHP: no unique name rule existed; same
    quantity fields in the part form. Then (Dirk: "yes, identical items can be grouped") the inventory lists
    fold parts that look the same (same type, name, product, state, km, place) into one line "N × name" with
    links to each; grouping is display only, never stored, so nothing about identity changes.

146. **Rules for another setup are hidden, not shown as "Not for this setup"** (Dirk 2026-11-15: "remove the
    sealant part, I don't use tubeless … it should not show up under service status when using inner tubes").
    `maintenance._setup_known` says whether the setup a rule depends on is known (the wheel's own tire setup or
    the Settings default; the bike's shifting). `component_status` / `bike_status` leave out NOT_APPLICABLE
    rows whose setup is known (`setup_known` on the row); an unknown setup keeps the row because its text
    says what to set. Part detail `rules[].applies` (`rule_applies`) = false for those; the Rules card folds
    them under "Not for this setup (n)". Rules are not deleted or switched off, so a wheel set to tubeless
    later gets them back with its history. The queue already hid NOT_APPLICABLE. No schema change.

147. **Part changes in the bike's journal** (Dirk 2026-11-15: "the tire swap should appear in the journal as
    well"). `journal.entries(bike_id=…)` adds read-only rows (source PARTS, kind PART_CHANGE, badge "part
    change") from `timeline.bike_timeline(kinds=["PARTS"])`: installed, removed, replaced, moved, also parts on
    its wheels and other parts. Derived from the installation records, nothing stored, so older changes show
    too and corrections (void) disappear. A work session with three or more changes on one day (a groupset
    fitted, tires rotated) becomes one line "N part changes: …", so the journal stays readable. A part's own
    journal is unchanged (it has its installation history). No schema change.

148. **Delete a part entered by mistake from its page** (Dirk 2026-11-15: a tire added twice). The API could
    already delete a part without history; now `inv.can_delete` decides it (never installed, no km, no
    maintenance, no journal entry or incident, never sent away, no status change after creation, not taken
    from stock) and the part detail returns it as `deletable`. Part page → More… → "Delete (entered by
    mistake)" (with a confirmation) only then. Its own rules and snoozes go with it; the change log keeps its
    CREATED / DELETED rows. Anything with history is retired as before (DB trigger unchanged). No schema
    change.

149. **Brand and model on parts, with a list of common road bike products** (Dirk 2026-11-15: "where do i
    enter product? maybe we should add brand and model for the spare parts and fill it with some common brands
    and models"). Python app: brand and model stay on the existing `product` row (maker, model), never on the
    part, so parts of one model share one product and the Part life report averages them; no schema change.
    `common_products.py` holds a short pick list per part type (tires, tubes, chains, quick links, cassettes,
    pads, rotors, bar tape, cleats, pedals, power meter pedals, sensors, computers, saddles, wheels …) with
    other spellings (`aliases`, e.g. "GP5000 S TR") used only for suggestions. Typed from memory, unverified:
    nothing is written until an entry is chosen; then `product_pick.resolve` reuses a product with the same
    type + brand + model (case-insensitive) or makes one with spec_source "Bike Log common list (unverified)"
    (typed in: "manual"). Brand without model is refused. Add part and Edit details have Brand + Model boxes
    (free typing, suggestions: own products first); Add part fills an empty name with "brand model". Edit
    sends the product only when brand or model changed, so saving other details never swaps the product row.
    Suggest from the name: `common_products.score` (model or alias as whole words; longer match wins; brand in
    the name +100; short models need the brand). Part life → "Parts without brand and model" lists name-only
    parts with a suggestion (tick, one click to link; names stay as typed). API: GET /api/product-choices,
    GET /api/product-suggest, GET /api/components-without-product, POST /api/components-without-product/link,
    and `product_maker`/`product_model` on POST/PATCH /api/components. PHP already had Maker/Model text fields
    on each part (and Part life falls back to them); they now get the same suggestions (catalog.json
    `common_products`, `brand_model_choices` in pages/bike_pages.php). No schema change in either app.

150. **A fix recorded after the incident was marked solved** (Dirk 2026-11-15: two flats on one tube). Solved
    without a fix leaves the part in place, so a later flat on that wheel is logged on the same tube. The Fix
    button now shows while `fixable` (any affected part without a fix), open or solved; a TUBE part defaults
    to REPLACED in FixForm. `repairs._replace_part` then calls `_repoint_later_incidents`: incident entries
    on the old part dated after the fix move to the new part when the old one was not installed that day and
    the new one was (component_id is changed in place, no new rows). `clear_for_session` (work-session undo)
    moves them back, pairing the session's installs and removals by parent/bike/slot. `fix` on the ride's day
    (no time) installs at T23:59 like Swap tube and `replace_at_position`, so the flat ride's km stay on the
    punctured part. No schema change.

## Repository
27. Pushed only to the feature branch `claude/project-thread-6y3mmh` of the private repository. Demo
    data uses fictional Strava gear ids.
150. **Tires are replaced by their own total km: 6,000 km** (Dirk 2026-11-15: "we need to add tires to service
    intervals. a tire lasts 6000km"). New rule kind **LIFETIME**: due when the part's own total km (km from
    before, corrections and every ride on any wheel and bike, `usage.component_usage`) reach `interval_km`.
    It is not an INTERVAL rule because nothing logged may reset it (an inspection is not a new tire); it ends
    only when the tire leaves use (replaced, retired), and the new tire is a new part that starts at 0. A tire
    that moves front ↔ rear keeps its km. Default rule `TIRE_REPLACE` for every tire: 6,000 km, reminder 500 km
    before, origin DEFAULT (personal value in its notes), action TIRE_INSPECT (so the reminder offers "Log
    inspection"; the main button is **Replace…**, which opens the part's Replace dialog). The explanation gives
    the total, the limit, km left or over, km from before and uncertain km, and quotes the latest tire
    inspection; it always says to replace sooner when worn, cut or cracked, because the km never mean the tire
    is safe. Unknown earlier use (no km from before) shows **insufficient information** until it is past the
    limit even as a minimum. Editable in Settings → Service intervals and per part (Rules). Python: migration
    0024 rebuilds `service_rule` from its stored definition with only the trigger CHECK widened
    (+ `ck_rule_lifetime`: interval_km required), every row kept with id/uuid, indexes and triggers put back;
    the rule row itself is added at start by `ensure_reference_data`. PHP: migration 009 widens the ENUM and adds
    the rule for every user (INSERT IGNORE), `Reminders::lifetime`.
151. **A starting value of 0 km is known, never an estimate** (Dirk 2026-11-16: "why estimated starting value? it
    is 0"). The Add bike form had "The odometer value is an estimate" ticked by default, so a new bike entered
    with 0 km showed "≈ 0 km (estimate)" and "includes an estimated starting value". Now: the box starts
    unticked; `inventory.set_starting_usage` stores any 0 km starting value (bike or part) as known, whatever the
    caller sends, because 0 km means new; the bike page has **Mark as known** (one click, shown only for an
    estimated odometer) and **Change odometer / Set odometer** (km, date, estimate box). A change voids the old
    starting value (kept as history) and writes a new one, as before; the automatic frame part whose km from
    before were copied from the old bike value follows (`frames.follow_bike_start`), a frame with its own value
    is left alone. Migration 0025 marks every active 0 km starting value that was saved as an estimate as known
    and adds the note "[0 km marked known by update 0025]"; nothing else changes and the downgrade puts exactly
    those rows back. Estimates above 0 km stay estimates. PHP version: no starting km for bikes, not affected.
152. **Strava ids as text, `id_str` first (64-bit ids from June 2027)** (Dirk 2026-11-17, Strava API notice:
    activity and athlete ids may become 64-bit after 2027-06-01; Strava now also sends `id_str`). Checked: the
    app was already safe. Python reads JSON numbers exactly at any size; the activity id has always been stored
    as text in `ride_source.source_ref` (VARCHAR 128) and the athlete id as text in `strava.env`; neither is
    sent to the browser as a number (JavaScript would round above 2^53); gear ids (`b123…`) are not affected.
    Hardening: `client.strava_id(obj)` returns `id_str` when present, else `str(id)`, and refuses a float id.
    Sync (`_imported`, `upsert_record`) and `exchange_code` use it; `EnvTokenStore.load` and
    `StravaClient.athlete_id()` now return the athlete id as text. Because `str(id) == id_str`, rides stored
    before this change match on re-sync (no duplicates). No schema change, no migration. Tests:
    tests/test_strava_64bit_ids.py (ids 2^53+1 and 2^63−25, old-to-new answer, rounded number with id_str).
    PHP version has no Strava.
153. **Rides and incident screens, OK / Cancel dialogs** (Dirk 2026-12-06). (1) Rides list: a green **outdoor**
    tag on every real ride outside (`ride_row.outdoor`: not a Strava VirtualRide/Zwift ride and not ridden with
    a trainer usage profile); the others keep **indoor** (now also trainer rides that are not virtual). (2)
    **Sync Strava** next to Add ride runs the same sync as Settings → Strava → Sync now, waits for it and says
    what came in; without a Strava connection it says so and links to Settings. (3) Dialogs never close on a
    click outside (an incident being typed was lost) and have no ✕: every dialog ends with **Cancel** and
    **OK** (OK = the dialog's own save button, which is hidden; a dialog with several actions, like the ride
    view, has **Close**). Cancel or Escape asks "Discard what you entered?" once something was typed. (4)
    Incident "Affected" is coarse: one choice per area (e.g. Front brake / Rear brake; details go in the text).
    An area with exactly one part on the bike that day links that part (so it shows in the part's journal);
    otherwise the area name is stored. **Frame** and **Bike computer** are offered for crash, noise, defect
    and other; the bike computer in use is offered even when it is recorded on another bike (one computer moves
    between bikes). Defect/Other offer the general areas instead of every part. "Bike computer" was already a
    part type (Electronics; Add part → Type → Bike computer), so no new type was added. Existing incidents are
    unchanged: entries keep their part or stored area name, older finer names (e.g. "Front pads") stay shown and
    translated, and editing such an incident keeps them (they show as ticked chips). No database change, no
    migration. PHP: same outdoor tag and coarse areas (catalog.json `incident_general_areas`); it has no
    dialogs to change and no Strava.
154. **"Close incident" replaces Fix and Solved** (Dirk 2026-12-06, after DECISIONS 153). Fix vs Solved was
    unclear. An open incident has one button, **Close incident** (`FixForm` in components/Repairs.tsx): "What
    did you do?" Replaced a part / Repaired or adjusted it / Nothing needed, plus the day. Nothing needed =
    PATCH `resolved_on` (the old Solved). Replaced / Repaired = the existing `repairs.fix` per ticked entry (one
    work session, km kept, stock use, `_repoint_later_incidents`, Undo fix); entries not ticked need nothing, and
    the incident is closed all the same. New: an entry stored as an area name (DECISIONS 153) can say which part
    it was: `repairs.area_candidates` (the area's recorded parts on the ride's bike that day; for a bike
    computer the ones in use) feeds `fix_options.parts[].candidates` (each with its replace choices) and
    `fix(parts[].component_id)` links the entry to that part before fixing (validated against the candidates).
    `clear_for_session` (undo) unlinks it again when the entry still has its area name (not for flats). Asked
    only when it matters: Replaced needs the part when the area has several; Repaired may leave it open. A
    name-only entry with no recorded part: Repaired notes it, Replaced is "replaced (not tracked)". No database
    change. PHP keeps its per-part "What did you do?" form (it already offers Replaced / Repaired / Nothing
    needed); picking the part of an area there is not ported yet.
155. **Printable to-do list** (Dirk 2026-12-06: "print a todo list of the tasks that are open"). A page
    `/todo` (pages/TodoPrint.tsx) built only from `GET /api/overview`, so no new endpoint, no stored list and no
    database change; reminder logic stays in Python. Open = reminders with status OVERDUE / DUE / ATTENTION
    ("Due now"), optionally DUE_SOON ("Coming up soon"), open incidents (with the affected parts not yet
    fixed) and the shopping list (stock and spare minimums). Snoozed, "need a first entry" and up-to-date
    reminders are not tasks and are left out. Grouped per active bike; incidents of no or a retired bike go
    under "Other". The shopping list is not per bike, so it is only on the All bikes list. Options live in the
    URL (`bike`, `soon=0`, `incidents=0`, `shopping=0`) so a bike's link opens it pre-filtered. Printing is
    the browser's own (`window.print()`, Save as PDF); `@media print` hides the top bar, breadcrumbs, banners
    and `.no-print`. Tick boxes are drawn squares for pen and paper, not stored. The safety note is printed
    too. PHP version: not ported yet.
156. **Bike photo** (Dirk 2026-12-06, UX redesign phase 2: "add the bike photo. i want that implemented").
    One current photo per bike. Migration 0026 adds nullable `bike.photo` (path relative to the data folder's
    `attachments/`, e.g. `bikes/<bike uuid>-<utc stamp>.jpg`); no existing row changes. API: `PUT
    /api/bikes/{id}/photo` (body = the image; JPEG/PNG/WebP checked by magic bytes, never by name or header;
    at most 15 MB), `DELETE` (only clears `bike.photo`), `GET` (serves the file, only from inside
    `attachments/bikes/`, cached immutable because every upload gets a new name). Bike summaries carry
    `photo_url` (`/api/bikes/{id}/photo?v=<file name>`) or null. Replace and remove never delete a file
    (records are not hard-deleted; a removed photo is still in the folder and in exports). Files live under
    `attachments/`, so full export/import, kept copies and restore already carry them; no format change. The
    screens shrink a photo to at most 1600 px JPEG (canvas, EXIF orientation applied) before upload, so no
    image library on the server. Private like receipts: served only to the signed-in user. PHP version: not
    ported.
157. **UX redesign phase 2, daily work** (Dirk 2026-12-06 review of phase 1: P0 + P1). Frontend only, no
    API change apart from 156. Task rows (components/TaskList.tsx) show action, part · bike, an urgency line
    from the backend's own `remaining_km` / `days_left` (components/taskText.ts, no parsing of the
    explanation), the explanation clamped to two lines (spec; Dirk: "do as the spec says for now"), one main
    button (Log, or Swap / Wax chains / Replace… where that is the job) and a ⋯ menu (ui/MoreMenu.tsx:
    Log inspection, Unsnooze, Snooze 7 days, +100 km, Open part/bike). Home: garage cards counted from the
    overview queue by `bike_id` and status (OVERDUE = overdue; DUE and ATTENTION = due) plus open incidents per
    bike; Needs attention shows at most 5 rows. Snoozed, need-a-first-entry and up-to-date reminders moved off
    Home to Maintenance (`?show=` chips: now, soon, first, snoozed, ok; `ok` loads include_ok). Rides: phone
    (≤ 760 px) renders an activity list instead of the table (`useIsPhone`), so the DOM has one or the other;
    select mode is explicit (Select / Done) and hides the bottom tabs on a phone; per-row bike change is a
    button that becomes the picker on click. `?tab=unassigned|removed` stay valid and are chips now;
    `?tab=review` is new (flagged rides). Label "Record work done" → "Record maintenance" (German
    "Wartungsarbeit erfassen", Dirk's wording).
158. **Phase 2 finishing** (Dirk 2026-12-06 review). Safety first is display order only
    (components/taskText.ts `isSafety`/`prioritise`: status ATTENTION or rule_code `ATTENTION_*`, e.g.
    ATTENTION_CRASH, ATTENTION_AFTER_*), stable, before the backend's own severity order; no calculation
    changes. The explanation moved into `<details class="task-details">` (closed by default; tests read it
    with textContent). Measurement = `used_km` of `interval_km`. Phone filters: components/FilterBar.tsx
    (desktop/tablet chips + bike picker; ≤ 760 px one button + Sheet). Rides list up to 1024 px
    (`useMedia`), table above. Bulk bike picker starts at "Choose a bike…" with "— no bike —" as an explicit
    choice. Bike detail opened from a main page gets the trail Bikes › bike (crumbs.ts).

159. **UX redesign phase 3, bike workspace and part pages** (Dirk 2026-12-06 wireframe approval with
    refinements). Frontend only, no API or data change. Bike tabs: overview, components, rides, history, costs
    (crumbs.ts `BIKE_TABS`, `bikeTab()` maps old `incidents`→rides, `maintenance`/`timeline`→history,
    unknown → overview). Full hero only on Overview, compact header elsewhere; no floating Record button (it
    would cover list rows), Record maintenance lives in the header (icon button on a phone). Part groups are
    display only (components/bikeParts.ts `PART_GROUPS`/`groupOfType`; BATTERY and DI2 parts → Shifting and
    electronics); a group's status is the worst status of its parts from the bike queue (OVERDUE, DUE,
    ATTENTION, DUE_SOON, INSUFFICIENT_INFO, SNOOZED), never a score. Folded groups and scroll are kept in
    sessionStorage `bike-parts-{id}`; App.tsx scrolls to the top on a forward navigation. The log sheet's
    preview lists the part's open reminders for the chosen job (from service_status); the reset itself is
    still the backend's. Replace uses the existing `?dry_run=true` for its live "What happens". Spokes (Add
    spokes, Broken spoke…) and the tire pressure note moved from the bike page rows to the wheel / tire
    page. No new safety classes: safety = existing ATTENTION status / `ATTENTION_*` rules (DECISIONS 158).

160. **Phase 3 finishing and Phase 4 Record maintenance** (Dirk 2026-12-07). Frontend only. Breadcrumb
    "home" of an installed part = its bike's Components (crumbs.ts `setHome`, used only when the page was
    opened without a trail). Chain rotation order is display only (on, READY_TO_INSTALL, rest). German
    "Install" = "Montieren" everywhere. Reminder line for OVERDUE says "overdue"; CYCLE_WINDOW rules show km
    past `window_max_km` and "used of min–max km" (Task gets optional `window_min_km`/`window_max_km`, already
    sent by the API). Record maintenance: suggestions = action codes counted in the bike's (or part's) events,
    then `quick` actions, max 6, due ones excluded; All actions = search + groups by `ActionDef.kind`.
    Required in the UI only (the API is unchanged): INSPECT actions with an outcome list need an outcome;
    MEASURE actions need a numeric value. Save label by kind (`saveLabel`). Service history Edit/Delete in a
    per-entry MoreMenu.

161. **Phase 4 finishing** (Dirk 2026-12-07 09:56). Frontend only. (a) The active main section on a part
   page follows the first step of the breadcrumb trail (`setRoot` in crumbs.ts), so the same `/inventory/:id`
   page shows Bikes or Inventory as context; no new route. (b) Sheets are a flex column: header and footer
   fixed, body scrolls (`min-height:0; overflow-y:auto`), height capped by `100dvh`; the viewport uses
   `interactive-widget=resizes-content` so an open phone keyboard shrinks the sheet instead of covering the
   buttons. (c) The Replace preview ignores late answers (sequence number) and shows a calculating state.
   (d) ISO dates inside backend sentences are reformatted on screen by `datesIn` (display only; the backend
   text and the API stay unchanged). (e) One inspection result for several ticked parts is kept; the dialog
   says so instead of offering per-part results.


162. **UX phase 5: Inventory as a personal workshop** (Dirk 2026-12-07 10:54, wireframes approved). Frontend,
   plus the approved translation fix. Inventory has four sections (crumbs.ts `INVENTORY_TABS`): Spare parts
   (`?show=spares|ready|work|installed|retired|all`, `&type=`, `&sort=`), Consumables (`?tab=consumables`),
   Shopping list (`?tab=shopping`), Products and records (`?tab=records&seg=products|history|life|changes`).
   The nine old `?tab=` values redirect (`OLD_INVENTORY_TABS`): available → parts, service → show=work,
   installed → show=installed, all → show=all, chains → show=all&type=CHAIN, supplies → consumables, history
   → records&seg=changes, life → records&seg=life. One Add menu (floating button on phones). Readiness on
   the spare list is derived from existing state only (`readiness` from `spares.item_row`, chain state,
   prior usage, disposition): an unknown condition is never "Ready to install", and "Ready" never means
   compatible (that check stays in the install flow). Counted stock shows amounts, individual parts km; the
   counts say which is which. Product page `#/inventory/products/:id` (pages/Products.tsx): shared specs
   apart from each part's own km and history; no km per product. German: "Produkte & Historie",
   "Einbaubereit", "Handlungsbedarf", "Heißwachs nötig", "Reparatur nötig", "Ersatzteile suchen …",
   "Bestand nach Stückzahl". Backend: spare `state_text` and the "Preview: " notice now go through `tr()`
   (frontend workarounds removed), and the part page's `inventory` row gets the chain state like the list,
   so both agree on readiness. Server-side paging/search: not approved; lists stay client-side.

163. **Spares to keep per product** (Dirk 2026-12-07, approved backend extra of UX phase 5). Migration 0027
   adds `product.min_spares` (NULL = none; every existing product). Set on the product page (PATCH
   `/api/products/{id}` `min_spares`, whole number 0–99, 0 clears); status from GET
   `/api/products/{id}/spares` (`stock.product_spares`). **What counts** for a product: counted stock of
   that product (COUNTED stock lines with `track_stock`) plus its individually tracked parts that are ACTIVE,
   off the bike and `disposition = STORED`. Stored parts that still need preparation (chain NEEDS_HOT_WAX,
   NEW_UNWAXED, UNKNOWN) count and are reported apart (`needs_preparation`). **Never counted**: installed or
   worn by the rider, awaiting inspection or repair (also away at a shop), worn chains, retired / sold /
   discarded; reported under `not_counted`. "Counted" never means compatible: that check stays in the
   install flow. **Overlap rule** (`stock.shopping_list`, rows carry `source`):
   (1) PRODUCT: a product below its minimum is one row.
   (2) STOCK_LINE: a stock line below its own `min_stock` is one row; if its product also has a PRODUCT row,
   the two become ONE row (the stock line's, `also = "PRODUCT"`) asking for the LARGER of the two needs,
   never the sum.
   (3) TYPE: a part type below Settings → Spares to keep asks only for `minimum − have − (needs of PRODUCT
   rows and merged rows of that type)`; plain stock-line needs never reduce it (unchanged behaviour). So
   buying what the product rows suggest also counts toward the type minimum, and nothing is asked twice.
   The type check itself (`spare_check`) is unchanged (it still counts every stored spare of the type); the
   stricter product rule applies only where a product minimum is set. Without product minimums the list is
   exactly what it was. Product JSON export (`bikelog.products.v1`) does not carry the minimum: it is a
   personal setting, not a product spec; the full export (whole database) does.

164. **Shopping list items you add yourself** (Dirk 2026-12-07, approved backend extra of UX phase 5).
   Migration 0028 adds table `shopping_item` (uuid, description, qty > 0, optional product_id, optional
   consumable_id = the stock line it fills, optional component_type, notes, status TO_BUY / ORDERED /
   PURCHASED, ordered_on, purchased_on, received_txn_id, received_component_id, voided_at). Service
   `services/shopping.py`; API GET/POST `/api/shopping-items`, PATCH `/api/shopping-items/{id}` (fields and
   `status`), DELETE (sets voided_at; the row stays). **Lifecycle**: To buy ↔ Ordered (cancel = back to To
   buy); Purchased is final. **Ordering never changes stock.** **Receiving** is the normal purchase with
   `?shopping_item={id}`: POST `/api/consumables/{id}/txn` (kind PURCHASE only) or POST `/api/components`
   (Add part, also several at once). Purchase and status change are one transaction; an item already
   purchased refuses the whole purchase (409), and the usual operation id makes a double click one purchase.
   "Bought, without adding to the inventory" (PATCH status PURCHASED) is for things the app doesn't track.
   An item whose purchase was undone (work session undo voids its txn) or whose part was deleted as entered
   by mistake shows as open again (status derived on read; no stored change). **No double asking**: an open
   item (To buy or Ordered) covers the automatic suggestion it names: first its stock line, else its product;
   each item covers one row; what is left is suggested (`on_list` on the row). Open items with a part type
   also count toward that type's minimum. Duplicate open items are refused: same product, same stock line,
   or the same description (case-insensitive) without a product. UI: Shopping list → **Your list** (own
   items) above **Suggested from your minimums** (dashed card, "automatic" tag), "Put on my list…" turns a
   suggestion into an item. Open items also show on Home and on the printable to-do list. Without items the
   list and stock behave exactly as before.

165. **UX phase 5b finishing** (Dirk 2026-12-07 16:10, Phase 5 conditionally approved). (a) No floating
   button: on phones Inventory's Add menu sits in the phone header (`#topbar-actions` slot in App.tsx,
   filled by a portal; the top bar is z-index 11 so its menu sheet covers the bottom bar); below 370 px it
   shows "+ ▾" with the label kept for screen readers. (b) One Add: the shopping list's own "Add item…"
   button is gone; the Add menu has "Item to buy…" (first on the Shopping list tab). (c) Wording, logic
   unchanged: To buy → **Ordered, on its way** ("Ordered (adds nothing yet)") → **Received…** for an
   ordered item / **Bought…** for one bought in the shop → status **Received**; "Cancel order (back to To
   buy)"; "Done, nothing to add to the inventory". German: Bestellt, unterwegs · Erhalten… · Gekauft… ·
   Bestellung storniert (wieder zu kaufen). (d) Phone: the four section tabs are a 4-column grid (short DE
   labels Ersatzteile · Material · Einkauf · Produkte), Products and records parts a 2 × 2 grid; Inventory's
   Filter button (`FilterBar compact`) says only "Filter" plus the number set (icon + number below 370 px),
   and a "Showing: … · Show all spares" line names what is set. (e) Dialog fields one per row in sheets up
   to 430 px. (f) Repeated explanations moved into (i) help tips (`components/ui/Help.tsx`): individual
   parts, counted stock, consumables, suggestions, product parts. (g) Units: backend `unit_word` uses
   `unit:` entries, never pluralises ml/g ("50 g", not "50 gs"), and in German falls back to "Stück" for a
   unit it can't translate; product rows without a stock unit say "piece"; the stock-line shopping text uses
   `unit_word` (new key "Buy {need} {unit} of {name}: …"). Frontend quantity labels use `unitWord`.
   (h) `scripts/seed_large_inventory.py` builds ≈100 parts / 50 products / 20 stock lines / 15 consumables /
   20 own items with overlapping minimums (used by tests/test_large_inventory.py and the screenshots).

166. **Phase 6 data integrity** (Dirk 2026-12-08, Phase 6 plan approved; harness first). (a) Fingerprint
   harness: `backend/tests/fingerprint.py` (every stored row, attachment file hashes and references, and what
   the app calculates at a FIXED date 2026-12-01 12:00 / Europe/Berlin) and `tests/test_data_integrity.py`
   (repeated start, 0026–0028 down/up on a throwaway copy, backup → restore, database-only restore on a new
   computer without the files, full export into a separate empty data folder, credentials in no backup /
   export / log, refused files, restore during a Strava sync, interrupted import, product JSON round trip).
   New upgrade fixture `pre-redesign-0025.sql` (main 1de77e2). `scripts/check_rollback.py` runs the
   documented rollback with the previous version's own code. (b) **Import is never half done**: an import of
   a full export used to swap the database and then delete + copy the attachment folder; a failure in that
   copy left new records with missing files. Now the new files are staged next to the live folder first,
   the database is swapped, and the folders are switched by renaming; a failed switch puts the database from
   just before back (`backup.stage_attachments` / `switch_attachments`, also used by the command line
   restore). (c) A bike whose photo FILE is missing (database-only backup restored elsewhere) has
   `photo_url: null, photo_missing: true`; the screens show "Photo file missing" instead of a broken image.
   (d) **Product JSON round trip**: the app's own export now carries `exported_by: {app: "Bike Log",
   version}`; such a file keeps every spec value exactly as written (with a warning where it does not fit
   the template), so products made from groupset templates ("Shimano mineral oil", "2×12") read back.
   Before, the importer refused the whole file. Files without the mark (scrapers) stay strict.
   Documentation: docs/BACKUP_AND_EXPORT.md.

167. **Changes history in the reader's language** (Dirk 2026-12-08, decision 4). Work sessions keep their
   stored text as it was written. When the Changes history is read, the slot names, outcomes, action names,
   unit words and the generated session titles are translated (`worksessions._title`, `_TITLE_TEMPLATES`);
   the database is never rewritten, and names and notes the person typed stay as typed. Old sessions
   (English titles in the database) and new ones read the same in both languages
   (tests/test_changes_german.py).

168. **Settings as categories with a save bar** (Dirk 2026-12-08, decisions 1 and 2). Routes
   `/settings/<category>`: general, rides, maintenance, workshop, backup, transfer, diagnostics, about, and
   a separate `start-over`. Desktop: category navigation on the left. Phone: `/settings` is a list of
   categories with one status line each; a category is its own screen (breadcrumb Settings › category).
   Old links keep working (`?section=intervals|spares|lists|backups|strava|fresh-start`, the Strava
   callback `?strava=`). **Save bar**: each settings form saves with one bar that appears only while
   something is unsaved, saving or failed; it sends only the changed keys (PATCH), so forms never
   overwrite each other; a failed save keeps what was typed; Discard goes back to the last saved values.
   Language applies at once (it reloads the page) and does not lose unsaved values in other forms: drafts
   are kept in sessionStorage. Leaving with unsaved changes asks ("Leave without saving?" / "Stay here")
   for links in the app, the top menu and the browser back button (the form's mark stays 300 ms after the
   page is redrawn, because the router redraws before the guard hears of the back button); reload or
   closing the tab gets the browser's own question. Rule sheets, list editors and operational actions
   (backup now, restore, Strava connect/sync, CSV import) keep their own buttons and apply at once.
   Strava: "Import only rides with known bikes" moved into the "Which rides come in" form; Disconnect is in
   the card's ⋯ menu. Time zone: a searchable list from the browser (`Intl.supportedValuesOf`), no new
   dependency, and the backend still refuses an unknown name. Backup and restore: dates and reasons in
   words, Download/Restore in a ⋯ menu per backup, "What a database backup holds" (records only, not the
   photo files, not the Strava login) and the full export offered right there.

169. **Where a maintenance rule's value comes from** (Dirk 2026-12-08, decision 3). `GET /api/rules` (read
   only, no calculation changed, no new scopes) now also returns per type rule: `original` (the values Bike
   Log ships in `catalog.DEFAULT_RULES`; null for a rule that is not in the catalogue), `overrides` (each part
   or bike with its own value: scope PART/BIKE, name, values, out of use) and `uses_default` (parts or bikes
   in use that follow the default). Settings → Maintenance rules shows "Your default" with "Bike Log
   default: …" when they differ, "Applies to N parts in use", and the parts and bikes with their own value
   (links); search and the filter All rules / Changed by you / With own values / Switched off. In the edit
   sheet "Restore Bike Log default" only fills the form; the normal button "Save default rule" saves it, and
   overrides keep their values. A part's Rules list says "own value for this part", "Bike Log default" or
   "your default for this type" (it used to print the raw origin code). Tests: tests/test_rule_scopes.py.

170. **Printed to-do list on A4** (Dirk 2026-12-08, decision 6, P01–P03). Same data as before (one
   `/overview` call, no print-only logic). Black and white, urgency as a word ("4,589 KM OVERDUE", "IN 411
   KM", "CHECK"), a tick box and a field per row ("Done on", "Result" for checks with outcomes, "Measured
   (mm/%)" where the action has a unit, "Bought"/"Received" on the shopping list), a notes box at the end.
   **Safety-critical inspections** (the crash and incident checks, `taskText.isSafety`) come first for every
   bike in the scope; the Soon / Incidents filters cannot hide them and they are not repeated under the bike.
   Checks without enough history are not listed, but their number is printed on every sheet, also when
   nothing else is open. Each section is a table whose header row repeats on a new page as "… (continued)";
   on the first page the section title covers it (the hidden first copy is still in the PDF's text layer).
   Running header (Bike Log · To-do list · scope, printed date) and "Page n of N" come from CSS page margin
   boxes written by the page in the app's language. Checked with real PDFs by e2e/print.cjs (EN/DE).

171. **Product JSON round trip: the "Bike Log" marker is not a trust boundary** (Dirk 2026-12-08, Phase 6
   review: keep the fix of 166, with limits). `exported_by.app == "Bike Log"` can be written by anyone, so it
   only switches on relaxed *template conformity* for spec fields (`product_import._round_trip_value`): text
   in a number / whole-number / true/false / list-of-values field, decimals in a whole-number field and a
   case-only difference to a listed value are kept exactly as written, with a warning; number text is not
   converted. Everything else is checked as for any file: structure and format, unknown fields, part type,
   maker/model, money, currency, `specs` an object of text/number/true/false, no true/false where a number
   or text belongs, no number in a true/false field, dates, `verified`, item labels and duplicates, product
   identity, 2,000 products, 5 MB. New for every file: NaN/Infinity refused, spec text at most 1,000
   characters (`MAX_SPEC_TEXT`, also in AGENT_INSTRUCTIONS.md). A refused file imports nothing. Rules
   documented in docs/BACKUP_AND_EXPORT.md; tests in tests/test_product_roundtrip.py.

172. **Crash inspection wording** (Dirk 2026-12-08). The crash reminder no longer says "before riding hard":
   the explanation says not to ride the bike again until frame and fork are inspected and the bars, levers,
   hanger and wheels checked; the short line on Home, bike pages and print says "Inspect before the next
   ride" ("Vor der nächsten Fahrt prüfen"). Text only: the rule, its status, its place among safety items and
   when it clears are unchanged. The once-after-fitting check ("… once before riding hard", e.g. bedding in
   new pads) is a different rule and keeps its wording.

173. **Backup and export wording** (Dirk 2026-12-08). One vocabulary everywhere (Backup and restore, Import
   and export, Start over, docs/BACKUP_AND_EXPORT.md, RELEASE_READINESS): a *database backup* holds every
   record, receipt references included, but not the attachment files; a *full export* holds every record,
   the attachment files (bike photos, and any file put into attachments/ by hand) and a CSV copy of every
   table, but not the Strava login, logs, older backups or other exports: it is never called "everything".
   Start over makes a database backup (not a "full backup"); an import keeps the database and the
   attachment files aside first. Receipts are text references: Bike Log has no receipt files of its own.
