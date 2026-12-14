# Changelog

What changed in each Bike Log version. Versions are MAJOR.MINOR.PATCH: PATCH = fixes only, MINOR = new
features, MAJOR = big changes (for example to the data format). A build between releases shows its commit
after a plus sign, e.g. `0.2.0+abc1234` = version 0.2.0 plus later changes. How to make a release:
UPDATING.md → "Making a release". New entries go under "Unreleased" as work is done.

## Unreleased

### Added
- **Your own shopping list items** (Dirk 2026-12-07). Inventory → Shopping list → **Add item…**: what to
  buy, how many, optionally the product, notes. Move it **To buy → Ordered** (and back if the order is
  cancelled). Ordering adds nothing to the inventory. **Bought…** records the purchase as usual (stock line
  counts up, or Add part with the product filled in) and ticks the item off, once. Suggestions from your
  minimums are a separate, dashed "automatic" card; "Put on my list…" makes one your own item, and an item
  on your list is not suggested again. Your items also show on Home and on the printable to-do list.
  Database upgrade 0028 adds the list; nothing changes until you add an item (DECISIONS 164).
- **Spares to keep per product** (Dirk 2026-12-07). On a product page, **Spares to keep** says how many
  spares of exactly that product you want at home (for example 2 Shimano CN-M8100 chains). The card shows how
  many you have, which still need preparation (a chain to wax) and which don't count (installed, awaiting
  repair, worn, retired). When you run low the shopping list asks for the product, linked to its page.
  Minimums per part type (Settings) and per stock line still work; where they overlap the list asks only
  once (DECISIONS 163). Database upgrade 0027 adds the setting; nothing changes until you set one.

### Changed
- **Crash check wording** (Dirk 2026-12-08). The reminder after a crash now says not to ride the bike again
  until frame and fork are inspected (it used to say "before riding hard"); short line "Inspect before the
  next ride". Only the text changed (DECISIONS 172).
- **Backup and export texts** say the same thing everywhere: a database backup holds every record but not
  the photo files; a full export holds the records, the attachment files and a CSV copy, but not the Strava
  login. Start over makes a database backup, not a "full backup" (DECISIONS 173).
- **Product JSON import**: re-reading Bike Log's own export relaxes only template rules; everything else is
  checked as for any file, and the "exported by Bike Log" marker is not trusted. Spec values that are NaN or
  over 1,000 characters are refused in every file (DECISIONS 171).
- **New look, phase 6: Settings in categories** (Dirk 2026-12-08). Settings is split into General, Rides and
  Strava, Maintenance rules, Workshop and inventory, Backup and restore, Import and export, Diagnostics and
  About Bike Log, with **Start over** set apart. On a computer the categories are on the left; on a phone
  Settings is a list with one status line per category. Each form saves with its own save bar, which only
  appears when something is not saved. Leaving with unsaved changes asks first (also the browser's back
  button). Changing the language keeps what you typed elsewhere. Only what you changed is saved. Old links
  keep working. Nothing in your data changes (DECISIONS 168).
- **Maintenance rules say where a value comes from** (Dirk 2026-12-08). Each rule shows your default and,
  when you changed it, Bike Log's own default; how many parts follow it; and which parts or bikes have their
  own value. Search and filters (Changed by you, With own values, Switched off). In the edit dialog
  **Restore Bike Log default** fills in the original values; **Save default rule** saves them. Calculations
  are unchanged (DECISIONS 169).
- **Printed to-do list on A4** (Dirk 2026-12-08). **Safety-critical inspections** come first and are always
  printed. Every row has a tick box and a field (Done on, Result, Measured). Urgency is written out. Each page
  has a header and "Page n of N"; a bike that goes on to the next page says "(continued)". The sheet says how
  many checks have no history yet. Same data as before (DECISIONS 170).
- **Backup and restore explains what a backup holds**: a database backup has every record but not the photo
  files and not the Strava login; for a lost or new computer use the full export, kept somewhere else.
  docs/BACKUP_AND_EXPORT.md.
- **Changes history in your language**: part positions, actions and results in old and new work sessions are
  shown in German too; names and notes you typed stay as typed (DECISIONS 167).
- On phones every button is at least 44 px high to the finger; screen readers hear the bike name on the ride
  list's bike buttons.
- **New look, phase 5 finishing** (Dirk 2026-12-07). On phones Inventory's **Add** is in the header and no
  longer floats over the list. The shopping list has one Add (Add → Item to buy…), and its words are
  clearer: ordered items are "Ordered, on its way" and are taken in with **Received…**, things bought in a
  shop with **Bought…**. Section tabs and the Products and records parts fit on 320 px phones; the Filter
  button shows how many filters are set and a line says what is shown. Dialogs use one column on narrow
  phones. Long explanations moved behind small (i) buttons. German texts no longer show English units
  ("Stück", "Satz"), and "50 g" is no longer "50 gs".
- **New look, phase 5: Inventory** (Dirk 2026-12-07). Inventory now has four sections: **Spare parts**
  (search, one Filter: spares, ready to install, needs attention, installed, out of use, all; type and sort),
  **Consumables**, **Shopping list** and **Products and records** (products, part history, part life,
  changes with Undo). One **Add** menu. Each product has its own page with its specs and every part of it
  with its own km. Old Inventory links and bookmarks still open the right place. Spare states and the
  "Preview:" note now appear in German too.
- **New look, phase 4 finishing** (Dirk 2026-12-07). A part opened from a bike keeps Bikes highlighted in the
  menu (from Inventory: Inventory). The Replace dialog fits small phones and an open keyboard: the form
  scrolls, Cancel and Replace stay visible, "What happens" stays short and shows "updating…" while it
  recalculates. Inspecting several parts at once now says that the one result is saved for all ticked parts.
  Dates inside sentences (for example "since hot wax on …") use the normal date format.
- **New look, phase 4: Record maintenance** (Dirk 2026-12-07). "What did you do?" now shows only what is due
  on the bike, the jobs you log most and the quick ones; **All actions** opens a search field and the jobs by
  kind. Once you pick a job the list folds away: the job stays with **Change action**, then the parts (tick or
  untick each), date, result or measured value, and "More details". An inspection needs its result and a
  measurement its value. Buttons say "Save inspection", "Save measurement", "Save hot wax" and so on. Wax
  chains uses the same tick list; Edit entry says "Save changes", cannot be sent twice and shows decimals
  with a comma in German.
- **Phase 3 finishing** (Dirk's review 2026-12-07). On wide screens (1200 px and more) the bike Overview has
  two columns: maintenance and incidents on the left, chain and part groups on the right. A part on a bike
  opened directly (bookmark, new tab) shows "Bikes › bike › Components › part". "Km from before Bike Log"
  moved from the part header to the Details card and the ⋯ menu. Chain rotation lists the chain on the bike
  first, then waxed chains ready to go on, then the ones that need work; the button says **Install**
  (German "Montieren"; "Install" is "Montieren" everywhere now). An overdue reminder's line says
  "overdue" (or "97 km overdue" for the liquid-wax window) instead of "due now". Service history entries
  have Edit and Delete in a ⋯ menu. On a phone, Replace keeps "What happens" in view above the buttons.
- **New look, phase 3: bike page and part pages** (Dirk 2026-12-06). The bike page has five sections:
  **Overview**, **Components**, **Rides and incidents**, **Service history** and **Costs** (old links such
  as `?tab=incidents`, `?tab=maintenance` or `?tab=timeline` open the new section). The big photo header is
  only on Overview; the other sections have a compact header, and **Record maintenance** sits in the header
  (no floating button over the content). Overview shows what needs work on this bike (safety checks first),
  open incidents, the chain on the bike (km since hot wax, wear, quick Hot wax / Liquid wax / Measure wear),
  part groups with their status and recently done work. **Components** lists the installed parts in groups
  (Drivetrain, Wheels and tires, Brakes, Shifting and electronics, Frame and cockpit, Other), each group
  folds and says how many parts are overdue, due, soon, snoozed or without a first entry; "Needs attention"
  shows only those parts; open groups and the scroll position are kept when you open a part and come back.
  One **Change parts** menu holds Install a part, all swaps, groupset changes and Remove a part. **Edit
  bike** (⋯ menu) holds odometer, shifting and photo; Retire or delete is in the same menu. **Part pages**
  start with **Record** (the part's routine jobs, due ones first) and service status; Replace, Remove, Move,
  Install a tire / inner tube, Send away for repair, Change status, Edit details, Starting km, Retire and
  Delete are in the ⋯ menu; spokes and tire pressure are on the wheel and tire pages. **Chain rotation**
  lists every chain with its own km, wax state and wear and a **Put on** button that shows the km of both
  chains before you save; a swap never resets km. **Recording** pre-selects the parts that are due, shows
  only date, checklist, measurement and result (the rest under "More details"), names the button after the
  job ("Save hot wax") and cannot be sent twice. **Replace** shows "What happens" as you fill it in (new
  part from 0 km, or a spare that keeps its own km and history; an earlier date moves the rides since then).
  Nothing in your data changes. Details: docs/ux-redesign/PROGRESS.md.
- **New look, phase 2: daily work** (Dirk 2026-12-06). **Home** starts with your garage: one card per bike
  with its photo and what is **overdue**, **due** and **open incidents** (the km are small below). **Needs
  attention** lists up to five tasks; each row says what to do, the part and bike, how urgent it is ("197 km
  overdue", "in 64 km") and why (two lines, "more" for the rest), with one **Log** button and a **⋯** menu for
  Snooze 7 days, +100 km and Open part. Coming up, the reminders that need a first entry, rides, shopping list,
  chains and brakes follow. **Maintenance** has two tabs, To do and Service log, a bike picker and filter
  chips with counts (Needs attention, Coming up, Need a first entry, Snoozed, Up to date); tasks are grouped
  by bike. **Record work done** is now **Record maintenance** (German: "Wartungsarbeit erfassen") everywhere.
  **Rides** on a phone is an activity list by month (name, km, date in your language, time, bike, moving
  time, tags) that never scrolls sideways. On every screen size, **Select** turns on tick boxes and a
  selection bar (assign bike, remove, restore); on a computer the bike of a ride changes only when you click
  it. "No bike", "Removed rides" and "To review" are filter chips next to the bike picker; old links still
  work.
- **Phase 2 finishing** (Dirk's review 2026-12-06). Home starts with four garage-wide counts (overdue, due
  now, open incidents, coming up; each opens its list) and shows the top three tasks; incident rows on Home
  have Close incident plus a ⋯ menu. Task rows: action, part · bike, then how urgent with the numbers behind
  it ("197 km overdue · 1,197 of 1,000 km"); the calculation is folded under "How it's worked out". Safety
  checks (frame and fork after a crash, checks after an incident or a failed check) come first, with a red
  edge. On phones, filters are one Filter button that opens a sheet (no half-visible chips). Tablets get the
  ride list too; the selection bar asks for a bike before Assign. A bike page opened from Home, Rides or
  Maintenance shows "Bikes › bike". Shorter German labels.
- **New look, phase 1 of the redesign** (Dirk 2026-12-06). Calmer colours (light grey page, white
  sections, a deeper orange that is easier to read), new top bar (Home, Bikes, Maintenance, Rides, Inventory,
  Settings on the right); on phones a header with the page name and a Settings gear, and five bottom tabs with
  real icons. "Overview" is now called **Home**. The sample-data notice is one short line. Dialog buttons say
  what they do instead of "OK", and the app's own confirmation dialogs replace the browser pop-ups ("Discard
  what you entered?", delete, restore, disconnect, undo). Tabs stay in one row on phones. Nothing in your data
  changes. Details: docs/ux-redesign/PROGRESS.md.

### Added
- **Bike photos** (Dirk 2026-12-06: "add the bike photo. i want that implemented"). Bike page → **Add photo**
  (Change photo, Remove photo). The photo shows on the Home garage cards, the Bikes list and the bike page.
  The app shrinks it to at most 1600 px before saving. It is kept in the data folder (`attachments/bikes/`), so
  full exports and imports carry it; removing a photo keeps the file. Database update 0026 adds one empty
  column to bikes; nothing else changes.
- **Plan for the UI/UX redesign** (Dirk 2026-12-06). Five planning documents in `docs/ux-redesign/`:
  implementation plan, feature inventory (regression checklist), design system, design decisions with open
  questions, and progress. Documents only; the app itself is unchanged.
- **Print a to-do list of what is open** (Dirk 2026-12-06: "a function to print a todo list of the tasks
  that are open"). Overview → Upcoming tasks → **Print to-do list** (or a bike's Service status → **Print
  to-do list** for that bike) opens a clean page: per bike, what is **due now** (overdue, due, attention) and
  **coming up soon**, with the reason for each, then the bike's **open incidents** (with the parts still to
  fix), then the **shopping list**, a few lines for notes, and a box in front of every line to tick by hand.
  Choose a bike or All bikes and leave out "coming up soon", incidents or the shopping list. **Print** opens
  the browser's print window ("Save as PDF" there gives a file); the app's menu and the options are not
  printed. Nothing is stored and nothing changes in the database.
- **One "Close incident" button instead of Fix and Solved** (Dirk 2026-12-06: "the Fix button is not very
  intuitive"). An open incident now has one orange **Close incident** button. It asks **What did you do?**
  *Replaced a part*, *Repaired or adjusted it* or *Nothing needed*, and when. Only when it matters does it ask
  more: where the new part came from (stock, a spare or new) and what happened to the old one, and for an area
  with several recorded parts (e.g. *Handlebar and stem*) which part it was. A part that is not recorded (e.g.
  a bike computer you never added) can be closed as repaired or nothing needed; a replacement of it is only
  noted. As before, the old part keeps its km, stock goes down, and **Undo fix** takes it all back (an area
  incident goes back to the area). A closed incident has **Re-open**. Older incidents keep everything they had.
- **Rides: green "outdoor" tag and a "Sync Strava" button** (Dirk 2026-12-06). Every real ride outside gets a
  green *outdoor* tag in the Rides list (and on the bike's Rides tab); Zwift/virtual and trainer rides keep
  *indoor*. **Sync Strava** next to Add ride fetches your latest Strava rides (the same as Settings → Strava →
  Sync now) and then says what came in. If Strava is not connected it tells you where to connect it.
- **Clear OK and Cancel in every dialog; a click outside no longer closes it** (Dirk 2026-12-06: "the window
  closes suddenly when clicking outside of it … then i lose what i have entered"). The ✕ is gone. Every dialog
  ends with **Cancel** and **OK** (a dialog that only shows things has **Close**). If you typed something,
  Cancel asks "Discard what you entered?" first.
- **Simpler incidents: pick an area like "Rear brake", add the details in the text** (Dirk 2026-12-06). Brake
  problem offers Front brake / Rear brake; Defect and Other offer a short list of areas (Frame, wheels, brakes,
  drivetrain parts, cockpit, saddle, Di2 battery, power meter, **Bike computer**, Other part) instead of every
  part. **Frame** and **Bike computer** are in the list for crashes, noises, defects and other incidents; your
  bike computer is offered even when it is recorded on another bike. Incidents you logged before stay exactly as
  they were, also when you edit them. "Bike computer" already exists as a part type: Inventory → Add part →
  Type → *Bike computer*. PHP web version: same outdoor tag and simpler incident areas.
- **Tires in the service intervals: replace at 6,000 km** (Dirk 2026-11-15: "a tire lasts 6000km"). Every
  tire now has the reminder **Replace tire** (Reifen ersetzen). It counts that tire's own total km on every
  wheel and bike, km from before included, so a tire swapped from front to rear keeps its count. It comes up
  500 km before 6,000 km and says how it was worked out (e.g. "5,700 km on Tire A in total … 300 km left"),
  with the last tire inspection. Logging an inspection does not reset it; only a new tire starts again at 0.
  The reminder's **Replace…** button opens the Replace dialog of that tire. A tire whose km from before Bike
  Log are unknown shows *insufficient information* until you add them. Change the 6,000 km in Settings →
  Service intervals (all tires) or on a tire's page under Rules (one tire). Your existing tires get it
  automatically; the database update keeps every rule and record. PHP web version: same reminder.
- **Brand and model for parts and spares** (Dirk 2026-11-15: "where do i enter product?"). Add part and the
  part's Edit details now have **Brand** (Marke) and **Model** (Modell) boxes with suggestions: your own
  products first, then a list of common road bike products (Continental, Schwalbe, Pirelli, Vittoria, Shimano,
  SRAM, KMC, Wippermann, SwissStop, Favero, Magene …) for tires, tubes, chains, quick links, cassettes,
  pads, rotors and more. The list is typed from memory and marked unverified; anything can be typed. Parts
  with only a name: Inventory → Part life → **Parts without brand and model** suggests the product from the
  name (e.g. "Continental Grand Prix 5000 S TR 28" …" → Continental Grand Prix 5000 S TR) and links the
  ticked ones in one click; names stay as typed. The Part life report then averages per product. PHP web
  version: its Maker/Model fields get the same suggestions. No database change.
- **Brand and model on the part page** (Dirk 2026-11-15: "if i click on a tire … i still dont see brand and
  model"). The part page always shows *Brand and model* (or *not set*) with a button that opens Edit details.
- **Delete a part entered by mistake** (Dirk 2026-11-15). Part page → More… → **Delete (entered by
  mistake)**, shown only while nothing has happened to the part yet (never installed, no km, no work, no
  notes, not taken from stock). Everything else is retired as before, so no history is lost.
- **Part changes in the bike's Journal** (Dirk 2026-11-15). Journal and history → Journal now also lists
  parts put on, taken off, replaced and moved, including tires and tubes on the wheels (badge *part change*,
  read-only, like maintenance entries). Older changes show too. A job with several changes on one day
  (a groupset fitted, tires rotated) shows as one line.
- **Add several identical spares at once** (Dirk 2026-11-15: "15 inner tubes in one go"). Inventory → Add
  part → **How many?** (Wie viele?): enter e.g. 15 and every tube becomes its own spare with its own km and
  history. Name, shop, purchase date, properties and notes are shared; the price is **per piece** or **for all
  together** (split evenly). Only for parts kept as spares (install them one by one); leave mark and serial
  number for later. Same in the PHP web version.
- **Identical spares shown as one line** (Dirk 2026-11-15). Inventory lists fold parts with the same name,
  product, state, km and place into one line, e.g. "15 × Conti Race 28"; *Show each one* lists links to every
  single part. Only the display changes: each part keeps its own page, km and history. PHP: Spares and Parts.
- **Rotate tires in one step** (Dirk 2026-11-15). Bike page → Manage parts → **Rotate tires** (Reifen
  umsetzen): the front tire goes to the rear wheel (or the rear one to the front), the tire that was there
  comes off (discarded, stored …) and a new one goes on, taken from stock, a stored spare or newly bought
  (name and price optional). Each tire keeps its own km; Undo (Inventory → History) takes the whole step
  back. Today means from now on; an earlier day means after that day's rides. No database change.
- **German version** (Dirk 2026-11-15). Settings → **Language / Sprache**: English or Deutsch for the whole
  app: every screen, reminder explanations, forecasts, messages and errors from the backend, the names of
  part types, actions and default rules, numbers (1.234,5 km) and dates. The choice is kept across restarts;
  English stays the default and looks exactly as before. Your own names and notes are never changed. Terms
  match the PHP web version's German.
- **Timeline with km and CSV export** (Dirk 2026-11-14). Bike page → new tab *Timeline*: everything done on
  the bike, newest first (work, checks and measurements, parts on/off and replaced, incidents, notes, starting
  km), with the bike's km at that moment and the part's own km. Part page → *Timeline with km · CSV export*
  (folded): everything that happened to that part with its own lifetime km across all bikes. Filter by type,
  date range and "show deleted and corrected entries". *Export CSV* downloads exactly the filtered list
  (oldest first, record ids, ≈/≥ marked as estimated/minimum; Excel format with semicolons by default).
  Also in the PHP web version (Timeline button on bike and part pages, English and German).
- **Full export and import in the app** (Dirk 2026-11-14: "just in case something happens"). Settings →
  Backups and export → **Full export (zip)** now downloads straight away. The zip holds the whole database
  with every stable id, the database version (schema), a checksum, row counts, your attachments, and a
  readable CSV copy of every table. New **Import a full export**: pick the zip, **Check file** shows what
  is in it (date, version, bikes, parts, rides ...), then **Replace all my data with this export**. Your
  current data is backed up first and kept (Restore brings it back), an export from an older Bike Log
  version is upgraded to the current one, and importing the same file twice gives the same result. A
  damaged file, a file from a newer version or anything else odd is refused before anything changes.
  The file holds private data (prices, serial numbers, receipts; no Strava login): keep it private.
  Web version (PHP): **Download all my data** now names the database version; a file from an older version
  is brought up to date when you restore it, one from a newer version is refused; texts in English and
  German.
- **Bike Log for the web in PHP + MySQL, for several users** (Dirk 2026-11-02, work in progress, not
  released). New folder `php/`, independent of the desktop app: accounts with email confirmation, password
  reset by email, admin page (users, invitations, audit log, site settings, backups, database updates),
  bikes, parts with install history and per-part km, rides by hand (no Strava), maintenance, reminders that
  explain their numbers, supplies. Install steps for shared hosting: php/README.md. The remaining desktop
  features follow before it counts as ready.
  Round 2 (2026-11-02): groupset import with preview and one-step undo, every bike gets its frame part and
  every wheelset its two wheels, "what happens to the old part" when removing or replacing, Spares page
  (stored spares, counted stock such as tubes or pad sets, "take one out", spares to keep, shopping list),
  incidents on a ride (flat, dropped chain ...) with a fix per affected part, punctures report, broken
  spokes per wheel with a re-lace reminder, notes and issues on bikes and parts, My settings.
  Round 3a: chain rotation per bike (which chain is on, which are waxed and ready, swap in one click, hot wax
  several chains at once, chains from stock), the liquid-wax window (250–300 km after the hot wax) as its own
  reminder, hot wax 200 km after a top-up, wet rides ask for a top-up, a wax table on each chain, and the
  quick link reminder (replace after 2 chains).
  Round 3b: Costs per bike (purchase price, parts, parts bought together, stock used, services; per km),
  "Bought together" bundles (also straight from the groupset import with one total price), send a part away
  for repair and record what came back (repaired, warranty repair or replacement, not repaired; it can go
  straight back on, and a linked incident is solved), the Part life report, and a "due around" forecast at
  your recent pace on km and hour reminders.
  Round 4a: Products (maker, model, specs, list price; Parts → Products), the JSON product import with the
  desktop app's file format (check first, every error with its place, nothing imported from a file with an
  error, same file twice changes nothing, items become spares), schema/example downloads per part type and
  the instructions for a scraper script, a Shops list (pick instead of typing; rename, merge, hide; names
  in other upper/lower case are stored in the list spelling), and a Change log (Account → Change log, and
  on each bike and part).
  Round 4b: Backups (Account → Backups and restore): a copy of your data is stored before every fresh start
  and restore, you can store one yourself, download it, or restore it; restoring from a downloaded file
  works across accounts and servers (every record gets a new number, references follow). Fresh start
  (password and the word RESET; a copy is stored first). Diagnostics (version, database updates, simple
  data checks). Indoor rides now follow the desktop app's direct-drive trainer: the cassette does not wear
  either.
  Round 5a: leave a ride out of the km (with a reason; it stays in the list) and count it again; pick
  other wheels for one ride (race wheels: the km go to them and the tires on them); tick several rides
  to assign a bike, leave out, count again, remove or restore; import rides from a CSV file (own columns
  or Strava's "Download your data" activities.csv; check first, the same file again adds nothing, your
  edits stay); shoes "in use" count every ride on any bike, and so do the cleats on them.
  Round 5b, which completes the feature match: **Replace** on an installed part (a stored spare, one from
  counted stock, a new one of the same product or a new item; what happens to the old part; parts on it
  such as the quick link or the tire move over when ticked, a quick link due for replacement stays behind;
  one step you can undo), **put the wheels into a wheelset** (bike page, when the wheels sit directly on
  the bike), **which bikes a product fits** (checked or not, with a note; product page; shown in the
  Replace form), a **Brakes** page (fluid reminder, last fluid change, last bleed with symptom and work
  done), **symptom and work done** on maintenance entries that have them (bleed, repair, headset ...),
  **Restore** for an entry marked as wrong (with the supplies it used), and **Charging** on pedals,
  batteries and computers (km, ride time, rides and days since the last charge, per charge and on average).
  Try it on your own Windows PC: php/LOCAL_TEST_WINDOWS.md (XAMPP, a ready settings file
  `config.local-sample.php`, double-click `php/start-local.bat`; emails go to `storage/mail.log`).
  **English and German** (2026-11-03): every screen, message and email of the web version is in German
  too. Switch with **DE / EN** in the top bar (saved on your account, also under My settings); admins set
  the language for visitors under Admin → Settings. Numbers show with a decimal comma in German.
  Needs the database update 008 (Admin → System).
- **Bike Log on your own server with Google sign-in** (Dirk 2026-11-02). `--server` mode: only the Google
  accounts you list can sign in, HTTPS through Caddy, a backup every day while it runs, Strava connects
  through your own domain. Docker setup with a one-time install script and optional nightly updates:
  step by step in deploy/README.md. The desktop app is unchanged.
- Settings → Backups: **Download** next to each backup, and **Bring data from another computer** (upload a
  backup file, then Restore it). This is how your data moves from the PC to the server.
- Settings → **Account** (server only): who is signed in, and Sign out.

### Changed
- **Ready for Strava's longer ride ids (June 2027).** Strava wrote that ride and athlete ids may get much
  longer after 1 June 2027 and that apps should use the new `id_str` field. Bike Log already kept these ids
  safely as text, so nothing was at risk; the Strava sync now reads `id_str` first (falling back to the old
  `id`), and your rides already imported keep matching on the next sync, so no ride is doubled. No database
  change. PHP web version: no Strava, not affected.

### Fixed
- **Incidents in the ride window are readable again** (Dirk 2026-12-14). With a solved incident (Re-open,
  Undo fix, Edit, Remove) the buttons took the whole width, so the text and part names showed one letter per
  line and the window scrolled sideways. Now the buttons go on their own line under the text and wrap when
  there is not enough room; on wide screens the button column has a fixed width so all rows line up
  (Rides → Incidents, bike page). Display only, no data change.
- **An import of a full export is never half done** (found by the new data-integrity tests, 2026-12-08). If
  copying the photo files failed during an import, the new records stayed with only part of the files. Now
  the files are prepared next to the old ones first and switched in one step; a failure puts everything back.
- **A database backup restored on another computer** showed broken bike photos; it now says "Photo file
  missing".
- **Product JSON exported by Bike Log can be imported again**: products made from groupset templates (e.g.
  brake fluid "Shimano mineral oil", "2×12") were refused; an own export now keeps its values as written.
- **A new bike with 0 km is no longer shown as "estimated"** (Dirk 2026-11-16: "why estimated starting value?
  it is 0"). The Add bike form had "The odometer value is an estimate" ticked by default, so 0 km was saved as
  an estimate. The box now starts unticked, and 0 km is always stored as known (bikes and parts). The update
  corrects existing 0 km starting values that were saved as estimates (e.g. TIME NXR: "405 km", known); other
  values are not changed. New on the bike page under the odometer line: **Mark as known** (one click, when the
  odometer is an estimate) and **Change odometer** (km, date, estimate). The old value is kept as history, and
  the bike's frame part follows the change.
- **Two flats on one inner tube although you always replace it** (Dirk 2026-11-15: "how can a inner tube have 2
  punctures? i replace them, i dont patch them"). Both flats had been marked **Solved** without a **Fix**, so
  the app never learned the tube was replaced. Now: **Fix** stays on a solved incident until each part has a
  fix; a punctured tube defaults to **Replaced**; recording the replacement afterwards moves later flats
  (logged on the old tube, which was no longer on the bike) to the new tube, and undoing the fix moves them
  back; a fix **On the road** puts the new part in after that ride, so the flat ride's km stay on the
  punctured tube. No database change.
- **Rides list: a long note now wraps under its own first word** (Dirk 2026-11-15: "Beobachten" should be
  right under "Kette"). In the Notes column the badges (incident, strava, indoor, …) sit in their own column
  and the note text in a block next to them, so a second note line no longer starts under the badges. On a
  phone the badges sit above the note. Screen change only, no data change.
- **Renaming a part no longer fails when another part has the same name** (Dirk 2026-11-15: "UNIQUE
  constraint failed" when renaming the CEMA bottom bracket). Part names no longer have to be unique, for any
  part type; Bike Log tells parts apart by their internal id. New parts no longer get "(2)" added; chains
  still get a letter. Database update 0023 removes only the uniqueness rule, every record stays as it was.
- **Installation history on the bike page** (Journal and history → Installation history) now also lists
  tires, tubes and other parts mounted on a part (on the rear wheel, on the hub …), with the part they sit
  on, so a tire moved from the front to the rear wheel shows up. Before, only parts directly on the bike
  were listed.
- **No sealant reminders on inner-tube wheels** (Dirk 2026-11-15). A reminder that only fits another setup
  (Top up / Clean out and renew sealant on a wheel set to inner tube, or set to inner tube by the default in
  Settings; mechanical-only checks on a Di2 bike) no longer shows in Service status. On the part page its
  rule is folded under *Not for this setup* and comes back by itself when the wheel is set to tubeless. While
  the setup is unknown (a tire not on a wheel) it still shows, with what to set.
- **Change log on the bike page** now also shows changes to parts on its wheels and other parts (a tire
  moved to the rear wheel, a tube replaced after a flat, a new tire put on). They were recorded all along,
  only on the part's own page; nothing is lost or re-written.
- **"unknown" km** in a part's installation history for a period without rides now shows **0 km**.
- **Swap tube in German**: Manage parts → Schlauch tauschen opened the wrong form when the app was in German.
- **Restore of an older backup** (Settings → Backups → Restore, made before 26 Oct 2026) stopped with a
  database error: the upgrade of the restored data ran with foreign-key checks on. Restore now upgrades a
  copy first (the same safe way as at start) and only then replaces your data, so a failed upgrade never
  touches the data you have.

### Tests
- **Data-integrity harness** (Phase 6): a fingerprint of every stored row, attachment hash and calculated
  value at a fixed date and time zone, compared before and after restart, upgrade/downgrade on a copy,
  backup → restore, database-only restore elsewhere, full export into an empty folder, interrupted and
  refused imports; credentials in no backup, export or log; `scripts/check_rollback.py` runs the documented
  rollback with the previous version. New e2e: `e2e/print.cjs` (real PDFs EN/DE), `e2e/a11y.cjs` (axe-core,
  test-only devDependency, and 44 px touch targets).
- **Existing data is production data**: tests now upgrade databases written by four older versions
  (0003, 0.2.0, 26 Oct, 0.3.0) and an old web-version database and file, and check that no row and no
  stable id is lost and the km per part stay the same. Rule for every future change:
  docs/PROJECT_GUIDE_FOR_AI_AGENTS.md section 0.

## 0.3.0 (2026-11-02)

### Changed
- Release workflow: a test build (Publish unticked) works on an already released version; a published
  release also marks the version (tag) in the code repository (Dirk 2026-11-02, first run).
- The installer and BikeLog.exe name "Bike Log" as publisher instead of a person's name (Windows Installed apps,
  file properties), so a shared installer does not show who built it (Dirk 2026-11-02).

### Added
- **Settings → Service intervals** (Dirk 2026-11-02): one place for every reminder's default, grouped (Chain
  and waxing, Charging and batteries, Brakes, …, Whole bike), each in plain words ("every 500 km; after a
  liquid wax top-up: 200 km later · reminds you 50 km before") with its source note and Edit (km / hours /
  months, how early to remind, on/off). Parts with their own value keep it and are counted. Maintenance links
  there instead of its old read-only list.
- **Charging card** on every part that is charged (power-meter pedals, Di2 battery, power meter, computer,
  lights, radar): riding since the last charge (hours, km, rides, days), the average between charges and all
  charges with the riding between each (folded). "Log a charge" opens Record work done.
- Part pages show **ride hours** next to the ride count.
- **Delete a bike for good** (Dirk 2026-11-02): bike → Retire or delete → "Delete … for good". It lists what
  goes, asks you to type the bike's name and keeps a backup first (Settings → Backups → Restore brings it back).
  The bike and its rides then appear nowhere (bike list, overview, rides, incidents, punctures, pickers); rides
  from Strava or a CSV file are not imported again. Parts are not deleted: they go to storage (or retired) and
  keep the km they rode on that bike.
- **Tire and inner tube: defect flag**: a tube or tire with a logged puncture that is not fixed yet (Replaced or
  Patched) shows "defect · puncture <date>".

### Changed
- **Wet ride → liquid wax top-up reminder** (Dirk 2026-11-02): a ride marked wet on a waxed chain makes the
  liquid wax top-up due right away ("Top-up recommended: wet ride on 2026-11-02 …"), also again after an
  earlier top-up, until a top-up or hot wax is logged after that ride. It can be snoozed. The hot wax is no
  longer asked for after a wet ride (only when the top-up reminder is switched off). A top-up logged with a
  date only counts after that day's rides.
- **Wax table on the chain page** (Dirk 2026-11-02): one row per wax application, newest first: # · Date ·
  Type (hot wax / liquid wax top-up) · Product · At chain km (km since the last hot wax when applied) ·
  Ridden on it · Days on · Active · Ended by · Next due ("Hot wax at 279 km (159 km left)"). A "Current:" line
  above it; on a phone each row is a small card. Replaces the per-cycle table.
- **Wax cycles with liquid-wax top-ups** (Dirk 2026-11-02): after a liquid wax top-up the next hot wax is due
  200 km after it (top-up at 300 km → hot wax at 500 km; an early top-up at 70 km after a wet ride → hot wax at
  270 km). Without a top-up it stays at 500 km. The 200 km are a personal setting: Rules → Hot wax chain → Edit
  ("After a liquid wax top-up: hot wax … km later"; empty = top-ups do not move it). The chain page's
  "Chain rotation and wax cycles" shows this cycle (km since hot wax, the top-up and km since, next hot wax at)
  and lists the top-ups per cycle with the km at each; the bike's rotation history lists top-ups too.
- **Retired bikes are no longer on the overview** (Bikes still lists them under Retired).
- **Names of tires and inner tubes**: just the product name; two "GP5000 28" tires are fine, no "(2)", "(3)"
  any more (existing ones are renamed). You tell them apart by where they are and since when.
- **The mark is part of the name** (Dirk 2026-11-02): name "Shimano XT CN-M8100 12-fach Kette" with mark "A"
  is listed everywhere as "Shimano XT CN-M8100 12-fach Kette [A]". Two chains may share a name when their
  marks differ; a second chain of the same name gets the next letter as its mark by itself ("[B]", "[C]" …).
  Tires and tubes work the same and may even share name and mark. Edit details shows Name and Mark apart;
  Add part has a Mark field. Marks are short (20 characters). Existing chains "Chain (B)" become "Chain [B]"
  (mark B), and parts that already had a mark show it after the name.
- **Install a tire / an inner tube from a wheel page** offers only that wheel. A position that already has one
  says "already has X. To put a different tube there, replace that one: Replace X".

- **Wheel page → Tire and inner tube** (Dirk 2026-11-02), right under the header: the tube (and tire) on the wheel now, since when, and
  its own km on this wheel (rides from the day it went in), with **Replace tube** / **Install an inner tube**.
  Folded below: every earlier tube / tire on this wheel with its dates, km there, punctures and how it came off.
- A tube or tire taken from stock is named after the stock line ("Conti Race 28", a second one "(2)") instead
  of "Inner tube #1".

### Changed
- **Rides → Punctures, By inner tube / By tire** (Dirk 2026-11-02: "makes no sense to add the km"): the km of
  tires (tubes) of one model are no longer added up. The model is a group line with its punctures; below it
  each tire has its own line with its own km ridden, punctures and km per puncture, and a link to its page.

### Added
- **Install an inner tube** (Dirk 2026-11-02) on the bike page (Add parts, and on each wheel without a tube),
  and on the wheel and wheelset pages. Pick the wheel, then a spare, **one from stock** (e.g. "Conti Race 28"),
  a new or a used tube. The tube gets its own record, so its km count from the install date; Punctures shows
  them per tube model. A tube that is already there: "Replace it" (the old one keeps its km).
- Tubes from stock (in Swap tube and when fixing a flat) on a recorded wheel are now their own part with km,
  like tires. Before, only the stock count went down. The new tube goes in after that day's rides, so the
  ride with the flat stays on the old tube.
- **Remove several rides at once** (Dirk 2026-11-02). Rides → tick rides (or "select all") → **Remove rides**.
  A sheet shows how many rides, their km and what that takes off each part before you confirm. Same as removing
  one ride: they go to Removed rides, count no km and are never imported again. Under Removed rides you can tick
  rides and **Restore rides**.

### Changed
- **Rides → Punctures:** under a tube or tire model, "2 recorded" now reads "2 tires of this model in your
  parts": how many tires (tubes) of that model you have in Bike Log; their km together are "Km ridden".
- **Screens arranged by importance** (Dirk 2026-11-01). Each main screen now starts with what needs doing,
  then the current state, then history. Overview: a tile per bike at the top (km, how many due), then
  Upcoming tasks, rides to review and recent rides before shopping, chains and brakes. Maintenance: the
  long list of "not enough info" reminders folds away under "Need a first entry" (snoozed and up to date
  fold too), like on the overview. Bike page: Service status first, then Installed now, then Manage parts
  (more compact) and Chain rotation. Part page: Replace / Record work done / Edit details stay, the rest
  is under **More…**; Service status comes right after the header, then maintenance log and installation
  history; "Where the kilometres come from" is folded with a summary line. Reminder explanations show two
  lines with "more" to unfold. Nothing was removed. Details: docs/ui-style.md → "Screen order".
- **Record work done → Hot wax / liquid wax / lube** (Dirk 2026-11-02): no Amount and no Cost field any
  more; the product list shows wax and lube, with a link to **Inventory → Supplies** where they are kept.
  The shop field links to **Settings → Lists**, where shops are renamed, merged or hidden.

### Fixed
- **Chain rotation "no stored chain"** (Dirk 2026-11-02): Add a chain to rotate with now also offers a chain
  that is off the bike but still counted in another bike's rotation (it moves here) and chains in stock.
  Chains it cannot offer are listed under "Other chains" with where they are.
- The change log of a chain said "changed chain rotation of bike: 3": 3 was the bike's internal number. It
  now shows the bike's name (also for entries already written).

### Added
- **GitHub Releases** (Dirk 2026-11-01): GitHub → Actions → "Release (Windows installer)" → Run workflow
  (or pushing a tag `vX.Y.Z`) builds the installer on a clean Windows machine, tests install, start and
  updating over it with data kept, and publishes it on a release page with one download link. The page
  carries the install note for friends ([docs/INSTALL.md](docs/INSTALL.md): SmartScreen "More info → Run
  anyway", data stays on your PC, updating keeps data, your own Strava API app). See UPDATING.md.
- **Settings → Strava: "Import only rides with known bikes"** (Dirk 2026-11-01). On: a Strava ride whose
  bike is not in Bike Log (or that has no bike) is skipped and no bike is created; rides already imported
  stay. Add the bike later (same name as on Strava, or its gear id) and press "Re-read all since start date"
  to bring its rides in. Off (default): as before.
- **Notes on rides** (Dirk 2026-11-01): open a ride → Notes → Add notes, up to 2000 characters of free
  text (line breaks kept). The ride list shows the start of them. Strava and CSV imports never change them.
- **Rides → Punctures** (Dirk 2026-11-01): puncture statistics from the flats you log on rides (Add
  incident → Flat tire). Totals by wheel, wet/dry and bike; tables **by inner tube** and **by tire** model with
  punctures, km ridden and km per puncture; the list of all punctures with tube, tire, damage and fix. Tubes
  taken from stock count as the model the last fix on that wheel put in.

### Changed
- **Record work done** has a **Done by a bike shop** field (Dirk 2026-11-01): pick a shop from your shop
  list or add a new one. It shows in the maintenance log ("at …"), in Edit, and next to the service cost in
  Costs; the shop list in Settings → Lists counts it.
- **Install a part** (bike page → Manage parts) can create the part right there (Dirk 2026-11-01: no
  trip to Inventory first): choose **A new part** (type, name, price, shop, properties, notes, km from
  before, where it goes on this bike) and **Save and install**. **A part from storage** works as before.
- **Costs show the frame** (Dirk 2026-11-01): a Frame line (link to the frame, price, bought on, shop)
  and a **Frame price** button to enter what you paid, when and where. A bike built up from a frame
  (no bike purchase price) gets the frame price as its initial cost; a bike bought complete shows the
  frame as included in the bike purchase price, never counted twice; a later (e.g. warranty) frame counts
  as running cost.
- **Installed now** shows the groupset as a tree, like a wheelset (Dirk 2026-11-01): Groupset unfolds
  into **Drivetrain**, **Shifting and controls** and **Brakes**, each with its parts (chainrings under the
  crankset, pulleys under the rear derailleur). Its header reads like the others, "Groupset 17 parts ·
  Shimano Ultegra Di2 …", with no link in it; the **Groupset page** link sits inside, under the branches.
- In the cost entries, the **groupset** bundle row links to the bike's groupset page.

### Fixed
- Costs said the **wheels and spokes of a priced wheelset have no price** (Dirk 2026-11-01). Parts built
  into a wheel (wheels, hubs, spokes, rims, rim tape) without their own price are now counted as included
  in the price of the wheelset or wheel they sit in. Tires, tubes, cassettes and rotors still ask for a price.
- Wheelset properties showed **Weight** and **Weight of the pair** (Dirk 2026-11-01): both were the same
  value. A type's own field now replaces the common one, so a wheelset has only "Weight of the pair"
  (frames and forks likewise had Weight and Material twice).

### Added
- **Cockpit (bar and stem)** part type (Dirk 2026-11-01), with its properties: integration (fully or
  semi integrated), stem length, stem angle, reach, drop and width.
- **Part properties in the app**: Add part has a folded **Properties** section with the fields of the
  chosen type (open for Cockpit and Wheelset), and every part page has a **Properties** card with
  **Edit properties** and a free-text **Notes** field. Values from an imported product show as "from the
  product" until you enter your own.
- **Wheelset properties** (Dirk 2026-11-01): rim outer width, rim inner width, rim depth front and rear
  (they can differ), tire size range (e.g. 700x28c - 700x47c). Wheels get rim outer width and tire size
  range too. Add part also has a Notes field.

### Fixed
- 12-speed Di2 has no junction box (Dirk 2026-11-01): the charging port is in the rear derailleur. The
  junction box part type is now named "Di2 junction box (11-speed Di2)"; the 12-speed templates never add
  one and say "charging at the rear derailleur port". The Di2 inspection is "Inspect Di2 wires and plugs".
- **Di2 wires showed under "Other"** (Dirk 2026-11-01): there was no part type for them, so the groupset
  import (and Add part) made them an "Other part". New part types **Di2 wires (set)** and **Di2 junction
  box (11-speed Di2)** belong to the groupset (Installed now → Groupset, the groupset page). Wires and
  junction boxes you already have are moved over automatically on the next start (database update 0017);
  their km and history stay.

### Added
- **Broken spokes per wheel** (Dirk 2026-11-01): a **Broken spoke…** button next to each wheel's spokes
  (bike page) and on the wheel's own page. Log the day it broke and, now or later, the day it was
  replaced (a spoke from your stock or not); the wheel lists every broken spoke with both dates. After the
  3rd broken spoke since the wheel was laced the wheel says **Replace the wheel (or re-lace it)** in red
  and in Service status (the number is under Settings). A spoke not replaced yet also shows in red.
  A wrong entry can be removed (a stock spoke goes back).

### Changed
- Adding spokes no longer asks "On the wheel since": it is the day the wheel was bought (folded away
  for a wheel re-built later).

### Fixed
- "Install a tire" said "Pick where the tire goes" with nothing to pick (Dirk 2026-11-01): a wheelset added
  on its own had no front and rear wheel records, so a tire had nowhere to go. Every wheelset now has its
  front and rear wheel; they are added automatically (also for existing wheelsets when the app starts),
  from the wheelset's first day and with its km.

### Added
- Install a tire covers Dirk's three cases: **a new tire**, **a used tire (not in the app yet)** with its
  km from before, and **move the front tire to the rear wheel** or **swap front and rear** in one click
  (same tires, their km carry on). A spare from storage without recorded km asks for its km from before.

### Fixed
- Installing a tire was hard to find (Dirk 2026-11-01). There is now one short form, **Install a tire**:
  pick front or rear wheel, a spare tire from storage or a new one (name, price, date, shop), the date,
  Save. It is on the wheelset and wheel pages, on the bike page (Manage parts, and next to every wheel
  without a tire under Installed now) and replaces the greyed-out "Swap tire" while no tire is on.
  A wheel that already has a tire shows it with "Change it" (the normal Replace).
- The page of a part in storage now has an **Install** button (where does it go?, date, Save).
- Radio buttons were drawn as large empty circles; they are normal size again.

### Added
- "Bought from" (shop) on Add part, a part's Edit details, a bike's purchase, stock purchases and
  returns; bundles, groupset import and "Send away for repair" use the same field (Dirk 2026-11-01). It
  is a dropdown of the shops you used before, with "New shop…" to type one; a new name joins the list
  when you save, and another spelling of a known shop ("bike24" for "Bike24") is stored as the known one.
- Settings → Lists: manage the dropdown lists, starting with Shops. Add, Rename (every record using the
  name follows, recorded in the change log), Merge duplicates, Hide from the dropdowns. Nothing is
  deleted. Existing bundle and repair shop names start the list.

### Changed
- Add part: a second part with the same name (an identical spare bottom bracket) is no longer refused.
  It is saved with a number, e.g. "CEMA BB386 (2)", so the two can be told apart in every list; rename
  it any time (Dirk 2026-11-01).

### Added
- Breadcrumbs on every page below a main menu item (Dirk 2026-11-01), e.g. "Inventory › Installed ›
  Bottom bracket" or "Bikes › TIME NXR › Groupset › Rear derailleur". They show the way you came; every
  step is a link (the tab you were on included), and going back to a step shortens the trail. A page
  opened directly shows where it lives. They wrap on a phone.

### Added
- Maintenance log: every entry has Edit and Delete (Dirk 2026-11-01), on the part page, the bike page,
  the groupset page and Maintenance → Recently logged. Edit changes date, cost, symptom, work done,
  outcome, measurement and notes (Save / Cancel); each change is in the change log. Delete hides the
  entry from the log, the reminders and the costs and puts supplies it used back into stock; it stays
  under "Deleted entries" with a Restore button. Nothing is erased.

### Changed
- Add part: the button is now "Save", next to "Cancel"; both close the form and return to the Inventory
  list (Dirk 2026-11-01). Before, saving opened the new part's page.
- Inventory → Add part lists "Groupset (all its parts at once)" as the first type (Dirk 2026-11-01). It
  opens the same groupset dialog as on the bike page: pick the groupset, a bike (or none: everything
  becomes spares), options, bundle price.
- Add part: the part types are sorted A–Z by name, after "Groupset" (Dirk 2026-11-01).
- Always light with a white page (Dirk 2026-11-01): the app no longer turns dark when Windows or the
  browser is set to dark mode.
- New look (Dirk 2026-11-01: "make our app look similar to strava.com"): white top bar with the logo and
  a text menu (current page underlined in orange) instead of the left sidebar; on phones the menu is a
  bottom tab bar. Light grey page, flat white cards, one orange accent for main buttons, tabs and
  selected chips; blue links; big stat numbers with small grey labels and thin dividers; bike cards with
  the distance as the headline. "Log done" in task lists is an orange outline. Our own logo and colours,
  nothing copied. Nothing else changed: same screens, buttons and folded sections. See docs/ui-style.md.

### Added
- Part life report (Dirk 2026-10-27, forum idea G3): Inventory → Part life. Per part type (folded): every
  finished part (discarded, retired, sold, returned under warranty) with lifetime km, ride hours, months
  in use, product, bikes and why it went; an average (and range) per product; parts still in use apart
  with their km so far. ≈ marks estimates (km from before, uncertain rides), ≥ a minimum (earlier use
  unknown). Computed on the fly, nothing stored.
- Replacement forecast on km and ride-hour reminders: "Due around <date> at your pace of the last 4
  weeks (… km in … rides ≈ … km/week; … km left)", or "No forecast yet" with fewer than 3 rides or less
  than a week of riding. Shown under the reminder, never instead of it, and marked as a planning estimate,
  not a safety check.
- Frame and fork are one piece (Dirk 2026-10-26): every bike gets a single "Frame and fork" part; the
  separate fork parts the previous build added automatically are removed on the next start (a fork with
  anything entered on it stays). Rides are flagged only for "no frame"; crash incidents offer "Frame and
  fork". The details below now read "frame" for the one piece.
- Frame and fork are parts (Dirk 2026-10-26). The bike is the build (name, Strava gear, rides, total km);
  its frame and fork are parts with their own km, serial number, purchase date and a new "Warranty until"
  date (Edit details; the part page shows it, with "expired" once past). Every bike gets them
  automatically, existing bikes on the next start, with the bike's starting km. A warranty frame is
  Replace frame with "Returned under warranty" for the old one: the new frame starts at 0 km, the bike's
  total goes on. A frame moved to a new build takes its km along. The part page of a frame or fork shows
  "Frame history" (inspections and crashes while it was on a bike). Retiring a bike with "take parts
  off" leaves the frame and fork on it.
- Send a part away for repair (any part: frame, wheel, Di2 derailleur…). Part page → "Send away for
  repair": date, shop or maker, what is wrong, and optionally the incident that caused it. The part comes
  off the bike after that day's rides and collects no km while away; the bike page shows it under "Away
  for repair", and rides logged while the frame or fork is away get a "No frame/fork" flag. "Back from
  repair" records what came back: repaired (paid), repaired under warranty, replaced under warranty (new
  part at 0 km with its own serial and warranty date; the old one is "returned under warranty" and keeps
  its km) or not repaired (stored or discarded), with cost, receipt/reference and notes. The cost counts
  once in the bike's costs; the part can go straight back where it was (a spare fitted meanwhile is
  stored); a linked incident gets the fix recorded and is solved. The part page lists the whole story
  under "Sent away for repair". Undo works on both steps. Crash incidents now offer the frame and fork.

### Fixed
- Two fields side by side (Add bike: "Purchase price" and "Bought on"; the same in every other form) now
  line up on their input even when a hint sits under one of them.

### Changed
- Bike page → "Retire or delete". A bike with nothing recorded (no rides, parts, maintenance or notes,
  e.g. created by mistake) can be deleted for good after a confirmation; a Strava sync does not create it
  again (its rides come in without a bike). Any other bike is retired: hidden in a folded "Retired bikes"
  list under Bikes, rides, km and history kept, optionally with its parts taken off into storage (they
  keep their km). "Restore bike" brings it back.
- Bike page → Manage parts is now Add parts (Install a part, Group wheels), Remove parts (Remove a part:
  pick it, say what happened to it) and Change parts (the swaps, plus a Groupset group: "Change a
  groupset part", e.g. an Ultegra crankset for a Dura-Ace one, and "Replace whole groupset", which opens
  the groupset import with "replace the current part" preselected; old parts keep their km).
- "Add groupset" is for setting up a bike: it sits on Installed now while the bike has no groupset parts.
  The groupset page links to Replace whole groupset.
- Incident lists keep the action buttons (Fix, Solved / Re-open, Undo fix, Edit, Remove) on one line.

### Added
- Chain rotation (two or more chains taking turns on a bike, swapped at the 500 km hot-wax interval).
  The bike page has a "Chain rotation" card: which chain is on, which are "waxed, ready" and which are
  "dirty, waiting for wax", with km since hot wax, lifetime km, wax cycles and the last wear check.
  When the chain on the bike nears 500 km it says "Swap to Chain B" with a one-click button (also on the
  hot-wax task in Overview and Service status); when no waxed chain is ready it says to wax them. "Wax
  chains" records a hot wax for all ticked chains at once (dirty ones ticked) and can put one on the bike
  in the same step. A swap or wax counts after that day's rides. "Rotation history" lists each turn on
  the bike with its km and every wax. A chain joins the rotation of the bike it first goes on, or by
  choice on its page, which also lists its wax cycles with the km ridden on each. With only one chain in
  the rotation the card says so and offers the stored chains to add ("Add a chain to rotate with").
- Mark: Edit details → Mark, a short note on how a part is marked ("1 punch dot"), shown next to its name
  on its page, in the chain lists, the rotation and the Replace dialog.
- Drill down into parts made of parts. A part's page has "Parts on it": a wheelset lists its front and
  rear wheel, each unfolds to its hub, spokes, tire, rotor, cassette ..., and every name opens that part.
  The same works for a crankset (chainrings), rear derailleur (pulley wheels) and hub (bearings).
- The groupset is one line under Installed now ("Groupset · <name> · n parts · k need attention").
  Its name opens the groupset page: km and ride time on the bike, number of parts, service tasks,
  incidents, maintenance log and journal of all its parts together, and the parts as an unfoldable tree.
  The groupset is the parts in the groupset positions now (drivetrain, shifting, brakes, the Di2 / AXS
  battery, and the cassette and rotors on the wheels); a new chain joins it when installed. Its name comes
  from the bundle it was bought in, otherwise from the maker. A groupset part's page links back to it.
- Spokes per wheel: under Installed now each wheel shows its spokes (model, count, length; drive and
  non-drive side on the rear) and "x of 3 broken spokes since it was laced". "Add spokes" records them.
  New incident "Broken spoke" (pick the wheel); its Fix is "Replaced spoke" (one from spare-spoke stock
  if you keep some) or "Trued / re-tensioned". After 3 broken spokes on one wheel the wheel asks for a
  re-lace with new spokes (2 = coming up). Logging "Re-lace wheel with new spokes" or fitting a new spoke
  set starts the count again. The number is editable under Settings. Values taken from product data are
  marked "from product data, check".
- Add part (and Install on the bike page) asks "Where does it go?": keep as a spare, a position on a
  bike, or on a part it mounts on. A hub, rim, spokes, rim tape or valve goes on a front or rear wheel
  (wheels inside a wheelset are listed with it, also stored ones); bearings on a hub; a chainring on the
  crankset; pulley wheels on the rear derailleur. Taken positions are shown with what is there.
- New part type: Rim (on a front or rear wheel).
- Fix an incident: an open incident has a "Fix" button that asks, for each damaged part, what you did:
  Replaced (one from stock, a stored spare or a new one; the old part is removed and keeps its km, and
  stock goes down so the spares check works by itself), Patched / Repaired, or Nothing yet. On the road
  the fix takes the ride date, at home today's date. When every part is handled the incident is solved;
  otherwise it stays open and is listed under Upcoming tasks on the Overview. "Undo fix" takes it all back
  (also via Inventory → History). Tubes can stay stock items; tubes tracked one by one count their patches.
- Bike page → Manage parts → Swap tube: pick the wheel and take a tube from stock (or a stored or new one).
- Flat tire: per wheel, say what was damaged: not affected, tube only, or tube and tire (tubeless or
  tubular wheels: the tire). It stays one incident with one or two damaged parts. The form shows the
  spare tubes and tires at home and flags when they are low.
- Spares to keep: the shopping list warns when there are fewer than 2 spare tubes or fewer than 1 spare
  tire (counted stock plus stored individual spares). Change the numbers, or add other part types, under
  Settings → Spares to keep.
- Overview reorganised: "Upcoming tasks" (what is due stays open; coming soon, snoozed and first entries
  fold away) and a "Shopping list" with the spares at home. Chains, brakes and recent rides fold to one
  line each.
- Bike page: a "Manage parts" section with one-click Swap chain, Swap wheels (Swap wheelset once the
  wheels are grouped), Swap tire and Swap another part, plus Install a part, Add groupset and Group wheels
  into a wheelset. A swap opens the usual Replace dialog for that part. The bike header keeps only
  "Record work done".
- "Log maintenance" is now called "Record work done" everywhere (cleaning, lubing, waxing, charging,
  checks, bleeds, repairs).
- Ride incidents reworked: each kind of incident offers only what it can affect, taken from the parts on
  the bike that day (flat tire → front / rear tire; shifting → front / rear derailleur, shifters ...;
  empty battery → Di2, power meter, head unit, speed or cadence sensor ...; fitting problem → numb hands,
  back pain ...). New kinds: shifting, dropped or broken chain, brakes, empty battery, loose or slipping
  part, creak or noise, wheel, pedal or cleat, fitting problem. Tick several (two flats, both
  derailleurs). Incidents can be edited on the ride, and removed and restored (never deleted).
- Ride page: each incident shows open or solved, with a "Solved" button (records today's date) and a
  "Re-open" button that makes it open again. "Fixed" is now called "solved" everywhere.
- Ride page: "Distance and time" shows a short summary (this ride; the bike in total, this year and this
  month, each in km and ride hours). The parts list unfolds with "Show details" and has an hours column.
- Bike page tidied into tabs: Parts and service, Incidents (with the number of open ones), Maintenance,
  Costs, Journal and history. "Installed now" shows one line per group (groupset, wheels and tires,
  cockpit, contact points, frame, electronics) that unfolds with the triangle. Service status shows what
  is due first; "Need a first entry" and "Up to date" fold away.
- Incidents are listed as one row per incident everywhere (ride, bike, Rides → Incidents), in fixed
  columns: type and date, what was affected (e.g. "GP5000 front + tube front"), status, buttons. A flat
  with a damaged tire and a punctured tube is one incident. Rides → Incidents has the same Solved /
  Re-open, Edit and Remove buttons. "Log incident" is now "Add incident".
- Bike page → Rides: the bike's rides (date, name, distance, time, wet / incidents / indoor), with a
  total line; click a ride to open it right there.
- Bike page → Incidents: every incident on the bike with its ride, and the same Solved / Re-open, Edit,
  Remove and Restore as on the ride.
- Yearly full service: a whole-bike reminder every 12 months. "Log done" shows a checklist of the big jobs
  (hub bearings, headset, bottom bracket, brakes, Di2 wires / cables, frame and fork, drivetrain, pedals,
  torque); ticked and unticked jobs are saved with the entry. Each job keeps its own reminder on its part.
- Tire pressure note per tire (e.g. "4.8 bar"): set it on the bike page or the tire's page. A note only,
  no reminder.
- Groupset bought as one bundle: one price, shop and date for the whole set, counted once in the bike's
  running cost; parts replaced later get their own price. Bike page → "Bought as a bundle" lists what is
  in use and in storage, with an estimated share per part; existing parts can be grouped later.
- Groupset import: tick "spare" to keep a part in storage instead of installing it (e.g. a bottom
  bracket that does not fit); it stays part of the bundle.
- Settings → Fresh start: empty the database after typing RESET; a full backup is made first and kept;
  Strava stays connected unless you tick "Also clear the Strava connection". Every backup in Settings
  now has a Restore button (the current data is backed up first).
- Part page: "Add km from before" for parts that were ridden on other bikes; the date defaults to the
  day the part was first installed.

- Ride incidents: open a ride and log a flat, crash or defect, linked to the affected part; it shows on
  the ride, the bike, the part (and the wheel/wheelset above it) and in Rides → Incidents.
- Dry/wet per ride (never overwritten by Strava or CSV imports).
- Wheelsets as a group: bike page → "Group wheels into a wheelset"; wheels carry tires, tubes, hub,
  hub bearings, spokes, rim tape and a speed sensor, each with its own km. New part types WHEELSET, HUB,
  HUB_BEARINGS, SPOKES, RIM_TAPE, PULLEY_WHEEL (upper/lower on the rear derailleur), POWER_METER_PEDALS,
  SENSOR.
- Quick links move to the next chain at a chain change (tick box in Replace) and are due after 2 chains.
- Charging reminders with a "Charged" action: Di2 battery 800 km, power meter 50 ride hours, Assioma
  pedals 80 ride hours, speed sensor battery 400 h or 12 months; lever coin cells 24 months (off by default).
- Reminder rules can count ride hours or the number of parts served (rule editor).

- Whole-bike reminders: torque check every 3 months and once after the first ride on newly fitted parts
  (with the torque from the product spec), Di2 check and wire inspection (electronic shifting only). A
  crash asks for a frame and fork inspection (and a hanger check) until it is logged.
- Measurements set the result: pads 1.0 mm low / 0.5 mm at limit, rotors 1.6 / 1.5 mm (Shimano), chain
  0.4 % / 0.5 %. The form shows the result before saving.
- New reminders: bed in new pads and rotors, thru-axles every 6 months, yearly sealant clean-out and valve
  cores (tubeless only), pedal bearings, bottom bracket, bar tape, seatpost re-paste, derailleur hanger,
  brake hoses, cassette and chainring check after a worn chain, re-wax after a wet ride, tire check also
  yearly (age shown), charging for bike computer, lights and radar.
- New part types: stem, derailleur hanger, cycling shoes and cleats (count every ride on any bike while
  the shoes are in use), shift cable and housing (mechanical shifting only), tubeless valve, bike computer,
  light, radar.
- Shifting per bike (electronic / mechanical; not set = electronic when a Di2 battery is fitted) and a
  default tire setup in Settings (inner tube), so tubeless and cable reminders stay off where they don't apply.

### Changed
- Build output is quiet again: tests use `httpx2` (Starlette deprecated `httpx` for its test client),
  eslint 10 replaces the unsupported eslint 9 (same two hook rules as before), and esbuild's install
  script is approved in `frontend/package.json` (`allowScripts`, npm 11).
- Ride page in sections (Conditions, Incidents, Mileage given to parts); "Edit" is now "Edit ride".
- Assioma power pedals: charge reminder every 80 ride hours instead of 50 (your choice). Existing
  databases are updated unless you had changed the value yourself.
- Database schema 0005 → 0009 (upgraded automatically with a backup first).
- Lever coin-cell reminder 18 months (still off by default); rim-tape check for every tire setup.
- A quick link on a chain in storage reads "on Chain A (not on a bike)" instead of "unmounted parent".
- Ultegra R8100 groupset import adds upper and lower pulley wheels.

- A brand-new database starts with made-up sample data (Aurora SL with Ultegra Di2, Winter Allroad with GRX
  1×12, two months of rides, dry/wet, a flat, a crash and a creak) and a "Sample data" banner; Settings →
  Fresh start removes it. An existing database is never touched. `--no-sample` starts a new one empty.
- More groupsets to import (all 12 or 13 speed, hydraulic disc, specs marked unverified): Shimano Dura-Ace
  Di2 R9200, 105 Di2 R7150, 105 R7100 mechanical, GRX Di2 RX825 2×12, GRX RX820 1×12; SRAM RED AXS E1,
  Force AXS, Rival AXS, Apex XPLR 1×12 (AXS or mechanical), and the 13-speed RED XPLR and Force XPLR AXS.
  SRAM AXS batteries sit on the derailleurs and are charged every 55 ride hours.

### Fixed
- The Rides list "Notes" column counted journal entries, so a flat on tire and tube showed as 2 incidents.
  It now counts incidents.
- Swapping to a stored wheelset (or a spare wheel with its own tire) no longer suggests moving the old
  wheels (or tire) over: the spare keeps the parts already on it, and the dialog says so. Moving a part
  into a position the spare already fills is refused with a clear message.

### Fixed (imaginary-bike test run, B1–B15)
- A road ride on a bike with no wheels is flagged ("No wheels on this bike on the ride day").
- A service logged before a part's "km from before" date reads "at least N km since …"; a part with km
  from before but no service says so instead of "earlier history is unknown".
- Rides before tracking started explain why they add no km; rides dated before the bike's purchase date
  are flagged; the bike's ride count leaves out rides inside the starting km (shown as "+N before tracking").
- Time reminders of a new part count from the day it was installed, not the day it was bought.
- Groupset parts are named without the bike (the bike is added only when the name is taken); parts on a
  wheel show "since" the day they arrived on this bike.
- Replace → "New item, same product" takes a price; the cost card names the parts without a price.
- Starting stock of a supply is recorded as "Starting stock", not a purchase dated today.
- CSV import keeps an unknown bike name on the ride ("csv: Aurora (no bike with this name)") and lists it in
  the import summary; number errors read "distance_km 'abc' is not a number".
- Snooze counts days from the local date; readable supply kinds, units and slot names; "1 ride";
  the refused-undo message no longer says "fix and save again"; the sidebar shows the full version.
- The message after saving a ride is short ("+80.0 km on 20 parts"); the preview still lists each part.

## 0.2.0 (2026-10-25)

### Added
- Proper versioning: one version number for the app, the screens, BikeLog.exe (Windows file properties)
  and the installer (`BikeLog-0.2.0-setup.exe`); builds between releases carry the commit; this changelog;
  `scripts/release.py` to make a release.
- Settings shows the version, database schema and the commits of the app and the screens; a red bar warns
  when the screens are older than the app or an older copy is still running.
- One-step Windows build script `packaging/build.ps1` that stops at the first error.
- Tube/tubeless setting on wheels (moves with the wheelset), sealant top-up reminder every 3 months for
  tubeless tires, headset service reminder.
- Change log on every bike and part (old → new, when, who).
- Settings → Diagnostics: view and download the log, secrets removed.
- Headset and power meter part types.
- Rides area with tabs Rides / No bike / Removed rides; assign, change or remove the bike per ride or for
  several rides (kept on Strava re-sync); removed rides can be restored and are never imported again.
- Strava set up, connected, synced and disconnected from Settings (no command line).
- JSON product import with one template per part type, and instructions for scraper authors.
- Prices on parts, initial and running cost per bike, journal for bikes and parts.
- Groupset import with a Shimano Ultegra Di2 R8100 template.
- `UPDATING.md`: how to pull and rebuild on Windows.

### Changed
- Disconnecting Strava keeps all rides. Strava sync looks back 30 days so gear changes are picked up.
- Database schema 0003 → 0005 (upgraded automatically with a backup first).

## 0.1.0 (2026-10-25)

First build installed on Windows: bikes, parts and installations, rides and mileage, maintenance rules and
reminders (hot wax, liquid wax, chain wear, brake fluid, pads, wheels), spare parts and replacement with
undo, CSV import (including the Strava export), backups and export, demo mode. Database schema 0003.
Not tagged in git (it was built before versioning).
