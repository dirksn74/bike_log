"""Product "spares to keep" (Dirk 2026-12-07, DECISIONS 163): which parts count, and how a product minimum,
a stock line minimum and a part type minimum combine on the shopping list without counting anything twice."""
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
    # only the minimums each test sets: no default tube/tire minimums in the way
    assert cl.patch("/api/settings", json={"spare_minimums": "{}"}).status_code == 200
    return cl


def product(c, ctype="BRAKE_PADS", model="L05A"):
    r = c.post("/api/products", json={"component_type": ctype, "maker": "Shimano", "model": model})
    assert r.status_code == 201, r.text
    return r.json()


def part(c, p, label="Pads", **kw):
    r = c.post("/api/components", json={"component_type": p["component_type"], "label": label,
                                         "product_id": p["id"], "prior_usage": "NEW", **kw})
    assert r.status_code in (200, 201), r.text
    return r.json()


def rows(c):
    return c.get("/api/inventory").json()["shopping_list"]


def test_without_product_minimum_nothing_changes(c):
    p = product(c)
    part(c, p)
    s = c.get(f"/api/products/{p['id']}/spares").json()
    assert s["minimum"] is None and s["have"] == 1 and s["low"] is False and s["need"] == 0
    assert rows(c) == []


def test_minimum_validation_and_zero_clears(c):
    p = product(c)
    assert c.patch(f"/api/products/{p['id']}", json={"min_spares": 100}).status_code == 400
    assert c.patch(f"/api/products/{p['id']}", json={"min_spares": -1}).status_code == 400
    assert c.patch(f"/api/products/{p['id']}", json={"min_spares": 2}).json()["min_spares"] == 2
    assert c.patch(f"/api/products/{p['id']}", json={"min_spares": 0}).json()["min_spares"] is None


def test_only_eligible_spares_count(c):
    p = product(c)
    bike = c.get("/api/bikes").json()[0]
    stored = part(c, p, "A")
    fitted = part(c, p, "B", install={"at": "2026-11-01", "bike_id": bike["id"], "slot": "FRONT_PADS"})
    repair = part(c, p, "C")
    gone = part(c, p, "D")
    assert c.post(f"/api/components/{repair['id']}/disposition",
                  json={"disposition": "AWAITING_SERVICE", "on": "2026-11-02"}).status_code == 200
    assert c.post(f"/api/components/{gone['id']}/retire", json={"on": "2026-11-02"}).status_code == 200
    c.patch(f"/api/products/{p['id']}", json={"min_spares": 3})
    s = c.get(f"/api/products/{p['id']}/spares").json()
    assert (s["have"], s["ready"], s["need"]) == (1, 1, 2)
    assert s["not_counted"] == {"installed": 1, "awaiting_repair": 1, "worn": 0, "retired": 1}
    [row] = rows(c)
    assert row["source"] == "PRODUCT" and row["product_id"] == p["id"] and row["suggested_qty"] == 2
    assert stored and fitted


def test_chain_needing_wax_counts_but_is_reported(c):
    p = product(c, "CHAIN", "CN-M8100")
    part(c, p, "Chain")                         # new chain, factory grease: needs preparation
    c.patch(f"/api/products/{p['id']}", json={"min_spares": 2})
    s = c.get(f"/api/products/{p['id']}/spares").json()
    assert (s["have"], s["needs_preparation"], s["need"]) == (1, 1, 1)
    [row] = rows(c)
    assert "still needs preparation" in row["text"]


def test_several_parts_of_one_product_meet_the_minimum(c):
    p = product(c)
    for i in range(3):
        part(c, p, f"Pads {i}")
    c.patch(f"/api/products/{p['id']}", json={"min_spares": 3})
    assert c.get(f"/api/products/{p['id']}/spares").json()["low"] is False
    assert rows(c) == []


def test_counted_stock_counts_for_the_product(c):
    p = product(c)
    line = c.post("/api/consumables", json={"kind": "PART_STOCK", "tracking_mode": "COUNTED", "track_stock": True,
                                            "component_type": "BRAKE_PADS", "product_id": p["id"],
                                            "name": "L05A pads", "unit": "set"})
    assert line.status_code == 201, line.text
    assert c.post(f"/api/consumables/{line.json()['id']}/txn",
                  json={"kind": "PURCHASE", "qty": 2, "on": "2026-11-01"}).status_code == 201
    part(c, p)                                  # plus one individually tracked set
    c.patch(f"/api/products/{p['id']}", json={"min_spares": 4})
    s = c.get(f"/api/products/{p['id']}/spares").json()
    assert (s["counted"], s["ready"], s["have"], s["need"]) == (2, 1, 3, 1)


def test_stock_line_and_product_minimum_make_one_row_with_the_larger_need(c):
    p = product(c)
    line = c.post("/api/consumables", json={"kind": "PART_STOCK", "tracking_mode": "COUNTED", "track_stock": True,
                                            "component_type": "BRAKE_PADS", "product_id": p["id"],
                                            "name": "L05A pads", "unit": "set", "min_stock": 2}).json()
    c.patch(f"/api/products/{p['id']}", json={"min_spares": 3})
    [row] = rows(c)
    assert row["source"] == "STOCK_LINE" and row["consumable_id"] == line["id"] and row["also"] == "PRODUCT"
    assert row["suggested_qty"] == 3            # max(2, 3), never 2 + 3


def test_type_minimum_asks_only_for_what_product_rows_do_not_cover(c):
    p = product(c, "CHAIN", "CN-M8100")
    other = product(c, "CHAIN", "CN-M9100")
    part(c, other, "Other chain")              # 1 spare chain of another product
    assert c.patch("/api/settings", json={"spare_minimums": '{"CHAIN": 3}'}).status_code == 200
    [t] = rows(c)
    assert t["source"] == "TYPE" and t["suggested_qty"] == 2
    c.patch(f"/api/products/{p['id']}", json={"min_spares": 2})
    by = {r["source"]: r for r in rows(c)}
    assert by["PRODUCT"]["suggested_qty"] == 2
    assert "TYPE" not in by                     # 1 + 2 bought = 3 chains: the type minimum is met too
    c.patch(f"/api/products/{p['id']}", json={"min_spares": 1})
    by = {r["source"]: r for r in rows(c)}
    assert by["PRODUCT"]["suggested_qty"] == 1 and by["TYPE"]["suggested_qty"] == 1


def test_upgrade_to_0027_keeps_products_and_adds_no_minimum(tmp_path):
    paths = DataPaths(tmp_path / "d").ensure()
    eng = make_engine(paths.database)
    _upgrade_to(eng, "0026")
    raw = sqlite3.connect(paths.database)
    cols = [r[1] for r in raw.execute("PRAGMA table_info(product)")]
    assert "min_spares" not in cols
    raw.execute("INSERT INTO product (id, uuid, component_type, maker, model, specs_json, created_at) "
                "VALUES (1, 'p-1', 'CHAIN', 'Shimano', 'CN-M8100', '{}', 'x')")
    raw.commit()
    raw.close()
    upgrade_database(eng, paths)
    raw = sqlite3.connect(paths.database)
    assert list(raw.execute("SELECT id, maker, model, min_spares FROM product")) == [(1, "Shimano", "CN-M8100", None)]
    raw.close()
