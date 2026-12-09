"""FastAPI application: JSON under /api, the built frontend at /.

The API only translates HTTP to service calls. Every mutation runs in one short transaction,
accepts an optional X-Client-Op-Id header (a repeat returns the first result) and, where mileage
can change, ?dry_run=true to preview the impact without saving.
"""
from __future__ import annotations

import json
import logging
import secrets
import urllib.parse
from collections.abc import Callable, Iterator
from pathlib import Path
from typing import Any

from fastapi import Depends, FastAPI, Header, Query, Request
from fastapi.responses import FileResponse, HTMLResponse, JSONResponse, PlainTextResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, ConfigDict
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError, OperationalError
from sqlalchemy.orm import Session, object_session, sessionmaker

from bikelog import __version__, backup, buildinfo, changelog, i18n
from bikelog.api.security import LocalSecurityMiddleware
from bikelog.product_specs import fields_for
from bikelog.catalog import (
    ACTIONS, COMPONENT_TYPES, DISPOSITIONS, INCIDENT_TYPES, RIDE_CONDITIONS, SHIFTING_TYPES, TIRE_SETUPS, TRACKING_MODES,
    action_applies,
)
from bikelog.connectors.strava import sync as strava
from bikelog.migrate import head_revision, known_revisions
from bikelog.models import Bike, Component, Product, ServiceRule, UsageProfile
from bikelog.paths import DataPaths, resource_root
from bikelog.services import assemblies
from bikelog.services import chains as chains_svc
from bikelog.services import frames as frames_svc
from bikelog.services import part_life
from bikelog.services import service_orders as orders_svc
from bikelog.services import costs as costs_svc
from bikelog.services import bundles as bundles_svc
from bikelog.services import demo, diagnostics, groupsets, imports, journal, product_import, spares, stock
from bikelog.services import worksessions as ws_svc
from bikelog.services import picklists
from bikelog.services import product_pick
from bikelog.services import spokes as spokes_svc
from bikelog.services import wheels as wheels_svc
from bikelog.services import bike_purge
from bikelog.services import bike_photos
from bikelog.services import incidents as incidents_svc
from bikelog.services import repairs as repairs_svc
from bikelog.services import shopping as shopping_svc
from bikelog.services import inventory as inv
from bikelog.services import maintenance as m
from bikelog.services import rides as rides_svc
from bikelog.services import settings as settings_svc
from bikelog.services.errors import DomainError, NotFound
from bikelog.services.operations import run_once, with_change
from bikelog.services.rebuild import rebuild_everything
from bikelog.services.usage import bike_usage, component_ledger, component_usage
from bikelog.i18n import tr

log = logging.getLogger(__name__)


class Body(BaseModel):
    model_config = ConfigDict(extra="forbid")


# ---------------------------------------------------------------- request bodies

class BikeIn(Body):
    name: str
    maker: str | None = None
    model: str | None = None
    year: int | None = None
    strava_gear_id: str | None = None
    notes: str | None = None
    starting_km: float | None = None
    starting_date: str | None = None
    starting_is_estimate: bool = False
    purchase_price_cents: int | None = None
    purchase_date: str | None = None
    shifting: str | None = None
    shop: str | None = None


class BikePatch(Body):
    name: str | None = None
    maker: str | None = None
    model: str | None = None
    year: int | None = None
    strava_gear_id: str | None = None
    notes: str | None = None
    purchase_price_cents: int | None = None
    purchase_date: str | None = None
    shifting: str | None = None
    shop: str | None = None


class StartingIn(Body):
    km: float
    effective: str | None = None
    is_estimate: bool = False
    note: str | None = None


class ProductIn(Body):
    component_type: str
    model: str
    maker: str | None = None
    specs: dict | None = None
    spec_source: str | None = None
    spec_version: str | None = None
    notes: str | None = None
    list_price_cents: int | None = None


class ProductPatch(Body):
    maker: str | None = None
    model: str | None = None
    notes: str | None = None
    list_price_cents: int | None = None
    min_spares: int | None = None


class InstallIn(Body):
    at: str
    bike_id: int | None = None
    parent_component_id: int | None = None
    slot: str | None = None
    until: str | None = None
    note: str | None = None


class ComponentIn(Body):
    component_type: str
    label: str
    product_id: int | None = None
    prior_usage: str = "UNKNOWN"
    serial_number: str | None = None
    purchase_date: str | None = None
    price_cents: int | None = None
    notes: str | None = None
    specs: dict | None = None
    starting_km: float | None = None
    starting_date: str | None = None
    starting_is_estimate: bool = False
    storage_location: str | None = None
    tire_setup: str | None = None
    shop: str | None = None
    mark: str | None = None
    # brand and model (DECISIONS 149): find or make the product; used when product_id is not given
    product_maker: str | None = None
    product_model: str | None = None
    quantity: int = 1               # several identical parts at once; each is its own part (spares only)
    price_is_total: bool = False    # with quantity > 1: price_cents is the total, split evenly
    install: InstallIn | None = None


class ComponentPatch(Body):
    label: str | None = None
    serial_number: str | None = None
    purchase_date: str | None = None
    price_cents: int | None = None
    notes: str | None = None
    product_id: int | None = None
    prior_usage: str | None = None
    specs: dict | None = None
    storage_location: str | None = None
    tire_setup: str | None = None
    pressure_note: str | None = None
    mark: str | None = None
    rotation_bike_id: int | None = None
    warranty_until: str | None = None
    shop: str | None = None
    # brand and model (DECISIONS 149): sent together; both empty clears the product
    product_maker: str | None = None
    product_model: str | None = None


class ProductLinkIn(Body):
    component_id: int
    maker: str | None = None
    model: str | None = None


class LinkProductsIn(Body):
    links: list[ProductLinkIn]


class SendOutIn(Body):
    at: str
    shop: str | None = None
    reason: str | None = None
    incident_group: str | None = None


class ReturnIn(Body):
    at: str
    outcome: str
    cost_cents: int | None = None
    receipt_ref: str | None = None
    notes: str | None = None
    put_back: bool = True
    keep_as: str = "STORED"
    new_label: str | None = None
    new_serial: str | None = None
    new_warranty_until: str | None = None


class RetireBikeIn(Body):
    parts_off_at: str | None = None   # take the parts off on this date and store them


class ChainSwapIn(Body):
    to_component_id: int
    at: str


class ChainAddIn(Body):
    component_id: int | None = None
    consumable_id: int | None = None
    at: str


class ChainWaxIn(Body):
    component_ids: list[int]
    at: str
    consumable_id: int | None = None
    consumable_qty: float | None = None
    then_install: int | None = None


class RemoveIn(Body):
    at: str
    reason: str | None = None
    outcome: str | None = None


class NewItemIn(Body):
    label: str | None = None
    product_id: int | None = None
    price_cents: int | None = None
    purchase_date: str | None = None
    prior_usage: str | None = None
    notes: str | None = None


class ReplaceIn(Body):
    at: str
    new_component_id: int | None = None
    same_product: bool = False
    from_stock_id: int | None = None
    new: NewItemIn | None = None
    new_label: str | None = None
    reason: str | None = None
    old_outcome: str | None = None
    carry_over: list[int] | None = None
    session_notes: str | None = None


class GroupWheelsIn(Body):
    at: str
    label: str | None = None
    wheelset_id: int | None = None


class MoveIn(Body):
    at: str
    bike_id: int | None = None
    parent_component_id: int | None = None
    slot: str | None = None
    swap: bool = False
    reason: str | None = None


class DispositionIn(Body):
    disposition: str
    on: str
    note: str | None = None


class RetireIn(Body):
    on: str
    reason: str | None = None
    disposition: str = "RETIRED"


class StockInstallIn(Body):
    at: str
    bike_id: int | None = None
    parent_component_id: int | None = None
    slot: str | None = None
    label: str | None = None


class CompatIn(Body):
    bike_id: int
    verified: bool = False
    note: str | None = None


class GroupsetPlanIn(Body):
    bike_id: int | None = None
    options: dict[str, str] = {}
    include: list[str] | None = None
    label_prefix: str | None = None
    occupied: str = "KEEP"
    to_spares: list[str] = []


class BundlePriceIn(Body):
    name: str | None = None
    merchant: str | None = None
    purchased_on: str | None = None
    price_cents: int | None = None
    notes: str | None = None


class BundleIn(Body):
    name: str
    component_ids: list[int]
    merchant: str | None = None
    purchased_on: str | None = None
    price_cents: int | None = None
    notes: str | None = None


class BundlePatch(Body):
    name: str | None = None
    merchant: str | None = None
    purchased_on: str | None = None
    price_cents: int | None = None
    notes: str | None = None


class BundleMembersIn(Body):
    component_ids: list[int]


class GroupsetImportIn(GroupsetPlanIn):
    at: str
    prices: dict[str, int] = {}
    prior_usage: str = "NEW"
    purchase_date: str | None = None
    outcomes: dict[str, str] = {}
    notes: str | None = None
    bundle: BundlePriceIn | None = None


class StravaCredentialsIn(Body):
    client_id: str
    client_secret: str | None = None


class StravaSyncIn(Body):
    rescan: bool = False


class AssignBikeIn(Body):
    ride_ids: list[int]
    bike_id: int | None = None


class BikePurgeIn(Body):
    confirm_name: str
    retire_parts: bool = False


class RideIdsIn(Body):
    ride_ids: list[int]
    reason: str | None = None


class JournalIn(Body):
    text: str | None = None
    on: str | None = None
    bike_id: int | None = None
    component_id: int | None = None
    kind: str | None = None
    resolved_on: str | None = None
    ride_id: int | None = None
    incident_type: str | None = None


class IncidentIn(Body):
    incident_type: str
    affected: list[str] = []
    text: str | None = None
    resolved_on: str | None = None


class FixPart(Body):
    entry_id: int
    action: str | None = None              # REPLACED, REPAIRED or NONE
    source: dict | None = None             # {kind: spare|stock|same|new|untracked, id?, label?}
    old_outcome: str | None = None
    component_id: int | None = None        # an area entry ("Handlebar and stem"): the part it was


class BrokenSpokeIn(Body):
    broke_on: str
    replaced_on: str | None = None
    stock_line_id: int | None = None
    note: str | None = None


class SpokeReplacedIn(Body):
    replaced_on: str
    stock_line_id: int | None = None


class FixIn(Body):
    at: str
    parts: list[FixPart]
    note: str | None = None


class PositionSwapIn(Body):
    wheel: str
    damage: str = "TUBE"
    at: str
    source: dict


class RotateTiresIn(Body):
    move_from: str = "FRONT_WHEEL"
    at: str
    source: dict
    old_outcome: str | None = None
    reason: str | None = None


class IncidentPatch(Body):
    incident_type: str | None = None
    affected: list[str] | None = None
    text: str | None = None
    resolved_on: str | None = None


class JournalPatch(Body):
    text: str | None = None
    on: str | None = None
    kind: str | None = None
    resolved_on: str | None = None
    incident_type: str | None = None


class UndoIn(Body):
    reason: str | None = None


class CorrectionIn(Body):
    km: float
    effective: str
    note: str


class ResetIn(Body):
    confirm: str
    clear_strava: bool = False


class VoidIn(Body):
    reason: str


class ListItemIn(Body):
    name: str


class ListItemPatch(Body):
    name: str | None = None
    hidden: bool | None = None


class ListMergeIn(Body):
    into_id: int


class EventPatch(Body):
    at: str | None = None
    symptom: str | None = None
    work_done: str | None = None
    outcome: str | None = None
    measurement_value: float | None = None
    measurement_unit: str | None = None
    cost_cents: int | None = None
    shop: str | None = None
    notes: str | None = None


class InstallCorrectIn(Body):
    installed_at: str | None = None
    removed_at: str | None = None
    clear_removed: bool = False
    reason: str


class RideIn(Body):
    bike_id: int | None = None
    when: str
    distance: float | None = None
    unit: str = "km"
    duration_s: int | None = None
    name: str | None = None
    sport_type: str = "Ride"
    usage_profile_code: str | None = None
    assignment_uncertain: bool = False
    uncertainty_note: str | None = None
    notes: str | None = None
    conditions: str | None = None
    equipment: dict[str, int | None] | None = None


class RidePatch(Body):
    name: str | None = None
    when: str | None = None
    distance_km: float | None = None
    unit: str | None = None
    duration_s: int | None = None
    bike_id: int | None = None
    sport_type: str | None = None
    usage_profile_code: str | None = None
    assignment_uncertain: bool | None = None
    uncertainty_note: str | None = None
    notes: str | None = None
    conditions: str | None = None


class ExcludeIn(Body):
    reason: str | None = None


class EquipmentIn(Body):
    component_id: int | None = None
    note: str | None = None


class EventIn(Body):
    action_code: str
    at: str
    component_id: int | None = None
    component_ids: list[int] | None = None
    bike_id: int | None = None
    symptom: str | None = None
    work_done: str | None = None
    outcome: str | None = None
    measurement_value: float | None = None
    measurement_unit: str | None = None
    consumable_id: int | None = None
    consumable_qty: float | None = None
    cost_cents: int | None = None
    shop: str | None = None
    notes: str | None = None
    disposition_after: str | None = None


class SnoozeIn(Body):
    component_id: int | None = None
    bike_id: int | None = None          # bike-level reminder (component_id empty)
    rule_code: str
    until_date: str | None = None
    extra_km: float | None = None
    note: str | None = None


class RulePatch(Body):
    name: str | None = None
    interval_km: float | None = None
    interval_months: int | None = None
    window_min_km: float | None = None
    window_max_km: float | None = None
    warn_km: float | None = None
    warn_days: int | None = None
    active: bool | None = None
    origin: str | None = None
    notes: str | None = None
    interval_hours: float | None = None
    warn_hours: float | None = None
    interval_count: int | None = None
    after_top_up_km: float | None = None


class ComponentRuleIn(RulePatch):
    rule_code: str | None = None
    action_code: str | None = None


class ConsumableIn(Body):
    kind: str = "OTHER"
    name: str | None = None
    maker: str | None = None
    unit: str | None = None
    track_stock: bool = False
    notes: str | None = None
    tracking_mode: str = "BULK"
    component_type: str | None = None
    product_id: int | None = None
    unit_note: str | None = None
    storage_location: str | None = None
    min_stock: float | None = None
    container_size: float | None = None


class ConsumablePatch(Body):
    name: str | None = None
    maker: str | None = None
    unit: str | None = None
    unit_note: str | None = None
    storage_location: str | None = None
    min_stock: float | None = None
    container_size: float | None = None
    notes: str | None = None


class ShoppingItemIn(Body):
    description: str | None = None
    qty: float = 1
    product_id: int | None = None
    consumable_id: int | None = None
    component_type: str | None = None
    notes: str | None = None


class ShoppingItemPatch(Body):
    description: str | None = None
    qty: float | None = None
    product_id: int | None = None
    notes: str | None = None
    status: str | None = None     # TO_BUY | ORDERED | PURCHASED (bought, nothing added to the inventory)
    on: str | None = None


class TxnIn(Body):
    kind: str
    qty: float | None = None
    on: str
    cost_cents: int | None = None
    note: str | None = None
    packages: int | None = None
    shop: str | None = None


class SettingsPatch(Body):
    timezone: str | None = None
    import_start_date: str | None = None
    trainer_profile_for_virtual: str | None = None
    default_tire_setup: str | None = None
    spare_minimums: str | None = None
    spoke_relace_after: str | None = None
    strava_known_bikes_only: str | None = None
    language: str | None = None


class ProfileIn(Body):
    code: str
    name: str
    excluded_slots: list[str] = []
    excluded_types: list[str] = []
    notes: str | None = None


# ---------------------------------------------------------------- app

class I18nJSONResponse(JSONResponse):
    """Every API answer: label-like texts in the chosen language (i18n.translate_payload; English unchanged)."""

    def render(self, content: Any) -> bytes:
        return super().render(i18n.translate_payload(content))


def create_app(factory: sessionmaker[Session], paths: DataPaths, *, token: str | None = None,
               static_dir: Path | None = None, testing: bool = False, strava_transport=None,
               server=None, google_transport=None) -> FastAPI:
    """``server``: a server_auth.ServerConfig for server mode (Google sign-in, HTTPS, public address).
    Without it this is the desktop app: 127.0.0.1 only, per-launch token."""
    token = token or secrets.token_urlsafe(32)
    app = FastAPI(title="Bike Log", version=__version__, docs_url="/api/docs" if testing else None,
                  redoc_url=None, openapi_url="/api/openapi.json" if testing else None,
                  default_response_class=I18nJSONResponse)
    app.state.token = token
    try:   # the language of answers until the first request reads it again (Settings → Language)
        with factory() as s0:
            i18n.set_lang(settings_svc.get(s0, "language"))
    except Exception:  # noqa: BLE001  (no database yet)
        i18n.set_lang(None)
    static = static_dir if static_dir is not None else _find_static()
    app.state.server = server
    if server is None:
        app.add_middleware(LocalSecurityMiddleware, token=token, allow_test_host=testing)
    else:
        from bikelog import server_auth
        app.add_middleware(server_auth.ServerSecurityMiddleware, cfg=server, allow_test_host=testing)
        server_auth.add_auth_routes(app, server, transport=google_transport)

    def base_url(request: Request) -> str:
        """Where the browser reaches this app: the public address on a server, localhost on the desktop."""
        return server.public_url if server is not None else f"http://localhost:{request.url.port or 80}"
    from bikelog.connectors.strava.client import urllib_transport
    from bikelog.connectors.strava.web import StravaWeb
    def _bike_summary(s: Session, b: Bike, attribution: dict | None = None) -> dict:
        return _bike_summary_for(s, b, attribution, paths)

    strava_web = StravaWeb(paths, factory, transport=strava_transport or urllib_transport)
    app.state.strava = strava_web

    def db() -> Iterator[Session]:
        s = factory()
        try:
            i18n.set_lang(settings_svc.get(s, "language"))   # Settings → Language (a restore may bring another)
            yield s
            s.commit()
        except Exception:
            s.rollback()
            raise
        finally:
            s.close()

    @app.exception_handler(DomainError)
    async def _domain(req: Request, exc: DomainError):
        log.info("refused %s %s: %s", req.method, req.url.path, exc.message)
        return I18nJSONResponse({"detail": exc.message, **exc.details}, status_code=exc.status)

    @app.exception_handler(IntegrityError)
    async def _integrity(_req: Request, exc: IntegrityError):
        msg = str(exc.orig)
        status = 409 if ("CONFLICT" in msg or "PROTECTED" in msg or "UNIQUE" in msg) else 400
        return JSONResponse({"detail": i18n.tr("Rejected by the database: {msg}", msg=msg)}, status_code=status)

    @app.exception_handler(Exception)
    async def _unexpected(req: Request, exc: Exception):
        log.error("unexpected error in %s %s", req.method, req.url.path, exc_info=exc)
        return JSONResponse({"detail": i18n.tr("Something went wrong inside Bike Log. Nothing was saved. The details "
                                               "are in the log (Settings → Diagnostics).")}, status_code=500)

    @app.exception_handler(OperationalError)
    async def _busy(_req: Request, exc: OperationalError):
        log.warning("database error: %s", exc)
        return JSONResponse({"detail": i18n.tr("The database is busy or unavailable. Try again in a moment.")},
                            status_code=503)

    def op(s: Session, op_id: str | None, kind: str, fn: Callable[[], Any], dry_run: bool = False) -> dict:
        def run() -> dict:
            result, change = with_change(s, fn, dry_run=dry_run)
            return {"result": result, "change": change}
        token = changelog.set_via(kind)
        try:
            res = run_once(s, op_id, kind, run)
            if not (dry_run or res.get("repeated")):
                log.info("%s done%s", kind, f": {res['change']['notice']}" if (res.get("change") or {}).get("notice") else "")
            return res
        finally:
            changelog.reset(token)

    OpId = Header(default=None, alias="X-Client-Op-Id")

    # ------------------------------------------------------------ meta

    @app.get("/api/health")
    def health(request: Request, s: Session = Depends(db)):
        if server is not None and getattr(request.state, "user", None) is None:
            return {"ok": True}   # public on a server (Docker health check): tell strangers nothing more
        return {"ok": True, "version": __version__, "full_version": buildinfo.full_version(),
                "release": buildinfo.is_release(), "schema": head_revision(), "demo": demo.is_demo(s),
                "commit": buildinfo.commit(), "ui_commit": buildinfo.ui_commit(static)}

    @app.get("/api/meta")
    def meta(request: Request, s: Session = Depends(db)):
        return {
            "server": {"user": request.state.user} if server is not None else None,
            "version": __version__, "demo": demo.is_demo(s), "sample": demo.is_sample(s),
            "safety_note": m.SAFETY_NOTE,
            "schema": head_revision(), "commit": buildinfo.commit(), "ui_commit": buildinfo.ui_commit(static),
            "full_version": buildinfo.full_version(), "release": buildinfo.is_release(),
            "ui_version": buildinfo.ui_version(static),
            "settings": settings_svc.all_settings(s),
            "component_types": [{"code": t.code, "name": t.name, "category": t.category, "slots": list(t.slots),
                                 "parent_types": list(t.parent_types), "removed_default": t.removed_default,
                                 "rider_gear": t.rider_gear, "torque": t.torque,
                                 "specs": [{"key": f.key, "kind": f.kind, "label": f.description, "unit": f.unit,
                                            "values": list(f.values)} for f in fields_for(t.code)]}
                                for t in COMPONENT_TYPES.values()],
            "dispositions": [{"code": k, "label": v} for k, v in DISPOSITIONS.items()],
            "tracking_modes": [{"code": k, "label": v} for k, v in TRACKING_MODES.items()],
            "tire_setups": [{"code": k, "label": v} for k, v in TIRE_SETUPS.items()],
            "shifting_types": [{"code": k, "label": v} for k, v in SHIFTING_TYPES.items()],
            "incident_types": [{"code": k, "label": v} for k, v in INCIDENT_TYPES.items()],
            "ride_conditions": [{"code": k, "label": v} for k, v in RIDE_CONDITIONS.items()],
            "actions": [{"code": a.code, "name": a.name, "kind": a.kind, "targets": list(a.targets),
                         "quick": a.quick, "fields": list(a.fields), "outcomes": list(a.outcomes),
                         "unit": a.unit, "limits_source": a.limits_source, "checklist": list(a.checklist),
                         "limits": [{"value": x.value, "outcome": x.outcome, "below": x.below} for x in a.limits]}
                        for a in ACTIONS.values()],
            "profiles": [{"id": p.id, "code": p.code, "name": p.name, "kind": p.kind,
                          "excluded_slots": json.loads(p.excluded_slots_json),
                          "excluded_types": json.loads(p.excluded_types_json), "notes": p.notes}
                         for p in s.scalars(select(UsageProfile).order_by(UsageProfile.id))],
        }

    # ------------------------------------------------------------ overview

    @app.get("/api/overview")
    def overview(s: Session = Depends(db)):
        # retired bikes are not on the overview (Dirk 2026-11-02); Bikes → Retired lists them
        bikes = [_bike_summary(s, b) for b in s.scalars(select(Bike).where(Bike.status != "RETIRED")
                                                       .order_by(Bike.name))]
        recent = rides_svc.list_rides(s, limit=8)
        flagged = [r for r in rides_svc.list_rides(s, limit=500, flagged_only=True) if r["inclusion"] == "INCLUDED"]
        return {"bikes": bikes, "queue": m.queue(s), "chains": m.chain_overview(s), "brakes": m.brake_overview(s),
                "recent_rides": recent, "flagged_rides": flagged[:20], "flagged_count": len(flagged),
                "safety_note": m.SAFETY_NOTE, "demo": demo.is_demo(s),
                "shopping_list": stock.shopping_list(s), "spares": stock.spare_check(s),
                "shopping_items": [r for r in shopping_svc.list_items(s) if r["status"] != "PURCHASED"],
                "open_incidents": incidents_svc.all_incidents(s, open_only=True)}

    # ------------------------------------------------------------ bikes

    @app.get("/api/bikes")
    def bikes(s: Session = Depends(db)):
        attribution = costs_svc.bike_attribution(s)
        return [_bike_summary(s, b, attribution) for b in s.scalars(select(Bike).where(Bike.deleted_at.is_(None))
                                                                    .order_by(Bike.status, Bike.name))]

    @app.post("/api/bikes", status_code=201)
    def create_bike(body: BikeIn, s: Session = Depends(db), op_id: str | None = OpId):
        return run_once(s, op_id, "bike.create", lambda: _bike_summary(s, inv.create_bike(s, **body.model_dump())))

    @app.get("/api/bikes/{bike_id}")
    def bike_detail(bike_id: int, s: Session = Depends(db)):
        b = inv.get_bike(s, bike_id)
        setup = inv.bike_setup(s, b)
        for row in setup:      # each wheel's spokes and broken spokes since lacing
            if row["component_type"] in ("FRONT_WHEEL", "REAR_WHEEL"):
                row["spokes"] = m.spoke_info(s, inv.get_component(s, row["component_id"]))
        return {**_bike_summary(s, b), "setup": setup, "history": inv.bike_installation_history(s, b),
                "queue": m.queue(s, bike_id=b.id, include_ok=True), "brakes": m.brake_overview(s, bike_id=b.id),
                "rides": rides_svc.list_rides(s, bike_id=b.id, limit=20),
                "events": m.events_for(s, bike_id=b.id, limit=20),
                "cost_detail": costs_svc.bike_costs(s, b), "groupset": assemblies.groupset_summary(s, b),
                "history_counts": inv.bike_history_counts(s, b.id), "away": orders_svc.away(s, b.id)}

    @app.get("/api/bikes/{bike_id}/chains")
    def bike_chains(bike_id: int, s: Session = Depends(db)):
        return chains_svc.rotation(s, bike_id)

    @app.post("/api/bikes/{bike_id}/chains/swap")
    def bike_chain_swap(bike_id: int, body: ChainSwapIn, dry_run: bool = False, s: Session = Depends(db),
                        op_id: str | None = OpId):
        def fn():
            ws = ws_svc.begin(s, at=body.at, bike_id=bike_id, title=tr("Chain rotation: swap chain"))
            return {**chains_svc.swap(s, bike_id, to_component_id=body.to_component_id, at=body.at,
                                      work_session_id=ws.id), "work_session_id": ws.id}
        return op(s, op_id, "bike.chain_swap", fn, dry_run)

    @app.post("/api/bikes/{bike_id}/chains/add")
    def bike_chain_add(bike_id: int, body: ChainAddIn, dry_run: bool = False, s: Session = Depends(db),
                       op_id: str | None = OpId):
        return op(s, op_id, "bike.chain_add", lambda: chains_svc.add(s, bike_id, **body.model_dump()), dry_run)

    @app.post("/api/bikes/{bike_id}/chains/wax")
    def bike_chain_wax(bike_id: int, body: ChainWaxIn, dry_run: bool = False, s: Session = Depends(db),
                       op_id: str | None = OpId):
        def fn():
            ws = ws_svc.begin(s, at=body.at, bike_id=bike_id, title=tr("Chain rotation: hot wax chains"))
            return {**chains_svc.wax(s, bike_id, work_session_id=ws.id, **body.model_dump()),
                    "work_session_id": ws.id}
        return op(s, op_id, "bike.chain_wax", fn, dry_run)

    @app.get("/api/bikes/{bike_id}/groupset")
    def bike_groupset(bike_id: int, s: Session = Depends(db)):
        return assemblies.groupset(s, bike_id)

    @app.patch("/api/bikes/{bike_id}")
    def patch_bike(bike_id: int, body: BikePatch, s: Session = Depends(db)):
        return _bike_summary(s, inv.update_bike(s, bike_id, **body.model_dump(exclude_unset=True)))

    @app.put("/api/bikes/{bike_id}/photo")
    async def put_bike_photo(bike_id: int, request: Request, s: Session = Depends(db)):
        """Set or replace the bike's photo (the body is the image: JPEG, PNG or WebP)."""
        data = await request.body()
        return _bike_summary(s, bike_photos.set_photo(s, paths, bike_id, data))

    @app.delete("/api/bikes/{bike_id}/photo")
    def delete_bike_photo(bike_id: int, s: Session = Depends(db)):
        """Take the photo off the bike (the file stays in attachments/)."""
        return _bike_summary(s, bike_photos.clear_photo(s, bike_id))

    @app.get("/api/bikes/{bike_id}/photo")
    def get_bike_photo(bike_id: int, s: Session = Depends(db)):
        f = bike_photos.photo_file(paths, inv.get_bike(s, bike_id))
        if f is None:
            raise NotFound(tr("This bike has no photo"))
        return FileResponse(f, media_type=bike_photos.media_type(f),
                            headers={"Cache-Control": "private, max-age=31536000, immutable"})

    @app.post("/api/bikes/{bike_id}/retire")
    def retire_bike(bike_id: int, body: RetireBikeIn | None = None, s: Session = Depends(db),
                    op_id: str | None = OpId):
        at = body.parts_off_at if body else None

        def fn():
            ws = ws_svc.begin(s, at=at, bike_id=bike_id, title=tr("Retire bike: parts off")) if at else None
            return _bike_summary(s, inv.retire_bike(s, bike_id, parts_off_at=at, work_session_id=ws.id if ws else None))
        return run_once(s, op_id, "bike.retire", fn)

    @app.post("/api/bikes/{bike_id}/restore")
    def restore_bike(bike_id: int, s: Session = Depends(db)):
        return _bike_summary(s, inv.restore_bike(s, bike_id))

    @app.delete("/api/bikes/{bike_id}")
    def delete_bike(bike_id: int, s: Session = Depends(db)):
        return {"deleted": bike_id, "name": inv.delete_bike(s, bike_id)}

    # delete a bike WITH its history (Dirk 2026-11-02, DECISIONS 128): a kept backup first
    @app.get("/api/bikes/{bike_id}/purge-preview")
    def bike_purge_preview(bike_id: int, s: Session = Depends(db)):
        return bike_purge.preview(s, bike_id)

    @app.post("/api/bikes/{bike_id}/purge")
    def bike_purge_now(bike_id: int, body: BikePurgeIn, s: Session = Depends(db)):
        inv.get_bike(s, bike_id)
        if (body.confirm_name or "").strip().lower() != inv.get_bike(s, bike_id).name.strip().lower():
            raise DomainError(tr('Type the bike\'s name "{name}" to delete it for good.', name=inv.get_bike(s, bike_id).name))
        dest = backup.backup_database(paths, f"{backup.KEPT_MARK}bike-delete")
        res = bike_purge.purge(s, bike_id, confirm_name=body.confirm_name, retire_parts=body.retire_parts)
        return {**res, "backup": dest.name if dest else None}

    @app.post("/api/bikes/{bike_id}/starting-usage")
    def bike_start(bike_id: int, body: StartingIn, s: Session = Depends(db)):
        bike = inv.get_bike(s, bike_id)
        old = frames_svc._bike_start(s, bike)
        inv.set_starting_usage(s, bike_id=bike_id, km=body.km, effective=body.effective,
                               is_estimate=body.is_estimate, note=body.note)
        frames_svc.follow_bike_start(s, bike, old)
        return _bike_summary(s, inv.get_bike(s, bike_id))

    @app.post("/api/bikes/{bike_id}/group-wheels")
    def bike_group_wheels(bike_id: int, body: GroupWheelsIn, dry_run: bool = False, s: Session = Depends(db),
                          op_id: str | None = OpId):
        def fn():
            ws = ws_svc.begin(s, at=body.at, bike_id=bike_id, title=tr("Group wheels into a wheelset"))
            return {**inv.group_wheels(s, bike_id, at=body.at, label=body.label, wheelset_id=body.wheelset_id,
                                       work_session_id=ws.id), "work_session_id": ws.id}
        return op(s, op_id, "bike.group_wheels", fn, dry_run)

    # ------------------------------------------------------------ products & components

    @app.get("/api/products")
    def products(component_type: str | None = None, s: Session = Depends(db)):
        q = select(Product).order_by(Product.maker, Product.model)
        if component_type:
            q = q.where(Product.component_type == component_type)
        return [_product(p) for p in s.scalars(q)]

    @app.post("/api/products", status_code=201)
    def create_product(body: ProductIn, s: Session = Depends(db)):
        return _product(inv.create_product(s, **body.model_dump()))

    @app.patch("/api/products/{product_id}")
    def patch_product(product_id: int, body: ProductPatch, s: Session = Depends(db)):
        return _product(inv.update_product(s, product_id, **body.model_dump(exclude_unset=True)))

    @app.get("/api/products/{product_id}/spares")
    def product_spares(product_id: int, s: Session = Depends(db)):
        if not s.get(Product, product_id):
            raise NotFound(tr("Product not found"))
        return stock.product_spares(s, product_id)

    @app.get("/api/components")
    def components(state: str | None = None, component_type: str | None = None, s: Session = Depends(db)):
        q = select(Component).order_by(Component.component_type, Component.label)
        if component_type:
            q = q.where(Component.component_type == component_type)
        rows = [_component_summary(s, c) for c in s.scalars(q)]
        if state:
            rows = [r for r in rows if r["location"]["state"] == state]
        return rows

    @app.post("/api/components", status_code=201)
    def create_component(body: ComponentIn, shopping_item: int | None = None, s: Session = Depends(db),
                         op_id: str | None = OpId):
        data = body.model_dump(exclude={"install", "quantity", "price_is_total", "product_maker", "product_model"})
        if body.install and body.quantity > 1:
            raise DomainError(tr("Several parts at once go to the spares; install them one by one"))

        def fn():
            if data.get("product_id") is None and (body.product_maker or body.product_model):
                prod = product_pick.resolve(s, body.component_type, body.product_maker, body.product_model)
                data["product_id"] = prod.id if prod else None
            created = inv.create_components(s, quantity=body.quantity, price_is_total=body.price_is_total, **data)
            c = created[0]
            if body.install:
                inv.install(s, c.id, **body.install.model_dump())
            if c.component_type == "WHEELSET":     # its front and rear wheel, so tires have somewhere to go
                from bikelog.services import wheels
                for w in created:
                    wheels.ensure_wheels(s, w.id)
            if shopping_item is not None:      # receiving an item of your shopping list (DECISIONS 164)
                shopping_svc.receive(s, shopping_item, on=body.purchase_date, component_id=c.id)
            # the first part as before, plus every part made (several when a quantity was given)
            return {**_component_summary(s, c), "created": [{"id": w.id, "label": w.label} for w in created]}
        return run_once(s, op_id, "component.create", fn)

    # ---- timeline (services/timeline.py): bike and part, filters, CSV export
    def _timeline(s: Session, bike_id: int | None, component_id: int | None, date_from: str | None,
                  date_to: str | None, kinds: str | None, voided: bool) -> dict:
        from bikelog.services import timeline
        args = {"date_from": date_from or None, "date_to": date_to or None,
                "kinds": [k for k in (kinds or "").split(",") if k] or None, "include_voided": voided}
        if bike_id is not None:
            return timeline.bike_timeline(s, bike_id, **args)
        return timeline.component_timeline(s, component_id, **args)

    def _timeline_csv(result: dict, style: str) -> PlainTextResponse:
        from bikelog.services import timeline
        return PlainTextResponse(timeline.to_csv(result, style=style), media_type="text/csv; charset=utf-8",
                                 headers={"Content-Disposition": f'attachment; filename="{timeline.csv_filename(result)}"'})

    @app.get("/api/bikes/{bike_id}/timeline")
    def bike_timeline(bike_id: int, date_from: str | None = Query(None, alias="from"), date_to: str | None = Query(None, alias="to"),
                      kinds: str | None = None, voided: bool = False, s: Session = Depends(db)):
        return _timeline(s, bike_id, None, date_from, date_to, kinds, voided)

    @app.get("/api/bikes/{bike_id}/timeline.csv")
    def bike_timeline_csv(bike_id: int, date_from: str | None = Query(None, alias="from"), date_to: str | None = Query(None, alias="to"),
                          kinds: str | None = None, voided: bool = False, style: str = "excel", s: Session = Depends(db)):
        return _timeline_csv(_timeline(s, bike_id, None, date_from, date_to, kinds, voided), style)

    @app.get("/api/components/{component_id}/timeline")
    def component_timeline(component_id: int, date_from: str | None = Query(None, alias="from"), date_to: str | None = Query(None, alias="to"),
                           kinds: str | None = None, voided: bool = False, s: Session = Depends(db)):
        return _timeline(s, None, component_id, date_from, date_to, kinds, voided)

    @app.get("/api/components/{component_id}/timeline.csv")
    def component_timeline_csv(component_id: int, date_from: str | None = Query(None, alias="from"), date_to: str | None = Query(None, alias="to"),
                               kinds: str | None = None, voided: bool = False, style: str = "excel", s: Session = Depends(db)):
        return _timeline_csv(_timeline(s, None, component_id, date_from, date_to, kinds, voided), style)

    @app.get("/api/components/{component_id}")
    def component_detail(component_id: int, s: Session = Depends(db)):
        c = inv.get_component(s, component_id)
        return {**_component_summary(s, c), "ledger": component_ledger(s, c),
                "history": inv.installation_history(s, c), "service_status": m.component_status(s, c),
                "deletable": inv.can_delete(s, c),
                "rules": [{**m.rule_row(r), "applies": m.rule_applies(s, c, r)}
                          for r in m.effective_rules(s, c, include_disabled=True)],
                "events": m.events_for(s, component_id=c.id),
                "actions": [{"code": a.code, "name": a.name, "quick": a.quick, "fields": list(a.fields),
                             "outcomes": list(a.outcomes), "unit": a.unit, "limits_source": a.limits_source}
                            for a in ACTIONS.values() if action_applies(a, c.component_type)],
                "product_detail": _product(c.product) if c.product else None, "specs": json.loads(c.specs_json or "{}"),
                "dispositions": inv.disposition_history(s, c), "inventory": spares.item_row(s, c, {c.id: m.chain_row(s, c)} if c.component_type == "CHAIN" else None),
                "parts": assemblies.tree(s, c), "groupset_bike_id": assemblies.groupset_bike(s, c),
                "chain": ({**m.chain_row(s, c), "cycles": chains_svc.chain_history(s, c),
                           "wax": chains_svc.wax_applications(s, c)}
                          if c.component_type == "CHAIN" else None),
                "frame_history": frames_svc.frame_history(s, c) if c.component_type in ("FRAME", "FORK") else None,
                "spokes": m.spoke_info(s, c) if c.component_type in ("FRONT_WHEEL", "REAR_WHEEL") else None,
                "tire_tube": wheels_svc.tire_and_tube(s, c) if c.component_type in ("FRONT_WHEEL", "REAR_WHEEL") else None,
                "charging": m.charge_history(s, c),
                "service_orders": orders_svc.for_component(s, c),
                "incident_choices": orders_svc.incident_choices(s, c) if c.status == "ACTIVE" else [],
                "suggested_outcome": COMPONENT_TYPES[c.component_type].removed_default}

    @app.post("/api/components/{component_id}/broken-spokes", status_code=201)
    def broken_spoke_add(component_id: int, body: BrokenSpokeIn, s: Session = Depends(db), op_id: str | None = OpId):
        return run_once(s, op_id, "spoke.broken", lambda: spokes_svc.log_broken(s, component_id, **body.model_dump()))

    @app.post("/api/components/{component_id}/broken-spokes/{group}/replaced")
    def broken_spoke_replaced(component_id: int, group: str, body: SpokeReplacedIn, s: Session = Depends(db),
                              op_id: str | None = OpId):
        return run_once(s, op_id, "spoke.replaced",
                        lambda: spokes_svc.mark_replaced(s, component_id, group, **body.model_dump()))

    @app.post("/api/components/{component_id}/broken-spokes/{group}/remove")
    def broken_spoke_remove(component_id: int, group: str, s: Session = Depends(db)):
        return spokes_svc.remove_broken(s, component_id, group)

    @app.post("/api/components/{component_id}/send-out")
    def send_out(component_id: int, body: SendOutIn, dry_run: bool = False, s: Session = Depends(db),
                 op_id: str | None = OpId):
        return op(s, op_id, "component.send_out",
                  lambda: orders_svc.send_out(s, component_id, **body.model_dump()), dry_run)

    @app.post("/api/service-orders/{order_id}/return")
    def service_return(order_id: int, body: ReturnIn, dry_run: bool = False, s: Session = Depends(db),
                       op_id: str | None = OpId):
        return op(s, op_id, "service_order.return",
                  lambda: orders_svc.return_part(s, order_id, **body.model_dump()), dry_run)

    @app.get("/api/reports/part-life")
    def part_life_report(component_type: str | None = None, s: Session = Depends(db)):
        return part_life.report(s, component_type)

    @app.get("/api/reports/punctures")
    def puncture_report(s: Session = Depends(db)):
        from bikelog.services import punctures
        return punctures.report(s)

    @app.get("/api/service-orders")
    def service_orders_away(bike_id: int | None = None, s: Session = Depends(db)):
        return orders_svc.away(s, bike_id)

    @app.patch("/api/components/{component_id}")
    def patch_component(component_id: int, body: ComponentPatch, s: Session = Depends(db)):
        fields = body.model_dump(exclude_unset=True)
        if "product_maker" in fields or "product_model" in fields:
            maker, model = fields.pop("product_maker", None), fields.pop("product_model", None)
            if "product_id" not in fields:
                prod = product_pick.resolve(s, inv.get_component(s, component_id).component_type, maker, model)
                fields["product_id"] = prod.id if prod else None
        return _component_summary(s, inv.update_component(s, component_id, **fields))

    # brand + model (DECISIONS 149): pick list, and linking name-only parts to a product
    @app.get("/api/product-choices")
    def product_choices(component_type: str, s: Session = Depends(db)):
        return product_pick.choices(s, component_type)

    @app.get("/api/product-suggest")
    def product_suggest(component_type: str, name: str, s: Session = Depends(db)):
        return product_pick.suggest_for(s, component_type, name)

    @app.get("/api/components-without-product")
    def components_without_product(s: Session = Depends(db)):
        return product_pick.unlinked(s)

    @app.post("/api/components-without-product/link")
    def link_products(body: LinkProductsIn, s: Session = Depends(db), op_id: str | None = OpId):
        return op(s, op_id, "component.link_products",
                  lambda: product_pick.link_many(s, [ln.model_dump() for ln in body.links]))

    @app.delete("/api/components/{component_id}")
    def delete_component(component_id: int, s: Session = Depends(db)):
        inv.delete_component(s, component_id)
        return {"deleted": component_id}

    @app.post("/api/components/{component_id}/install")
    def install(component_id: int, body: InstallIn, dry_run: bool = False, s: Session = Depends(db),
                op_id: str | None = OpId):
        def fn():
            ws = ws_svc.begin(s, at=body.at, bike_id=body.bike_id, title=tr("Install"))
            inst = inv.install(s, component_id, work_session_id=ws.id, **body.model_dump())
            return {"installation_id": inst.id, "work_session_id": ws.id}
        return op(s, op_id, "component.install", fn, dry_run)

    @app.post("/api/components/{component_id}/remove")
    def remove(component_id: int, body: RemoveIn, dry_run: bool = False, s: Session = Depends(db),
               op_id: str | None = OpId):
        def fn():
            loc = inv.location(s, inv.get_component(s, component_id))
            ws = ws_svc.begin(s, at=body.at, bike_id=loc.get("bike_id"), title=tr("Remove"))
            inst = inv.remove(s, component_id, work_session_id=ws.id, **body.model_dump())
            return {"installation_id": inst.id, "work_session_id": ws.id}
        return op(s, op_id, "component.remove", fn, dry_run)

    @app.get("/api/components/{component_id}/replace-options")
    def replace_options(component_id: int, s: Session = Depends(db)):
        return spares.replace_options(s, component_id)

    @app.post("/api/components/{component_id}/replace")
    def replace(component_id: int, body: ReplaceIn, dry_run: bool = False, s: Session = Depends(db),
                op_id: str | None = OpId):
        data = body.model_dump(exclude={"session_notes", "new"})
        if body.new is not None:
            data["new"] = body.new.model_dump(exclude_none=True)

        def fn():
            comp = inv.get_component(s, component_id)
            loc = inv.location(s, comp)
            ws = ws_svc.begin(s, at=body.at, bike_id=loc.get("bike_id"), title=tr("Replace {label}", label=comp.label),
                              notes=body.session_notes)
            return {**inv.replace(s, component_id, work_session_id=ws.id, **data), "work_session_id": ws.id}
        return op(s, op_id, "component.replace", fn, dry_run)

    @app.get("/api/components/{component_id}/move-targets")
    def move_targets(component_id: int, s: Session = Depends(db)):
        return spares.move_targets(s, component_id)

    @app.post("/api/components/{component_id}/move")
    def move(component_id: int, body: MoveIn, dry_run: bool = False, s: Session = Depends(db),
             op_id: str | None = OpId):
        def fn():
            comp = inv.get_component(s, component_id)
            ws = ws_svc.begin(s, at=body.at, bike_id=inv.location(s, comp).get("bike_id"), title=tr("Move {label}", label=comp.label))
            return {**inv.move(s, component_id, work_session_id=ws.id, **body.model_dump()), "work_session_id": ws.id}
        return op(s, op_id, "component.move", fn, dry_run)

    @app.post("/api/components/{component_id}/disposition")
    def disposition(component_id: int, body: DispositionIn, s: Session = Depends(db), op_id: str | None = OpId):
        def fn():
            ws = ws_svc.begin(s, at=body.on, title=tr("Inventory update"))
            inv.set_disposition(s, component_id, body.disposition, on=body.on, note=body.note, work_session_id=ws.id)
            return {**_component_summary(s, inv.get_component(s, component_id)), "work_session_id": ws.id}
        return op(s, op_id, "component.disposition", fn)

    @app.post("/api/components/{component_id}/retire")
    def retire(component_id: int, body: RetireIn, s: Session = Depends(db)):
        ws = ws_svc.begin(s, at=body.on, title=tr("Retire"))
        return _component_summary(s, inv.retire_component(s, component_id, work_session_id=ws.id, **body.model_dump()))

    @app.post("/api/components/{component_id}/starting-usage")
    def comp_start(component_id: int, body: StartingIn, dry_run: bool = False, s: Session = Depends(db)):
        return op(s, None, "component.starting", lambda: {"id": inv.set_starting_usage(
            s, component_id=component_id, km=body.km, effective=body.effective, is_estimate=body.is_estimate,
            note=body.note).id}, dry_run)

    @app.post("/api/components/{component_id}/correction")
    def comp_correction(component_id: int, body: CorrectionIn, dry_run: bool = False, s: Session = Depends(db)):
        inv.get_component(s, component_id)
        return op(s, None, "component.correction",
                  lambda: {"id": inv.add_correction(s, component_id, **body.model_dump()).id}, dry_run)

    @app.post("/api/components/{component_id}/rules", status_code=201)
    def comp_rule(component_id: int, body: ComponentRuleIn, s: Session = Depends(db)):
        data = body.model_dump(exclude_unset=True)
        return m.rule_row(m.set_component_rule(s, component_id, **data))

    @app.post("/api/installations/{installation_id}/void")
    def void_installation(installation_id: int, body: VoidIn, dry_run: bool = False, s: Session = Depends(db)):
        return op(s, None, "installation.void",
                  lambda: {"id": inv.void_installation(s, installation_id, body.reason).id}, dry_run)

    @app.post("/api/installations/{installation_id}/correct")
    def correct_installation(installation_id: int, body: InstallCorrectIn, dry_run: bool = False,
                             s: Session = Depends(db)):
        return op(s, None, "installation.correct",
                  lambda: {"id": inv.correct_installation(s, installation_id, **body.model_dump()).id}, dry_run)

    # ------------------------------------------------------------ rides

    @app.get("/api/rides")
    def list_rides(bike_id: int | None = None, flagged: bool = False, include_excluded: bool = True,
                   view: str = "all", unassigned: bool = False,
                   limit: int = Query(200, le=1000), offset: int = 0, s: Session = Depends(db)):
        if view not in ("all", "active", "removed"):
            raise DomainError(tr("view must be all, active or removed"))
        rows = rides_svc.list_rides(s, bike_id=bike_id, flagged_only=flagged, include_excluded=include_excluded,
                                    limit=limit, offset=offset, view=view, unassigned=unassigned)
        return rows

    @app.post("/api/rides/assign-bike")
    def assign_bike(body: AssignBikeIn, dry_run: bool = False, s: Session = Depends(db), op_id: str | None = OpId):
        return op(s, op_id, "ride.assign_bike", lambda: rides_svc.assign_bike(s, body.ride_ids, body.bike_id), dry_run)

    @app.post("/api/rides/remove")
    def remove_rides(body: RideIdsIn, dry_run: bool = False, s: Session = Depends(db), op_id: str | None = OpId):
        return op(s, op_id, "ride.remove_many",
                  lambda: rides_svc.remove_rides(s, body.ride_ids, body.reason or "removed by user"), dry_run)

    @app.post("/api/rides/restore")
    def restore_rides(body: RideIdsIn, dry_run: bool = False, s: Session = Depends(db), op_id: str | None = OpId):
        return op(s, op_id, "ride.restore_many", lambda: rides_svc.restore_rides(s, body.ride_ids), dry_run)

    @app.post("/api/rides", status_code=201)
    def add_ride(body: RideIn, s: Session = Depends(db), op_id: str | None = OpId):
        return op(s, op_id, "ride.add", lambda: rides_svc.ride_row(s, rides_svc.add_manual_ride(s, **body.model_dump())))

    @app.get("/api/rides/{ride_id}")
    def ride_detail(ride_id: int, s: Session = Depends(db)):
        return rides_svc.ride_detail(s, rides_svc.get_ride(s, ride_id))

    @app.patch("/api/rides/{ride_id}")
    def edit_ride(ride_id: int, body: RidePatch, dry_run: bool = False, s: Session = Depends(db),
                  op_id: str | None = OpId):
        changes = body.model_dump(exclude_unset=True)
        return op(s, op_id, "ride.edit", lambda: rides_svc.ride_row(s, rides_svc.edit_ride(s, ride_id, changes)), dry_run)

    @app.post("/api/rides/{ride_id}/exclude")
    def exclude(ride_id: int, body: ExcludeIn, dry_run: bool = False, s: Session = Depends(db),
                op_id: str | None = OpId):
        return op(s, op_id, "ride.exclude",
                  lambda: rides_svc.ride_row(s, rides_svc.exclude_ride(s, ride_id, body.reason)), dry_run)

    @app.post("/api/rides/{ride_id}/restore")
    def restore(ride_id: int, dry_run: bool = False, s: Session = Depends(db), op_id: str | None = OpId):
        return op(s, op_id, "ride.restore", lambda: rides_svc.ride_row(s, rides_svc.restore_ride(s, ride_id)), dry_run)

    @app.put("/api/rides/{ride_id}/equipment/{slot}")
    def set_equipment(ride_id: int, slot: str, body: EquipmentIn, dry_run: bool = False, s: Session = Depends(db)):
        return op(s, None, "ride.equipment", lambda: rides_svc.ride_detail(
            s, rides_svc.set_equipment(s, ride_id, slot, body.component_id, body.note)), dry_run)

    @app.delete("/api/rides/{ride_id}/equipment/{slot}")
    def clear_equipment(ride_id: int, slot: str, dry_run: bool = False, s: Session = Depends(db)):
        return op(s, None, "ride.equipment.clear",
                  lambda: rides_svc.ride_detail(s, rides_svc.clear_equipment(s, ride_id, slot)), dry_run)

    # ------------------------------------------------------------ maintenance

    @app.get("/api/maintenance/queue")
    def queue(bike_id: int | None = None, include_ok: bool = False, s: Session = Depends(db)):
        return m.queue(s, bike_id=bike_id, include_ok=include_ok)

    @app.get("/api/maintenance/events")
    def events(component_id: int | None = None, bike_id: int | None = None, limit: int = 200,
               s: Session = Depends(db)):
        return m.events_for(s, component_id=component_id, bike_id=bike_id, limit=limit)

    @app.get("/api/maintenance/candidates")
    def candidates(bike_id: int, action_code: str, s: Session = Depends(db)):
        return m.installed_parts_for_action(s, bike_id, action_code)

    @app.post("/api/maintenance/events", status_code=201)
    def log_event(body: EventIn, s: Session = Depends(db), op_id: str | None = OpId):
        data = body.model_dump(exclude={"component_ids"})

        def fn():
            ws = ws_svc.begin(s, at=body.at, bike_id=body.bike_id, title=ACTIONS.get(body.action_code).name
                              if body.action_code in ACTIONS else None)
            if body.component_ids:
                data.pop("component_id")
                data.pop("bike_id")
                evs = m.log_batch(s, component_ids=body.component_ids, work_session_id=ws.id, **data)
            else:
                evs = [m.log_event(s, work_session_id=ws.id, **data)]
            ids = [e.id for e in evs]
            return {"event_ids": ids, "work_session_id": ws.id,
                    "status": [m.component_status(s, inv.get_component(s, e.component_id))
                               for e in evs if e.component_id]}
        return run_once(s, op_id, "maintenance.log", fn)

    @app.post("/api/maintenance/events/{event_id}/void")
    def void_event(event_id: int, body: VoidIn, s: Session = Depends(db)):
        e = m.void_event(s, event_id, body.reason)
        return {"id": e.id, "voided": True}

    @app.delete("/api/maintenance/events/{event_id}")
    def delete_event(event_id: int, s: Session = Depends(db)):
        """Delete = remove from the log (voided, restorable); nothing is erased."""
        e = m.void_event(s, event_id, "deleted")
        return {"id": e.id, "voided": True}

    @app.post("/api/maintenance/events/{event_id}/restore")
    def restore_event(event_id: int, s: Session = Depends(db)):
        e = m.restore_event(s, event_id)
        return {"id": e.id, "voided": False}

    @app.patch("/api/maintenance/events/{event_id}")
    def patch_event(event_id: int, body: EventPatch, s: Session = Depends(db)):
        e = m.update_event(s, event_id, **body.model_dump(exclude_unset=True))
        return {"id": e.id, "performed_at": e.performed_at}

    @app.post("/api/maintenance/snooze", status_code=201)
    def snooze(body: SnoozeIn, s: Session = Depends(db)):
        sn = m.snooze(s, **body.model_dump())
        return {"id": sn.id, "until_date": sn.until_date, "until_km": sn.until_km}

    @app.delete("/api/maintenance/snooze/{snooze_id}")
    def unsnooze(snooze_id: int, s: Session = Depends(db)):
        m.unsnooze(s, snooze_id)
        return {"id": snooze_id, "cleared": True}

    @app.get("/api/rules")
    def rules(s: Session = Depends(db)):
        # type defaults (Settings → Maintenance rules). Read only, nothing is calculated differently (Phase 6,
        # decision 3, DECISIONS 169): each row also says what Bike Log itself started with ("original", None for
        # a rule that is not in the catalog) and lists the parts and bikes that have their own value.
        from bikelog.catalog import DEFAULT_RULES
        originals = {(d.component_type, d.rule_code): d for d in DEFAULT_RULES}
        overrides: dict[str, list[dict]] = {}
        for r in s.scalars(select(ServiceRule).where(ServiceRule.component_type.is_(None)).order_by(ServiceRule.id)):
            row = m.rule_row(r)
            if r.component_id is not None:
                c = s.get(Component, r.component_id)
                row |= {"scope": "PART", "target_name": c.label if c else None,
                        "target_type": c.component_type if c else None,
                        "retired": bool(c and c.status == "RETIRED")}
            else:
                b = s.get(Bike, r.bike_id)
                row |= {"scope": "BIKE", "target_name": b.name if b else None, "target_type": "BIKE",
                        "retired": bool(b and b.status != "ACTIVE")}
            overrides.setdefault(r.rule_code, []).append(row)
        counts = dict(s.execute(select(Component.component_type, func.count()).where(Component.status == "ACTIVE")
                                .group_by(Component.component_type)).all())
        out = []
        for r in s.scalars(select(ServiceRule).where(ServiceRule.component_type.is_not(None))
                           .order_by(ServiceRule.component_type, ServiceRule.rule_code)):
            scope = "BIKE" if r.component_type == "BIKE" else "PART"
            own = [o for o in overrides.get(r.rule_code, [])
                   if o["scope"] == scope and (scope == "BIKE" or o["target_type"] == r.component_type)]
            d = originals.get((r.component_type, r.rule_code))
            original = None if d is None else {
                k: getattr(d, k) for k in ("trigger", "interval_km", "interval_months", "interval_hours",
                                           "interval_count", "window_min_km", "window_max_km", "after_top_up_km",
                                           "warn_km", "warn_days", "warn_hours", "active")}
            if r.component_type == "BIKE":
                n_targets = s.scalar(select(func.count()).select_from(Bike).where(Bike.status == "ACTIVE")) or 0
            else:
                n_targets = counts.get(r.component_type, 0)
            own_active = sum(1 for o in own if not o["retired"])
            out.append({**m.rule_row(r), "own_values": len(overrides.get(r.rule_code, [])), "original": original,
                        "overrides": own, "uses_default": max(n_targets - own_active, 0)})
        return out

    @app.get("/api/bikes/{bike_id}/rules")
    def bike_rules(bike_id: int, s: Session = Depends(db)):
        b = inv.get_bike(s, bike_id)
        return [{**m.rule_row(r), "status": m.bike_rule_status(s, b, r)}
                for r in m.effective_bike_rules(s, b, include_disabled=True)]

    @app.patch("/api/bikes/{bike_id}/rules/{rule_code}")
    def patch_bike_rule(bike_id: int, rule_code: str, body: RulePatch, s: Session = Depends(db)):
        return m.rule_row(m.set_bike_rule(s, bike_id, rule_code, **body.model_dump(exclude_unset=True)))

    @app.patch("/api/rules/{rule_id}")
    def patch_rule(rule_id: int, body: RulePatch, s: Session = Depends(db)):
        return m.rule_row(m.update_rule(s, rule_id, **body.model_dump(exclude_unset=True)))

    @app.get("/api/chains")
    def chains(s: Session = Depends(db)):
        return m.chain_overview(s)

    @app.get("/api/brakes")
    def brakes(bike_id: int | None = None, s: Session = Depends(db)):
        return m.brake_overview(s, bike_id=bike_id)

    @app.get("/api/consumables")
    def consumables(s: Session = Depends(db)):
        return m.consumable_stock(s)

    @app.post("/api/consumables", status_code=201)
    def add_consumable(body: ConsumableIn, s: Session = Depends(db), op_id: str | None = OpId):
        def fn():
            c = stock.add_consumable(s, **body.model_dump())
            return {"id": c.id, "name": c.name, "unit": c.unit, "unit_note": c.unit_note}
        return run_once(s, op_id, "stock.create", fn)

    @app.patch("/api/consumables/{consumable_id}")
    def patch_consumable(consumable_id: int, body: ConsumablePatch, s: Session = Depends(db)):
        c = stock.update_consumable(s, consumable_id, **body.model_dump(exclude_unset=True))
        return {"id": c.id, "name": c.name}

    @app.get("/api/consumables/{consumable_id}/txns")
    def consumable_txns(consumable_id: int, s: Session = Depends(db)):
        return stock.txn_history(s, consumable_id)

    @app.post("/api/consumables/{consumable_id}/txn", status_code=201)
    def consumable_txn(consumable_id: int, body: TxnIn, shopping_item: int | None = None, s: Session = Depends(db),
                       op_id: str | None = OpId):
        def fn():
            ws = ws_svc.begin(s, at=body.on, title={"PURCHASE": tr("Purchase"), "RETURN": tr("Return to shop"),
                                                   "ADJUST": tr("Stock correction"), "USE": tr("Used supplies")}
                              .get(body.kind, tr("Stock")))
            t = stock.consumable_txn(s, consumable_id, work_session_id=ws.id, **body.model_dump())
            if shopping_item is not None:      # receiving an item of your shopping list (DECISIONS 164)
                if body.kind != "PURCHASE":
                    raise DomainError(tr("Only a purchase can receive a shopping list item"))
                shopping_svc.receive(s, shopping_item, on=body.on, txn_id=t.id)
            return {"id": t.id, "work_session_id": ws.id}
        return run_once(s, op_id, "stock.txn", fn)

    @app.post("/api/consumables/{consumable_id}/install")
    def install_from_stock(consumable_id: int, body: StockInstallIn, dry_run: bool = False,
                           s: Session = Depends(db), op_id: str | None = OpId):
        def fn():
            ws = ws_svc.begin(s, at=body.at, bike_id=body.bike_id, title=tr("Install from stock"))
            comp = stock.draw_component(s, consumable_id, on=body.at, label=body.label, work_session_id=ws.id)
            inst = inv.install(s, comp.id, at=body.at, bike_id=body.bike_id,
                               parent_component_id=body.parent_component_id, slot=body.slot, work_session_id=ws.id)
            return {"component_id": comp.id, "label": comp.label, "installation_id": inst.id, "work_session_id": ws.id}
        return op(s, op_id, "stock.install", fn, dry_run)

    @app.get("/api/inventory")
    def inventory_view(s: Session = Depends(db)):
        return spares.inventory(s)

    @app.get("/api/spares/check")
    def spares_check(s: Session = Depends(db)):
        return stock.spare_check(s)

    # pick lists (shops), DECISIONS 106
    @app.get("/api/lists")
    def lists(s: Session = Depends(db)):
        return picklists.overview(s)

    @app.get("/api/lists/{code}")
    def list_names(code: str, s: Session = Depends(db)):
        return picklists.names(s, code)

    @app.post("/api/lists/{code}", status_code=201)
    def list_add(code: str, body: ListItemIn, s: Session = Depends(db)):
        return picklists.add(s, code, body.name)

    @app.patch("/api/lists/items/{item_id}")
    def list_patch(item_id: int, body: ListItemPatch, s: Session = Depends(db)):
        row = None
        if body.name is not None:
            row = picklists.rename(s, item_id, body.name)
        if body.hidden is not None:
            row = picklists.set_hidden(s, item_id, body.hidden)
        if row is None:
            raise DomainError(tr("Nothing to change"))
        return row

    @app.post("/api/lists/items/{item_id}/merge")
    def list_merge(item_id: int, body: ListMergeIn, s: Session = Depends(db)):
        return picklists.merge(s, item_id, body.into_id)

    @app.get("/api/shopping-list")
    def shopping_list(s: Session = Depends(db)):
        return stock.shopping_list(s)

    # ---- shopping list items you add yourself (DECISIONS 164)
    @app.get("/api/shopping-items")
    def shopping_items(purchased_since: str | None = None, s: Session = Depends(db)):
        return shopping_svc.list_items(s, purchased_since)

    @app.post("/api/shopping-items", status_code=201)
    def add_shopping_item(body: ShoppingItemIn, s: Session = Depends(db), op_id: str | None = OpId):
        return run_once(s, op_id, "shopping.create", lambda: shopping_svc.row(s, shopping_svc.create(s, **body.model_dump())))

    @app.patch("/api/shopping-items/{item_id}")
    def patch_shopping_item(item_id: int, body: ShoppingItemPatch, s: Session = Depends(db)):
        data = body.model_dump(exclude_unset=True)
        new_status, on = data.pop("status", None), data.pop("on", None)
        it = shopping_svc.update(s, item_id, **data) if data else None
        if new_status:
            it = shopping_svc.set_status(s, item_id, new_status, on)
        return shopping_svc.row(s, it or shopping_svc._get(s, item_id))

    @app.delete("/api/shopping-items/{item_id}")
    def remove_shopping_item(item_id: int, s: Session = Depends(db)):
        shopping_svc.void(s, item_id)
        return {"ok": True}

    @app.post("/api/products/{product_id}/compatibility")
    def product_compat(product_id: int, body: CompatIn, s: Session = Depends(db)):
        if not s.get(Product, product_id):
            raise DomainError(tr("Product not found"))
        inv.get_bike(s, body.bike_id)
        return spares.set_compatibility(s, product_id, body.bike_id, body.verified, body.note)

    @app.get("/api/journal")
    def journal_list(bike_id: int | None = None, component_id: int | None = None, ride_id: int | None = None,
                     include_voided: bool = False, s: Session = Depends(db)):
        return journal.entries(s, bike_id=bike_id, component_id=component_id, ride_id=ride_id,
                               include_voided=include_voided)

    @app.get("/api/incidents")
    def incident_list(bike_id: int | None = None, component_id: int | None = None, incident_type: str | None = None,
                      open_only: bool = False, s: Session = Depends(db)):
        return incidents_svc.all_incidents(s, bike_id=bike_id, component_id=component_id,
                                           incident_type=incident_type, open_only=open_only)

    @app.get("/api/rides/{ride_id}/incidents")
    def ride_incident_list(ride_id: int, s: Session = Depends(db)):
        return {"incidents": incidents_svc.ride_incidents(s, ride_id),
                "choices": incidents_svc.all_choices(s, ride_id)}

    @app.get("/api/bikes/{bike_id}/incidents")
    def bike_incident_list(bike_id: int, s: Session = Depends(db)):
        inv.get_bike(s, bike_id)
        return incidents_svc.bike_incidents(s, bike_id)

    @app.post("/api/rides/{ride_id}/incidents", status_code=201)
    def ride_incident_add(ride_id: int, body: IncidentIn, s: Session = Depends(db), op_id: str | None = OpId):
        return run_once(s, op_id, "incident.add", lambda: {"group": incidents_svc.log(s, ride_id, **body.model_dump())})

    @app.patch("/api/incidents/{group}")
    def incident_edit(group: str, body: IncidentPatch, s: Session = Depends(db)):
        given = body.model_dump(exclude_unset=True)
        return {"group": incidents_svc.update(s, group, **given, fields=set(given))}

    @app.post("/api/incidents/{group}/remove")
    def incident_remove(group: str, s: Session = Depends(db)):
        incidents_svc.remove(s, group)
        return {"group": group, "removed": True}

    @app.post("/api/incidents/{group}/restore")
    def incident_restore(group: str, s: Session = Depends(db)):
        incidents_svc.restore(s, group)
        return {"group": group, "removed": False}

    @app.get("/api/mount-targets")
    def mount_targets(component_type: str, bike_id: int | None = None, under: int | None = None,
                      s: Session = Depends(db)):
        if under is not None and bike_id is None:
            # a part on a bike: its wheels are listed under that bike; a stored one under "not on a bike"
            bike_id = inv.location(s, inv.get_component(s, under)).get("bike_id")
        return spares.mount_targets(s, component_type, bike_id, under)

    @app.get("/api/incidents/{group}/fix-options")
    def incident_fix_options(group: str, s: Session = Depends(db)):
        return repairs_svc.fix_options(s, group)

    @app.post("/api/incidents/{group}/fix")
    def incident_fix(group: str, body: FixIn, s: Session = Depends(db), op_id: str | None = OpId):
        return run_once(s, op_id, "incident.fix", lambda: repairs_svc.fix(
            s, group, at=body.at, note=body.note, parts=[p.model_dump() for p in body.parts]))

    @app.post("/api/incidents/{group}/undo-fix")
    def incident_undo_fix(group: str, s: Session = Depends(db)):
        return repairs_svc.undo_fix(s, group)

    @app.get("/api/bikes/{bike_id}/position-options")
    def bike_position_options(bike_id: int, wheel: str, damage: str = "TUBE", s: Session = Depends(db)):
        inv.get_bike(s, bike_id)
        if wheel not in repairs_svc.WHEEL_NAMES or damage not in repairs_svc.DAMAGE_TYPES:
            raise DomainError(tr("wheel must be FRONT_WHEEL or REAR_WHEEL, damage TUBE or TIRE"))
        return repairs_svc.position_options(s, bike_id, wheel, damage)

    @app.post("/api/bikes/{bike_id}/swap-position")
    def bike_swap_position(bike_id: int, body: PositionSwapIn, s: Session = Depends(db), op_id: str | None = OpId):
        def go():
            b = inv.get_bike(s, bike_id)
            if body.wheel not in repairs_svc.WHEEL_NAMES or body.damage not in repairs_svc.DAMAGE_TYPES:
                raise DomainError(tr("wheel must be FRONT_WHEEL or REAR_WHEEL, damage TUBE or TIRE"))
            what = "tube" if body.damage == "TUBE" else "tire"
            w = ws_svc.begin(s, at=body.at, bike_id=b.id, title=tr("Swap tube") if what == "tube" else tr("Swap tire"))
            text = repairs_svc.replace_at_position(s, bike_id=b.id, wheel=body.wheel, damage=body.damage, at=body.at,
                                                   source=body.source, work_session_id=w.id, reason=f"swap {what}")
            return {"work_session_id": w.id, "text": f"{repairs_svc.WHEEL_NAMES[body.wheel].capitalize()} {what}: {text}"}
        return run_once(s, op_id, "position.swap", go)

    @app.post("/api/bikes/{bike_id}/rotate-tires")
    def bike_rotate_tires(bike_id: int, body: RotateTiresIn, s: Session = Depends(db), op_id: str | None = OpId):
        """Front tire to the rear (or back), the tire there comes off, a new one goes on: one work session."""
        def go():
            b = inv.get_bike(s, bike_id)
            w = ws_svc.begin(s, at=body.at, bike_id=b.id, title=tr("Rotate tires"))
            text = repairs_svc.rotate_tires(s, bike_id=b.id, move_from=body.move_from, at=body.at, source=body.source,
                                            old_outcome=body.old_outcome, work_session_id=w.id, reason=body.reason)
            return {"work_session_id": w.id, "text": text}
        return run_once(s, op_id, "tires.rotate", go)

    @app.post("/api/journal", status_code=201)
    def journal_add(body: JournalIn, s: Session = Depends(db), op_id: str | None = OpId):
        return run_once(s, op_id, "journal.add", lambda: journal.row(s, journal.add(s, **body.model_dump())))

    @app.patch("/api/journal/{entry_id}")
    def journal_edit(entry_id: int, body: JournalPatch, s: Session = Depends(db)):
        return journal.row(s, journal.update(s, entry_id, **body.model_dump(exclude_unset=True)))

    @app.post("/api/journal/{entry_id}/void")
    def journal_void(entry_id: int, body: VoidIn, s: Session = Depends(db)):
        return journal.row(s, journal.void(s, entry_id, body.reason))

    @app.get("/api/groupsets")
    def groupset_templates():
        return groupsets.list_templates()

    @app.post("/api/groupsets/{code}/plan")
    def groupset_plan(code: str, body: GroupsetPlanIn, s: Session = Depends(db)):
        return groupsets.plan(s, code, **body.model_dump())

    @app.post("/api/groupsets/{code}/import")
    def groupset_import(code: str, body: GroupsetImportIn, dry_run: bool = False, s: Session = Depends(db),
                        op_id: str | None = OpId):
        def fn():
            name = groupsets.get_template(code)["name"]
            ws = ws_svc.begin(s, at=body.at, bike_id=body.bike_id, title=tr("Add groupset {name}", name=name), notes=body.notes)
            return groupsets.import_groupset(s, code, work_session_id=ws.id, **body.model_dump())
        return op(s, op_id, "groupset.import", fn, dry_run)

    # ------------------------------------------------------------ purchase bundles (e.g. a groupset)

    @app.get("/api/bundles")
    def bundles_list(bike_id: int | None = None, include_voided: bool = False, s: Session = Depends(db)):
        return bundles_svc.list_rows(s, bike_id=bike_id, include_voided=include_voided)

    @app.get("/api/bundles/candidates")
    def bundle_candidates(bike_id: int | None = None, s: Session = Depends(db)):
        return bundles_svc.candidates(s, bike_id=bike_id)

    @app.get("/api/bundles/{bundle_id}")
    def bundle_detail(bundle_id: int, s: Session = Depends(db)):
        return bundles_svc.row(s, bundles_svc.get(s, bundle_id))

    @app.post("/api/bundles", status_code=201)
    def bundle_create(body: BundleIn, s: Session = Depends(db), op_id: str | None = OpId):
        return op(s, op_id, "bundle.create",
                  lambda: bundles_svc.row(s, bundles_svc.create(s, **body.model_dump())))

    @app.patch("/api/bundles/{bundle_id}")
    def bundle_patch(bundle_id: int, body: BundlePatch, s: Session = Depends(db)):
        return bundles_svc.row(s, bundles_svc.update(s, bundle_id, **body.model_dump(exclude_unset=True)))

    @app.post("/api/bundles/{bundle_id}/members")
    def bundle_add(bundle_id: int, body: BundleMembersIn, s: Session = Depends(db)):
        return bundles_svc.row(s, bundles_svc.add_members(s, bundle_id, body.component_ids))

    @app.delete("/api/bundles/{bundle_id}/members/{component_id}")
    def bundle_remove(bundle_id: int, component_id: int, s: Session = Depends(db)):
        return bundles_svc.row(s, bundles_svc.remove_member(s, bundle_id, component_id))

    @app.post("/api/bundles/{bundle_id}/void")
    def bundle_void(bundle_id: int, body: VoidIn, s: Session = Depends(db)):
        return bundles_svc.row(s, bundles_svc.void(s, bundle_id, body.reason))

    @app.get("/api/work-sessions")
    def work_sessions(limit: int = 50, s: Session = Depends(db)):
        return ws_svc.recent(s, limit=limit)

    @app.get("/api/work-sessions/{ws_id}")
    def work_session(ws_id: int, s: Session = Depends(db)):
        return ws_svc.summary(s, ws_id)

    @app.post("/api/work-sessions/{ws_id}/undo")
    def undo_session(ws_id: int, body: UndoIn, dry_run: bool = False, s: Session = Depends(db),
                     op_id: str | None = OpId):
        return op(s, op_id, "worksession.undo", lambda: ws_svc.undo(s, ws_id, body.reason), dry_run)

    @app.post("/api/profiles", status_code=201)
    def add_profile(body: ProfileIn, s: Session = Depends(db)):
        if s.scalar(select(UsageProfile).where(UsageProfile.code == body.code)):
            raise DomainError(tr("Profile {code} exists", code=body.code))
        p = UsageProfile(code=body.code, name=body.name, kind="TRAINER",
                         excluded_slots_json=json.dumps(body.excluded_slots),
                         excluded_types_json=json.dumps(body.excluded_types), notes=body.notes)
        s.add(p)
        s.flush()
        return {"id": p.id, "code": p.code}

    # ------------------------------------------------------------ imports, settings, data

    @app.post("/api/imports/csv")
    async def import_csv(request: Request, file_name: str | None = None):
        content = await request.body()
        if not content:
            raise DomainError(tr("Empty upload"))
        if len(content) > 20_000_000:
            raise DomainError(tr("File too large (max 20 MB)"))
        from starlette.concurrency import run_in_threadpool
        res = await run_in_threadpool(imports.run_csv_import, factory, content, file_name=file_name)
        log.info("CSV import %s: %s", file_name or "(upload)", res.get("counts"))
        return res

    @app.get("/api/product-templates")
    def product_templates():
        return product_import.templates()

    @app.get("/api/product-templates/instructions.md", response_class=PlainTextResponse)
    def product_template_instructions():
        return PlainTextResponse(product_import.agent_instructions(), media_type="text/markdown",
                                 headers={"Content-Disposition": 'attachment; filename="bikelog-import-instructions.md"'})

    @app.get("/api/product-templates/{component_type}/{kind}")
    def product_template(component_type: str, kind: str):
        if kind not in ("schema", "example"):
            raise DomainError(tr("Ask for 'schema' or 'example'"))
        doc = (product_import.schema if kind == "schema" else product_import.example)(component_type)
        name = f"{component_type.lower()}.{kind}.json"
        return JSONResponse(doc, headers={"Content-Disposition": f'attachment; filename="{name}"'})

    @app.post("/api/imports/products")
    async def import_products(request: Request, dry_run: bool = False):
        content = await request.body()
        if not content:
            raise DomainError(tr("Empty upload"))
        if len(content) > 5_000_000:
            raise DomainError(tr("File too large (max 5 MB)"))
        from starlette.concurrency import run_in_threadpool
        res = await run_in_threadpool(product_import.run_import, factory, content, dry_run=dry_run)
        if not dry_run:
            log.info("JSON product import: %s; %d errors", res.get("counts"), len(res.get("errors") or []))
        return res

    @app.get("/api/imports")
    def import_batches(s: Session = Depends(db)):
        return imports.list_batches(s)

    @app.get("/api/imports/template", response_class=PlainTextResponse)
    def import_template():
        return PlainTextResponse(imports.CSV_TEMPLATE, media_type="text/csv",
                                 headers={"Content-Disposition": 'attachment; filename="bikelog-rides-template.csv"'})

    @app.get("/api/strava/status")
    def strava_status(request: Request, s: Session = Depends(db)):
        return {**strava_web.status(s), "callback_domain": urllib.parse.urlsplit(base_url(request)).hostname,
                "server": server is not None}

    @app.put("/api/strava/credentials")
    def strava_credentials(body: StravaCredentialsIn):
        return strava_web.save_credentials(body.client_id, body.client_secret)

    @app.delete("/api/strava/credentials")
    def strava_forget_credentials():
        return strava_web.forget_credentials()

    @app.post("/api/strava/connect")
    def strava_connect(request: Request):
        base = base_url(request)
        return {"authorize_url": strava_web.start_connect(base), "redirect_uri": strava_web.redirect_uri(base)}

    @app.get("/api/strava/callback")
    def strava_callback(request: Request, state: str | None = None, code: str | None = None,
                        scope: str | None = None, error: str | None = None):
        import urllib.parse

        from fastapi.responses import RedirectResponse

        from bikelog.connectors.strava.client import StravaError
        back = (server.public_url if server is not None else f"http://127.0.0.1:{request.url.port or 80}") + "/#/settings"
        try:
            res = strava_web.finish_connect(state=state, code=code, scope=scope, error=error)
            q = {"strava": "connected", "private": "1" if res["private_rides"] else "0"}
        except (DomainError, StravaError) as e:
            q = {"strava": "error", "message": str(e)[:300]}
        return RedirectResponse(back + "?" + urllib.parse.urlencode(q), status_code=303)

    @app.post("/api/strava/sync")
    def strava_sync_start(body: StravaSyncIn):
        return strava_web.start_sync(rescan=body.rescan)

    @app.post("/api/strava/disconnect")
    def strava_disconnect():
        return strava_web.disconnect()

    @app.get("/api/settings")
    def get_settings(s: Session = Depends(db)):
        return settings_svc.all_settings(s)

    @app.patch("/api/settings")
    def patch_settings(body: SettingsPatch, s: Session = Depends(db)):
        data = body.model_dump(exclude_unset=True)
        for k, v in data.items():
            settings_svc.set_value(s, k, v or "")
        if "timezone" in data:
            rebuild_everything(s)
        return settings_svc.all_settings(s)

    @app.post("/api/admin/rebuild")
    def rebuild(s: Session = Depends(db)):
        return {"rides": rebuild_everything(s)}

    @app.get("/api/changes")
    def changes(bike_id: int | None = None, component_id: int | None = None, limit: int = 500,
                s: Session = Depends(db)):
        if (bike_id is None) == (component_id is None):
            raise DomainError(tr("Ask for the changes of one bike or one part"))
        return changelog.entries(s, bike_id=bike_id, component_id=component_id, limit=min(limit, 2000))

    @app.get("/api/logs")
    def logs(lines: int = 300, level: str = "INFO"):
        return diagnostics.tail(paths, lines=lines, min_level=level.upper())

    @app.get("/api/logs/download", response_class=PlainTextResponse)
    def logs_download():
        return PlainTextResponse(diagnostics.full_text(paths), media_type="text/plain",
                                 headers={"Content-Disposition": 'attachment; filename="bikelog-log.txt"'})

    @app.get("/api/backups")
    def list_backups():
        files = sorted(paths.backups.glob("bikelog-*.db"), key=lambda p: p.name, reverse=True)
        return {"directory": str(paths.root), "backup_dir": str(paths.backups),
                "backups": [{"name": f.name, "size": f.stat().st_size, "kept": backup.KEPT_MARK in f.name} for f in files],
                "exports": [{"name": f.name, "size": f.stat().st_size, "uploaded": f.name.endswith("-uploaded.zip")}
                            for f in sorted(paths.exports.glob("*.zip"), reverse=True)],
                "export_privacy": backup.PRIVACY_NOTE}

    @app.post("/api/backups", status_code=201)
    def create_backup():
        dest = backup.backup_database(paths, "manual")
        return {"name": dest.name if dest else None}

    @app.get("/api/backups/{name}/download")
    def backup_download(name: str):
        f = (paths.backups / name).resolve()
        if f.parent != paths.backups.resolve() or not f.name.endswith(".db") or not f.exists():
            raise DomainError(tr("No such backup"))
        return FileResponse(f, filename=name, media_type="application/octet-stream")

    @app.post("/api/backups/upload", status_code=201)
    async def backup_upload(request: Request, file_name: str | None = None):
        """Bring a backup file from another computer (e.g. the desktop app) into the backup list.
        It is only stored; 'Restore' next to it in the list replaces the data (with a safety backup first)."""
        data = await request.body()
        return backup.store_uploaded_backup(paths, data, file_name)

    @app.post("/api/admin/reset")
    def admin_reset(body: ResetIn):
        from bikelog import reset
        return reset.reset_database(factory, paths, confirm=body.confirm, clear_strava=body.clear_strava,
                                    strava_web=strava_web)

    @app.post("/api/backups/{name}/restore")
    def backup_restore(name: str):
        from bikelog import reset
        return reset.restore_backup(factory, paths, name, strava_web=strava_web)

    @app.post("/api/exports", status_code=201)
    def create_export():
        dest = backup.export_archive(paths, head_revision())
        return {"name": dest.name}

    @app.post("/api/exports/upload", status_code=201)
    async def export_upload(request: Request, file_name: str | None = None):
        """Import step 1: upload a full export (zip). It is checked completely and stored in exports/; nothing
        changes yet. The answer says what is in it (date, version, counts) for the person to confirm."""
        data = await request.body()
        return backup.store_uploaded_export(paths, data, file_name, known_revisions(), head_revision())

    @app.get("/api/exports/{name}/check")
    def export_check(name: str):
        from bikelog import reset
        return reset.check_export(paths, name)

    @app.post("/api/exports/{name}/restore")
    def export_restore(name: str):
        """Import step 2: replace all data with the export's (current data backed up first, older exports
        upgraded to the current schema)."""
        from bikelog import reset
        return reset.restore_export(factory, paths, name, strava_web=strava_web)

    @app.get("/api/exports/{name}")
    def download_export(name: str):
        f = (paths.exports / name).resolve()
        if f.parent != paths.exports.resolve() or not f.exists():
            raise DomainError(tr("No such export"))
        return FileResponse(f, filename=name, media_type="application/zip")

    # ------------------------------------------------------------ frontend

    if static and (static / "index.html").exists():
        page_template = (static / "index.html").read_text(encoding="utf-8")
        index_html = page_template.replace("%BIKELOG_TOKEN%", token)

        @app.get("/", response_class=HTMLResponse, include_in_schema=False)
        def index(request: Request):
            page = index_html
            if server is not None:   # CSRF token belongs to the signed-in session (set by the middleware)
                page = page_template.replace("%BIKELOG_TOKEN%", request.state.csrf)
            # the screens' language is known before the first one is drawn (Settings → Language)
            s = factory()
            try:
                language = settings_svc.get(s, "language")
            except Exception:  # noqa: BLE001  (a database that cannot be read yet: English)
                language = "en"
            finally:
                s.close()
            page = page.replace("%BIKELOG_LANG%", language if i18n.valid(language) else "en")
            return HTMLResponse(page, headers={"Cache-Control": "no-store"})

        app.mount("/", StaticFiles(directory=static), name="static")
    else:
        @app.get("/", response_class=HTMLResponse, include_in_schema=False)
        def no_frontend():
            return HTMLResponse("<h1>Bike Log</h1><p>The frontend is not built. Run <code>npm run build</code> in "
                                "frontend/ (see HANDOVER.md). The API is available under /api.</p>")
    return app


def _find_static() -> Path | None:
    for cand in (resource_root() / "static", Path(__file__).resolve().parents[3] / "frontend" / "dist"):
        if (cand / "index.html").exists():
            return cand
    return None


# ---------------------------------------------------------------- serializers

def _bike_summary_for(s: Session, b: Bike, attribution: dict | None = None, paths: DataPaths | None = None) -> dict:
    usage = bike_usage(s, b)
    # A photo whose file is not there (e.g. a database-only backup restored on another computer): say so
    # instead of handing the screens a link that breaks (Phase 6, 6.3).
    missing = bool(b.photo) and paths is not None and bike_photos.photo_file(paths, b) is None
    cost = costs_svc.bike_costs(s, b, attribution=attribution, with_items=False)
    cost["per_km_cents"] = costs_svc.per_km(cost, usage["total_km"])
    return {"id": b.id, "uuid": b.uuid, "name": b.name, "maker": b.maker, "model": b.model, "year": b.year,
            "status": b.status, "strava_gear_id": b.strava_gear_id, "notes": b.notes, "usage": usage,
            "purchase_price_cents": b.purchase_price_cents, "purchase_date": b.purchase_date, "shop": b.shop, "costs": cost,
            "shifting": b.shifting, "shifting_effective": inv.shifting_of(s, b),
            "photo_url": f"/api/bikes/{b.id}/photo?v={urllib.parse.quote(b.photo.rsplit('/', 1)[-1])}" if b.photo and not missing else None,
            "photo_missing": missing,
            "open_tasks": sum(1 for t in m.queue(s, bike_id=b.id) if t["status"] in ("DUE", "OVERDUE", "ATTENTION"))}


def _product(p: Product) -> dict:
    return {"compatibility": spares.compatibility(object_session(p), p.id),"id": p.id, "uuid": p.uuid, "component_type": p.component_type, "maker": p.maker, "model": p.model,
            "specs": json.loads(p.specs_json or "{}"), "spec_source": p.spec_source, "spec_version": p.spec_version,
            "notes": p.notes, "list_price_cents": p.list_price_cents, "min_spares": p.min_spares}


def _bundle_ref(s: Session, c: Component) -> dict | None:
    if not c.bundle_id:
        return None
    b = bundles_svc.get(s, c.bundle_id)
    if b.voided_at:
        return None
    return {"id": b.id, "name": b.name, "merchant": b.merchant, "purchased_on": b.purchased_on,
            "price_cents": b.price_cents, "share_cents": bundles_svc.shares(s, b).get(c.id)}


def _component_summary(s: Session, c: Component) -> dict:
    t = COMPONENT_TYPES.get(c.component_type)
    setup, wheel = inv.tire_setup_of(s, c)
    return {"id": c.id, "uuid": c.uuid, "label": c.label, "name": inv.name_of(c), "component_type": c.component_type,
            "type_name": t.name if t else c.component_type, "category": t.category if t else None,
            "product_id": c.product_id,
            "product": f"{c.product.maker or ''} {c.product.model}".strip() if c.product else None,
            "product_maker": c.product.maker if c.product else None,
            "product_model": c.product.model if c.product else None,
            "prior_usage": c.prior_usage, "status": c.status, "purchase_date": c.purchase_date,
            "price_cents": c.price_cents, "serial_number": c.serial_number, "notes": c.notes,
            "retired_on": c.retired_on, "retire_reason": c.retire_reason, "disposition": c.disposition,
            "storage_location": c.storage_location, "tire_setup": c.tire_setup, "pressure_note": c.pressure_note,
            "mark": c.mark, "rotation_bike_id": c.rotation_bike_id, "warranty_until": c.warranty_until, "shop": c.shop,
            "bundle": _bundle_ref(s, c),
            "effective_tire_setup": setup, "tire_setup_from": wheel.label if wheel is not None and wheel.id != c.id else None,
            "location": inv.location(s, c), "usage": component_usage(s, c)}
