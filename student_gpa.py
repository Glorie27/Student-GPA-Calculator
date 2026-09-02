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
    if grade == "A":
        return 5
    elif grade == "B":
        return 4
    elif grade == "C":
        return 3
    elif grade == "D":
        return 2
    elif grade == "E":
        return 1
    return 0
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

def main():
    print("=" * 50)
    print("        STUDENT GPA CALCULATOR")
    print("=" * 50)

    while True:
        full_name = input("Enter your full name: ").strip().title()

        if full_name:
            break

        print("Name cannot be empty.")
    print(f"\nGrade report for {full_name}")
    level = get_integer("Enter your level: ")
    semester = get_integer("Enter your semester (1 or 2): ")
    while semester not in (1, 2):
        semester = get_integer("Semester must be 1 or 2. Enter it again: ")
    course_count = get_integer("Enter number of courses taken: ")

    course_list = []
    for course_number in range(1, course_count + 1):
        while True:
            course_name = input(
                f"Enter course {course_number} name: "
            ).strip().upper()

            if course_name:
                break

            print("Course name cannot be empty.")
        while True:
            course_code = input(
                f"Enter course {course_number} code: "
            ).strip().upper()

            if course_code:
                break

            print("Course code cannot be empty.")
        course_unit = get_integer(f"Enter units for {course_code}: ", minimum=1)
        course_score = get_score(f"Enter score for {course_code} (0-100): ")
        course_list.append((course_code, course_name, course_unit, course_score))

    total_units = sum(course_unit for _, _, course_unit, _ in course_list)
    total_grade_points = 0
    courses_passed = 0
    courses_failed = 0
    credit_unit_earned = 0

    print(f"\nGrade report for {full_name}")
    print(f"Level {level}, Semester {semester}")
    print("-" * 45)
    for course_code, course_name, course_unit, course_score in course_list:
        grade = grade_from_score(course_score)
        point = grade_point(grade)
        total_grade_points += point * course_unit
        if grade == "F":
            courses_failed += 1
        else:
            courses_passed += 1
            credit_unit_earned += course_unit
        print(
            f"{course_code} ({course_name}): {course_score:.1f}% | "
            f"{course_unit} unit(s) | Grade {grade} | Grade Point {point}"
        )
    gpa = total_grade_points / total_units if total_units > 0 else 0
    print("-" * 45)
    print(f"Total Courses: {course_count}")
    print(f"Courses Passed: {courses_passed}")
    print(f"Courses Failed: {courses_failed}")
    print(f"Total Credit Units: {total_units}")
    print(f"Credit Units Earned: {credit_unit_earned}")
    print(f"Total Grade Points: {total_grade_points}")
    print(f"GPA: {gpa:.2f}/5.00")

if __name__ == "__main__":
    main()
