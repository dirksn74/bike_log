"""A realistic, well-filled inventory for layout and logic checks (Dirk 2026-12-07, Phase 5b).

About 100 individual parts over 50 products, 20 counted stock lines, 15 consumables, 20 shopping items of
your own and about 10 automatic suggestions where product, stock-line and part-type minimums overlap.

    python scripts/seed_large_inventory.py http://127.0.0.1:8797/      # against a running app (empty data dir)

Also imported by backend/tests/test_large_inventory.py with a TestClient. Only uses the public API.
"""
from __future__ import annotations

import re
import sys

MAKERS = ["Shimano", "SRAM", "Campagnolo", "KMC", "Continental", "Schwalbe", "Vittoria", "Pirelli", "SwissStop", "Kool-Stop"]
TYPES = [  # type, model stem, how many products, parts per product, unit kept as counted stock
    ("CHAIN", "Chain", 6, 2), ("TIRE", "Tire", 8, 2), ("INNER_TUBE", "Tube", 5, 3), ("BRAKE_PADS", "Pads", 8, 2),
    ("CASSETTE", "Cassette", 4, 2), ("BAR_TAPE", "Tape", 5, 2), ("BRAKE_ROTOR", "Rotor", 4, 2),
    ("CLEATS", "Cleats", 3, 1), ("QUICK_LINK", "Link", 3, 2), ("SADDLE", "Saddle", 4, 1),
]


def _ok(r, *codes):
    if r.status_code not in (codes or (200, 201)):
        raise RuntimeError(f"{r.request.method} {r.request.url}: {r.status_code} {r.text[:300]}")
    return r.json()


def seed(c, prefix: str = "/api") -> dict:
    """c: an httpx-like client (TestClient or httpx.Client with base_url and the token header)."""
    a = lambda p: prefix + p  # noqa: E731
    _ok(c.patch(a("/settings"), json={"spare_minimums": '{"INNER_TUBE": 6, "TIRE": 4, "CHAIN": 5, "BRAKE_PADS": 30}'}))
    bikes = [_ok(c.post(a("/bikes"), json={"name": n})) for n in ("Road bike", "Gravel bike")]
    products, parts = [], []
    i = 0
    for ctype, stem, n_prod, per in TYPES:
        for k in range(n_prod):
            maker = MAKERS[i % len(MAKERS)]
            i += 1
            p = _ok(c.post(a("/products"), json={"component_type": ctype, "maker": maker, "model": f"{stem} {100 + i}"}), 201)
            products.append(p)
            for j in range(per):
                parts.append(_ok(c.post(a("/components"), json={"component_type": ctype, "label": f"{maker} {stem} {100 + i}",
                                                               "product_id": p["id"], "prior_usage": "NEW"}), 201))
    # fill up to 100 individual parts with spares of the first products
    while len(parts) < 100:
        p = products[len(parts) % 12]
        parts.append(_ok(c.post(a("/components"), json={"component_type": p["component_type"], "label": f"{p['maker']} {p['model']}",
                                                       "product_id": p["id"], "prior_usage": "NEW"}), 201))
    # some fitted, some away for repair, some retired
    fit = {"CHAIN": "CHAIN", "BRAKE_PADS": "FRONT_PADS", "CASSETTE": "CASSETTE", "SADDLE": "SADDLE", "BAR_TAPE": "BAR_TAPE"}
    used: set[tuple[int, str]] = set()
    for c_ in parts:
        slot = fit.get(c_["component_type"])
        for b in bikes:
            if slot and (b["id"], slot) not in used:
                _ok(c.post(a(f"/components/{c_['id']}/install"), json={"at": "2026-10-01", "bike_id": b["id"], "slot": slot}))
                used.add((b["id"], slot))
                break
    stored = [x for x in parts if x["component_type"] in ("TIRE", "BRAKE_ROTOR")]
    for x in stored[:4]:
        _ok(c.post(a(f"/components/{x['id']}/disposition"), json={"disposition": "AWAITING_SERVICE", "on": "2026-11-02"}))
    for x in stored[4:8]:
        _ok(c.post(a(f"/components/{x['id']}/retire"), json={"on": "2026-11-03"}))
    # 20 counted stock lines (some with a product, some with a minimum)
    lines = []
    counted_types = ["INNER_TUBE", "QUICK_LINK", "BRAKE_PADS", "CLEATS"]
    for k in range(20):
        ctype = counted_types[k % 4]
        prod = next((p for p in products if p["component_type"] == ctype and not any(l.get("product_id") == p["id"] for l in lines)), None)
        body = {"kind": "PART_STOCK", "tracking_mode": "COUNTED", "track_stock": True, "component_type": ctype,
                "name": f"Stock {k + 1}: {prod['maker']} {prod['model']}" if prod else f"Stock {k + 1}",
                "product_id": prod["id"] if prod and k < 12 else None, "unit": None,
                "min_stock": (6 if k == 0 else 3 if k % 3 == 0 else None), "storage_location": "Workshop drawer" if k % 2 else "Garage shelf"}
        line = _ok(c.post(a("/consumables"), json=body), 201)
        line["product_id"] = body["product_id"]
        lines.append(line)
        if k % 4:
            _ok(c.post(a(f"/consumables/{line['id']}/txn"), json={"kind": "PURCHASE", "qty": k % 4, "on": "2026-10-15", "cost_cents": 500 + k * 10}), 201)
    # 15 consumables: tracked, low, and "amount not tracked"
    kinds = ["WAX", "LUBE", "SEALANT", "BRAKE_FLUID", "GREASE"]
    supplies = []
    for k in range(15):
        tracked = k % 3 != 2
        s = _ok(c.post(a("/consumables"), json={"kind": kinds[k % 5], "name": f"{kinds[k % 5].title().replace('_', ' ')} {k + 1}",
                                               "unit": "ml" if k % 5 != 0 else "g", "track_stock": tracked, "tracking_mode": "BULK",
                                               "min_stock": 100 if k % 4 == 0 else None}), 201)
        supplies.append(s)
        if tracked:
            _ok(c.post(a(f"/consumables/{s['id']}/txn"), json={"kind": "PURCHASE", "qty": 50 + 40 * (k % 5), "on": "2026-10-20", "cost_cents": 1299}), 201)
    # product minimums: overlap with stock lines (same product) and type minimums (CHAIN, TIRE, INNER_TUBE)
    by_type = {}
    for p in products:
        by_type.setdefault(p["component_type"], []).append(p)
    for p in by_type["CHAIN"][:3] + by_type["TIRE"][:3]:
        _ok(c.patch(a(f"/products/{p['id']}"), json={"min_spares": 4}))
    for l in lines[:4]:
        if l["product_id"]:
            _ok(c.patch(a(f"/products/{l['product_id']}"), json={"min_spares": 5}))
    # 20 shopping items: free text, with product, ordered, bought
    items = []
    for k in range(20):
        if k < 8:
            body = {"description": f"Workshop item {k + 1}", "qty": 1 + k % 3, "notes": "bike shop" if k % 2 else None}
        else:
            p = products[20 + k]
            body = {"product_id": p["id"], "qty": 1 + k % 2}
        it = _ok(c.post(a("/shopping-items"), json=body), 201)
        if k % 4 == 1:
            _ok(c.patch(a(f"/shopping-items/{it['id']}"), json={"status": "ORDERED", "on": "2026-12-01"}))
        if k in (3, 7):
            _ok(c.patch(a(f"/shopping-items/{it['id']}"), json={"status": "PURCHASED", "on": "2026-12-02"}))
        items.append(it)
    return {"bikes": bikes, "products": products, "parts": parts, "lines": lines, "supplies": supplies, "items": items}


class _Http:
    """requests with a base URL and the app token: the small part of the TestClient interface seed() uses."""

    def __init__(self, base: str):
        import requests
        self.base, self.s = base, requests.Session()
        page = self.s.get(base + "/").text
        self.s.headers["X-BikeLog-Token"] = re.search(r'name="bikelog-token" content="([^"]+)"', page).group(1)

    def get(self, p, **kw):
        return self.s.get(self.base + p, timeout=60, **kw)

    def post(self, p, **kw):
        return self.s.post(self.base + p, timeout=60, **kw)

    def patch(self, p, **kw):
        return self.s.patch(self.base + p, timeout=60, **kw)


if __name__ == "__main__":
    cl = _Http((sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8797/").rstrip("/"))
    out = seed(cl)
    print({k: len(v) for k, v in out.items()}, "suggestions:", len(cl.get("/api/shopping-list").json()))
