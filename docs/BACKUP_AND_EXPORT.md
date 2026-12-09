# Backups, exports and recovery: what each one holds

This page describes how Bike Log behaves today, as checked by `backend/tests/test_data_integrity.py` and
`scripts/check_rollback.py` (Phase 6, 6.3). It does not promise anything the app does not do.

## Where the data lives

```
<data folder>/            Windows: %LOCALAPPDATA%\BikeLog (shown under Settings)
  data/bikelog.db         the database: every record
  attachments/            attachment files: bikes/ holds the bike photos, the only files the app itself
                          saves today; any other file put here by hand is carried along too
  backups/                database backups (.db) and the attachment copies made before an import
  exports/                full exports (.zip)
  logs/                   diagnostic log (secrets removed)
  strava.env              Strava app details and login (only on this computer)
```

**Receipts are not files.** A "receipt" in Bike Log is a text reference you type ("Receipt or reference",
for example an invoice number on a repair). Bike Log has no upload for receipt files. The reference is stored
in the database, so every format below that has the database also has it. If a receipt scan is put into
`attachments/` by hand (e.g. `attachments/receipts/`), the full export carries it and an import puts it back
byte for byte; a database backup does not (checked by `test_data_integrity.py`, SHA-256 per file).

## The formats

| | Database backup (`.db`) | Full export (`.zip`) | Product JSON | Ride CSV |
|---|---|---|---|---|
| Made by | automatically, see below; Settings → Back up now | Settings → Full export | Inventory → Products → Export JSON | another program (import only) |
| Bikes, parts, installation history, rides, incidents, work done, measurements, chain rotation and wax cycles | yes | yes | no | rides only |
| Products and their specs | yes | yes | yes (type, maker, model, list price, specs, source, notes) | no |
| Product compatibility records | yes | yes | no | no |
| Stock, purchases, consumables, shopping list items and their status | yes | yes | no | no |
| Rules (defaults, per bike, per part), settings, spares to keep (type, product, stock line) | yes | yes | no | no |
| Receipt references (text) | yes | yes | no | no |
| Bike photos (files) | **no**, only the reference to the file | yes | no | no |
| Other files put into `attachments/` by hand (e.g. receipt scans) | no | yes | no | no |
| A readable CSV copy of every table | no | yes (`tables/`) | no | no |
| Strava app details and login (`strava.env`) | no | no | no | no |
| Log files, older backups, other exports | no | no | no | no |

## Automatic backups

| When | What is saved | Kept |
|---|---|---|
| Once a day (at start, and every hour while the server runs) | database only | the last 10 automatic backups |
| Before an upgrade to a new version | database only (`…-pre-upgrade-<old>-to-<new>.db`) | the last 10 automatic backups |
| Before Start over (Fresh start) | database only (`…-kept-before-reset.db`) | never deleted automatically |
| Before restoring a backup | database only (`…-kept-before-restore.db`) | never deleted automatically |
| Before importing a full export | database (`…-kept-before-import.db`) **and** a copy of the attachments folder (`attachments-…-kept-before-import`) | never deleted automatically |

Start over and Restore never touch the attachment files: they stay in the folder. A database-only backup is
therefore never described as a full backup.

## What a database-only backup can and cannot recover

- **On the same computer**, restoring a `.db` backup brings back every record. Bike photos show again if
  their files are still in `attachments/`. Bike Log never deletes a photo file: removing or replacing a
  photo only changes the reference.
- **On a new computer, or after the data folder is lost**, a `.db` backup brings back every record but
  **not** the photo files. Bike Log then shows "Photo file missing" on that bike instead of a broken image,
  and everything else works. Add the photo again, or import a full export that has it.
- A `.db` backup alone cannot fully recover the app after the data folder is lost. Use a full export.

## Full export for disaster recovery

- A full export holds the whole database (every record), every file in `attachments/` and a CSV copy of every
  table. It is not "everything": the Strava app details and login (`strava.env`), log files, older backups
  and other exports are left out on purpose.
- Keep it **somewhere else than the data folder**, for example a USB stick or cloud storage. A copy inside
  the data folder is lost with it.
- It is private: it contains prices, serial numbers, receipt references and Strava ride ids.
- Import: Settings → Import a full export. The file is checked first and nothing changes until you confirm.
  The current data (database and attachment folder) is kept first. An export from an older version is
  upgraded on import.
- Tested: an export imported into a separate, empty data folder with no access to the original files gives
  back every record, every file (same SHA-256), and the same calculated values (km, hours, reminders,
  chain histories, stock, shopping list) at a fixed date.

## After recovery

- **Strava:** the login is not in any backup or export. On another computer, enter the app details and
  connect again (Settings → Rides and Strava). Rides already in Bike Log stay; a sync does not create
  duplicates.
- **Server mode (Google sign-in):** the sign-in configuration lives in the server's environment, not in
  the data.

## Failed or refused restores

All of these leave the data exactly as it was (checked against the fingerprint):

- a damaged or truncated zip; a file that is not a Bike Log export; an export from a newer version;
- a `.db` file that is not Bike Log's, damaged, or from a newer version;
- a restore or import while a Strava sync runs (refused with a message);
- an import that fails half way. Since Phase 6 the new attachment files are first copied next to the live
  folder; only then the database is swapped and the folders are switched by renaming. If the database swap
  fails, nothing was changed. If the folder switch fails, the database from just before is put back.

## Product JSON

- Export: Inventory → Products and records → Products → Export JSON (`bikelog.products.v1`). It holds
  product definitions only: no physical parts, no prices paid, no compatibility records, no spares to keep.
- A file exported by Bike Log reads back completely, also when its specs do not fit the template (for
  example "Shimano mineral oil" from a groupset template or "2×12" typed by hand). This "round-trip mode"
  is switched on by `exported_by.app == "Bike Log"` in the file. **That marker is not a trust boundary**:
  anyone can write it, so it only relaxes checks that protect template conformity, never the checks that
  protect the data (DECISIONS 166, narrowed in DECISIONS 171).
  - Relaxed (kept exactly as written, with a warning): text in a number, whole-number, true/false or
    list-of-values spec field; a number with decimals in a whole-number spec field; a text value that only
    differs from a listed value in upper/lower case; number text such as "257,5" is not converted.
  - Still mandatory for every file: the JSON structure and the `bikelog.products.v1` / `bikelog.product.v1`
    format; no unknown top-level, `source` or item fields; `component_type` is a Bike Log part type; maker
    and model are text; currency EUR and prices as amounts; `specs` is an object whose values are text,
    numbers or true/false (no lists, objects, NaN or Infinity, no true/false where a number or text belongs,
    no number in a true/false field, text at most 1,000 characters); dates are dates; `verified` is
    true/false; item labels present and unique; each product once per file; at most 2,000 products and
    5 MB per file. If any check fails, nothing is imported and existing data stays as it was.
  - Imported text is stored as plain text and shown as text, never run as code.
  - Files from other tools (scrapers) are checked strictly, as before. Tests: `tests/test_product_roundtrip.py`.
- A product without a source is marked "JSON import" when it is read back.

## Going back to the previous version (rollback)

A schema downgrade is **not** a way back. The way back is the automatic pre-upgrade backup:

1. Close Bike Log.
2. In the data folder, rename `data\bikelog.db` to `bikelog-new-version.db` (keep it; anything recorded
   after the upgrade is only in this file). Delete `bikelog.db-wal` and `bikelog.db-shm` if they exist.
3. Copy `backups\bikelog-…-pre-upgrade-<old>-to-<new>.db` to `data\bikelog.db`.
4. Install the previous version's installer and start it.

Started on the upgraded database instead, the previous version refuses to open it ("newer than this app
version knows") and changes nothing. Checked by `python scripts/check_rollback.py` (previous version 1de77e2):
the previous version starts, shows every page, and every table is exactly what it was before the upgrade.
