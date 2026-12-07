"""Shopping list items you add yourself (DECISIONS 164).

To buy → Ordered → Purchased; Ordered can go back to To buy. Ordering never changes stock. Receiving is the
normal purchase (a stock line purchase, or Add part for individually tracked parts), done in the same
transaction as the status change and linked to the item, so one item is never received twice. If that
purchase is undone (its work session) or the part made by it is deleted as entered by mistake, the item is
open again. Open items with a product, stock line or part type cover that much of an automatic suggestion, so
nothing is asked for twice. Removing an item keeps its row (voided_at).
"""
from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session

from bikelog.catalog import COMPONENT_TYPES
from bikelog.i18n import tr
from bikelog.models import Component, Consumable, ConsumableTxn, Product, ShoppingItem
from bikelog.services.errors import Conflict, DomainError, NotFound
from bikelog.timeutil import today_local, utc_now

STATUSES = ("TO_BUY", "ORDERED", "PURCHASED")


def _today(session: Session) -> str:
    from bikelog.services import settings
    return today_local(settings.get(session, "timezone")).isoformat()


def _get(session: Session, item_id: int) -> ShoppingItem:
    it = session.get(ShoppingItem, item_id)
    if not it or it.voided_at:
        raise NotFound(tr("Shopping list item not found"))
    return it


def status(session: Session, it: ShoppingItem) -> str:
    """The stored status, except a purchase that was undone (or its part deleted) opens the item again."""
    if it.status != "PURCHASED":
        return it.status
    if it.received_txn_id:
        t = session.get(ConsumableTxn, it.received_txn_id)
        if not t or t.voided_at:
            return "ORDERED" if it.ordered_on else "TO_BUY"
    if it.received_component_id and not session.get(Component, it.received_component_id):
        return "ORDERED" if it.ordered_on else "TO_BUY"
    return "PURCHASED"


def is_open(session: Session, it: ShoppingItem) -> bool:
    return not it.voided_at and status(session, it) != "PURCHASED"


def _qty(v) -> float:
    try:
        q = float(v)
    except (TypeError, ValueError):
        raise DomainError(tr("Quantity: a number above 0")) from None
    if not 0 < q <= 999:
        raise DomainError(tr("Quantity: a number above 0"))
    return q


def _product_label(p: Product) -> str:
    return " ".join(x for x in (p.maker, p.model) if x)


def _stock_line_for(session: Session, product_id: int) -> int | None:
    lines = list(session.scalars(select(Consumable.id).where(Consumable.product_id == product_id,
                                                              Consumable.tracking_mode == "COUNTED")))
    return lines[0] if len(lines) == 1 else None


def _check_duplicate(session: Session, it: ShoppingItem) -> None:
    for o in session.scalars(select(ShoppingItem).where(ShoppingItem.voided_at.is_(None), ShoppingItem.id != (it.id or 0))):
        if not is_open(session, o):
            continue
        if it.product_id and o.product_id == it.product_id:
            raise Conflict(tr("{name} is already on your shopping list: change its quantity there", name=o.description))
        if it.consumable_id and o.consumable_id == it.consumable_id:
            raise Conflict(tr("{name} is already on your shopping list: change its quantity there", name=o.description))
        if not it.product_id and not o.product_id and o.description.casefold() == it.description.casefold():
            raise Conflict(tr("{name} is already on your shopping list: change its quantity there", name=o.description))


def row(session: Session, it: ShoppingItem) -> dict:
    p = session.get(Product, it.product_id) if it.product_id else None
    return {"id": it.id, "uuid": it.uuid, "description": it.description, "qty": it.qty, "notes": it.notes,
            "product_id": it.product_id, "product": _product_label(p) if p else None,
            "maker": p.maker if p else None, "model": p.model if p else None,
            "consumable_id": it.consumable_id, "component_type": it.component_type,
            "status": status(session, it), "ordered_on": it.ordered_on, "purchased_on": it.purchased_on,
            "received_txn_id": it.received_txn_id, "received_component_id": it.received_component_id,
            "created_at": it.created_at}


def list_items(session: Session, purchased_since: str | None = None) -> list[dict]:
    """Open items (To buy, then Ordered), then purchased ones on or after purchased_since (all if None)."""
    out = []
    for it in session.scalars(select(ShoppingItem).where(ShoppingItem.voided_at.is_(None)).order_by(ShoppingItem.id)):
        r = row(session, it)
        if r["status"] == "PURCHASED" and purchased_since and (it.purchased_on or "") < purchased_since:
            continue
        out.append(r)
    order = {"TO_BUY": 0, "ORDERED": 1, "PURCHASED": 2}
    return sorted(out, key=lambda r: (order[r["status"]], r["id"]))


def create(session: Session, description: str | None = None, qty: float = 1, product_id: int | None = None,
           notes: str | None = None, consumable_id: int | None = None, component_type: str | None = None) -> ShoppingItem:
    p = session.get(Product, product_id) if product_id else None
    if product_id and not p:
        raise NotFound(tr("Product not found"))
    line = session.get(Consumable, consumable_id) if consumable_id else None
    if consumable_id and not line:
        raise NotFound(tr("Stock line not found"))
    if component_type and component_type not in COMPONENT_TYPES:
        raise DomainError(tr("Unknown part type {ctype}", ctype=component_type))
    desc = (description or "").strip() or (_product_label(p) if p else (line.name if line else ""))
    if not desc:
        raise DomainError(tr("Say what to buy"))
    it = ShoppingItem(description=desc, qty=_qty(qty), product_id=p.id if p else (line.product_id if line else None),
                      notes=(notes or "").strip() or None,
                      consumable_id=line.id if line else (_stock_line_for(session, p.id) if p else None),
                      component_type=component_type or (p.component_type if p else (line.component_type if line else None)),
                      status="TO_BUY")
    _check_duplicate(session, it)
    session.add(it)
    session.flush()
    return it


def update(session: Session, item_id: int, **fields) -> ShoppingItem:
    it = _get(session, item_id)
    if status(session, it) == "PURCHASED":
        raise Conflict(tr("This item was already bought; it can't be changed any more"))
    if "description" in fields:
        d = (fields["description"] or "").strip()
        if not d:
            raise DomainError(tr("Say what to buy"))
        it.description = d
    if "qty" in fields:
        it.qty = _qty(fields["qty"])
    if "notes" in fields:
        it.notes = (fields["notes"] or "").strip() or None
    if "product_id" in fields:
        pid = fields["product_id"]
        p = session.get(Product, pid) if pid else None
        if pid and not p:
            raise NotFound(tr("Product not found"))
        it.product_id = p.id if p else None
        it.component_type = p.component_type if p else None
        it.consumable_id = _stock_line_for(session, p.id) if p else None
    _check_duplicate(session, it)
    it.updated_at = utc_now()
    return it


def set_status(session: Session, item_id: int, new: str, on: str | None = None) -> ShoppingItem:
    """To buy ↔ Ordered, or Purchased without adding anything to the inventory (things the app doesn't track).
    Purchases that add stock or parts go through receive()."""
    it = _get(session, item_id)
    if new not in STATUSES:
        raise DomainError(tr("Unknown status {status}", status=new))
    cur = status(session, it)
    if cur == "PURCHASED":
        raise Conflict(tr("This item was already bought; it can't be changed any more"))
    if new == "ORDERED":
        it.ordered_on = (on or _today(session))[:10]
    elif new == "TO_BUY":
        it.ordered_on = None
    else:
        it.purchased_on = (on or _today(session))[:10]
        it.received_txn_id = it.received_component_id = None
    it.status = new
    it.updated_at = utc_now()
    return it


def receive(session: Session, item_id: int, on: str | None, txn_id: int | None = None, component_id: int | None = None) -> ShoppingItem:
    """Mark an item purchased by the purchase just recorded in the same transaction (stock line purchase or
    Add part). An item that is already purchased can't be received again: the whole purchase is refused."""
    it = _get(session, item_id)
    if status(session, it) == "PURCHASED":
        raise Conflict(tr("{name} was already received; record another purchase without the shopping list item",
                          name=it.description))
    it.status = "PURCHASED"
    it.purchased_on = (on or _today(session))[:10]
    it.received_txn_id = txn_id
    it.received_component_id = component_id
    it.updated_at = utc_now()
    return it


def void(session: Session, item_id: int) -> None:
    it = _get(session, item_id)
    it.voided_at = utc_now()


def open_cover(session: Session) -> list[ShoppingItem]:
    """Open items that can cover an automatic suggestion (they name a product, stock line or part type)."""
    return [it for it in session.scalars(select(ShoppingItem).where(ShoppingItem.voided_at.is_(None)))
            if (it.product_id or it.consumable_id or it.component_type) and is_open(session, it)]
