GRADE_POINTS = {
    "A": 5,
    "B": 4,
    "C": 3,
    "D": 2,
    "E": 1,
    "F": 0
}

def grade_from_score(score):
    if score >= 70:
        return "A"
    if score >= 60:
        return "B"
    if score >= 50:
        return "C"
    if score >= 45:
        return "D"
    if score >= 40:
        return "E"
    return "F"

def grade_point(grade):
    if grade not in GRADE_POINTS:
        raise ValueError(f"Invalid grade: {grade}")
    return GRADE_POINTS[grade]

def calculate_gpa(courses):
    if not courses:
        raise ValueError("At least one course is required.")
    total_units = 0
    total_grade_points = 0
    courses_passed = 0
    courses_failed = 0
    credit_units_earned = 0

    course_results = []

    for course in courses:
        course_unit = course["credit_unit"]
        score = course["score"]

        grade = grade_from_score(score)
        point = grade_point(grade)

        quality_points = point * course_unit

        total_units += course_unit
        total_grade_points += quality_points

        if grade == "F":
            courses_failed += 1
        else:
            courses_passed += 1
            credit_units_earned += course_unit

        result = {
            **course,
            "grade": grade,
            "grade_point": point,
            "quality_points": quality_points,
        }
        course_results.append(result)

    gpa = total_grade_points / total_units

    return {
        "gpa": round(gpa, 2),
        "total_units": total_units,
        "total_grade_points": total_grade_points,
        "courses_passed": courses_passed,
        "courses_failed": courses_failed,
        "credit_units_earned": credit_units_earned,
        "course_results": course_results,
    }

def calculate_cgpa(courses):

    if not courses:
        raise ValueError("At least one course is required.")

    results = calculate_gpa(courses)

    return {
        "cgpa": results["gpa"],
        "total_units": results["total_units"],
        "total_grade_points": results["total_grade_points"],
        "courses_passed": results["courses_passed"],
        "courses_failed": results["courses_failed"],
        "credit_units_earned": results["credit_units_earned"],
        "course_results": results["course_results"],
    }