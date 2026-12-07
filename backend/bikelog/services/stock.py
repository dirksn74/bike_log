"""Stock: counted spare parts and supplies, and bulk supplies. Individual items are components.

Three tracking modes
* Individual item (component): own identity, installation and usage history (chain, tire, tube, rotor).
* Counted stock (consumable, COUNTED): whole units available per product (spare pad sets, tubes,
  quick links, patches, coin cells). Installing one creates an individual component in the same
  transaction as the stock USE, so one item is never both "available stock" and "installed".
* Bulk supply (consumable, BULK): wax, sealant, fluid, grease; amounts used are optional.

Purchases, returns to the shop, corrections and uses are separate transactions. Only purchases (and
returns) carry money, so linking a use to a maintenance session never counts a cost twice.
"""
from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session

from bikelog.catalog import COMPONENT_TYPES, LETTER_TYPES, SAME_NAME_TYPES, STOCK_UNITS, TRACKING_MODES
from bikelog.models import Component, Consumable, ConsumableTxn, Product
from bikelog.services.errors import DomainError, NotFound
from bikelog.services.inventory import create_component, open_installation
from bikelog.i18n import tr, trn, unit_word

TXN_SIGN = {"PURCHASE": 1, "ADJUST": 1, "USE": -1, "RETURN": -1}


def get(session: Session, consumable_id: int) -> Consumable:
    c = session.get(Consumable, consumable_id)
    if not c:
        raise NotFound(tr("Stock item not found"))
    return c


def _product_name(session: Session, product_id: int | None) -> str | None:
    p = session.get(Product, product_id) if product_id else None
    return f"{p.maker or ''} {p.model}".strip() if p else None


def add_consumable(session: Session, *, kind: str = "OTHER", name: str | None = None, maker: str | None = None,
                   unit: str | None = None, track_stock: bool = False, notes: str | None = None,
                   tracking_mode: str = "BULK", component_type: str | None = None, product_id: int | None = None,
                   unit_note: str | None = None, storage_location: str | None = None, min_stock: float | None = None,
                   container_size: float | None = None) -> Consumable:
    """A stock line. For spare parts pass component_type (and ideally product_id); name, unit and
    unit note then default from the product and catalog.STOCK_UNITS."""
    if tracking_mode not in TRACKING_MODES:
        raise DomainError(tr("tracking_mode must be one of {items}", items=', '.join(TRACKING_MODES)))
    if component_type is not None:
        if component_type not in COMPONENT_TYPES:
            raise DomainError(tr("Unknown component type {component_type}", component_type=repr(component_type)))
        tracking_mode, kind = "COUNTED", "PART"
    if product_id is not None:
        prod = session.get(Product, product_id)
        if not prod:
            raise NotFound(tr("Product not found"))
        if component_type and prod.component_type != component_type:
            raise DomainError(tr("{model} is a {component_type}, not a {component_type2}", model=prod.model, component_type=prod.component_type, component_type2=component_type))
        component_type = component_type or prod.component_type
        tracking_mode, kind = "COUNTED", "PART"
    if not name:
        if not component_type:
            raise DomainError(tr("Name the product"))
        name = " — ".join(x for x in (COMPONENT_TYPES[component_type].name, _product_name(session, product_id)) if x)
    default_unit, default_note = STOCK_UNITS.get(component_type or "", ("pcs" if tracking_mode == "COUNTED" else "ml", None))
    if session.scalar(select(Consumable).where(Consumable.name == name)):
        raise DomainError(tr("{name} already exists", name=repr(name)))
    if min_stock is not None and min_stock < 0:
        raise DomainError(tr("Minimum stock cannot be negative"))
    c = Consumable(kind=kind, name=name, maker=maker, unit=unit or default_unit,
                   track_stock=True if tracking_mode == "COUNTED" else track_stock, notes=notes,
                   tracking_mode=tracking_mode, component_type=component_type, product_id=product_id,
                   unit_note=unit_note or default_note, storage_location=storage_location, min_stock=min_stock,
                   container_size=container_size)
    session.add(c)
    session.flush()
    return c


def update_consumable(session: Session, consumable_id: int, **fields) -> Consumable:
    c = get(session, consumable_id)
    for k in ("name", "maker", "unit", "unit_note", "storage_location", "min_stock", "notes", "container_size"):
        if k in fields:
            setattr(c, k, fields[k])
    session.flush()
    return c


def level(session: Session, c: Consumable) -> dict:
    txns = list(session.scalars(select(ConsumableTxn).where(ConsumableTxn.consumable_id == c.id,
                                                            ConsumableTxn.voided_at.is_(None))))
    known = all(t.qty is not None for t in txns)
    qty = sum((t.qty or 0) * TXN_SIGN[t.kind] for t in txns)
    return {"qty": round(qty, 3), "known": known, "txns": txns}


def _whole(c: Consumable, qty: float | None, what: str) -> float:
    if qty is None:
        if c.tracking_mode == "COUNTED":
            raise DomainError(tr("Say how many {unit}s were {what}", unit=c.unit, what=what))
        return qty
    if c.tracking_mode == "COUNTED" and float(qty) != int(qty):
        raise DomainError(tr("{name} is counted in whole {unit}s", name=c.name, unit=c.unit))
    return qty


def consumable_txn(session: Session, consumable_id: int, *, kind: str, qty: float | None, on: str,
                   cost_cents: int | None = None, note: str | None = None, packages: int | None = None,
                   work_session_id: int | None = None, shop: str | None = None) -> ConsumableTxn:
    """PURCHASE (+), RETURN to the shop (−), ADJUST (signed correction after a count), USE (−)."""
    c = get(session, consumable_id)
    if kind not in TXN_SIGN:
        raise DomainError(tr("kind must be one of {items}", items=', '.join(TXN_SIGN)))
    if kind == "USE":
        return use(session, consumable_id, qty=qty, on=on, note=note, work_session_id=work_session_id)
    qty = _whole(c, qty, {"PURCHASE": "bought", "RETURN": "returned", "ADJUST": "corrected"}[kind])
    if kind in ("PURCHASE", "RETURN") and qty is not None and qty <= 0:
        raise DomainError(tr("Quantity must be positive"))
    if kind == "RETURN" and c.track_stock:
        have = level(session, c)["qty"]
        if qty > have:
            raise DomainError(tr("Only {have} {unit}(s) in stock; cannot return {qty}", have=format(have, 'g'), unit=c.unit, qty=format(qty, 'g')))
    if kind == "ADJUST" and not note:
        raise DomainError(tr("Say why the stock is corrected (e.g. 'counted drawer')"))
    t = ConsumableTxn(consumable_id=c.id, kind=kind, qty=qty, occurred_on=on[:10], packages=packages,
                      cost_cents=cost_cents if kind in ("PURCHASE", "RETURN") else None, note=note,
                      work_session_id=work_session_id,
                      shop=(shop or "").strip() or None if kind in ("PURCHASE", "RETURN") else None)
    session.add(t)
    session.flush()
    return t


def use(session: Session, consumable_id: int, *, qty: float | None, on: str, note: str | None = None,
        work_session_id: int | None = None, maintenance_event_id: int | None = None,
        component_id: int | None = None) -> ConsumableTxn:
    """Use supplies. Counted stock needs a whole quantity and enough stock; bulk amounts may be unknown."""
    c = get(session, consumable_id)
    qty = _whole(c, qty, "used")
    if qty is not None and qty <= 0:
        raise DomainError(tr("Quantity used must be positive"))
    if c.tracking_mode == "COUNTED":
        have = level(session, c)["qty"]
        if qty > have:
            raise DomainError(tr("Only {have} {unit}(s) of {name} in stock. Record the purchase or a stock correction first.", have=format(have, 'g'), unit=c.unit, name=c.name))
    t = ConsumableTxn(consumable_id=c.id, kind="USE", qty=qty, occurred_on=on[:10], note=note,
                      work_session_id=work_session_id, maintenance_event_id=maintenance_event_id,
                      component_id=component_id)
    session.add(t)
    session.flush()
    return t


def draw_component(session: Session, consumable_id: int, *, on: str, label: str | None = None,
                   work_session_id: int | None = None) -> Component:
    """Take one unit out of counted stock and give it its own identity (to install it)."""
    c = get(session, consumable_id)
    if c.tracking_mode != "COUNTED" or not c.component_type:
        raise DomainError(tr("{name} is not stock of a part type", name=c.name))
    txn = use(session, c.id, qty=1, on=on, note="taken from stock to install", work_session_id=work_session_id)
    comp = create_component(session, component_type=c.component_type, label=label or _stock_label(session, c),
                            product_id=c.product_id, prior_usage="NEW", work_session_id=work_session_id,
                            from_stock_txn_id=txn.id)
    txn.component_id = comp.id
    session.flush()
    return comp


def _stock_label(session: Session, c: Consumable) -> str:
    if not c.product_id and c.name:
        return c.name          # "Conti Race 28" (tires and tubes may share a name; others get "(2)"), DECISIONS 127
    if c.product_id and c.component_type in (*SAME_NAME_TYPES, *LETTER_TYPES):
        p = session.get(Product, c.product_id)
        return f"{p.maker or ''} {p.model}".strip()     # just the product name (DECISIONS 129)
    base = COMPONENT_TYPES[c.component_type].name
    if c.product_id:
        p = session.get(Product, c.product_id)
        base = f"{base} {p.model}"
    n = 1
    while session.scalar(select(Component).where(Component.component_type == c.component_type,
                                                 Component.label == f"{base} #{n}")):
        n += 1
    return f"{base} #{n}"


def individual_spares(session: Session, component_type: str | None, product_id: int | None) -> list[Component]:
    """Individually tracked parts off the bike and ready (used spares, or new ones with an identity)."""
    q = select(Component).where(Component.status == "ACTIVE", Component.disposition == "STORED")
    if component_type:
        q = q.where(Component.component_type == component_type)
    if product_id:
        q = q.where(Component.product_id == product_id)
    return [c for c in session.scalars(q.order_by(Component.label)) if not open_installation(session, c.id)]


def consumable_stock(session: Session) -> list[dict]:
    out = []
    for c in session.scalars(select(Consumable).order_by(Consumable.tracking_mode.desc(), Consumable.kind,
                                                         Consumable.name)):
        lv = level(session, c)
        txns = lv["txns"]
        stock = {"qty": lv["qty"], "known": lv["known"]} if c.track_stock else None
        individual = individual_spares(session, c.component_type, c.product_id) if c.product_id else []
        available = (lv["qty"] if c.track_stock else None)
        total = None if available is None else available + len(individual)
        low = c.min_stock is not None and total is not None and total < c.min_stock
        out.append({"id": c.id, "kind": c.kind, "name": c.name, "maker": c.maker, "unit": c.unit,
                    "unit_note": c.unit_note, "tracking_mode": c.tracking_mode, "component_type": c.component_type,
                    "product_id": c.product_id, "product": _product_name(session, c.product_id),
                    "storage_location": c.storage_location, "min_stock": c.min_stock,
                    "container_size": c.container_size, "track_stock": c.track_stock, "stock": stock,
                    "individual_spares": [{"id": x.id, "label": x.label} for x in individual],
                    "available_total": total, "low": low,
                    "purchases": sum(1 for t in txns if t.kind == "PURCHASE"),
                    "uses": sum(1 for t in txns if t.kind == "USE"),
                    "spent_cents": sum((t.cost_cents or 0) * (1 if t.kind == "PURCHASE" else -1)
                                       for t in txns if t.kind in ("PURCHASE", "RETURN")),
                    "notes": c.notes})
    return out


def spare_check(session: Session) -> list[dict]:
    """Spares kept per part type (settings "spare_minimums", default 2 tubes and 1 tire): counted stock of
    that type plus stored individual spares, whatever the product."""
    from bikelog.services import settings
    out = []
    for ctype, minimum in settings.spare_minimums(session).items():
        if ctype not in COMPONENT_TYPES:
            continue
        in_stock = sum(level(session, c)["qty"] for c in session.scalars(select(Consumable).where(
            Consumable.component_type == ctype, Consumable.tracking_mode == "COUNTED", Consumable.track_stock)))
        individual = len(individual_spares(session, ctype, None))
        have = int(in_stock) + individual
        name = COMPONENT_TYPES[ctype].name.lower()
        unit = STOCK_UNITS.get(ctype, (name, ""))[0]
        out.append({"component_type": ctype, "type_name": COMPONENT_TYPES[ctype].name, "unit": unit,
                    "have": have, "in_stock": int(in_stock), "individual": individual, "minimum": minimum,
                    "low": have < minimum,
                    "text": tr("{have} spare {x}, keep at least {minimum}", have=have, x=unit_word(unit, have), minimum=minimum)})
    return out


def product_spares(session: Session, product_id: int) -> dict:
    """Spares of one product against its "spares to keep" (DECISIONS 163).

    Counts: counted stock of this product (stock lines that track their amount) plus its individually
    tracked parts that are off the bike, active and stored. A stored part that still needs preparation (a
    chain to wax) counts, because it is yours and ready after the job; it is reported apart. Parts that are
    installed, awaiting inspection or repair (also away at a shop), worn chains and retired parts never count.
    """
    from bikelog.services import maintenance as m
    p = session.get(Product, product_id)
    if not p:
        raise NotFound(tr("Product not found"))
    counted = sum(int(level(session, c)["qty"]) for c in session.scalars(select(Consumable).where(
        Consumable.product_id == product_id, Consumable.tracking_mode == "COUNTED", Consumable.track_stock)))
    ready = prep = worn = installed = repair = retired = 0
    for c in session.scalars(select(Component).where(Component.product_id == product_id)):
        if c.status != "ACTIVE":
            retired += 1
        elif open_installation(session, c.id) or c.disposition == "IN_USE":
            installed += 1
        elif c.disposition != "STORED":
            repair += 1
        else:
            state = m.chain_row(session, c)["state"] if c.component_type == "CHAIN" else None
            if state == "WORN":
                worn += 1
            elif state in ("NEEDS_HOT_WAX", "NEW_UNWAXED", "UNKNOWN"):
                prep += 1
            else:
                ready += 1
    have = counted + ready + prep
    minimum = p.min_spares or 0
    return {"product_id": p.id, "component_type": p.component_type, "minimum": p.min_spares, "have": have,
            "counted": counted, "ready": ready, "needs_preparation": prep, "not_counted": {
                "installed": installed, "awaiting_repair": repair, "worn": worn, "retired": retired},
            "low": bool(minimum) and have < minimum, "need": max(0, minimum - have)}


def _product_label(p: Product) -> str:
    return " ".join(x for x in (p.maker, p.model) if x)


def shopping_list(session: Session) -> list[dict]:
    """Suggestions only: products, stock lines and part types below what you keep (DECISIONS 163).

    1. A product with "spares to keep" below its minimum is one row (source PRODUCT).
    2. A stock line below its own minimum is one row (source STOCK_LINE); if the same product also has a
       product row, the two become one row that asks for the larger number, never the sum.
    3. A part type below Settings → Spares to keep (source TYPE) asks only for what the product rows of that
       type do not already cover, so buying the suggested chains is never asked for twice.
    4. Items you added yourself (open: To buy or Ordered) cover the row they name, and the part type.
    Without product minimums and items of your own the list is exactly what it was before.
    """
    out = []
    products: dict[int, dict] = {}
    for p in session.scalars(select(Product).where(Product.min_spares.is_not(None), Product.min_spares > 0)):
        row = product_spares(session, p.id)
        if not row["low"]:
            continue
        unit = STOCK_UNITS.get(p.component_type, (COMPONENT_TYPES[p.component_type].name.lower()
                                                  if p.component_type in COMPONENT_TYPES else "piece", ""))[0]
        detail = trn("{have} spare (minimum {minimum})", "{have} spares (minimum {minimum})", row["have"],
                     have=row["have"], minimum=row["minimum"])
        if row["needs_preparation"]:
            detail += tr("; {n} of them still needs preparation", n=row["needs_preparation"])
        products[p.id] = {"source": "PRODUCT", "consumable_id": None, "product_id": p.id,
                          "component_type": p.component_type, "name": _product_label(p), "unit": unit,
                          "maker": p.maker, "model": p.model,
                          "available": row["have"], "min_stock": row["minimum"], "suggested_qty": row["need"],
                          "text": tr("Buy {need} {unit}: {detail}", need=row["need"], unit=unit_word(unit, row["need"]),
                                     detail=detail)}
    for row in consumable_stock(session):
        if row["low"]:
            need = row["min_stock"] - row["available_total"]
            qty = need if row["tracking_mode"] != "COUNTED" else int(-(-need // 1))
            line = {"source": "STOCK_LINE", "consumable_id": row["id"], "product_id": row["product_id"],
                    "component_type": row["component_type"], "name": row["name"], "unit": row["unit"],
                    "available": row["available_total"], "min_stock": row["min_stock"],
                    "suggested_qty": qty,
                    "text": tr("Buy {need} {row}(s) of {row2}: {row3} available, minimum {row4}", need=format(need, 'g'), row=row['unit'], row2=row['name'], row3=format(row['available_total'], 'g'), row4=format(row['min_stock'], 'g'))}
            prod = products.get(row["product_id"]) if row["product_id"] else None
            if prod:
                # one product, two minimums: one row with the larger need (the stock line knows how to buy it)
                if prod["suggested_qty"] > qty:
                    line.update(suggested_qty=prod["suggested_qty"], text=prod["text"], min_stock=prod["min_stock"])
                line["also"] = "PRODUCT"
                del products[row["product_id"]]
            out.append(line)
    # 4. items you put on the list yourself (open: To buy or Ordered) cover the suggestion they name
    #    (DECISIONS 164): each item once, for its stock line or else its product; what's left is suggested.
    from bikelog.services import shopping
    manual = shopping.open_cover(session)
    used: set[int] = set()
    rows = out + list(products.values())
    for r in rows:
        mine = [it for it in manual if it.id not in used and (
            (r["consumable_id"] and it.consumable_id == r["consumable_id"])
            or (r.get("product_id") and it.product_id == r["product_id"]))]
        if mine:
            used.update(it.id for it in mine)
            r["on_list"] = sum(it.qty for it in mine)
            r["suggested_qty"] = max(0, r["suggested_qty"] - r["on_list"])
    out = [r for r in out if r["suggested_qty"] > 0]
    products = {k: r for k, r in products.items() if r["suggested_qty"] > 0}
    # only needs that come from product minimums cover a type minimum; plain stock lines never did.
    # Items on your list of that type count too (they will be spares of that type once bought).
    covered: dict[str, float] = {}
    for r in out + list(products.values()):
        if r["source"] == "PRODUCT" or r.get("also") == "PRODUCT":
            covered[r["component_type"]] = covered.get(r["component_type"], 0) + int(r["suggested_qty"])
    for it in manual:
        if it.component_type:
            covered[it.component_type] = covered.get(it.component_type, 0) + it.qty
    spares = []
    for row in spare_check(session):
        if row["low"]:
            need = int(row["minimum"] - row["have"] - covered.get(row["component_type"], 0))
            if need <= 0:
                continue
            on = sum(it.qty for it in manual if it.component_type == row["component_type"])
            spares.append({**({"on_list": on} if on else {}), "source": "TYPE", "consumable_id": None, "product_id": None,
                           "component_type": row["component_type"],
                           "name": tr("Spare {units}", units=unit_word(row['unit'], 2)), "unit": row["unit"], "available": row["have"],
                           "min_stock": row["minimum"], "suggested_qty": need,
                           "text": tr("Buy {need} {unit}: {text}", need=need, unit=unit_word(row['unit'], need), text=row['text'])})
    return out + list(products.values()) + spares


def txn_history(session: Session, consumable_id: int) -> list[dict]:
    return [{"id": t.id, "kind": t.kind, "qty": t.qty, "packages": t.packages, "on": t.occurred_on,
             "cost_cents": t.cost_cents, "note": t.note, "shop": t.shop, "component_id": t.component_id,
             "work_session_id": t.work_session_id, "maintenance_event_id": t.maintenance_event_id,
             "voided": bool(t.voided_at)}
            for t in session.scalars(select(ConsumableTxn).where(ConsumableTxn.consumable_id == consumable_id)
                                     .order_by(ConsumableTxn.occurred_on.desc(), ConsumableTxn.id.desc()))]
