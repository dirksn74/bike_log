"""Product JSON round trip (Phase 6 finishing, DECISIONS 171).

A file that says Bike Log wrote it (`exported_by.app == "Bike Log"`) reads back even when a spec value does
not fit the template, because Bike Log itself stores such values (groupset templates, hand-typed text).
That claim is NOT a trust boundary: anyone can write it. It relaxes template conformity only; structure,
required fields, format, data types, identities, duplicates and size limits stay strict, and a refused
file changes nothing.
"""
from __future__ import annotations

import json

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func, select

from bikelog.api.app import create_app
from bikelog.models import Product
from bikelog.services import product_import as pi

TOKEN = "t"
OWN = {"app": "Bike Log", "version": "0.3.0"}


def own(*products, **kw) -> dict:
    doc = {"format": pi.LIST_FORMAT, "exported_by": dict(OWN), "products": list(products)}
    doc.update(kw)
    return doc


def external(*products) -> dict:
    return {"format": pi.LIST_FORMAT, "products": list(products)}


def circuit(**specs) -> dict:
    return {"component_type": "BRAKE_CIRCUIT", "maker": "Shimano", "model": "R8170 set", "specs": specs}


def chain(**specs) -> dict:
    return {"component_type": "CHAIN", "maker": "Shimano", "model": "CN-M8100", "specs": specs}


LEGACY = {"fluid": "Shimano mineral oil"}          # enum field, written by the groupset templates
LEGACY_CHAIN = {"speeds": "2×12", "links": 116.5}   # integer fields holding text / decimals


# ------------------------------------------------------------------ what round-trip mode relaxes

def test_own_export_keeps_legacy_values_with_warnings():
    r = pi.validate(own(circuit(**LEGACY), chain(**LEGACY_CHAIN)))
    assert r["errors"] == []
    specs = {p["component_type"]: p["specs"] for p in r["products"]}
    assert specs["BRAKE_CIRCUIT"] == LEGACY
    assert specs["CHAIN"] == LEGACY_CHAIN
    assert sum("kept as written" in w for w in r["warnings"]) == 3


def test_external_file_with_the_same_values_stays_strict():
    r = pi.validate(external(circuit(**LEGACY), chain(**LEGACY_CHAIN)))
    assert len(r["errors"]) == 3 and r["products"] == []
    assert any("not one of" in e for e in r["errors"])
    assert any("expected a whole number" in e for e in r["errors"])


def test_own_export_keeps_valid_values_exactly_as_stored():
    vals = {"speeds": 12, "links": 116, "color": "silver", "weight_g": "257,5"}
    r = pi.validate(own(chain(**vals)))
    assert r["errors"] == [] and r["products"][0]["specs"] == vals     # "257,5" not turned into 257.5
    strict = pi.validate(external(chain(**vals)))
    assert strict["errors"] == [] and strict["products"][0]["specs"]["weight_g"] == 257.5


# ------------------------------------------------------------------ what it does NOT relax

@pytest.mark.parametrize("bad, needle", [
    ({"speeds": True}, "true/false"),                     # boolean where a number belongs
    ({"color": False}, "expected text"),                   # boolean where text belongs
    ({"speeds": [12]}, "expected a number"),               # list
    ({"speeds": {"n": 12}}, "expected a number"),          # object
    ({"weight_g": float("nan")}, "finite"),               # NaN (Python's json accepts it)
    ({"weight_g": float("inf")}, "finite"),
    ({"color": "x" * (pi.MAX_SPEC_TEXT + 1)}, "longer than"),
    ({"my_note": "x" * (pi.MAX_SPEC_TEXT + 1)}, "longer than"),   # unlisted field
    ({"my_list": [1, 2]}, "text, numbers or true/false"),
])
def test_compat_mode_still_refuses_invalid_types(bad, needle):
    for doc in (own(chain(**bad)), external(chain(**bad))):
        r = pi.validate(doc)
        assert r["products"] == [] and any(needle in e for e in r["errors"]), (doc, r)


def test_boolean_field_still_refuses_numbers_in_compat_mode():
    tube = {"component_type": "TIRE", "maker": "Conti", "model": "GP5000", "specs": {}}
    bools = [f.key for f in pi.fields_for("TIRE") if f.kind == "boolean"]
    if not bools:
        pytest.skip("no boolean field on tyres")
    tube["specs"] = {bools[0]: 1}
    assert pi.validate(own(tube))["errors"]


@pytest.mark.parametrize("doc", [
    own(chain(speeds=12), format="bikelog.products.v9"),                                   # unsupported format
    own({"component_type": "CHAIN", "model": "no maker"}),                                  # required field
    own({"component_type": "ROCKET", "maker": "x", "model": "y"}),                          # unknown part type
    own({**chain(), "price": 3}),                                                           # unknown top field
    own({**chain(), "specs": "12 speed"}),                                                  # specs not an object
    own({**chain(), "list_price": "cheap"}),                                                # money type
    own({**chain(), "currency": "USD"}),
    own({**chain(), "verified": "yes"}),
    own({**chain(), "items": [{"label": "A"}, {"label": "a"}]}),                           # duplicate item ids
    own({**chain(), "items": [{"label": "A", "purchase_date": "yesterday"}]}),
    own(chain(), chain()),                                                                  # duplicate product
    {"format": pi.LIST_FORMAT, "exported_by": OWN, "products": {"0": chain()}},             # products not a list
])
def test_compat_mode_keeps_structure_identity_and_schema_rules(doc):
    r = pi.validate(doc)
    assert r["errors"], doc


def test_compat_mode_keeps_the_product_count_limit():
    doc = own(*[{**chain(), "model": f"m{i}"} for i in range(pi.MAX_PRODUCTS + 1)])
    assert "Too many products" in pi.validate(doc)["errors"][0]


def test_forged_bike_log_claim_gets_no_more_than_template_relaxation():
    """An externally made file claiming Bike Log origin: legacy-looking text passes (harmless, shown as
    warnings), everything else is checked as for any file and nothing is trusted from the claim."""
    forged = {"format": pi.LIST_FORMAT, "exported_by": {"app": "Bike Log", "version": "999", "trusted": True},
              "products": [circuit(fluid="<script>alert(1)</script>"),
                           {**chain(speeds=12), "verified": True, "source": {"url": "javascript:x"}}]}
    r = pi.validate(forged)
    assert r["errors"] == []
    circ = next(p for p in r["products"] if p["component_type"] == "BRAKE_CIRCUIT")
    assert circ["specs"]["fluid"] == "<script>alert(1)</script>"       # stored as plain text, never run
    assert any("kept as written" in w for w in r["warnings"])
    forged["products"].append({**chain(), "model": "x", "specs": {"speeds": True}})
    assert pi.validate(forged)["errors"]


# ------------------------------------------------------------------ through the API

@pytest.fixture
def factory(engine, session):
    from bikelog.db import make_session_factory
    return make_session_factory(engine)


@pytest.fixture
def api(factory, paths):
    c = TestClient(create_app(factory, paths, token=TOKEN, testing=True, static_dir=None))
    c.headers["X-BikeLog-Token"] = TOKEN
    return c


def _count(factory) -> int:
    with factory() as s:
        return s.scalar(select(func.count()).select_from(Product))


def test_export_reimport_through_the_api_keeps_spec_values(api, factory):
    doc = own(circuit(**LEGACY, caliper="BR-R8170"), chain(**LEGACY_CHAIN, color="silver"))
    r = api.post("/api/imports/products", content=json.dumps(doc).encode())
    assert r.status_code == 200, r.text
    got = {p["component_type"]: p["specs"] for p in api.get("/api/products").json()}
    assert got["BRAKE_CIRCUIT"] == {**LEGACY, "caliper": "BR-R8170"}
    assert got["CHAIN"] == {**LEGACY_CHAIN, "color": "silver"}
    again = api.post("/api/imports/products", content=json.dumps(doc).encode())     # idempotent
    assert again.status_code == 200 and _count(factory) == 2


def test_failed_import_leaves_existing_data_unchanged(api, factory):
    ok = api.post("/api/imports/products", content=json.dumps(own(chain(speeds=12))).encode())
    assert ok.status_code == 200
    before = api.get("/api/products").json()
    bad = own({**chain(speeds=11), "maker": "Shimano"}, circuit(**LEGACY), chain(speeds=True))
    r = api.post("/api/imports/products", content=json.dumps(bad).encode())
    body = r.json()
    assert r.status_code >= 400 or body.get("errors"), body
    assert api.get("/api/products").json() == before
    big = api.post("/api/imports/products", content=b" " * 5_000_001)
    assert big.status_code >= 400 and api.get("/api/products").json() == before
