"""Bike photo

Revision ID: 0026
Revises: 0025
Create Date: 2026-12-06 23:30:00

Dirk 2026-12-06 (UX redesign phase 2): a photo per bike for the garage cards and the bike page.

* bike.photo: path of the photo file inside the data folder's attachments/ (e.g. "bikes/<uuid>-<stamp>.jpg"),
  NULL = no photo. Only a new nullable column: no existing row changes, nothing is deleted.
* The files live in attachments/, so full exports, imports and kept copies already carry them.
"""
from alembic import op
import sqlalchemy as sa


revision = '0026'
down_revision = '0025'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column('bike', sa.Column('photo', sa.Text(), nullable=True))


def downgrade() -> None:
    # plain DROP COLUMN (SQLite 3.35+): a batch rebuild of bike would trip the foreign keys pointing at it
    op.execute("ALTER TABLE bike DROP COLUMN photo")
