"""sprint2_part2_invitations

Revision ID: 773345727bd6
Revises: cf15b2ff7530
Create Date: 2026-07-10 13:44:54.424465

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = '773345727bd6'
down_revision: Union[str, Sequence[str], None] = 'cf15b2ff7530'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("DROP TABLE IF EXISTS organization_invitations CASCADE")
    op.execute("DROP TABLE IF EXISTS teams CASCADE")

    # 1. Create Team Table
    op.create_table('teams',
        sa.Column('id', sa.UUID(), nullable=False),
        sa.Column('organization_id', sa.UUID(), nullable=False),
        sa.Column('department_id', sa.UUID(), nullable=False),
        sa.Column('name', sa.Text(), nullable=False),
        sa.ForeignKeyConstraint(['department_id'], ['departments.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['organization_id'], ['organizations.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )

    # 2. Create OrganizationInvitation Table
    op.create_table('organization_invitations',
        sa.Column('id', sa.UUID(), nullable=False),
        sa.Column('organization_id', sa.UUID(), nullable=False),
        sa.Column('branch_id', sa.UUID(), nullable=True),
        sa.Column('department_id', sa.UUID(), nullable=True),
        sa.Column('team_id', sa.UUID(), nullable=True),
        sa.Column('role_id', sa.Text(), nullable=False),
        sa.Column('inviter_id', sa.UUID(), nullable=True),
        sa.Column('email', sa.String(length=255), nullable=False),
        sa.Column('status', sa.String(length=50), nullable=False, server_default='PENDING'),
        sa.Column('token', sa.String(length=255), nullable=False),
        sa.Column('expires_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['branch_id'], ['branches.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['department_id'], ['departments.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['inviter_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['organization_id'], ['organizations.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['team_id'], ['teams.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_organization_invitations_email'), 'organization_invitations', ['email'], unique=False)
    op.create_index(op.f('ix_organization_invitations_token'), 'organization_invitations', ['token'], unique=True)

    # 3. Update OrganizationMember
    op.add_column('organization_members', sa.Column('team_id', sa.UUID(), nullable=True))
    op.add_column('organization_members', sa.Column('status', sa.String(length=50), server_default='ACTIVE', nullable=False))
    
    # Data migration for status
    op.execute("UPDATE organization_members SET status = 'ACTIVE' WHERE is_active = true")
    op.execute("UPDATE organization_members SET status = 'DISABLED' WHERE is_active = false")
    
    op.create_foreign_key('fk_org_members_teams', 'organization_members', 'teams', ['team_id'], ['id'], ondelete='SET NULL')
    op.drop_column('organization_members', 'is_active')

    # 4. Update User
    op.add_column('users', sa.Column('preferred_workspace_branch_id', sa.UUID(), nullable=True))
    op.add_column('users', sa.Column('preferred_workspace_department_id', sa.UUID(), nullable=True))
    op.add_column('users', sa.Column('preferred_workspace_team_id', sa.UUID(), nullable=True))
    op.create_foreign_key('fk_users_teams', 'users', 'teams', ['preferred_workspace_team_id'], ['id'], ondelete='SET NULL')
    op.create_foreign_key('fk_users_depts', 'users', 'departments', ['preferred_workspace_department_id'], ['id'], ondelete='SET NULL')
    op.create_foreign_key('fk_users_branches', 'users', 'branches', ['preferred_workspace_branch_id'], ['id'], ondelete='SET NULL')


def downgrade() -> None:
    op.drop_constraint('fk_users_teams', 'users', type_='foreignkey')
    op.drop_constraint('fk_users_depts', 'users', type_='foreignkey')
    op.drop_constraint('fk_users_branches', 'users', type_='foreignkey')
    op.drop_column('users', 'preferred_workspace_team_id')
    op.drop_column('users', 'preferred_workspace_department_id')
    op.drop_column('users', 'preferred_workspace_branch_id')

    op.add_column('organization_members', sa.Column('is_active', sa.BOOLEAN(), autoincrement=False, nullable=True))
    op.execute("UPDATE organization_members SET is_active = true WHERE status = 'ACTIVE'")
    op.execute("UPDATE organization_members SET is_active = false WHERE status != 'ACTIVE'")
    op.drop_constraint('fk_org_members_teams', 'organization_members', type_='foreignkey')
    op.drop_column('organization_members', 'status')
    op.drop_column('organization_members', 'team_id')

    op.drop_index(op.f('ix_organization_invitations_token'), table_name='organization_invitations')
    op.drop_index(op.f('ix_organization_invitations_email'), table_name='organization_invitations')
    op.drop_table('organization_invitations')

    op.drop_table('teams')
