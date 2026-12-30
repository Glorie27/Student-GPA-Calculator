"""Create complete ScholarTrack database structure.

Revision ID: 46f5f8580e8f
Revises:
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "46f5f8580e8f"
down_revision: Union[str, Sequence[str], None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:

    # USERS TABLE
    op.create_table(
        "users",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("full_name", sa.String(100), nullable=False),
        sa.Column("email", sa.String(255), nullable=False),
        sa.Column("hashed_password", sa.String(255), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )

    op.create_index("ix_users_id", "users", ["id"])
    op.create_index("ix_users_email", "users", ["email"], unique=True)

    # STUDENTS TABLE
    op.create_table(
        "students",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("full_name", sa.String(100), nullable=False),
        sa.Column("matric_number", sa.String(30), nullable=False),
        sa.Column("department", sa.String(100), nullable=True),
        sa.Column("level", sa.Integer(), nullable=True),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("matric_number"),
        sa.UniqueConstraint("user_id"),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"]),
    )

    op.create_index("ix_students_id", "students", ["id"])
    op.create_index("ix_students_user_id", "students", ["user_id"], unique=True)

    # STUDENT COURSES TABLE
    op.create_table(
        "student_courses",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("student_id", sa.Integer(), nullable=False),
        sa.Column("course_code", sa.String(20), nullable=False),
        sa.Column("course_name", sa.String(100), nullable=False),
        sa.Column("credit_unit", sa.Integer(), nullable=False),
        sa.Column("score", sa.Float(), nullable=False),
        sa.Column("semester", sa.String(30), nullable=False),
        sa.Column("academic_session", sa.String(20), nullable=False),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(
            "student_id",
            "course_code",
            "semester",
            "academic_session",
            name="unique_student_course_per_semester",
        ),
        sa.ForeignKeyConstraint(
            ["student_id"],
            ["students.id"],
            ondelete="CASCADE",
        ),
    )

    op.create_index("ix_student_courses_id", "student_courses", ["id"])
    op.create_index(
        "ix_student_courses_student_id",
        "student_courses",
        ["student_id"],
    )


def downgrade() -> None:

    op.drop_table("student_courses")
    op.drop_table("students")
    op.drop_table("users")
