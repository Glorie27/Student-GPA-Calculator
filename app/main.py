from fastapi import FastAPI, HTTPException, Depends
from pydantic import BaseModel, Field, ConfigDict
from sqlalchemy.orm import Session
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.calculator import calculate_gpa, calculate_cgpa
from app.database import Base, engine, get_db
from app.models import Student, StudentCourse


# CREATE DATABASE TABLES IF THEY DO NOT EXIST
Base.metadata.create_all(bind=engine)


# INITIALIZE APPLICATION
app = FastAPI(
    title="Student GPA Calculator",
    description="A Student Academic Performance Management System",
    version="2.0.0",
)

from fastapi.middleware.cors import CORSMiddleware


# ADD CORS MIDDLEWARE
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://127.0.0.1:5500", "http://localhost:5500"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ==========================================
# PYDANTIC SCHEMAS
# ==========================================

# STUDENT SCHEMAS


class StudentCreate(BaseModel):
    full_name: str = Field(min_length=2, max_length=100)
    matric_number: str = Field(min_length=1, max_length=30)
    department: str
    level: int = Field(gt=0)


class StudentUpdate(BaseModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=100)
    matric_number: str | None = Field(default=None, min_length=1, max_length=30)
    department: str | None = None
    level: int | None = Field(default=None, gt=0)


class StudentResponse(StudentCreate):
    id: int

    model_config = ConfigDict(from_attributes=True)


# COURSE SCHEMAS


class CourseCreate(BaseModel):
    course_code: str = Field(min_length=1, max_length=20)
    course_name: str = Field(min_length=1, max_length=100)
    credit_unit: int = Field(gt=0)
    score: float = Field(ge=0, le=100)
    semester: str = Field(min_length=1, max_length=30)
    academic_session: str = Field(min_length=1, max_length=20)


class CourseUpdate(BaseModel):
    course_code: str | None = Field(default=None, min_length=1, max_length=20)
    course_name: str | None = Field(default=None, min_length=1, max_length=100)
    credit_unit: int | None = Field(default=None, gt=0)
    score: float | None = Field(default=None, ge=0, le=100)
    semester: str | None = None
    academic_session: str | None = None


class CourseResponse(CourseCreate):
    id: int
    student_id: int

    model_config = ConfigDict(from_attributes=True)


# GPA CALCULATOR SCHEMA


class CourseInput(BaseModel):
    course_code: str
    course_name: str
    credit_unit: int = Field(gt=0)
    score: float = Field(ge=0, le=100)


class GPARequest(BaseModel):
    courses: list[CourseInput] = Field(min_length=1)


# ==========================================
# HOME
# ==========================================


@app.get("/")
def home():
    return {
        "message": "Welcome to Student GPA Calculator",
        "status": "running",
        "version": "2.0.0",
    }


# ==========================================
# STUDENT MANAGEMENT
# ==========================================

# REGISTER STUDENT


@app.post("/students", response_model=StudentResponse, status_code=201)
def create_student(student: StudentCreate, db: Session = Depends(get_db)):
    new_student = Student(**student.model_dump())

    db.add(new_student)

    try:
        db.commit()
        db.refresh(new_student)
        return new_student

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409, detail="A student with this matric number already exists."
        )


# GET ALL STUDENTS


@app.get("/students", response_model=list[StudentResponse])
def get_students(db: Session = Depends(get_db)):
    return db.scalars(select(Student)).all()


# GET ONE STUDENT


@app.get("/students/{student_id}", response_model=StudentResponse)
def get_student(student_id: int, db: Session = Depends(get_db)):
    student = db.get(Student, student_id)

    if student is None:
        raise HTTPException(status_code=404, detail="Student not found.")

    return student


# UPDATE STUDENT


@app.patch("/students/{student_id}", response_model=StudentResponse)
def update_student(
    student_id: int, updates: StudentUpdate, db: Session = Depends(get_db)
):
    student = db.get(Student, student_id)

    if student is None:
        raise HTTPException(status_code=404, detail="Student not found.")

    update_data = updates.model_dump(exclude_unset=True)

    for field, value in update_data.items():
        setattr(student, field, value)

    try:
        db.commit()
        db.refresh(student)
        return student

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409, detail="The matric number is already registered."
        )


# DELETE STUDENT


@app.delete("/students/{student_id}")
def delete_student(student_id: int, db: Session = Depends(get_db)):
    student = db.get(Student, student_id)

    if student is None:
        raise HTTPException(status_code=404, detail="Student not found.")

    # Delete associated courses first
    courses = db.scalars(
        select(StudentCourse).where(StudentCourse.student_id == student_id)
    ).all()

    for course in courses:
        db.delete(course)

    db.delete(student)
    db.commit()

    return {"message": "Student and associated course records deleted."}


# ==========================================
# COURSE MANAGEMENT
# ==========================================

# REGISTER COURSE FOR STUDENT


@app.post(
    "/students/{student_id}/courses", response_model=CourseResponse, status_code=201
)
def add_course(student_id: int, course: CourseCreate, db: Session = Depends(get_db)):
    student = db.get(Student, student_id)

    if student is None:
        raise HTTPException(status_code=404, detail="Student not found.")

    new_course = StudentCourse(student_id=student_id, **course.model_dump())

    db.add(new_course)

    try:
        db.commit()
        db.refresh(new_course)
        return new_course

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="This course is already registered for this semester and academic session.",
        )


# GET ALL COURSES FOR A STUDENT


@app.get("/students/{student_id}/courses", response_model=list[CourseResponse])
def get_student_courses(student_id: int, db: Session = Depends(get_db)):
    student = db.get(Student, student_id)

    if student is None:
        raise HTTPException(status_code=404, detail="Student not found.")

    return db.scalars(
        select(StudentCourse).where(StudentCourse.student_id == student_id)
    ).all()


# GET ONE COURSE


@app.get("/courses/{course_id}", response_model=CourseResponse)
def get_course(course_id: int, db: Session = Depends(get_db)):
    course = db.get(StudentCourse, course_id)

    if course is None:
        raise HTTPException(status_code=404, detail="Course not found.")

    return course


# UPDATE COURSE


@app.patch("/courses/{course_id}", response_model=CourseResponse)
def update_course(course_id: int, updates: CourseUpdate, db: Session = Depends(get_db)):
    course = db.get(StudentCourse, course_id)

    if course is None:
        raise HTTPException(status_code=404, detail="Course not found.")

    update_data = updates.model_dump(exclude_unset=True)

    for field, value in update_data.items():
        setattr(course, field, value)

    try:
        db.commit()
        db.refresh(course)
        return course

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="This course registration conflicts with an existing registration.",
        )


# DELETE COURSE


@app.delete("/courses/{course_id}")
def delete_course(course_id: int, db: Session = Depends(get_db)):
    course = db.get(StudentCourse, course_id)

    if course is None:
        raise HTTPException(status_code=404, detail="Course not found.")

    db.delete(course)
    db.commit()

    return {"message": "Course deleted successfully."}


# ==========================================
# GPA CALCULATIONS
# ==========================================

# CALCULATE GPA WITHOUT DATABASE


@app.post("/calculate-gpa")
def calculate_gpa_endpoint(request: GPARequest):
    courses = [course.model_dump() for course in request.courses]

    try:
        return calculate_gpa(courses)

    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))


# CALCULATE CGPA WITHOUT DATABASE


@app.post("/calculate-cgpa")
def calculate_cgpa_endpoint(request: GPARequest):
    courses = [course.model_dump() for course in request.courses]

    try:
        return calculate_cgpa(courses)

    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))


# CALCULATE STUDENT SEMESTER GPA FROM DATABASE


@app.get("/students/{student_id}/gpa")
def calculate_student_gpa(
    student_id: int, academic_session: str, semester: str, db: Session = Depends(get_db)
):
    student = db.get(Student, student_id)

    if student is None:
        raise HTTPException(status_code=404, detail="Student not found.")

    records = db.scalars(
        select(StudentCourse).where(
            StudentCourse.student_id == student_id,
            StudentCourse.academic_session == academic_session,
            StudentCourse.semester == semester,
        )
    ).all()

    if not records:
        raise HTTPException(
            status_code=404, detail="No courses found for this semester."
        )

    courses = [
        {
            "course_code": record.course_code,
            "course_name": record.course_name,
            "credit_unit": record.credit_unit,
            "score": record.score,
        }
        for record in records
    ]

    return calculate_gpa(courses)


# CALCULATE STUDENT CGPA FROM ALL STORED COURSES


@app.get("/students/{student_id}/cgpa")
def calculate_student_cgpa(student_id: int, db: Session = Depends(get_db)):
    student = db.get(Student, student_id)

    if student is None:
        raise HTTPException(status_code=404, detail="Student not found.")

    records = db.scalars(
        select(StudentCourse).where(StudentCourse.student_id == student_id)
    ).all()

    if not records:
        raise HTTPException(status_code=404, detail="No course records found.")

    courses = [
        {
            "course_code": record.course_code,
            "course_name": record.course_name,
            "credit_unit": record.credit_unit,
            "score": record.score,
        }
        for record in records
    ]

    return calculate_cgpa(courses)


# ==========================================
# HEALTH CHECK
# ==========================================


@app.get("/health")
def health_check():
    return {"status": "healthy", "application": "Student GPA Calculator"}
