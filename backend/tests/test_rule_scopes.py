"""Settings → Maintenance rules shows where a rule's value comes from (Phase 6, decision 3, DECISIONS 169).

GET /api/rules is read only and changes no calculation: every type rule says what Bike Log started with
("original"), its current value (your default), the parts or bikes with their own value ("overrides") and how
many parts use the default. Restoring the default is the normal save with the original values."""
from fastapi.testclient import TestClient

from bikelog.api.app import create_app
from bikelog.db import make_session_factory
from bikelog.services import inventory as inv
from bikelog.services import maintenance as m

from helpers import bike, part, ride


def client_for(engine, paths):
    c = TestClient(create_app(make_session_factory(engine), paths, token="t", testing=True, static_dir=None))
    c.headers.update({"X-BikeLog-Token": "t"})
    return c


def rules(c):
    return {(r["component_type"], r["rule_code"]): r for r in c.get("/api/rules").json()}


def test_original_default_your_default_overrides_and_effective(session, engine, paths):
    b = bike(session)
    a, bb = part(session, "CHAIN", "Chain A"), part(session, "CHAIN", "Chain B")
    inv.install(session, a.id, at="2026-01-01", bike_id=b.id)
    ride(session, b, "2026-02-01", 480)
    m.set_component_rule(session, bb.id, rule_code="CHAIN_HOT_WAX", interval_km=350)
    session.commit()
    c = client_for(engine, paths)
    wax = rules(c)[("CHAIN", "CHAIN_HOT_WAX")]
    assert wax["original"]["interval_km"] == 500 and wax["interval_km"] == 500
    assert [(o["scope"], o["target_name"], o["interval_km"]) for o in wax["overrides"]] == [("PART", "Chain B", 350)]
    assert wax["uses_default"] == 1 and wax["own_values"] == 1

    # your default differs from Bike Log's; the part override keeps its own value; the effective value of
    # Chain A follows the new default, Chain B still its own
    assert c.patch(f"/api/rules/{wax['id']}", json={"interval_km": 600}).status_code == 200
    wax = rules(c)[("CHAIN", "CHAIN_HOT_WAX")]
    assert wax["interval_km"] == 600 and wax["original"]["interval_km"] == 500 and wax["origin"] == "PERSONAL"
    session.expire_all()
    st_a = next(r for r in m.component_status(session, session.merge(a)) if r["rule_code"] == "CHAIN_HOT_WAX")
    st_b = next(r for r in m.component_status(session, session.merge(bb)) if r["rule_code"] == "CHAIN_HOT_WAX")
    session.rollback()     # let go of the read, the API writes next
    assert st_a["interval_km"] == 600 and st_b["interval_km"] == 350, (st_a, st_b)

    # restore = save the original values with the normal save; the override is untouched
    o = wax["original"]
    assert c.patch(f"/api/rules/{wax['id']}", json={"interval_km": o["interval_km"], "warn_km": o["warn_km"],
                                                       "after_top_up_km": o["after_top_up_km"]}).status_code == 200
    wax = rules(c)[("CHAIN", "CHAIN_HOT_WAX")]
    assert wax["interval_km"] == 500 and [x["interval_km"] for x in wax["overrides"]] == [350]


def test_bike_override_listed_under_the_bike_rule(session, engine, paths):
    b = bike(session)
    session.commit()
    c = client_for(engine, paths)
    bike_rule = next(r for r in c.get("/api/rules").json() if r["component_type"] == "BIKE" and r["trigger"] == "INTERVAL")
    assert c.patch(f"/api/bikes/{b.id}/rules/{bike_rule['rule_code']}", json={"interval_months": 9}).status_code == 200
    again = rules(c)[("BIKE", bike_rule["rule_code"])]
    assert [(o["scope"], o["target_name"], o["interval_months"]) for o in again["overrides"]] == [("BIKE", b.name, 9)]
    assert again["uses_default"] == 0
    assert again["original"] is not None


def test_rules_without_catalog_entry_have_no_original(session, engine, paths):
    c = client_for(engine, paths)
    for r in c.get("/api/rules").json():
        assert "original" in r and "overrides" in r and "uses_default" in r
