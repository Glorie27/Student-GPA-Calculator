from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

from app.calculator import calculate_gpa, calculate_cgpa

app = FastAPI(
    title="Student GPA Calculator",
    description="An academic performance management API",
    version="1.0.0"
)

class CourseInput(BaseModel):
    course_code: str = Field(min_length=1)
    course_name: str = Field(min_length=1)
    credit_unit: int = Field(gt=0)
    score: float = Field(ge=0, le=100)

class GPARequest(BaseModel):
    courses: list[CourseInput] = Field(min_length=1)


@app.get("/")
def home():
    return {
        "message": "Welcome to the Student GPA Calculator API",
        "status": "running",
    }

@app.post("/calculate_gpa")
def calculate_gpa_endpoint(request: GPARequest):

    courses = [
        course.model_dump() for course in request.courses
    ]

    try:
        result = calculate_gpa(courses)
        return result
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))

@app.post("/calculate-cgpa")
def calculate_cgpa_endpoint(request: GPARequest):

    courses = [course.model_dump() for course in request.courses]

    try:
        result = calculate_cgpa(courses)
        return result

    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "application": "Student GPA Calculator API",
    }
