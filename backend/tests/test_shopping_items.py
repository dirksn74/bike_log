"""Shopping list items you add yourself (Dirk 2026-12-07, DECISIONS 164): To buy → Ordered → Purchased,
ordering never adds stock, receiving through the normal purchase exactly once, and no item asked twice."""
from __future__ import annotations

import sqlite3

import pytest
from fastapi.testclient import TestClient

from bikelog.api.app import create_app
from bikelog.db import make_engine, make_session_factory, session_scope
from bikelog.migrate import upgrade_database
from bikelog.paths import DataPaths
from bikelog.services import inventory as inv
from bikelog.services.reference import ensure_reference_data
from tests.test_migrations_backup import _upgrade_to


@pytest.fixture()
def c(engine, paths) -> TestClient:
    f = make_session_factory(engine)
    with session_scope(f) as s:
        ensure_reference_data(s)
        inv.create_bike(s, name="Roadmachine")
    cl = TestClient(create_app(f, paths, token="t", testing=True))
    cl.headers["X-BikeLog-Token"] = "t"
    assert cl.patch("/api/settings", json={"spare_minimums": "{}"}).status_code == 200
    return cl


def items(c):
    return c.get("/api/shopping-items").json()


def suggestions(c):
    return c.get("/api/inventory").json()["shopping_list"]


def stock_line(c, product_id=None, min_stock=None):
    r = c.post("/api/consumables", json={"kind": "PART_STOCK", "tracking_mode": "COUNTED", "track_stock": True,
                                         "component_type": "INNER_TUBE", "product_id": product_id,
                                         "name": "Tubes", "unit": "tube", "min_stock": min_stock})
    assert r.status_code == 201, r.text
    return r.json()


def level(c, line_id):
    return next(x for x in c.get("/api/consumables").json() if x["id"] == line_id)["stock"]["qty"]


def test_manual_item_without_product_moves_and_cancels_the_order(c):
    r = c.post("/api/shopping-items", json={"description": "Chain checker", "qty": 1, "notes": "Park Tool CC-3.2"})
    assert r.status_code == 201, r.text
    it = r.json()
    assert (it["status"], it["product_id"], it["notes"]) == ("TO_BUY", None, "Park Tool CC-3.2")
    it = c.patch(f"/api/shopping-items/{it['id']}", json={"status": "ORDERED", "on": "2026-12-01"}).json()
    assert (it["status"], it["ordered_on"]) == ("ORDERED", "2026-12-01")
    it = c.patch(f"/api/shopping-items/{it['id']}", json={"status": "TO_BUY"}).json()   # order cancelled
    assert (it["status"], it["ordered_on"]) == ("TO_BUY", None)
    it = c.patch(f"/api/shopping-items/{it['id']}", json={"status": "PURCHASED", "on": "2026-12-03"}).json()
    assert (it["status"], it["purchased_on"]) == ("PURCHASED", "2026-12-03")
    r = c.patch(f"/api/shopping-items/{it['id']}", json={"status": "TO_BUY"})
    assert r.status_code == 409                     # bought is final
    assert c.patch(f"/api/shopping-items/{it['id']}", json={"status": "LOST"}).status_code in (400, 409)


def test_validation_and_duplicates(c):
    assert c.post("/api/shopping-items", json={"description": "  "}).status_code == 400
    assert c.post("/api/shopping-items", json={"description": "Tape", "qty": 0}).status_code in (400, 422)
    assert c.post("/api/shopping-items", json={"description": "Bar tape"}).status_code == 201
    assert c.post("/api/shopping-items", json={"description": "bar TAPE"}).status_code == 409
    p = c.post("/api/products", json={"component_type": "CHAIN", "maker": "Shimano", "model": "CN-M8100"}).json()
    first = c.post("/api/shopping-items", json={"product_id": p["id"], "qty": 2})
    assert first.status_code == 201 and first.json()["description"] == "Shimano CN-M8100"
    assert c.post("/api/shopping-items", json={"product_id": p["id"]}).status_code == 409
    # once removed, it can be added again
    assert c.delete(f"/api/shopping-items/{first.json()['id']}").status_code == 200
    assert c.post("/api/shopping-items", json={"product_id": p["id"]}).status_code == 201


def test_ordering_never_adds_stock_and_receiving_adds_it_once(c):
    p = c.post("/api/products", json={"component_type": "INNER_TUBE", "maker": "Conti", "model": "Race 28"}).json()
    line = stock_line(c, p["id"])
    it = c.post("/api/shopping-items", json={"product_id": p["id"], "qty": 3}).json()
    assert it["consumable_id"] == line["id"]        # the product's stock line is found
    c.patch(f"/api/shopping-items/{it['id']}", json={"status": "ORDERED"})
    assert level(c, line["id"]) == 0
    r = c.post(f"/api/consumables/{line['id']}/txn?shopping_item={it['id']}",
               json={"kind": "PURCHASE", "qty": 3, "on": "2026-12-05", "cost_cents": 2400})
    assert r.status_code == 201, r.text
    assert level(c, line["id"]) == 3
    it2 = next(x for x in items(c) if x["id"] == it["id"])
    assert (it2["status"], it2["purchased_on"], it2["received_txn_id"]) == ("PURCHASED", "2026-12-05", r.json()["id"])
    # the same item can't be received twice: the whole second purchase is refused, stock unchanged
    again = c.post(f"/api/consumables/{line['id']}/txn?shopping_item={it['id']}",
                   json={"kind": "PURCHASE", "qty": 3, "on": "2026-12-06"})
    assert again.status_code == 409
    assert level(c, line["id"]) == 3
    # a double click (same operation id) is one purchase
    it3 = c.post("/api/shopping-items", json={"product_id": p["id"], "qty": 1}).json()
    h = {"X-Client-Op-Id": "op-1"}
    for _ in range(2):
        assert c.post(f"/api/consumables/{line['id']}/txn?shopping_item={it3['id']}", headers=h,
                      json={"kind": "PURCHASE", "qty": 1, "on": "2026-12-06"}).status_code == 201
    assert level(c, line["id"]) == 4


def test_receiving_individual_parts_and_undo_opens_the_item_again(c):
    p = c.post("/api/products", json={"component_type": "CHAIN", "maker": "Shimano", "model": "CN-M8100"}).json()
    it = c.post("/api/shopping-items", json={"product_id": p["id"], "qty": 2}).json()
    r = c.post(f"/api/components?shopping_item={it['id']}",
               json={"component_type": "CHAIN", "label": "Chain", "product_id": p["id"], "quantity": 2,
                     "prior_usage": "NEW", "purchase_date": "2026-12-04"})
    assert r.status_code == 201, r.text
    assert len(r.json()["created"]) == 2
    row = next(x for x in items(c) if x["id"] == it["id"])
    assert (row["status"], row["purchased_on"]) == ("PURCHASED", "2026-12-04")
    # a part entered by mistake and deleted: the item is open again
    for made in r.json()["created"]:
        assert c.delete(f"/api/components/{made['id']}").status_code == 200
    assert next(x for x in items(c) if x["id"] == it["id"])["status"] == "TO_BUY"
    # a stock purchase that is undone also opens the item again
    line = stock_line(c)
    t = c.post("/api/shopping-items", json={"consumable_id": line["id"], "qty": 1}).json()
    r = c.post(f"/api/consumables/{line['id']}/txn?shopping_item={t['id']}", json={"kind": "PURCHASE", "qty": 1, "on": "2026-12-05"})
    assert c.post(f"/api/work-sessions/{r.json()['work_session_id']}/undo", json={}).status_code == 200
    assert next(x for x in items(c) if x["id"] == t["id"])["status"] == "TO_BUY"


def test_only_a_purchase_receives_and_a_failed_purchase_changes_nothing(c):
    line = stock_line(c)
    it = c.post("/api/shopping-items", json={"consumable_id": line["id"], "qty": 1}).json()
    r = c.post(f"/api/consumables/{line['id']}/txn?shopping_item={it['id']}", json={"kind": "ADJUST", "qty": 5, "on": "2026-12-05"})
    assert r.status_code == 400
    assert level(c, line["id"]) == 0
    assert items(c)[0]["status"] == "TO_BUY"


def test_open_items_cover_suggestions_so_nothing_is_asked_twice(c):
    p = c.post("/api/products", json={"component_type": "INNER_TUBE", "maker": "Conti", "model": "Race 28"}).json()
    line = stock_line(c, p["id"], min_stock=4)
    [s] = suggestions(c)
    assert (s["source"], s["suggested_qty"]) == ("STOCK_LINE", 4)
    it = c.post("/api/shopping-items", json={"product_id": p["id"], "qty": 3}).json()
    [s] = suggestions(c)
    assert (s["suggested_qty"], s["on_list"]) == (1, 3)
    c.patch(f"/api/shopping-items/{it['id']}", json={"qty": 4})
    assert suggestions(c) == []
    c.patch(f"/api/shopping-items/{it['id']}", json={"status": "ORDERED"})   # ordered still covers it
    assert suggestions(c) == []
    # type minimum: a manual item of that type covers it too
    assert c.patch("/api/settings", json={"spare_minimums": '{"INNER_TUBE": 5}'}).status_code == 200
    by = {r["source"]: r for r in suggestions(c)}
    assert by["TYPE"]["suggested_qty"] == 1 and by["TYPE"]["on_list"] == 4
    assert line


def test_inventory_view_lists_items_and_nothing_changes_without_them(c):
    view = c.get("/api/inventory").json()
    assert view["shopping_items"] == [] and view["shopping_list"] == []


def test_upgrade_to_0028_creates_an_empty_list_and_keeps_data(tmp_path):
    paths = DataPaths(tmp_path / "d").ensure()
    eng = make_engine(paths.database)
    _upgrade_to(eng, "0027")
    raw = sqlite3.connect(paths.database)
    raw.execute("INSERT INTO product (id, uuid, component_type, maker, model, specs_json, created_at, min_spares) "
                "VALUES (1, 'p-1', 'CHAIN', 'Shimano', 'CN-M8100', '{}', 'x', 2)")
    raw.commit()
    assert not raw.execute("SELECT 1 FROM sqlite_master WHERE name = 'shopping_item'").fetchone()
    raw.close()
    upgrade_database(eng, paths)
    raw = sqlite3.connect(paths.database)
    assert list(raw.execute("SELECT id, model, min_spares FROM product")) == [(1, "CN-M8100", 2)]
    assert list(raw.execute("SELECT COUNT(*) FROM shopping_item")) == [(0,)]
    raw.close()


def test_export_and_restore_keep_items_and_product_minimums(tmp_path, engine, paths, c):
    from bikelog.backup import export_archive, read_manifest, restore_archive
    from bikelog.migrate import head_revision
    import zipfile
    p = c.post("/api/products", json={"component_type": "CHAIN", "maker": "Shimano", "model": "CN-M8100"}).json()
    c.patch(f"/api/products/{p['id']}", json={"min_spares": 2})
    it = c.post("/api/shopping-items", json={"product_id": p["id"], "qty": 1, "notes": "from the LBS"}).json()
    c.patch(f"/api/shopping-items/{it['id']}", json={"status": "ORDERED", "on": "2026-12-02"})
    archive = export_archive(paths, head_revision())
    assert read_manifest(archive)["schema_revision"] == "0028"
    assert any(n.endswith("shopping_item.csv") for n in zipfile.ZipFile(archive).namelist())
    c.delete(f"/api/shopping-items/{it['id']}")
    c.patch(f"/api/products/{p['id']}", json={"min_spares": 0})
    engine.dispose()
    restore_archive(paths, archive)
    raw = sqlite3.connect(paths.database)
    assert list(raw.execute("SELECT uuid, status, ordered_on, notes, voided_at FROM shopping_item")) == [
        (it["uuid"], "ORDERED", "2026-12-02", "from the LBS", None)]
    assert list(raw.execute("SELECT min_spares FROM product")) == [(2,)]
    raw.close()
