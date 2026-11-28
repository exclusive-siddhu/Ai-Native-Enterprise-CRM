"""Add decision and executed_at columns to approvals

Revision ID: 003_approval_decision_executed_at
Revises: 002_approval_tracking
Create Date: 2026-11-27
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "003_approval_decision"
down_revision: Union[str, None] = "002_approval_tracking"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def _has_column(table_name: str, col_name: str) -> bool:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    cols = [c["name"] for c in inspector.get_columns(table_name)]
    return col_name in cols


def upgrade() -> None:
    if not _has_column("approvals", "decision"):
        op.add_column("approvals", sa.Column("decision", sa.String(length=20), nullable=True))
    if not _has_column("approvals", "executed_at"):
        op.add_column("approvals", sa.Column("executed_at", sa.DateTime(timezone=True), nullable=True))


def downgrade() -> None:
    for col in ("executed_at", "decision"):
        if _has_column("approvals", col):
            op.drop_column("approvals", col)
