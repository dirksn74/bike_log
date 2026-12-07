"""Phase 5b (Dirk 2026-12-07): a well-filled inventory (≈100 parts, 50 products, 20 stock lines, 15
consumables, 20 own items) with overlapping product, stock-line and type minimums. The suggestions must
never ask twice, and buying exactly what they suggest must clear them and add stock exactly once."""
from __future__ import annotations

import importlib.util
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from bikelog.api.app import create_app
from bikelog.db import make_session_factory, session_scope
from bikelog.services.reference import ensure_reference_data

spec = importlib.util.spec_from_file_location("seed_large", Path(__file__).resolve().parents[2] / "scripts" / "seed_large_inventory.py")
seed_mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(seed_mod)


@pytest.fixture()
def c(engine, paths) -> TestClient:
    f = make_session_factory(engine)
    with session_scope(f) as s:
        ensure_reference_data(s)
    cl = TestClient(create_app(f, paths, token="t", testing=True))
    cl.headers["X-BikeLog-Token"] = "t"
    return cl


def stock_total(c) -> dict[int, float]:
    return {l["id"]: (l["stock"] or {}).get("qty") or 0 for l in c.get("/api/consumables").json()}


def test_large_inventory_suggestions_are_consistent_and_buying_them_clears_them_once(c):
    data = seed_mod.seed(c)
    assert len(data["parts"]) == 100 and len(data["products"]) == 50
    assert len(data["lines"]) == 20 and len(data["supplies"]) == 15 and len(data["items"]) == 20
    view = c.get("/api/inventory").json()
    sl = view["shopping_list"]
    assert 8 <= len(sl) <= 16, [r["name"] for r in sl]
    # never two rows for one product, one stock line or one part type
    keys = [(r["source"], r.get("product_id"), r["consumable_id"], r["component_type"] if r["source"] == "TYPE" else None) for r in sl]
    assert len(keys) == len(set(keys))
    prods = [r["product_id"] for r in sl if r.get("product_id")]
    assert len(prods) == len(set(prods))
    assert all(r["suggested_qty"] > 0 for r in sl)
    # each product row agrees with its product's own count
    for r in sl:
        if r["source"] == "PRODUCT":
            sp = c.get(f"/api/products/{r['product_id']}/spares").json()
            assert r["suggested_qty"] == sp["need"] - r.get("on_list", 0)
    # buy exactly what is suggested: stock lines through a purchase, parts through Add part
    before = stock_total(c)
    bought_lines: dict[int, float] = {}
    for r in sl:
        if r["consumable_id"]:
            assert c.post(f"/api/consumables/{r['consumable_id']}/txn", json={"kind": "PURCHASE", "qty": r["suggested_qty"], "on": "2026-12-07"}).status_code == 201
            bought_lines[r["consumable_id"]] = bought_lines.get(r["consumable_id"], 0) + r["suggested_qty"]
        else:
            body = {"component_type": r["component_type"], "label": r["name"], "prior_usage": "NEW", "quantity": int(r["suggested_qty"])}
            if r.get("product_id"):
                body["product_id"] = r["product_id"]
            assert c.post("/api/components", json=body).status_code == 201
    after = stock_total(c)
    for lid, q in bought_lines.items():
        assert after[lid] == before[lid] + q          # exactly once
    assert c.get("/api/shopping-list").json() == []   # nothing left, nothing asked twice
    # receiving an own item into a stock line also adds exactly once
    line = data["lines"][1]
    it = c.post("/api/shopping-items", json={"consumable_id": line["id"], "qty": 2}).json()
    if "id" not in it:   # the line's product may already be on the list
        it = next(i for i in c.get("/api/shopping-items").json() if i["consumable_id"] == line["id"] and i["status"] != "PURCHASED")
    q0 = stock_total(c)[line["id"]]
    assert c.post(f"/api/consumables/{line['id']}/txn?shopping_item={it['id']}", json={"kind": "PURCHASE", "qty": it["qty"], "on": "2026-12-07"}).status_code == 201
    assert c.post(f"/api/consumables/{line['id']}/txn?shopping_item={it['id']}", json={"kind": "PURCHASE", "qty": it["qty"], "on": "2026-12-07"}).status_code == 409
    assert stock_total(c)[line["id"]] == q0 + it["qty"]
