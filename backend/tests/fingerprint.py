"""Deterministic fingerprint of a Bike Log data directory, for the data-integrity tests (Phase 6, 6.3).

Two layers, so a comparison checks values and relationships, not only row counts:

* ``stored``: every row of every table (as stored, keyed by primary key) plus every attachment file
  (relative path + SHA-256) and every attachment reference in the database (bike photos).
* ``derived``: what the app calculates from it at a FIXED reference date and time zone: the overview queue,
  each bike and part (km, hours, installation history, effective rules and their status), chain histories,
  inventory (stock, spares, shopping list and own shopping items), products with their spares, rules,
  settings, incidents, work sessions and the change log.

``same(before, after)`` compares strictly. ``contains(before, after)`` checks that everything in ``before`` is
still in ``after`` with the same value (an upgrade may add columns or fields, never change or lose one).
"""
from __future__ import annotations

import hashlib
import sqlite3
from contextlib import closing, contextmanager
from datetime import datetime
from pathlib import Path

from bikelog import timeutil

REF_NOW = datetime(2026, 12, 1, 12, 0, 0)     # fixed "now" for every time-dependent calculation
REF_TZ = "Europe/Berlin"

# Tables whose rows the app itself rewrites from the rides on every rebuild (cached totals, DECISIONS
# "cached totals are rebuildable"). Their CONTENT is checked through the derived km/hours, not row by row.
CACHES = {"usage_contribution"}


class _FixedDatetime(datetime):
    @classmethod
    def now(cls, tz=None):  # noqa: D102
        return REF_NOW.replace(tzinfo=tz) if tz else REF_NOW


@contextmanager
def fixed_clock(monkeypatch=None):
    """Freeze bikelog.timeutil's clock (today_local, utc_now) at REF_NOW."""
    old = timeutil.datetime
    timeutil.datetime = _FixedDatetime
    try:
        yield
    finally:
        timeutil.datetime = old


def _sha(p: Path) -> str:
    return hashlib.sha256(p.read_bytes()).hexdigest()


def stored(db: Path, attachments: Path | None) -> dict:
    out: dict = {"tables": {}, "attachment_files": {}, "attachment_refs": {}}
    with closing(sqlite3.connect(f"file:{db.as_posix()}?mode=ro", uri=True)) as c:
        tables = [r[0] for r in c.execute("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' "
                                          "AND name <> 'alembic_version' ORDER BY name")]
        for t in tables:
            cols = [r[1] for r in c.execute(f'PRAGMA table_info("{t}")')]
            pk = [r[1] for r in sorted(c.execute(f'PRAGMA table_info("{t}")'), key=lambda r: r[5]) if r[5]] or cols
            rows = {}
            for row in c.execute(f'SELECT * FROM "{t}"'):
                d = dict(zip(cols, row))
                rows["|".join(str(d[k]) for k in pk)] = d
            out["tables"][t] = rows
        if "bike" in tables and "photo" in [r[1] for r in c.execute('PRAGMA table_info("bike")')]:
            out["attachment_refs"]["bike.photo"] = {str(i): p for i, p in c.execute("SELECT id, photo FROM bike WHERE photo IS NOT NULL")}
        out["schema"] = c.execute("SELECT version_num FROM alembic_version").fetchone()[0]
        out["integrity"] = c.execute("PRAGMA integrity_check").fetchone()[0]
        out["broken_refs"] = c.execute("PRAGMA foreign_key_check").fetchall()
    if attachments is not None and attachments.exists():
        out["attachment_files"] = {f.relative_to(attachments).as_posix(): _sha(f)
                                   for f in sorted(attachments.rglob("*")) if f.is_file()}
    return out


def _get(c, url):
    r = c.get(url)
    assert r.status_code == 200, f"{url}: {r.status_code} {r.text[:200]}"
    return r.json()


def derived(c) -> dict:
    """What the app shows, at the fixed clock. ``c`` is a TestClient with the token header set."""
    with fixed_clock():
        out: dict = {}
        for url in ("/api/overview", "/api/bikes", "/api/components", "/api/chains", "/api/inventory",
                    "/api/shopping-list", "/api/shopping-items", "/api/products", "/api/rules", "/api/settings",
                    "/api/consumables", "/api/incidents", "/api/service-orders",
                    "/api/maintenance/queue", "/api/maintenance/events", "/api/work-sessions",
                    "/api/lists", "/api/rides?limit=1000", "/api/reports/part-life", "/api/reports/punctures"):
            out[url] = _get(c, url)
        for b in out["/api/bikes"]:
            for sub in ("", "/rules", "/timeline", "/chains", "/incidents", "/groupset"):
                out[f"/api/bikes/{b['id']}{sub}"] = _get(c, f"/api/bikes/{b['id']}{sub}")
            out[f"changes bike {b['id']}"] = _get(c, f"/api/changes?bike_id={b['id']}")
            out[f"journal bike {b['id']}"] = _get(c, f"/api/journal?bike_id={b['id']}")
        for p in out["/api/components"]:
            out[f"/api/components/{p['id']}"] = _get(c, f"/api/components/{p['id']}")
            out[f"/api/components/{p['id']}/timeline"] = _get(c, f"/api/components/{p['id']}/timeline")
        for p in out["/api/products"]:
            out[f"/api/products/{p['id']}/spares"] = _get(c, f"/api/products/{p['id']}/spares")
        for k in out["/api/consumables"]:
            out[f"/api/consumables/{k['id']}/txns"] = _get(c, f"/api/consumables/{k['id']}/txns")
    return out


def take(paths, client=None) -> dict:
    fp = {"stored": stored(paths.database, paths.attachments)}
    if client is not None:
        fp["derived"] = derived(client)
    return fp


def diff(a, b, path="", strict=True, out=None, limit=20):
    """Differences between a and b. strict=False: b may have extra keys (an upgrade adds columns/fields)."""
    out = [] if out is None else out
    if len(out) >= limit:
        return out
    if isinstance(a, dict) and isinstance(b, dict):
        for k in a:
            if k not in b:
                out.append(f"{path}/{k}: missing")
            else:
                diff(a[k], b[k], f"{path}/{k}", strict, out, limit)
        if strict:
            out.extend(f"{path}/{k}: unexpected" for k in b if k not in a)
    elif isinstance(a, list) and isinstance(b, list):
        if len(a) != len(b):
            out.append(f"{path}: {len(a)} items -> {len(b)}")
        for i, (x, y) in enumerate(zip(a, b)):
            diff(x, y, f"{path}[{i}]", strict, out, limit)
    elif a != b:
        out.append(f"{path}: {a!r} -> {b!r}")
    return out


def same(a, b, *, ignore: tuple[str, ...] = ()) -> list[str]:
    return [d for d in diff(a, b, limit=10**6) if not any(d.startswith(i) for i in ignore)][:20]


def contains(a, b, *, ignore: tuple[str, ...] = ()) -> list[str]:
    return [d for d in diff(a, b, strict=False, limit=10**6) if not any(d.startswith(i) for i in ignore)][:20]
