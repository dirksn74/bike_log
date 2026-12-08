"""Check the documented rollback procedure (docs/BACKUP_AND_EXPORT.md, "Going back to the previous version").

    python scripts/check_rollback.py            # previous version = 1de77e2 (last main before the redesign)
    python scripts/check_rollback.py v0.3.0

Steps, all in a throwaway folder:
1. A database made by the PREVIOUS version's own code (sample data), as a person would have it.
2. The NEW version starts on it: it upgrades the database and writes the automatic pre-upgrade backup.
   Something is recorded with the new version (it is lost by a rollback, as documented).
3. Rollback as documented: with the app closed, the pre-upgrade backup is copied over bikelog.db
   (the upgraded file is kept aside), then the PREVIOUS version's own code starts on it.
4. Checks: the previous version opens it without an error, its overview and bike pages work, and every
   row of every table is exactly what it was before the upgrade.
Prints PASS/FAIL lines and exits 1 on any failure.
"""
from __future__ import annotations

import hashlib
import json
import os
import shutil
import sqlite3
import subprocess
import sys
import tempfile
from contextlib import closing
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(REPO / "backend"))

OLD_SEED = r"""
import sys
from datetime import date
from pathlib import Path
from bikelog.paths import DataPaths
from bikelog import launcher
from bikelog.db import session_scope
from bikelog.services import demo
paths = DataPaths(Path(sys.argv[1])).ensure()
engine, factory, _ = launcher.prepare(paths)
with session_scope(factory) as s:
    demo.seed_sample(s, today=date(2026, 12, 1))
engine.dispose()
"""

OLD_OPEN = r"""
import json, sys
from pathlib import Path
from bikelog.paths import DataPaths
from bikelog import launcher
from bikelog.api.app import create_app
from fastapi.testclient import TestClient
paths = DataPaths(Path(sys.argv[1])).ensure()
engine, factory, info = launcher.prepare(paths)
c = TestClient(create_app(factory, paths, token="t", testing=True, static_dir=None))
c.headers["X-BikeLog-Token"] = "t"
out = {"info": {k: str(v) for k, v in info.items()}, "status": {}}
for url in ["/api/overview", "/api/bikes", "/api/components", "/api/inventory"]:
    out["status"][url] = c.get(url).status_code
for b in c.get("/api/bikes").json():
    out["status"][f"/api/bikes/{b['id']}"] = c.get(f"/api/bikes/{b['id']}").status_code
engine.dispose()
print(json.dumps(out))
"""


def table_hash(db: Path) -> dict[str, str]:
    out = {}
    with closing(sqlite3.connect(db)) as c:
        for (t,) in c.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name"):
            rows = sorted(repr(r) for r in c.execute(f'SELECT * FROM "{t}"'))
            out[t] = hashlib.sha256("\n".join(rows).encode()).hexdigest()
    return out


def main() -> int:
    ref = sys.argv[1] if len(sys.argv) > 1 else "1de77e2"
    fails = 0

    def check(ok: bool, what: str) -> None:
        nonlocal fails
        print(("PASS  " if ok else "FAIL  ") + what)
        fails += not ok

    with tempfile.TemporaryDirectory() as tmp:
        tmp = Path(tmp)
        wt = tmp / "old"
        subprocess.run(["git", "-C", str(REPO), "worktree", "add", "--detach", str(wt), ref], check=True,
                       capture_output=True)
        try:
            old_env = {**os.environ, "PYTHONPATH": str(wt / "backend")}
            data = tmp / "data"
            subprocess.run([sys.executable, "-c", OLD_SEED, str(data)], check=True, env=old_env, cwd=tmp)
            db = data / "data" / "bikelog.db"
            before = table_hash(db)
            with closing(sqlite3.connect(db)) as c:
                old_rev = c.execute("SELECT version_num FROM alembic_version").fetchone()[0]
            print(f"previous version {ref}: schema {old_rev}, {len(before)} tables")

            # 2. the new version starts on it
            from bikelog import launcher
            from bikelog.migrate import head_revision
            from bikelog.paths import DataPaths
            from bikelog.services import inventory as inv
            from bikelog.db import session_scope
            paths = DataPaths(data).ensure()
            engine, factory, info = launcher.prepare(paths)
            check(info["from"] == old_rev and info["to"] == head_revision(), f"new version upgraded {old_rev} -> {head_revision()}")
            pre = paths.backups / info["backup"] if info.get("backup") else None
            check(bool(pre and pre.exists()), f"pre-upgrade backup written: {info.get('backup')}")
            with session_scope(factory) as s:
                inv.create_bike(s, name="Added with the new version")
            engine.dispose()

            # the previous version refuses the upgraded database instead of damaging it
            probe = tmp / "probe"
            (probe / "data").mkdir(parents=True)
            shutil.copy2(paths.database, probe / "data" / "bikelog.db")
            r = subprocess.run([sys.executable, "-c", OLD_OPEN, str(probe)], env=old_env, cwd=tmp,
                               capture_output=True, text=True)
            check(r.returncode != 0 and "newer" in r.stderr, "previous version refuses the upgraded database (no silent damage)")

            # 3. rollback as documented: app closed, pre-upgrade backup copied over bikelog.db
            aside = paths.database.with_name("bikelog-new-version-kept.db")
            shutil.move(paths.database, aside)
            for suffix in ("-wal", "-shm"):
                Path(str(paths.database) + suffix).unlink(missing_ok=True)
            shutil.copy2(pre, paths.database)

            # 4. the previous version's own code opens it
            r = subprocess.run([sys.executable, "-c", OLD_OPEN, str(data)], env=old_env, cwd=tmp,
                               capture_output=True, text=True)
            check(r.returncode == 0, "previous version starts on the restored pre-upgrade backup")
            if r.returncode == 0:
                res = json.loads(r.stdout.strip().splitlines()[-1])
                bad = {u: s for u, s in res["status"].items() if s != 200}
                check(not bad, f"previous version shows overview, bikes, parts, inventory ({len(res['status'])} pages)"
                      + (f" -- failed: {bad}" if bad else ""))
                check(res["info"].get("backup") in ("None", None), "previous version did not need to migrate anything")
            else:
                print(r.stderr[-2000:])
            after = table_hash(paths.database)
            changed = [t for t in before if before[t] != after.get(t)]
            check(not changed, "every table is exactly as before the upgrade" + (f" -- changed: {changed}" if changed else ""))
            check(aside.exists(), "the upgraded database was kept aside (data recorded after the upgrade is not lost on disk)")
        finally:
            subprocess.run(["git", "-C", str(REPO), "worktree", "remove", "--force", str(wt)], check=False,
                           capture_output=True)
    print("rollback check: " + ("all passed" if not fails else f"{fails} failed"))
    return 1 if fails else 0


if __name__ == "__main__":
    raise SystemExit(main())
