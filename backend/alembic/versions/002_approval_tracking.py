"""Add approval requester/decider tracking columns

Revision ID: 002_approval_tracking
Revises: 001_initial_schema
Create Date: 2026-11-27
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "002_approval_tracking"
down_revision: Union[str, None] = "001_initial_schema"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def _has_column(table_name: str, col_name: str) -> bool:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    cols = [c["name"] for c in inspector.get_columns(table_name)]
    return col_name in cols


def upgrade() -> None:
    if not _has_column("approvals", "requested_via"):
        op.add_column("approvals", sa.Column("requested_via", sa.String(length=100), nullable=True))
    if not _has_column("approvals", "decided_by_user_id"):
        op.add_column("approvals", sa.Column("decided_by_user_id", sa.String(length=36), nullable=True))
    if not _has_column("approvals", "decided_at"):
        op.add_column("approvals", sa.Column("decided_at", sa.DateTime(timezone=True), nullable=True))
    if not _has_column("approvals", "decision_note"):
        op.add_column("approvals", sa.Column("decision_note", sa.Text(), nullable=True))


def downgrade() -> None:
    for col in ("decision_note", "decided_at", "decided_by_user_id", "requested_via"):
        if _has_column("approvals", col):
            op.drop_column("approvals", col)
