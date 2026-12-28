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

def get_integer(prompt, minimum=1):
    while True:
        try:
            value = int(input(prompt))
            if value >= minimum:
                return value
        except ValueError:
            pass
        print(f"Please enter a whole number of at least {minimum}.")

def get_score(prompt):
    
    while True:
        try:
            score = float(input(prompt))
            if 0 <= score <= 100:
                return score
        except ValueError:
            pass
        print("Please enter a score from 0 to 100.")

def get_text(prompt):
    while True:
        value = input(prompt).strip()

        if value:
            return value

        print("This field cannot be empty.")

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
        "gpa": gpa,
        "total_units": total_units,
        "total_grade_points": total_grade_points,
        "courses_passed": courses_passed,
        "courses_failed": courses_failed,
        "credit_units_earned": credit_units_earned,
        "course_results": course_results
    }
def collect_courses(course_count):

    courses = []

    for course_number in range(1, course_count + 1):
        print(f"\n--- COURSE {course_number} ---")

        course_name = get_text("Course name: ").upper()
        course_code = get_text("Course code: ").upper()

        credit_unit = get_integer("Credit units: ", minimum=1)

        score = get_score("Enter score (0-100): ")

        course = {
            "course_code": course_code,
            "course_name": course_name,
            "credit_unit": credit_unit,
            "score": score,
        }

        courses.append(course)

    return courses

def display_report(student, results):

    print("\n" + "=" * 60)
    print("                 STUDENT GRADE REPORT")
    print("=" * 60)

    print(f"Student: {student['full_name']}")
    print(f"Level: {student['level']}")
    print(f"Semester: {student['semester']}")

    print("-" * 60)

    for course in results["course_results"]:
        print(
            f"{course['course_code']} | "
            f"{course['course_name']} | "
            f"{course['credit_unit']} Units | "
            f"{course['score']:.1f}% | "
            f"Grade: {course['grade']} | "
            f"Point: {course['grade_point']}"
        )

    print("-" * 60)

    print(f"Total Courses: {len(results['course_results'])}")
    print(f"Courses Passed: {results['courses_passed']}")
    print(f"Courses Failed: {results['courses_failed']}")

    print(f"Total Credit Units: {results['total_units']}")

    print(f"Credit Units Earned: {results['credit_units_earned']}")

    print(f"Total Quality Points: {results['total_grade_points']}")

    print("-" * 60)

    print(f"SEMESTER GPA: {results['gpa']:.2f}/5.00")

    print("=" * 60)

def main():
    print("=" * 60)
    print("        STUDENT GPA CALCULATOR")
    print("=" * 60)

    student = {
        "full_name": get_text("Enter your full name: ").title(),
        "level": get_integer("Enter your level: "),
        "semester": get_integer("Enter semester (1 or 2): "),
    }

    while student["semester"] not in (1, 2):
        print("Invalid semester. Choose 1 or 2.")

        student["semester"] = get_integer("Enter semester: ")

    course_count = get_integer("How many courses are you taking? ")

    courses = collect_courses(course_count)

    results = calculate_gpa(courses)

    display_report(student, results)

if __name__ == "__main__":
    main()
