"""Shopping list items you add yourself

Revision ID: 0028
Revises: 0027
Create Date: 2026-12-07 13:00:00

Dirk 2026-12-07 (UX redesign phase 5): put anything on the shopping list by hand (description, quantity,
optional product, notes) and move it To buy → Ordered → Purchased; Ordered can go back to To buy. Ordering
never adds stock. Receiving uses the normal purchase (stock line purchase or Add part) and links it here.

* New table shopping_item. No existing table or row changes: the shopping list shows exactly the automatic
  suggestions it showed before until you add an item. DECISIONS 164.
"""
from alembic import op
import sqlalchemy as sa


revision = '0028'
down_revision = '0027'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        'shopping_item',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('uuid', sa.String(36), nullable=False, unique=True),
        sa.Column('description', sa.Text(), nullable=False),
        sa.Column('qty', sa.Float(), nullable=False),
        sa.Column('product_id', sa.Integer(), sa.ForeignKey('product.id'), nullable=True),
        sa.Column('consumable_id', sa.Integer(), sa.ForeignKey('consumable.id'), nullable=True),
        sa.Column('component_type', sa.String(32), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('status', sa.String(10), nullable=False, server_default='TO_BUY'),
        sa.Column('ordered_on', sa.String(10), nullable=True),
        sa.Column('purchased_on', sa.String(10), nullable=True),
        sa.Column('received_txn_id', sa.Integer(), nullable=True),
        sa.Column('received_component_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.String(20), nullable=False),
        sa.Column('updated_at', sa.String(20), nullable=False),
        sa.Column('voided_at', sa.String(20), nullable=True),
        sa.CheckConstraint("status IN ('TO_BUY','ORDERED','PURCHASED')", name='ck_shopping_item_status'),
        sa.CheckConstraint('qty > 0', name='ck_shopping_item_qty'),
    )
    op.create_index('ix_shopping_item_product_id', 'shopping_item', ['product_id'])


def downgrade() -> None:
    op.drop_index('ix_shopping_item_product_id', table_name='shopping_item')
    op.drop_table('shopping_item')
