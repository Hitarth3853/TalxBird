"""ai budget engine phase1 tables

Revision ID: b1c2d3e4f5a6
Revises: 68b60f337b60
Create Date: 2026-07-03 17:26:29.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'b1c2d3e4f5a6'
down_revision: Union[str, Sequence[str], None] = 'f6a88907ce4c'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Create AI Budget Engine tables: subscription_plans, feature_quotas, ai_wallets, ledger_transactions."""

    # ── subscription_plans ─────────────────────────────────────────────────
    # NOTE: No 'Free' plan row is seeded here by design. Plans are Pro and
    # Enterprise only. Seed data is applied separately via a data migration or
    # admin seed script.
    op.create_table(
        'subscription_plans',
        sa.Column('id', sa.UUID(), nullable=False),
        sa.Column('name', sa.String(length=50), nullable=False),
        sa.Column('monthly_price', sa.Float(), nullable=False, server_default='0.0'),
        sa.Column('base_ai_credits', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('max_jobs', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('max_resume_matches', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('max_recruiter_agents', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('name'),
    )

    # ── feature_quotas ──────────────────────────────────────────────────────
    op.create_table(
        'feature_quotas',
        sa.Column('id', sa.UUID(), nullable=False),
        sa.Column('user_id', sa.UUID(), nullable=False),
        sa.Column('plan_id', sa.UUID(), nullable=True),
        sa.Column('jobs_used', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('resume_matches_used', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('recruiter_agents_used', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('billing_cycle_start', sa.DateTime(timezone=True), nullable=False),
        sa.Column('billing_cycle_end', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['plan_id'], ['subscription_plans.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('user_id'),
    )

    # ── ai_wallets ──────────────────────────────────────────────────────────
    op.create_table(
        'ai_wallets',
        sa.Column('id', sa.UUID(), nullable=False),
        sa.Column('user_id', sa.UUID(), nullable=False),
        sa.Column('balance_credits', sa.Float(), nullable=False, server_default='0.0'),
        sa.Column('total_purchased', sa.Float(), nullable=False, server_default='0.0'),
        sa.Column('total_consumed', sa.Float(), nullable=False, server_default='0.0'),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('user_id'),
    )

    # ── ledger_transactions ─────────────────────────────────────────────────
    # transaction_type values during Phase 1 (Shadow Accounting):
    #   shadow_usage      – user-attributed AI call; no real deduction applied
    #   system_overhead   – background / platform-attributed AI call
    #   refund            – future: provider error / cache hit refund
    #   purchase          – future: user buys a credit pack
    #   stipend           – future: plan renewal credit grant
    op.create_table(
        'ledger_transactions',
        sa.Column('id', sa.UUID(), nullable=False),
        sa.Column('wallet_id', sa.UUID(), nullable=True),
        sa.Column('user_id', sa.UUID(), nullable=True),
        sa.Column('transaction_type', sa.String(length=50), nullable=False),
        sa.Column('amount', sa.Float(), nullable=False),
        sa.Column('feature_name', sa.String(length=100), nullable=False),
        # ── Actual execution fields ────────────────────────────────────────
        sa.Column('provider', sa.String(length=50), nullable=False),
        sa.Column('model', sa.String(length=100), nullable=False),
        sa.Column('input_tokens', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('output_tokens', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('cost_usd', sa.Float(), nullable=False, server_default='0.0'),
        # ── Pre-execution estimation fields (for forecasting comparison) ───
        sa.Column('estimated_provider', sa.String(length=50), nullable=True),
        sa.Column('estimated_model', sa.String(length=100), nullable=True),
        sa.Column('estimated_tokens', sa.Integer(), nullable=True),
        sa.Column('estimated_cost', sa.Float(), nullable=True),
        # ── Misc ───────────────────────────────────────────────────────────
        sa.Column('context_id', sa.String(length=255), nullable=True),
        sa.Column('timestamp', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['wallet_id'], ['ai_wallets.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )


def downgrade() -> None:
    """Drop AI Budget Engine tables in reverse dependency order."""
    op.drop_table('ledger_transactions')
    op.drop_table('ai_wallets')
    op.drop_table('feature_quotas')
    op.drop_table('subscription_plans')
