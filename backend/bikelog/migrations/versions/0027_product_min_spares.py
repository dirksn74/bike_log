"""Spares to keep per product

Revision ID: 0027
Revises: 0026
Create Date: 2026-12-07 12:00:00

Dirk 2026-12-07 (UX redesign phase 5): keep a number of spares of one product (e.g. two Shimano CN-M8100
chains), next to the per-type minimums (Settings → Spares to keep) and the per-stock-line minimums.

* product.min_spares: whole number of spares to keep of this product; NULL = no product minimum (every
  existing product). Only a new nullable column: no existing row changes, the shopping list stays exactly as
  it was until a product minimum is set. How the three kinds of minimum combine: DECISIONS 163.
"""
from alembic import op
import sqlalchemy as sa


revision = '0027'
down_revision = '0026'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column('product', sa.Column('min_spares', sa.Integer(), nullable=True))


def downgrade() -> None:
    op.execute("ALTER TABLE product DROP COLUMN min_spares")
