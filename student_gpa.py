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
    print("Welcome to the Student Grade Calculator")

    full_name = input("Enter your full name: ").strip().title()
    level = get_integer("Enter your level: ")
    semester = get_integer("Enter your semester (1 or 2): ")
    while semester not in (1, 2):
        semester = get_integer("Semester must be 1 or 2. Enter it again: ")
    course_count = get_integer("Enter number of courses taken: ")

    course_list = []
    for course_number in range(1, course_count + 1):
        course_name = input(f"Enter course {course_number} name: ").strip().upper()
        course_unit = get_integer(f"Enter units for {course_name}: ")
        course_score = get_score(f"Enter score for {course_name} (0-100): ")
        course_list.append((course_name, course_unit, course_score))

    total_units = sum(course_unit for _, course_unit, _ in course_list)
    weighted_score = sum(course_unit * score for _, course_unit, score in course_list)
    average_score = weighted_score / total_units if total_units > 0 else 0
        

    print(f"\nGrade report for {full_name}")
    print(f"Level {level}, Semester {semester}")
    print("-" * 45)
    for course_name, course_unit, course_score in course_list:
        print(
            f"{course_name}: {course_score:.1f}% | "
            f"{course_unit} unit(s) | Grade {grade_from_score(course_score)}"
        )
    print("-" * 45)
    print(f"Weighted average: {average_score:.1f}%")
    print(f"Overall grade: {grade_from_score(average_score)}")

if __name__ == "__main__":
    main()
