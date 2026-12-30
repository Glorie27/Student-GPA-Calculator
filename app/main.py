from fastapi import FastAPI, HTTPException, Depends
from pydantic import BaseModel, Field, ConfigDict
from sqlalchemy.orm import Session
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.calculator import calculate_gpa, calculate_cgpa
from app.database import Base, engine, get_db
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from app.models import User, Student, StudentCourse
from app.auth import (
    hash_password,
    verify_password,
    create_access_token,
    decode_access_token,
)


# CREATE DATABASE TABLES IF THEY DO NOT EXIST
Base.metadata.create_all(bind=engine)


# INITIALIZE APPLICATION
app = FastAPI(
    title="Student GPA Calculator",
    description="A Student Academic Performance Management System",
    version="2.0.0",
)
security = HTTPBearer()


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db),
):
    user_id = decode_access_token(credentials.credentials)

    if user_id is None:
        raise HTTPException(status_code=401, detail="Invalid or expired token")

    user = db.get(User, user_id)

    if user is None:
        raise HTTPException(status_code=401, detail="User not found")

    return user

def get_current_student(
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    student = db.query(Student).filter(Student.user_id == user.id).first()

    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found")

    return student

from fastapi.middleware.cors import CORSMiddleware


# ADD CORS MIDDLEWARE
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
    "http://127.0.0.1:5500",
    "http://localhost:5500",
    "https://scholartrack-pink.vercel.app",
    ],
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


class StudentResponse(BaseModel):
    id: int
    full_name: str
    matric_number: str
    department: str | None = None
    level: int | None = None

    model_config = ConfigDict(from_attributes=True)

class RegisterRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=100)
    email: str
    password: str = Field(min_length=8)
    matric_number: str = Field(min_length=1, max_length=30)


class LoginRequest(BaseModel):
    email: str
    password: str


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

@app.post("/auth/register", status_code=201)
def register(data: RegisterRequest, db: Session = Depends(get_db)):

    existing_user = db.query(User).filter(User.email == data.email).first()

    if existing_user:
        raise HTTPException(status_code=409, detail="Email already registered")

    user = User(
        full_name=data.full_name,
        email=data.email,
        hashed_password=hash_password(data.password),
    )

    db.add(user)
    db.flush()

    student = (
        db.query(Student).filter(Student.matric_number == data.matric_number).first()
    )

    if student:
        if student.user_id is not None:
            db.rollback()
            raise HTTPException(status_code=409, detail="Matric number already linked")

        student.user_id = user.id
        student.full_name = data.full_name
    else:
        student = Student(
            user_id=user.id, full_name=data.full_name, matric_number=data.matric_number
        )
        db.add(student)

    db.commit()
    db.refresh(user)

    return {
        "message": "Registration successful",
        "access_token": create_access_token(user.id),
        "token_type": "bearer",
    }


@app.post("/auth/login")
def login(data: LoginRequest, db: Session = Depends(get_db)):

    user = db.query(User).filter(User.email == data.email).first()

    if not user or not verify_password(data.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    return {
        "message": "Login successful",
        "access_token": create_access_token(user.id),
        "token_type": "bearer",
    }

# GET ALL STUDENTS
@app.get("/students", response_model=list[StudentResponse])
def get_students(
    student: Student = Depends(get_current_student),
):
    return [student]

@app.get("/students/{student_id}", response_model=StudentResponse)
def get_student(student_id: int, student: Student = Depends(get_current_student)):
    if student.id != student_id:
        raise HTTPException(status_code=404, detail="Student not found.")
    return student


@app.patch("/students/{student_id}", response_model=StudentResponse)
def update_student(
    student_id: int,
    updates: StudentUpdate,
    db: Session = Depends(get_db),
    student: Student = Depends(get_current_student),
):
    if student.id != student_id:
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


@app.delete("/students/{student_id}")
def delete_student(
    student_id: int,
    db: Session = Depends(get_db),
    student: Student = Depends(get_current_student),
):
    if student.id != student_id:
        raise HTTPException(status_code=404, detail="Student not found.")

    db.delete(student)
    db.commit()

    return {"message": "Student profile and associated courses deleted."}


# ==========================================
# COURSE MANAGEMENT
# ==========================================

# REGISTER COURSE FOR STUDENT
# ADD COURSE
@app.post(
    "/students/{student_id}/courses", response_model=CourseResponse, status_code=201
)
def add_course(
    student_id: int,
    course: CourseCreate,
    db: Session = Depends(get_db),
    student: Student = Depends(get_current_student),
):
    if student.id != student_id:
        raise HTTPException(status_code=404, detail="Student not found.")

    new_course = StudentCourse(student_id=student.id, **course.model_dump())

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


# GET ALL COURSES
@app.get("/students/{student_id}/courses", response_model=list[CourseResponse])
def get_student_courses(
    student_id: int,
    db: Session = Depends(get_db),
    student: Student = Depends(get_current_student),
):
    if student.id != student_id:
        raise HTTPException(status_code=404, detail="Student not found.")

    return db.scalars(
        select(StudentCourse).where(StudentCourse.student_id == student.id)
    ).all()


# GET ONE COURSE
@app.get("/courses/{course_id}", response_model=CourseResponse)
def get_course(
    course_id: int,
    db: Session = Depends(get_db),
    student: Student = Depends(get_current_student),
):
    course = db.scalars(
        select(StudentCourse).where(
            StudentCourse.id == course_id, StudentCourse.student_id == student.id
        )
    ).first()

    if course is None:
        raise HTTPException(status_code=404, detail="Course not found.")

    return course


# UPDATE COURSE
@app.patch("/courses/{course_id}", response_model=CourseResponse)
def update_course(
    course_id: int,
    updates: CourseUpdate,
    db: Session = Depends(get_db),
    student: Student = Depends(get_current_student),
):
    course = db.scalars(
        select(StudentCourse).where(
            StudentCourse.id == course_id, StudentCourse.student_id == student.id
        )
    ).first()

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
def delete_course(
    course_id: int,
    db: Session = Depends(get_db),
    student: Student = Depends(get_current_student),
):
    course = db.scalars(
        select(StudentCourse).where(
            StudentCourse.id == course_id, StudentCourse.student_id == student.id
        )
    ).first()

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

# CALCULATE STUDENT SEMESTER GPA
@app.get("/students/{student_id}/gpa")
def calculate_student_gpa(
    student_id: int,
    academic_session: str,
    semester: str,
    db: Session = Depends(get_db),
    student: Student = Depends(get_current_student)
):
    if student.id != student_id:
        raise HTTPException(status_code=404, detail="Student not found.")

    records = db.scalars(
        select(StudentCourse).where(
            StudentCourse.student_id == student.id,
            StudentCourse.academic_session == academic_session,
            StudentCourse.semester == semester
        )
    ).all()

    if not records:
        raise HTTPException(
            status_code=404,
            detail="No courses found for this semester."
        )

    courses = [
        {
            "course_code": record.course_code,
            "course_name": record.course_name,
            "credit_unit": record.credit_unit,
            "score": record.score
        }
        for record in records
    ]

    return calculate_gpa(courses)


# CALCULATE STUDENT CGPA
@app.get("/students/{student_id}/cgpa")
def calculate_student_cgpa(
    student_id: int,
    db: Session = Depends(get_db),
    student: Student = Depends(get_current_student)
):
    if student.id != student_id:
        raise HTTPException(status_code=404, detail="Student not found.")

    records = db.scalars(
        select(StudentCourse).where(
            StudentCourse.student_id == student.id
        )
    ).all()

    if not records:
        raise HTTPException(
            status_code=404,
            detail="No course records found."
        )

    courses = [
        {
            "course_code": record.course_code,
            "course_name": record.course_name,
            "credit_unit": record.credit_unit,
            "score": record.score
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
