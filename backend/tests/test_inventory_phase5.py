"""UX phase 5 backend pieces (Dirk 2026-12-07, DECISIONS 162-164): spare states and the preview notice in the
app's language, and the part page agreeing with the Inventory list about a chain that needs wax."""
from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from bikelog import i18n
from bikelog.api.app import create_app
from bikelog.db import make_session_factory, session_scope
from bikelog.services import inventory as inv
from bikelog.services.reference import ensure_reference_data


@pytest.fixture(autouse=True)
def back_to_english():
    yield
    i18n.set_lang("en")


@pytest.fixture()
def factory(engine):
    f = make_session_factory(engine)
    with session_scope(f) as s:
        ensure_reference_data(s)
        inv.create_bike(s, name="Roadmachine")
    return f


def client(factory, paths) -> TestClient:
    c = TestClient(create_app(factory, paths, token="t", testing=True))
    c.headers["X-BikeLog-Token"] = "t"
    return c


def test_spare_state_and_preview_follow_the_language(factory, paths):
    c = client(factory, paths)
    pads = c.post("/api/components", json={"component_type": "BRAKE_PADS", "label": "Spare pads", "prior_usage": "NEW"}).json()
    row = next(r for r in c.get("/api/inventory").json()["available"] if r["id"] == pads["id"])
    assert row["state_text"] == "New spare"
    assert c.patch("/api/settings", json={"language": "de"}).status_code == 200
    row = next(r for r in c.get("/api/inventory").json()["available"] if r["id"] == pads["id"])
    assert row["state_text"] == "Neues Ersatzteil"
    bike = c.get("/api/bikes").json()[0]
    r = c.post(f"/api/components/{pads['id']}/install?dry_run=true", json={"at": "2026-11-01", "bike_id": bike["id"], "slot": "FRONT_PADS"})
    assert r.status_code == 200, r.text
    assert r.json()["change"]["notice"].startswith("Vorschau: ")


def test_part_page_and_list_agree_a_new_chain_needs_preparation(factory, paths):
    c = client(factory, paths)
    chain = c.post("/api/components", json={"component_type": "CHAIN", "label": "Chain", "prior_usage": "NEW"}).json()
    listed = next(r for r in c.get("/api/inventory").json()["available"] if r["id"] == chain["id"])
    detail = c.get(f"/api/components/{chain['id']}").json()["inventory"]
    assert listed["readiness"] == detail["readiness"]
    assert detail["readiness"] == "NEEDS_PREPARATION"      # new chain, factory grease: not "Ready to install"
