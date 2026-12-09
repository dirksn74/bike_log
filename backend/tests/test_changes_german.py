"""Changes history in German (Phase 6, decision 4, DECISIONS 167): slot names, outcomes, action names and the
app's own titles are translated when the history is READ. Stored records are never rewritten; names of
parts and products and anything typed by the person stay exactly as entered."""
from __future__ import annotations

import sqlite3
from contextlib import closing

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
def c(engine, paths):
    f = make_session_factory(engine)
    with session_scope(f) as s:
        ensure_reference_data(s)
    cl = TestClient(create_app(f, paths, token="t", testing=True, static_dir=None))
    cl.headers["X-BikeLog-Token"] = "t"
    return cl


def sessions(c):
    return c.get("/api/work-sessions").json()


def text(c):
    return "\n".join(f"{w['title']} | " + " ; ".join(t["text"] for t in w["transactions"]) for w in sessions(c))


def test_history_written_in_english_reads_in_german_without_rewriting_it(c, paths):
    bike = c.post("/api/bikes", json={"name": "Roadmachine"}).json()
    old = c.post("/api/components", json={"component_type": "CHAIN", "label": "KMC X11 alte Kette", "prior_usage": "NEW"}).json()
    new = c.post("/api/components", json={"component_type": "CHAIN", "label": "Ultegra chain B", "prior_usage": "NEW"}).json()
    assert c.post(f"/api/components/{old['id']}/install", json={"at": "2026-11-01", "bike_id": bike["id"], "slot": "CHAIN"}).status_code == 200
    r = c.post(f"/api/components/{old['id']}/replace", json={"at": "2026-11-20", "new_component_id": new["id"], "old_outcome": "STORED"})
    assert r.status_code == 200, r.text
    r = c.post("/api/maintenance/events", json={"at": "2026-11-21", "action_code": "WAX_HOT", "component_id": new["id"], "bike_id": bike["id"]})
    assert r.status_code == 201, r.text
    en = text(c)
    assert "Replace KMC X11 alte Kette" in en and "(chain)" in en and "Hot wax: Ultegra chain B" in en
    with closing(sqlite3.connect(paths.database)) as k:
        stored_before = k.execute("SELECT id, title FROM work_session ORDER BY id").fetchall()

    assert c.patch("/api/settings", json={"language": "de"}).status_code == 200
    de = text(c)
    assert "KMC X11 alte Kette ersetzen" in de                     # the app's title, read in German
    assert "(Kette)" in de and "(chain)" not in de                 # slot word
    assert "eingelagert" in de.lower()                             # outcome
    assert "Heißwachs: Ultegra chain B" in de             # action word; the part name untouched
    assert "Ultegra chain B" in de and "KMC X11 alte Kette" in de  # names never translated
    with closing(sqlite3.connect(paths.database)) as k:            # nothing rewritten
        assert k.execute("SELECT id, title FROM work_session ORDER BY id").fetchall() == stored_before


def test_history_written_in_german_and_titles_typed_by_the_person(c):
    assert c.patch("/api/settings", json={"language": "de"}).status_code == 200
    line = c.post("/api/consumables", json={"kind": "PART_STOCK", "tracking_mode": "COUNTED", "track_stock": True,
                                            "component_type": "INNER_TUBE", "name": "Schläuche Race 28", "unit": "tube"}).json()
    assert c.post(f"/api/consumables/{line['id']}/txn", json={"kind": "PURCHASE", "qty": 3, "on": "2026-11-20"}).status_code == 201
    de = text(c)
    assert de.startswith("Einkauf | Gekauft: 3 ")
    assert "tube" not in de.replace("Schläuche Race 28", "")
    # back in English the same record reads in English
    assert c.patch("/api/settings", json={"language": "en"}).status_code == 200
    en = text(c)
    assert "Bought: 3 tubes Schläuche Race 28" in en
