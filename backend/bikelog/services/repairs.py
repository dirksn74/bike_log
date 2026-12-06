"""Fixing an incident: what was done about each damaged part.

An incident says what happened (a flat on the rear tube); a repair says what you did about it, per affected
part: REPLACED (a spare, one from stock or a new item goes in; the old part is removed and keeps its km),
REPAIRED (a patched tube, an adjusted derailleur), or nothing yet (the incident stays open). Each fix is
one work session holding the part change, the stock use or the patch event, so undoing the fix undoes them
too. When every affected part is handled the incident is solved on the fix date.

Tubes are usually kept as stock items ("Conti Race 28, 3 at home"): replacing an untracked tube takes one
from stock. Tires (and tubes you track one by one) are individual parts installed on the wheel.
"""
from __future__ import annotations

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from bikelog.catalog import COMPONENT_TYPES, GENERAL_AREAS, INCIDENT_OPTIONS, INCIDENT_TYPES, WHEEL_TYPES
from bikelog.models import Component, JournalEntry, MaintenanceEvent, Ride
from bikelog.services import inventory as inv
from bikelog.services import maintenance as m
from bikelog.services import spares as spares_svc
from bikelog.services import stock, worksessions
from bikelog.services.errors import DomainError, NotFound
from bikelog.i18n import tr

REPAIRS = {"REPLACED": "replaced", "REPAIRED": "repaired"}
DAMAGE_TYPES = {"TUBE": "INNER_TUBE", "TIRE": "TIRE"}
SLOT_OF = {"TUBE": "TUBE", "TIRE": "TIRE"}
WHEEL_NAMES = {"FRONT_WHEEL": "front", "REAR_WHEEL": "rear"}
# "Front tube", "Rear tire" ... (and the older "Front tire" by name) → wheel and what was damaged
_POSITIONS = {opt.label: (opt.within[0], "TUBE" if "INNER_TUBE" in opt.types else "TIRE")
              for opt in INCIDENT_OPTIONS["FLAT"]}


def _entries(session: Session, group: str) -> list[JournalEntry]:
    rows = list(session.scalars(select(JournalEntry).where(JournalEntry.incident_group == group,
                                                           JournalEntry.voided_at.is_(None))
                                .order_by(JournalEntry.id)))
    if not rows:
        raise NotFound(tr("Incident not found"))
    return rows


def wheel_on_bike(session: Session, bike_id: int | None, wheel: str) -> Component | None:
    """The front or rear wheel on the bike now (also inside a wheelset)."""
    if bike_id is None:
        return None
    row = next((r for r in inv.bike_setup(session, inv.get_bike(session, bike_id))
                if r["component_type"] == wheel), None)
    return session.get(Component, row["component_id"]) if row else None


def _part_on_wheel(session: Session, wheel: Component | None, damage: str) -> Component | None:
    if wheel is None:
        return None
    from bikelog.models import Installation
    for i in session.scalars(select(Installation).where(Installation.parent_component_id == wheel.id,
                                                        Installation.removed_utc.is_(None),
                                                        Installation.voided_at.is_(None))):
        c = session.get(Component, i.component_id)
        if c.component_type == DAMAGE_TYPES[damage]:
            return c
    return None


def describe(session: Session, e: JournalEntry) -> dict:
    """What an affected entry is: a recorded part, a tube/tire position without a recorded part, or
    something else (a body area, the whole bike, a part not in Bike Log)."""
    comp = session.get(Component, e.component_id) if e.component_id else None
    out = {"entry_id": e.id, "label": comp.label if comp else (e.affected or tr("Whole bike")),
           "component_id": e.component_id, "damage": None, "wheel": None, "installed": False,
           "repair": e.repair, "repair_text": e.repair_text, "repaired_on": e.repaired_on}
    if e.incident_type == "SPOKE":       # a broken spoke: repaired on the wheel, counted there
        wheel = comp if comp is not None and comp.component_type in WHEEL_TYPES else None
        if wheel is None and e.affected in ("Front wheel", "Rear wheel"):
            out["wheel"] = "FRONT_WHEEL" if e.affected == "Front wheel" else "REAR_WHEEL"
        else:
            out["wheel"] = wheel.component_type if wheel else None
        out["kind"], out["wheel_id"] = "SPOKE", wheel.id if wheel else None
        return out
    if comp is not None:
        out["damage"] = {"INNER_TUBE": "TUBE", "TIRE": "TIRE"}.get(comp.component_type)
        loc = inv.location(session, comp)
        out["installed"] = loc["state"] == "INSTALLED"
        parent = session.get(Component, loc.get("parent_component_id")) if loc.get("parent_component_id") else None
        if parent is not None and parent.component_type in WHEEL_TYPES:
            out["wheel"] = parent.component_type
        out["kind"] = "PART"
    elif e.affected in _POSITIONS and e.incident_type == "FLAT":
        out["wheel"], out["damage"] = _POSITIONS[e.affected]
        out["kind"] = "POSITION"
    else:
        out["kind"] = "OTHER"
    return out


def _stock_lines(session: Session, ctype: str) -> list[dict]:
    return [{"id": line["id"], "name": line["name"], "unit": line["unit"], "qty": (line["stock"] or {}).get("qty", 0)}
            for line in stock.consumable_stock(session)
            if line["component_type"] == ctype and line["tracking_mode"] == "COUNTED"
            and (line["stock"] or {}).get("qty", 0) >= 1]


def position_options(session: Session, bike_id: int | None, wheel: str, damage: str) -> dict:
    """Sources for a tube or tire at a wheel position without a recorded part: stock, stored spares (when
    the wheel is recorded, they get installed on it) or a new one."""
    ctype = DAMAGE_TYPES[damage]
    w = wheel_on_bike(session, bike_id, wheel)
    spares = [{"id": c.id, "label": c.label} for c in stock.individual_spares(session, ctype, None)] if w else []
    return {"wheel_label": w.label if w else None, "stock": _stock_lines(session, ctype), "spares": spares,
            "installed_component_id": (p.id if (p := _part_on_wheel(session, w, damage)) else None),
            "tracks_new": w is not None}


def area_candidates(session: Session, e: JournalEntry) -> list[Component]:
    """An entry stored as an area name ("Handlebar and stem", "Bike computer"): the recorded parts of that area
    on the ride's bike that day (for a bike computer also one in use on another bike), so closing the incident
    can say which part it was (Dirk 2026-12-06). Empty for entries already on a part or not about parts."""
    if e.component_id is not None or not e.affected or e.incident_type == "FLAT" or e.ride_id is None:
        return []
    from bikelog.services import incidents
    opts = [o for o in (*GENERAL_AREAS, *(x for v in INCIDENT_OPTIONS.values() for x in v))
            if o.types and o.label == e.affected]
    if not opts:
        return []
    ride = session.get(Ride, e.ride_id)
    parts = incidents.parts_on_ride(session, ride)
    ids = list(dict.fromkeys(p["component_id"] for p in parts if any(incidents._matches(o, p) for o in opts)))
    if not ids and any("BIKE_COMPUTER" in o.types for o in opts):
        ids = [c.id for c in incidents._current_computers(session)]
    return [session.get(Component, i) for i in ids]


def _replace_choice(session: Session, comp: Component) -> dict:
    o = spares_svc.replace_options(session, comp.id)
    return {"replace": True, "spares": [{"id": s["id"], "label": s["label"]} for s in o["spares"]],
            "stock": [{"id": s["id"], "name": s["name"], "unit": s["unit"],
                       "qty": (s["stock"] or {}).get("qty", 0)} for s in o["stock"]],
            "suggested_outcome": o["suggested_outcome"], "outcomes": o["outcomes"]}


def fix_options(session: Session, group: str) -> dict:
    rows = _entries(session, group)
    first = rows[0]
    ride = session.get(Ride, first.ride_id) if first.ride_id else None
    bike_id = ride.bike_id if ride else first.bike_id
    parts = []
    for e in rows:
        d = describe(session, e)
        if d["repair"]:
            parts.append({**d, "options": None})
            continue
        if d["kind"] == "SPOKE":
            if d["wheel_id"] is None and d["wheel"]:
                w = wheel_on_bike(session, bike_id, d["wheel"])
                d["wheel_id"] = w.id if w else None
            d["options"] = {"replace": True, "spoke": True, "stock": _stock_lines(session, "SPOKES"), "spares": []}
            d["repair_label"] = tr("Trued / re-tensioned")
            parts.append(d)
            continue
        d["candidates"] = []
        if d["kind"] == "PART" and d["installed"]:
            d["options"] = _replace_choice(session, session.get(Component, e.component_id))
        elif d["kind"] == "POSITION":
            d["options"] = {"replace": True, **position_options(session, bike_id, d["wheel"], d["damage"])}
        else:
            d["options"] = {"replace": d["kind"] == "OTHER", "spares": [], "stock": []}
            # an area: which of its recorded parts it was (each with its own replace choices)
            for c in area_candidates(session, e):
                installed = inv.location(session, c)["state"] == "INSTALLED"
                d["candidates"].append({"id": c.id, "label": c.label,
                                        "options": _replace_choice(session, c) if installed else None})
        d["repair_label"] = tr("Patched") if d["damage"] == "TUBE" else tr("Repaired or adjusted")
        parts.append(d)
    return {"group": group, "label": INCIDENT_TYPES.get(first.incident_type, first.incident_type),
            "ride_date": ride.ride_date if ride else first.entry_on, "bike_id": bike_id, "parts": parts}


def _patches(session: Session, component_id: int) -> int:
    return session.scalar(select(func.count(MaintenanceEvent.id)).where(
        MaintenanceEvent.component_id == component_id, MaintenanceEvent.action_code == "TUBE_PATCH",
        MaintenanceEvent.voided_at.is_(None))) or 0


def replace_at_position(session: Session, *, bike_id: int | None, wheel: str, damage: str, at: str,
                        source: dict, work_session_id: int, reason: str) -> str:
    """Put a tube or tire in at a wheel position that has no recorded part of that kind. Returns the text."""
    ctype = DAMAGE_TYPES[damage]
    what = COMPONENT_TYPES[ctype].name.lower()
    w = wheel_on_bike(session, bike_id, wheel)
    kind = source.get("kind")
    # a day alone: the new tube/tire goes in after that day's rides (the flat ride stays on the old one)
    put_in = f"{at}T23:59" if len(at) == 10 else at
    if kind == "stock":
        line = stock.get(session, int(source["id"]))
        if line.component_type != ctype:
            raise DomainError(tr("{name} is not stock of {what}s", name=line.name, what=what))
        if w is not None:      # a recorded wheel: the tube or tire gets its own record and counts km from here
            comp = stock.draw_component(session, line.id, on=at, work_session_id=work_session_id)
            inv.install(session, comp.id, at=put_in, parent_component_id=w.id, slot=SLOT_OF[damage],
                        work_session_id=work_session_id)
            left = stock.level(session, line)["qty"]
            return tr("replaced with {label} from stock ({name}, {left} left)", label=comp.label, name=line.name, left=format(left, 'g'))
        stock.use(session, line.id, qty=1, on=at, note=f"{reason}: {WHEEL_NAMES[wheel]} {what}",
                  work_session_id=work_session_id)
        left = stock.level(session, line)["qty"]
        return tr("replaced with one from stock ({name}, {left} left)", name=line.name, left=format(left, 'g'))
    if kind == "spare":
        if w is None:
            raise DomainError(tr("No {WHEEL_NAMES} wheel recorded on this bike to put {what} on. Take one from stock, or install the wheel first.", WHEEL_NAMES=WHEEL_NAMES[wheel], what=what))
        comp = inv.get_component(session, int(source["id"]))
        if comp.component_type != ctype:
            raise DomainError(tr("{label} is not a {what}", label=comp.label, what=what))
        inv.install(session, comp.id, at=put_in, parent_component_id=w.id, slot=SLOT_OF[damage],
                    work_session_id=work_session_id)
        return tr("replaced with {label}", label=comp.label)
    if kind == "new" and w is not None:
        comp = inv.create_component(session, component_type=ctype,
                                    label=(source.get("label") or "").strip()
                                    or f"{COMPONENT_TYPES[ctype].name} {WHEEL_NAMES[wheel]} (new)",
                                    product_id=source.get("product_id") or None,
                                    price_cents=source.get("price_cents"),
                                    prior_usage="NEW", purchase_date=at[:10], work_session_id=work_session_id)
        inv.install(session, comp.id, at=put_in, parent_component_id=w.id, slot=SLOT_OF[damage],
                    work_session_id=work_session_id)
        return tr("replaced with {label}", label=comp.label)
    if kind in ("new", "untracked"):
        return tr("replaced with a new {what} (not tracked)", what=what)
    raise DomainError(tr("Pick where the new part came from: stock, a spare or a new one"))


def rotate_tires(session: Session, *, bike_id: int, move_from: str, at: str, source: dict,
                 old_outcome: str | None, work_session_id: int, reason: str | None = None) -> str:
    """Rotate tires in one step (Dirk 2026-11-15): the tire on ``move_from`` goes to the other wheel, the
    tire that was there comes off (``old_outcome``, e.g. discarded), and a tire from ``source`` (stock, a
    stored spare or a new one) goes on ``move_from``. Every tire keeps its own identity and km. All three
    steps share one moment and one work session, so Undo takes them back together. A day alone means after
    that day's rides, so the day's rides stay on the old setup."""
    if move_from not in WHEEL_NAMES:
        raise DomainError(tr("wheel must be FRONT_WHEEL or REAR_WHEEL, damage TUBE or TIRE"))
    to = "REAR_WHEEL" if move_from == "FRONT_WHEEL" else "FRONT_WHEEL"
    w_from, w_to = wheel_on_bike(session, bike_id, move_from), wheel_on_bike(session, bike_id, to)
    if w_from is None or w_to is None:
        raise DomainError(tr("Rotating tires needs a front and a rear wheel recorded on this bike."))
    mover = _part_on_wheel(session, w_from, "TIRE")
    if mover is None:
        raise DomainError(tr("There is no tire on the front wheel to move.") if move_from == "FRONT_WHEEL"
                          else tr("There is no tire on the rear wheel to move."))
    old = _part_on_wheel(session, w_to, "TIRE")
    if source.get("kind") not in ("stock", "spare", "new"):
        raise DomainError(tr("Pick where the new tire comes from: stock, a spare or a new one"))
    moment = f"{at}T23:59" if len(at) == 10 else at
    parts = []
    if old is not None:
        outcome = old_outcome or COMPONENT_TYPES["TIRE"].removed_default
        inv.remove(session, old.id, at=moment, reason=reason or "tires rotated", outcome=outcome,
                   reallocate=False, work_session_id=work_session_id)
        parts.append(tr("{label} taken off ({outcome})", label=old.label,
                        outcome=tr(inv.DISPOSITIONS.get(outcome, outcome))))
    inv.move(session, mover.id, at=moment, parent_component_id=w_to.id, slot=SLOT_OF["TIRE"],
             reason=reason, work_session_id=work_session_id)
    parts.append(tr("{label} moved to the rear wheel", label=mover.label) if to == "REAR_WHEEL"
                 else tr("{label} moved to the front wheel", label=mover.label))
    text = replace_at_position(session, bike_id=bike_id, wheel=move_from, damage="TIRE", at=moment,
                               source=source, work_session_id=work_session_id, reason=reason or "tires rotated")
    parts.append(tr("New front tire: {text}", text=text) if move_from == "FRONT_WHEEL"
                 else tr("New rear tire: {text}", text=text))
    return "; ".join(parts)


def _replace_part(session: Session, comp: Component, *, at: str, source: dict, outcome: str | None,
                  work_session_id: int, reason: str) -> str:
    kind = source.get("kind")
    kw: dict = {"at": at, "reason": reason, "old_outcome": outcome, "work_session_id": work_session_id}
    if kind == "spare":
        kw["new_component_id"] = int(source["id"])
    elif kind == "stock":
        kw["from_stock_id"] = int(source["id"])
    elif kind == "same":
        kw["same_product"] = True
    elif kind in ("new", "untracked"):
        kw["new"] = {"label": (source.get("label") or "").strip() or None}
    else:
        raise DomainError(tr("Pick where the new part came from: a spare, stock or a new one"))
    children = [c["component_id"] for c in spares_svc.replace_options(session, comp.id)["children"] if c["carry_over"]]
    res = inv.replace(session, comp.id, carry_over=children, **kw)
    _repoint_later_incidents(session, comp.id, res["new_component_id"], at)
    return tr("replaced with {res}", res=res['new_label'])


def _installed_on(session: Session, component_id: int, day: str) -> bool:
    from bikelog.models import Installation
    return any(i.installed_at[:10] <= day and (i.removed_at is None or i.removed_at[:10] > day)
               for i in session.scalars(select(Installation).where(Installation.component_id == component_id,
                                                                   Installation.voided_at.is_(None))))


def _repoint_later_incidents(session: Session, old_id: int, new_id: int, at: str) -> None:
    """A replacement recorded afterwards (the 31 Oct flat fixed after the 14 Nov flat was logged): later
    incidents still name the old part, which was no longer on the bike then. They move to the part that
    took its place, so each tube counts only its own punctures (Dirk 2026-11-15). Undo moves them back."""
    for e in session.scalars(select(JournalEntry).where(JournalEntry.component_id == old_id,
                                                        JournalEntry.incident_type.is_not(None),
                                                        JournalEntry.voided_at.is_(None),
                                                        JournalEntry.entry_on > at[:10])):
        if not _installed_on(session, old_id, e.entry_on) and _installed_on(session, new_id, e.entry_on):
            e.component_id = new_id
    session.flush()


def _fix_spoke(session: Session, d: dict, bike_id: int | None, p: dict, *, at: str, note: str | None,
               ws_id: int, entry: JournalEntry) -> str:
    """A broken spoke: replaced (counts towards re-lacing; one spoke from stock when picked) or the wheel
    trued / re-tensioned. Logged on the wheel; without a recorded wheel only the text is kept."""
    wheel = session.get(Component, d["wheel_id"]) if d.get("wheel_id") else \
        (wheel_on_bike(session, bike_id, d["wheel"]) if d.get("wheel") else None)
    if p["action"] == "REPAIRED":
        if wheel is not None:
            m.log_event(session, action_code="WHEEL_TRUE", at=at, component_id=wheel.id, notes=note,
                        work_session_id=ws_id)
        return tr("wheel trued / re-tensioned")
    source = p.get("source") or {}
    line_id = int(source["id"]) if source.get("kind") == "stock" else None
    if line_id is not None and stock.get(session, line_id).component_type != "SPOKES":
        raise DomainError(tr("Pick spare spokes from stock, or a spoke not from stock"))
    if wheel is None:
        if line_id is not None:
            stock.use(session, line_id, qty=1, on=at, note="broken spoke", work_session_id=ws_id)
        return tr("spoke replaced (wheel not recorded, not counted)")
    m.log_event(session, action_code="SPOKE_REPLACE", at=at, component_id=wheel.id, notes=note,
                consumable_id=line_id, consumable_qty=1 if line_id else None, work_session_id=ws_id)
    entry.repair_session_id = ws_id      # so the count sees this event as the incident's replacement
    info = m.spoke_info(session, wheel)
    text = tr("spoke replaced ({info} of {info2} before a re-lace)", info=info['broken'], info2=info['relace_after'])
    if line_id is not None:
        text += tr(", one from stock ({x} left)", x=format(stock.level(session, stock.get(session, line_id))['qty'], 'g'))
    return text


def fix(session: Session, group: str, *, at: str, parts: list[dict], note: str | None = None) -> dict:
    """Record what was done about each affected part (``parts``: entry_id, action REPLACED / REPAIRED /
    NONE, source for a replacement, old_outcome). Solves the incident when every part is handled."""
    rows = {e.id: e for e in _entries(session, group)}
    first = next(iter(rows.values()))
    ride = session.get(Ride, first.ride_id) if first.ride_id else None
    bike_id = ride.bike_id if ride else first.bike_id
    if ride is not None and at[:10] < ride.ride_date:
        raise DomainError(tr("The fix cannot be before the ride"))
    todo = [p for p in parts if p.get("action") in REPAIRS]
    bad = [p for p in parts if p.get("action") not in (*REPAIRS, "NONE", None)]
    if bad:
        raise DomainError(tr("For each part say: replaced, repaired (patched), or nothing yet"))
    if not todo:
        raise DomainError(tr("Say what you did for at least one part (or leave the incident open)"))
    label = INCIDENT_TYPES.get(first.incident_type, first.incident_type)
    ws = worksessions.begin(session, at=at, bike_id=bike_id, title=tr("Fix: {label}", label=label), notes=note)
    # fixed on the road (the ride's day, no time): the new part goes in after that ride, so the flat ride's km
    # stay on the punctured tube, like Swap tube (Dirk 2026-11-15)
    put_in = f"{at}T23:59" if ride is not None and len(at) == 10 and at == ride.ride_date else at
    texts = []
    for p in todo:
        e = rows.get(int(p["entry_id"]))
        if e is None:
            raise DomainError(tr("That part is not in this incident"))
        if e.repair:
            raise DomainError(tr("{x} is already {REPAIRS}; undo that fix first", x=describe(session, e)['label'], REPAIRS=REPAIRS[e.repair]))
        if p.get("component_id") and e.component_id is None:
            # an area entry: the part it was. The area name stays; undoing the fix takes the part off again.
            if int(p["component_id"]) not in {c.id for c in area_candidates(session, e)}:
                raise DomainError(tr("That part is not in {area} on this bike", area=tr(e.affected or "")))
            e.component_id = int(p["component_id"])
            session.flush()
        d = describe(session, e)
        comp = session.get(Component, e.component_id) if e.component_id else None
        if d["kind"] == "SPOKE":
            text = _fix_spoke(session, d, bike_id, p, at=at, note=note, ws_id=ws.id, entry=e)
        elif p["action"] == "REPAIRED":
            if comp is not None and comp.component_type == "INNER_TUBE":
                m.log_event(session, action_code="TUBE_PATCH", at=at, component_id=comp.id, notes=note,
                            work_session_id=ws.id)
                n = _patches(session, comp.id)
                text = tr("patched (patch {n} on this tube)", n=n)
            else:
                text = "patched" if d["damage"] == "TUBE" else tr("repaired or adjusted")
        else:
            source = p.get("source") or {}
            if comp is not None:
                if not d["installed"]:
                    raise DomainError(tr("{label} is not installed any more; it was changed already", label=comp.label))
                text = _replace_part(session, comp, at=put_in, source=source, outcome=p.get("old_outcome"),
                                     work_session_id=ws.id, reason=label.lower())
            elif d["kind"] == "POSITION":
                text = replace_at_position(session, bike_id=bike_id, wheel=d["wheel"], damage=d["damage"], at=at,
                                           source=source, work_session_id=ws.id, reason=label.lower())
            else:
                text = tr("replaced (not tracked)")
        e.repair, e.repair_text, e.repaired_on, e.repair_session_id = p["action"], text, at[:10], ws.id
        texts.append(f"{d['label']}: {text}")
    live = list(rows.values())
    solved = all(e.repair for e in live)
    if solved:
        for e in live:
            e.resolved_on = max(x.repaired_on for x in live)
    session.flush()
    return {"solved": solved, "work_session_id": ws.id, "texts": texts}


def undo_fix(session: Session, group: str) -> dict:
    """Undo the fixes of an incident: their work sessions are undone (parts, stock and patch events come
    back) and the incident is open again."""
    sessions = {e.repair_session_id for e in _entries(session, group) if e.repair_session_id}
    if not sessions:
        raise DomainError(tr("Nothing to undo: no fix recorded for this incident"))
    for ws_id in sorted(sessions, reverse=True):
        ws = worksessions.get(session, ws_id)
        if not ws.undone_at:
            worksessions.undo(session, ws_id, "fix undone")
    return {"undone": len(sessions)}


def clear_for_session(session: Session, ws_id: int) -> None:
    """Called when a work session is undone: its fixes are taken back and their incidents reopen. Later
    incidents moved onto the part it put in go back to the part it took out."""
    from bikelog.models import Installation
    put_in = {(i.parent_component_id, i.bike_id, i.slot): i.component_id for i in session.scalars(
        select(Installation).where(Installation.install_session_id == ws_id))}
    for i in session.scalars(select(Installation).where(Installation.removal_session_id == ws_id)):
        new_id = put_in.get((i.parent_component_id, i.bike_id, i.slot))
        if new_id is None:
            continue
        for e in session.scalars(select(JournalEntry).where(JournalEntry.component_id == new_id,
                                                            JournalEntry.incident_type.is_not(None),
                                                            JournalEntry.voided_at.is_(None))):
            if e.repair_session_id == ws_id:
                continue
            e.component_id = i.component_id
    groups = set()
    for e in session.scalars(select(JournalEntry).where(JournalEntry.repair_session_id == ws_id)):
        e.repair = e.repair_text = e.repaired_on = e.repair_session_id = None
        if e.affected and e.component_id is not None and e.incident_type != "FLAT":
            e.component_id = None        # an area entry whose part was picked when closing: back to the area
        groups.add(e.incident_group)
    for g in groups:
        for e in session.scalars(select(JournalEntry).where(JournalEntry.incident_group == g)):
            e.resolved_on = None
    session.flush()
