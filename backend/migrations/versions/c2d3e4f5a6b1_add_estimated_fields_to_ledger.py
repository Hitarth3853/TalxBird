"""add estimated fields to ledger transactions

Revision ID: c2d3e4f5a6b1
Revises: b1c2d3e4f5a6
Create Date: 2026-07-03 17:29:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'c2d3e4f5a6b1'
down_revision: Union[str, Sequence[str], None] = 'b1c2d3e4f5a6'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Add pre-execution estimation columns to ledger_transactions.

    These four columns allow the AI Budget Engine to compare its pre-execution
    cost/token estimates against the actual values returned by the LLM provider,
    enabling continuous forecasting improvement in later phases.
    """
    op.add_column('ledger_transactions',
        sa.Column('estimated_provider', sa.String(length=50), nullable=True))
    op.add_column('ledger_transactions',
        sa.Column('estimated_model', sa.String(length=100), nullable=True))
    op.add_column('ledger_transactions',
        sa.Column('estimated_tokens', sa.Integer(), nullable=True))
    op.add_column('ledger_transactions',
        sa.Column('estimated_cost', sa.Float(), nullable=True))


def downgrade() -> None:
    """Remove pre-execution estimation columns from ledger_transactions."""
    op.drop_column('ledger_transactions', 'estimated_cost')
    op.drop_column('ledger_transactions', 'estimated_tokens')
    op.drop_column('ledger_transactions', 'estimated_model')
    op.drop_column('ledger_transactions', 'estimated_provider')
