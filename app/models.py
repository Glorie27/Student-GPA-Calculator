from sqlalchemy import String, Integer, Float, ForeignKey, UniqueConstraint

from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class Student(Base):
    __tablename__ = "students"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)

    full_name: Mapped[str] = mapped_column(String(100), nullable=False)

    matric_number: Mapped[str] = mapped_column(String(30), unique=True, nullable=False)

    department: Mapped[str | None] = mapped_column(String(100), nullable=True)

    level: Mapped[int | None] = mapped_column(Integer, nullable=True)


class StudentCourse(Base):
    __tablename__ = "student_courses"

    __table_args__ = (
        UniqueConstraint(
            "student_id",
            "course_code",
            "semester",
            "academic_session",
            name="unique_student_course_per_semester",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True, index=True)

    student_id: Mapped[int] = mapped_column(
        ForeignKey("students.id"), nullable=False, index=True
    )

    course_code: Mapped[str] = mapped_column(String(20), nullable=False)

    course_name: Mapped[str] = mapped_column(String(100), nullable=False)

    credit_unit: Mapped[int] = mapped_column(Integer, nullable=False)

    score: Mapped[float] = mapped_column(Float, nullable=False)

    semester: Mapped[str] = mapped_column(String(30), nullable=False)

    academic_session: Mapped[str] = mapped_column(String(20), nullable=False)
