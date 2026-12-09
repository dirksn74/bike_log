# Release candidate 0.4.0: build on Windows and acceptance checklist

For Dirk's PC (repo `D:\Ablage\Coding\bike_log`, PowerShell, German Windows). Written 2026-12-08 for PR 79.

**This is a test of a release candidate, not a release.** The version number stays as it is, nothing is
published, and the installer that `build.ps1` makes is **not** run. The new build is only ever started with
`--data-dir` pointing at a **copy** of your data. Your real data folder (`%LOCALAPPDATA%\BikeLog`) and your
installed Bike Log (`%LOCALAPPDATA%\Programs\BikeLog`) are not touched.

Throughout, the test folder is `D:\BikeLog-RC`. Any other folder outside `%LOCALAPPDATA%\BikeLog` works too.

## A. Before you build (5 minutes)

1. **Full export of your current installation.** Start your installed Bike Log as usual. Settings →
   Backups (in the new version: Backup and restore) → **Full export (zip)**. Note the file name it shows.
2. **Close Bike Log completely** (close the window; if it keeps running in the background, end
   `BikeLog.exe` in Task Manager). Check in PowerShell that it is closed. This must print nothing:

   ```powershell
   Get-Process BikeLog -ErrorAction SilentlyContinue
   ```

3. **Make two independent copies of the whole data folder.** One copy is for testing; the other one is
   never opened, so you can always compare against it:

   ```powershell
   New-Item -ItemType Directory -Force D:\BikeLog-RC | Out-Null
   robocopy "$env:LOCALAPPDATA\BikeLog" "D:\BikeLog-RC\untouched" /E /R:1 /W:1
   robocopy "$env:LOCALAPPDATA\BikeLog" "D:\BikeLog-RC\data-copy" /E /R:1 /W:1
   Copy-Item "$env:LOCALAPPDATA\BikeLog\exports\*.zip" D:\BikeLog-RC\ -ErrorAction SilentlyContinue
   ```

   robocopy reports "exit code" values below 8 as success; it prints a summary table. Check that the
   `Files` line shows `FAILED 0` both times.

4. **Keep the previous version's installer.** If `D:\Ablage\Coding\bike_log\dist\installer\` has the
   setup file you installed last, copy it to `D:\BikeLog-RC\previous-installer\`. The new build overwrites
   the `dist` folder. (The installed app in `%LOCALAPPDATA%\Programs\BikeLog` also stays as it is, because
   you do not run the new installer.)

## B. Build (after PR 79 is merged and the build branch is updated)

```powershell
powershell -ExecutionPolicy Bypass -File D:\Ablage\Coding\bike_log\packaging\build.ps1
```

Do **not** add `-Install`. The script gets the newest code from the build branch, runs the backend tests,
builds the screens and `dist\BikeLog\BikeLog.exe`, and makes an installer in `dist\installer\` that you
leave alone for now. It never touches your data.

Check the version:

```powershell
& "D:\Ablage\Coding\bike_log\dist\BikeLog\BikeLog.exe" --version
```

It still says `0.3.0+<commit>` (the commit is the merge of PR 79). That is correct: no version bump yet.

## C. Start the new build on the copy

```powershell
& "D:\Ablage\Coding\bike_log\dist\BikeLog\BikeLog.exe" --data-dir "D:\BikeLog-RC\data-copy" --port 8775
```

- The browser opens `http://127.0.0.1:8775/`. **First check** Settings → About: "Data folder" must say
  `D:\BikeLog-RC\data-copy`. If it shows `...\AppData\Local\BikeLog`, close it at once and start again
  with the command above.
- On the first start the copy is upgraded. A file `D:\BikeLog-RC\data-copy\backups\bikelog-…-pre-upgrade-…db`
  must exist afterwards.
- To stop it: close the window, or press Ctrl+C in the PowerShell window.

## D. Acceptance checklist

Tick each line only after doing it. Write down anything that looks different from the old version.

**Migration on the copy**
- [ ] The new build starts on `data-copy`, shows no error and no sample banner.
- [ ] A `pre-upgrade` backup exists in `data-copy\backups\`.
- [ ] Settings → About shows the data folder `D:\BikeLog-RC\data-copy` and no red version warning.

**Your records are all there** (compare with the old app or with your memory of it)
- [ ] Bikes: all 5 bikes, names, odometers, photos.
- [ ] Components: what is installed on each bike, km per part, spare chains and their wax state.
- [ ] Rides: the number of rides and the latest rides with their bike.
- [ ] Photos: every bike photo shows (none says "Photo file missing").
- [ ] Receipts: the "Receipt or reference" texts on repairs/service orders are unchanged. (Bike Log has no
      receipt files; if you put scans into `attachments\` by hand, they are still there.)
- [ ] Maintenance history: last service per bike, the Timeline of one bike and of one chain.
- [ ] Rules: Settings → Maintenance rules; your own values and per-bike / per-part values are unchanged.
- [ ] Inventory: spare parts, consumables with stock, shopping list, products.
- [ ] Reminders: Home shows the same due and overdue items as the old app (the old app on the `untouched`
      copy can be started for comparison, see F, with `--data-dir D:\BikeLog-RC\untouched-view`).

**Full export and import into an empty folder**
- [ ] In the new build on `data-copy`: Settings → Backup and restore → **Full export (zip)**.
- [ ] Close it. Start the new build on a new, empty folder:

      ```powershell
      & "D:\Ablage\Coding\bike_log\dist\BikeLog\BikeLog.exe" --data-dir "D:\BikeLog-RC\empty-import" --port 8776 --no-sample
      ```

- [ ] Settings → Import and export → **Import a full export** → choose the zip from
      `D:\BikeLog-RC\data-copy\exports\`. After the import: bikes, photos, rides, rules and inventory as above.
- [ ] Strava is not connected there (the login is never in an export). That is expected.

**Rollback with the previous version** (on its own copy, never on `data-copy` or your real folder)
- [ ] Make a rollback copy and put the pre-upgrade backup in place:

      ```powershell
      robocopy "D:\BikeLog-RC\data-copy" "D:\BikeLog-RC\rollback" /E /R:1 /W:1
      $pre = Get-ChildItem "D:\BikeLog-RC\rollback\backups\*pre-upgrade*.db" | Sort-Object LastWriteTime | Select-Object -Last 1
      Rename-Item "D:\BikeLog-RC\rollback\data\bikelog.db" "bikelog-new-version.db"
      Remove-Item "D:\BikeLog-RC\rollback\data\bikelog.db-wal","D:\BikeLog-RC\rollback\data\bikelog.db-shm" -ErrorAction SilentlyContinue
      Copy-Item $pre.FullName "D:\BikeLog-RC\rollback\data\bikelog.db"
      ```

- [ ] Start the **installed previous version** on it:

      ```powershell
      & "$env:LOCALAPPDATA\Programs\BikeLog\BikeLog.exe" --data-dir "D:\BikeLog-RC\rollback" --port 8777
      ```

      It opens with everything as before the upgrade.
- [ ] Optional: start the previous version on `data-copy` itself. It must refuse ("newer than this app
      version knows") and change nothing.

**Real Strava** (do this last; see the note below)
- [ ] In the new build on `data-copy`: Settings → Rides and Strava → Sync. New rides arrive on the right
      bike, no duplicates, removed rides stay removed.

  Note: the copy holds your Strava login. Strava may hand out a new login token while you test; your real
  installation then still has the old one. If the real app later says the Strava login is no longer valid,
  press **Connect** once in its Settings. Nothing else is affected.

**Printing**
- [ ] Home → Print to-do list, in Chrome or Edge, A4: safety-critical inspections first, a running header,
      "Page n of N", tick boxes and fields readable on paper. Once in German (Settings → General → Language).

**Everyday use, computer and phone**
- [ ] Computer: log a chain lube, a hot wax, an inspection; snooze a reminder; record a ride's bike change;
      add an item to the shopping list and mark it bought.
- [ ] Phone (same Wi-Fi only if you use server mode; otherwise a narrow browser window or the browser's
      phone view): Home, a bike page, Record maintenance, Rides list; buttons reachable, nothing cut off.
- [ ] Keyboard only: Tab through Home and a dialog, Escape closes it, ⋯ menus open with Enter and move with
      the arrow keys.

## E. After the test

- Your real data was never opened by the new build. You can delete `D:\BikeLog-RC` whenever you like,
  or keep `untouched` as an extra backup.
- When everything is ticked, say so. Only then: version 0.4.0, the release notes and the public installer,
  each with your explicit OK.

## F. Comparing with the old version side by side (optional)

```powershell
robocopy "D:\BikeLog-RC\untouched" "D:\BikeLog-RC\untouched-view" /E /R:1 /W:1
& "$env:LOCALAPPDATA\Programs\BikeLog\BikeLog.exe" --data-dir "D:\BikeLog-RC\untouched-view" --port 8778
```

The old version on port 8778 and the new build on port 8775 can run at the same time (different folders).
