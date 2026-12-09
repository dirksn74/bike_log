"""Phase 6 data-integrity harness (6.3): nothing may be lost or changed by an upgrade, a backup and restore,
a full export and import, or a failed restore. Release-blocking.

Every scenario starts from the sample data plus everything Phases 2 to 5 added (bike photo, an attached
receipt file, product and type spare minimums, counted stock with purchases, own shopping items in every
state, rule values of the person's own on a part and on a bike, settings), takes a fingerprint
(tests/fingerprint.py: every stored row, every attachment file hash and reference, and what the app
calculates at a FIXED date and time zone) and compares it after the operation. Only disposable data
directories are used.
"""
from __future__ import annotations

import io
import json
import shutil
import sqlite3
import zipfile
from contextlib import closing
from datetime import date

import pytest
from bikelog import launcher, reset
from bikelog.api.app import create_app
from bikelog.db import make_engine, make_session_factory, session_scope
from bikelog.migrate import head_revision
from bikelog.paths import DataPaths
from bikelog.services import demo
from fastapi.testclient import TestClient

from fingerprint import REF_NOW, contains, fixed_clock, same, take

TOKEN = "t"
JPEG = b"\xff\xd8\xff\xe0" + bytes(range(256)) * 4
SECRET = "s3cr3t-strava-client-secret-0123456789"
REFRESH = "refresh-token-abcdef0123456789"


def client(factory, paths) -> TestClient:
    c = TestClient(create_app(factory, paths, token=TOKEN, testing=True, static_dir=None))
    c.headers["X-BikeLog-Token"] = TOKEN
    return c


def start(paths: DataPaths):
    """Open a data directory the way the app does at start (migrations, upgrade backup, reference data)."""
    engine, factory, _ = launcher.prepare(paths)
    return engine, factory, client(factory, paths)


def ok(r, code=(200, 201)):
    assert r.status_code in ((code,) if isinstance(code, int) else code), f"{r.request.method} {r.request.url}: {r.status_code} {r.text[:300]}"
    return r.json()


def seed_rich(c, paths) -> dict:
    """Everything a real database holds after the redesign, on top of the sample data."""
    bikes = ok(c.get("/api/bikes"))
    b = bikes[0]
    ok(c.put(f"/api/bikes/{b['id']}/photo", content=JPEG, headers={"Content-Type": "image/jpeg"}))
    rec = paths.attachments / "receipts" / "2026-11-02-chain.pdf"   # an attached receipt file
    rec.parent.mkdir(parents=True, exist_ok=True)
    rec.write_bytes(b"%PDF-1.4 receipt for 3 chains, 89.70 EUR")
    ok(c.patch("/api/settings", json={"spare_minimums": json.dumps({"INNER_TUBE": 3, "TIRE": 2, "CHAIN": 2}),
                                      "spoke_relace_after": "4"}))
    # products: one with a minimum; counted stock with a purchase and a use
    tube = ok(c.post("/api/products", json={"component_type": "INNER_TUBE", "maker": "Conti", "model": "Race 28"}))
    ok(c.patch(f"/api/products/{tube['id']}", json={"min_spares": 2}))
    line = ok(c.post("/api/consumables", json={"kind": "PART_STOCK", "tracking_mode": "COUNTED", "track_stock": True,
                                                "component_type": "INNER_TUBE", "product_id": tube["id"],
                                                "name": "Race 28 tubes", "unit": "tube", "min_stock": 4}))
    ok(c.post(f"/api/consumables/{line['id']}/txn", json={"kind": "PURCHASE", "qty": 5, "on": "2026-11-20", "cost_cents": 3995}))
    ok(c.post(f"/api/consumables/{line['id']}/txn", json={"kind": "USE", "qty": 1, "on": "2026-11-25"}))
    # own shopping items: to buy, ordered, and one received through the normal purchase
    ok(c.post("/api/shopping-items", json={"description": "Bar tape", "qty": 1, "notes": "black"}))
    o = ok(c.post("/api/shopping-items", json={"description": "Chain checker", "qty": 1}))
    ok(c.patch(f"/api/shopping-items/{o['id']}", json={"status": "ORDERED", "on": "2026-11-28"}))
    r = ok(c.post("/api/shopping-items", json={"product_id": tube["id"], "qty": 2}))
    ok(c.post(f"/api/consumables/{line['id']}/txn?shopping_item={r['id']}",
              json={"kind": "PURCHASE", "qty": 2, "on": "2026-11-29", "cost_cents": 1598}))
    # the person's own rule values: a global default, a part and a bike
    rules = ok(c.get("/api/rules"))
    wax = next(x for x in rules if x["action_code"] == "WAX_HOT")
    ok(c.patch(f"/api/rules/{wax['id']}", json={"interval_km": 450}))
    chain = next(p for p in ok(c.get("/api/components")) if p["component_type"] == "CHAIN")
    ok(c.post(f"/api/components/{chain['id']}/rules", json={"rule_code": wax["rule_code"], "interval_km": 400}))
    brule = ok(c.get(f"/api/bikes/{b['id']}/rules"))[0]
    ok(c.patch(f"/api/bikes/{b['id']}/rules/{brule['rule_code']}", json={"interval_months": 9}))
    # Strava login lives outside the database and must never travel in a backup or export
    (paths.root / "strava.env").write_text(f"STRAVA_CLIENT_ID=123\nSTRAVA_CLIENT_SECRET={SECRET}\nSTRAVA_REFRESH_TOKEN={REFRESH}\n")
    return {"bike": b, "chain": chain, "line": line, "tube": tube}


@pytest.fixture()
def rich(tmp_path):
    """A populated, disposable data directory: sample data at a fixed date + seed_rich."""
    paths = DataPaths(tmp_path / "orig").ensure()
    with fixed_clock():
        engine, factory, _ = launcher.prepare(paths)
        with session_scope(factory) as s:
            demo.seed_sample(s, today=REF_NOW.date())
        c = client(factory, paths)
        info = seed_rich(c, paths)
    yield paths, engine, factory, c, info
    engine.dispose()


# ---------------------------------------------------------------- the fingerprint itself


def test_fingerprint_is_deterministic_and_covers_the_new_data(rich):
    paths, _, _, c, info = rich
    a, b = take(paths, c), take(paths, c)
    assert same(a, b) == []
    st = a["stored"]
    assert st["attachment_refs"]["bike.photo"]                                  # photo reference
    assert any(k.startswith("bikes/") for k in st["attachment_files"])          # photo file hash
    assert "receipts/2026-11-02-chain.pdf" in st["attachment_files"]             # receipt file hash
    for t in ("shopping_item", "product", "consumable_txn", "service_rule", "installation", "maintenance_event",
              "ride", "app_setting"):
        assert st["tables"].get(t), f"no rows in {t}"
    assert any(p["min_spares"] == 2 for p in st["tables"]["product"].values())
    assert {i["status"] for i in a["derived"]["/api/shopping-items"]} >= {"TO_BUY", "ORDERED", "PURCHASED"}


# ---------------------------------------------------------------- repeated start, migrations


def test_second_start_changes_nothing(rich):
    paths, engine, _, c, _ = rich
    before = take(paths, c)
    engine.dispose()
    eng2, _, c2 = start(paths)                         # start again: no migration, no second sample
    try:
        assert same(before, take(paths, c2)) == []
        assert not [b for b in paths.backups.glob("*.db") if "upgrade" in b.name]
    finally:
        eng2.dispose()


def test_migrations_0026_to_0028_down_and_up_on_a_disposable_copy(rich, tmp_path):
    """Downgrade is only tested on a throwaway copy; it is NOT a way back for people (that is the pre-upgrade
    backup, see test_rollback...). Everything outside the three new parts must come back unchanged."""
    from alembic import command
    from bikelog.migrate import alembic_config
    paths, engine, _, c, _ = rich
    before = take(paths)["stored"]
    copy = tmp_path / "copy.db"
    with closing(sqlite3.connect(paths.database)) as s, closing(sqlite3.connect(copy)) as d:
        s.backup(d)
    eng = make_engine(copy)
    try:
        cfg = alembic_config()
        with eng.begin() as conn:
            cfg.attributes["connection"] = conn
            command.downgrade(cfg, "0025")
            command.upgrade(cfg, "head")
    finally:
        eng.dispose()
    from fingerprint import stored
    after = stored(copy, None)
    new = ("/tables/shopping_item", "/tables/product/", "/tables/bike/")   # rows of the new table; new columns
    diffs = contains({k: v for k, v in before.items() if k not in ("attachment_files", "attachment_refs")},
                     {k: v for k, v in after.items() if k not in ("attachment_files", "attachment_refs")})
    real = [d for d in diffs if not d.startswith("/tables/shopping_item")
            and not d.endswith(("/min_spares: 2 -> None", "/photo: missing"))
            and not ("/photo: '" in d and "-> None" in d)]
    assert real == [], real
    assert after["integrity"] == "ok" and after["schema"] == head_revision()


# ---------------------------------------------------------------- backup and restore


def test_backup_then_restore_gives_back_exactly_the_data_of_the_backup(rich):
    paths, _, factory, c, info = rich
    at_backup = take(paths, c)
    name = ok(c.post("/api/backups"))["name"]
    # change a lot after the backup
    ok(c.post("/api/shopping-items", json={"description": "Gloves"}))
    ok(c.patch(f"/api/products/{info['tube']['id']}", json={"min_spares": 5}))
    ok(c.post(f"/api/consumables/{info['line']['id']}/txn", json={"kind": "USE", "qty": 2, "on": "2026-11-30"}))
    ok(c.post("/api/bikes", json={"name": "Added later"}))
    assert same(at_backup, take(paths, c)) != []
    ok(c.post(f"/api/backups/{name}/restore"))
    after = take(paths, c)
    assert same(at_backup["stored"]["tables"], after["stored"]["tables"]) == []
    assert same(at_backup["derived"], after["derived"]) == []
    assert after["stored"]["attachment_files"] == at_backup["stored"]["attachment_files"]


def test_database_only_backup_on_a_new_computer_without_the_attachment_files(rich, tmp_path):
    """A .db backup holds the records, not the files. Restored where the files are gone, the app must still
    open everything, and say which files are missing instead of breaking."""
    paths, _, _, c, info = rich
    name = ok(c.post("/api/backups"))["name"]
    original = take(paths, c)
    new = DataPaths(tmp_path / "other-pc").ensure()
    eng, factory, c2 = start(new)
    try:
        up = ok(c2.post(f"/api/backups/upload?file_name={name}", content=(paths.backups / name).read_bytes(),
                        headers={"Content-Type": "application/octet-stream"}))
        ok(c2.post(f"/api/backups/{up['name']}/restore"))
        after = take(new, c2)
        assert same(original["stored"]["tables"], after["stored"]["tables"]) == []
        assert after["stored"]["attachment_files"] == {}                     # the files did not come along
        b = next(x for x in ok(c2.get("/api/bikes")) if x["id"] == info["bike"]["id"])
        assert b["photo_missing"] is True and b["photo_url"] is None         # said, not a broken image
        assert c2.get(f"/api/bikes/{b['id']}/photo").status_code == 404
        for url in ("/api/overview", f"/api/bikes/{b['id']}", "/api/inventory", "/api/components"):
            assert c2.get(url).status_code == 200, url
        # everything calculated is the same, apart from the photo fields
        diffs = [d for d in same(original["derived"], after["derived"]) if "photo" not in d]
        assert diffs == []
    finally:
        eng.dispose()


# ---------------------------------------------------------------- full export and import


def test_full_export_into_a_separate_empty_data_directory_brings_everything(rich, tmp_path):
    paths, engine, _, c, _ = rich
    original = take(paths, c)
    name = ok(c.post("/api/exports"))["name"]
    data = c.get(f"/api/exports/{name}").content
    engine.dispose()
    shutil.rmtree(paths.root)                       # the original computer is gone, files and all
    new = DataPaths(tmp_path / "new-pc").ensure()
    eng, _, c2 = start(new)
    try:
        info = ok(c2.post("/api/exports/upload?file_name=x.zip", content=data, headers={"Content-Type": "application/zip"}))
        ok(c2.post(f"/api/exports/{info['name']}/restore"))
        after = take(new, c2)
        assert same(original["stored"]["tables"], after["stored"]["tables"]) == []
        assert after["stored"]["attachment_files"] == original["stored"]["attachment_files"]   # photo + receipt, same bytes
        assert after["stored"]["attachment_refs"] == original["stored"]["attachment_refs"]
        assert same(original["derived"], after["derived"]) == []
        assert not (new.root / "strava.env").exists()                         # the Strava login did not travel
    finally:
        eng.dispose()


def test_credentials_are_in_no_backup_export_or_log(rich):
    paths, _, _, c, _ = rich
    import logging
    logging.getLogger("bikelog.test").warning("token refresh_token=%s client_secret=%s", REFRESH, SECRET)
    bname = ok(c.post("/api/backups"))["name"]
    ename = ok(c.post("/api/exports"))["name"]
    blobs = {"backup": (paths.backups / bname).read_bytes()}
    with zipfile.ZipFile(paths.exports / ename) as z:
        for n in z.namelist():
            blobs[f"export:{n}"] = z.read(n)
    for where, data in blobs.items():
        assert SECRET.encode() not in data and REFRESH.encode() not in data, where
        assert b"STRAVA_CLIENT_SECRET" not in data, where
    shown = c.get("/api/logs?lines=5000&level=INFO").text + c.get("/api/logs/download").text
    assert SECRET not in shown and REFRESH not in shown
    st = c.get("/api/strava/status").text
    assert SECRET not in st and REFRESH not in st


# ---------------------------------------------------------------- failed and interrupted restores


def zipped(files: dict[str, bytes]) -> bytes:
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as z:
        for n, b in files.items():
            z.writestr(n, b)
    return buf.getvalue()


def test_refused_files_change_nothing(rich, tmp_path):
    paths, _, _, c, _ = rich
    before = take(paths, c)
    name = ok(c.post("/api/exports"))["name"]
    good = (paths.exports / name).read_bytes()
    src = zipfile.ZipFile(io.BytesIO(good))
    manifest, db = json.loads(src.read("manifest.json")), src.read("bikelog.db")
    newer = tmp_path / "newer.db"
    newer.write_bytes(db)
    with closing(sqlite3.connect(newer)) as k:
        k.execute("UPDATE alembic_version SET version_num = '9999'")
        k.commit()
    bad_exports = {
        "damaged zip": good[: len(good) // 2],
        "newer schema": zipped({"manifest.json": json.dumps({**manifest, "database_sha256": None, "tables": None}).encode(),
                                "bikelog.db": newer.read_bytes()}),
        "wrong file": b"PK\x03\x04 not really a zip",
    }
    for label, data in bad_exports.items():
        r = c.post("/api/exports/upload?file_name=x.zip", content=data, headers={"Content-Type": "application/zip"})
        assert r.status_code == 400 and r.json()["detail"], label
    foreign = tmp_path / "foreign.db"
    with closing(sqlite3.connect(foreign)) as k:
        k.execute("CREATE TABLE t (x)")
        k.commit()
    bad_backups = {"random file": b"hello world", "not Bike Log": foreign.read_bytes(),
                   "damaged": (paths.database.read_bytes()[:4096])}
    for label, data in bad_backups.items():
        r = c.post("/api/backups/upload?file_name=x.db", content=data, headers={"Content-Type": "application/octet-stream"})
        assert r.status_code == 400 and r.json()["detail"], label
    # a newer-version backup placed in the folder by hand is refused at restore
    (paths.backups / "bikelog-20990101T000000Z-newer.db").write_bytes(newer.read_bytes())
    r = c.post("/api/backups/bikelog-20990101T000000Z-newer.db/restore")
    assert r.status_code == 400 and "newer" in r.json()["detail"]
    after = take(paths, c)
    assert same(before["stored"]["tables"], after["stored"]["tables"]) == []
    assert after["stored"]["attachment_files"] == before["stored"]["attachment_files"]
    assert same(before["derived"], after["derived"]) == []


def test_restore_is_refused_while_a_strava_sync_runs(rich):
    paths, _, factory, c, _ = rich
    name = ok(c.post("/api/backups"))["name"]

    class Busy:
        job = {"running": True}
    from bikelog.services.errors import DomainError
    with pytest.raises(DomainError):
        reset.restore_backup(factory, paths, name, strava_web=Busy())
    ename = ok(c.post("/api/exports"))["name"]
    with pytest.raises(DomainError):
        reset.restore_export(factory, paths, ename, strava_web=Busy())


@pytest.mark.parametrize("where", ["database swap", "attachments", "folder switch"])
def test_an_interrupted_import_leaves_the_data_as_it_was(rich, tmp_path, monkeypatch, where):
    """If the import fails half way (disk full, a file locked by another program), nothing may be left half
    replaced: the database AND the attachment files are the ones from before."""
    paths, _, factory, c, info = rich
    # an export of OTHER data to import
    other = DataPaths(tmp_path / "other").ensure()
    eng, _, c2 = start(other)
    ok(c2.post("/api/bikes", json={"name": "Someone else's bike"}))
    (other.attachments / "receipts").mkdir(parents=True, exist_ok=True)
    (other.attachments / "receipts" / "other.pdf").write_bytes(b"other")
    ename = ok(c2.post("/api/exports"))["name"]
    data = c2.get(f"/api/exports/{ename}").content
    eng.dispose()
    up = ok(c.post("/api/exports/upload?file_name=o.zip", content=data, headers={"Content-Type": "application/zip"}))
    before = take(paths, c)

    from bikelog import backup as bk
    if where == "attachments":
        real = shutil.copytree

        def broken_copytree(src, dst, *a, **k):
            if "kept" not in str(dst):          # copying aside works; putting the new files in place fails
                real(src, dst, *a, **k)
                raise OSError("disk full")
            return real(src, dst, *a, **k)
        monkeypatch.setattr(bk.shutil, "copytree", broken_copytree)
    elif where == "folder switch":
        def broken_switch(*a, **k):
            raise OSError("folder in use")
        monkeypatch.setattr(reset, "switch_attachments", broken_switch)
    else:
        def broken_swap(*a, **k):
            raise OSError("database locked")
        monkeypatch.setattr(reset, "_swap_in", broken_swap)
    c.app_state = None
    quiet = TestClient(c.app, raise_server_exceptions=False)
    quiet.headers["X-BikeLog-Token"] = TOKEN
    r = quiet.post(f"/api/exports/{up['name']}/restore")
    assert r.status_code >= 400
    monkeypatch.undo()
    after = take(paths, c)
    assert same(before["stored"]["tables"], after["stored"]["tables"]) == []
    assert after["stored"]["attachment_files"] == before["stored"]["attachment_files"]
    assert same(before["derived"], after["derived"]) == []
    assert not list(paths.attachments.parent.glob("attachments.incoming-*"))    # no half-staged folder left


# ---------------------------------------------------------------- product JSON


def product_export(c) -> dict:
    """The same document as Inventory → Products → Export JSON (frontend/src/pages/Products.tsx)."""
    out = []
    for p in ok(c.get("/api/products")):
        d = {"component_type": p["component_type"], "model": p["model"], "specs": p.get("specs") or {}}
        if p.get("maker"):
            d["maker"] = p["maker"]
        if p.get("list_price_cents") is not None:
            d.update(list_price=p["list_price_cents"] / 100, currency="EUR")
        if p.get("spec_source"):
            d["source"] = {"url": p["spec_source"]}
        if p.get("notes"):
            d["notes"] = p["notes"]
        out.append(d)
    return {"format": "bikelog.products.v1", "exported_by": {"app": "Bike Log", "version": "test"}, "products": out}


def test_product_json_export_and_import_round_trip(rich, tmp_path):
    paths, _, _, c, _ = rich
    doc = product_export(c)
    assert doc["products"]
    new = DataPaths(tmp_path / "p").ensure()
    eng, _, c2 = start(new)
    try:
        res = ok(c2.post("/api/imports/products", content=json.dumps(doc).encode()))
        assert not res.get("errors"), res
        again = product_export(c2)
        for d in again["products"]:            # a product without a source is marked as coming from the import
            if d.get("source") == {"url": "JSON import"}:
                del d["source"]
        key = lambda d: (d["component_type"], d.get("maker") or "", d["model"])
        assert sorted(doc["products"], key=key) == sorted(again["products"], key=key)
        # documented: minimums and physical parts are not part of the product file
        assert all(p["min_spares"] is None for p in ok(c2.get("/api/products")))
        assert ok(c2.get("/api/components")) == [] or all(p["product_id"] is None for p in ok(c2.get("/api/components")))
        # importing it twice changes nothing
        ok(c2.post("/api/imports/products", content=json.dumps(doc).encode()))
        third = product_export(c2)["products"]
        assert len(third) == len(doc["products"])
    finally:
        eng.dispose()


def test_fixed_clock_is_in_effect():
    from bikelog import timeutil
    with fixed_clock():
        assert timeutil.today_local("Europe/Berlin") == date(2026, 12, 1)
