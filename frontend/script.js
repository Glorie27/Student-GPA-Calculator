const API_URL = "http://127.0.0.1:8000";

// AUTHENTICATION
const authSection = document.getElementById("authSection");
const appContainer = document.getElementById("appContainer");

const getToken = () => localStorage.getItem("access_token");

function showLoginScreen() {
    authSection.classList.remove("hidden");
    appContainer.classList.add("hidden");
}

function showDashboard() {
    authSection.classList.add("hidden");
    appContainer.classList.remove("hidden");
}

function authHeaders() {
    return {
        Authorization: `Bearer ${getToken()}`,
        "Content-Type": "application/json"
    };
}

const studentTable = document.getElementById("studentTable");
const dashboardStudentTable = document.getElementById("dashboardStudentTable");

let students = [];


// --------------------------------
// NAVIGATION
// --------------------------------

function showPage(pageId) {

    const sections = document.querySelectorAll(".page-section");

    sections.forEach(section => {
        section.classList.add("hidden");
    });

    const selectedPage = document.getElementById(pageId);

    if (selectedPage) {
        selectedPage.classList.remove("hidden");
    }

    document.querySelectorAll(".nav-link").forEach(link => {
        link.classList.toggle(
            "active",
            link.getAttribute("href") === `#${pageId}`
        );
    });

    const pageNames = {
        dashboard: "Dashboard",
        students: "Students",
        calculator: "GPA Calculator",
        "academic-tools": "Academic Tools",
        settings: "Settings",
        help: "Help Centre"
    };

    document.getElementById("breadcrumbName").textContent =
        pageNames[pageId] || "Dashboard";

    document.getElementById("sidebar").classList.remove("open");

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}


document.querySelectorAll(".nav-link").forEach(link => {

    link.addEventListener("click", event => {

        event.preventDefault();

        const pageId = link.getAttribute("href").substring(1);

        showPage(pageId);

        history.replaceState(null, "", `#${pageId}`);

    });

});


document.querySelectorAll('a[href^="#"]').forEach(link => {

    link.addEventListener("click", event => {

        const pageId = link.getAttribute("href").substring(1);

        if (document.getElementById(pageId)?.classList.contains("page-section")) {

            event.preventDefault();

            showPage(pageId);

            history.replaceState(null, "", `#${pageId}`);

        }

    });

});


const initialPage = window.location.hash.substring(1);

if (document.getElementById(initialPage)?.classList.contains("page-section")) {
    showPage(initialPage);
}


// --------------------------------
// MOBILE SIDEBAR
// --------------------------------

document.getElementById("menuButton").addEventListener("click", () => {
    document.getElementById("sidebar").classList.toggle("open");
});


// --------------------------------
// STUDENT MODAL
// --------------------------------

const modal = document.getElementById("studentModal");

function openStudentForm() {
    modal.classList.remove("hidden");
}

function closeStudentForm() {
    modal.classList.add("hidden");
    document.getElementById("studentForm").reset();
    document.getElementById("formMessage").textContent = "";
}

document.getElementById("openStudentForm")
    .addEventListener("click", openStudentForm);

document.getElementById("quickAddStudent")
    .addEventListener("click", openStudentForm);

document.getElementById("studentPageAdd")
    .addEventListener("click", openStudentForm);

document.getElementById("closeModal")
    .addEventListener("click", closeStudentForm);

modal.addEventListener("click", event => {
    if (event.target === modal) {
        closeStudentForm();
    }
});


// --------------------------------
// NOTIFICATIONS / MESSAGES
// --------------------------------

function showMessage(elementId, message, type) {

    const element = document.getElementById(elementId);

    element.textContent = message;
    element.className = `message ${type}`;

}


// --------------------------------
// HTML SAFETY
// --------------------------------

function escapeHTML(value) {

    return String(value ?? "").replace(/[&<>"']/g, character => {

        const characters = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return characters[character];

    });

}


// --------------------------------
// LOAD STUDENTS
// --------------------------------

async function loadStudents() {

    try {

        const response = await fetch(`${API_URL}/students`, {
            headers: authHeaders()
        });

        if (!response.ok) {
            throw new Error("Unable to load students.");
        }

        students = await response.json();

        renderStudents(students);

        document.getElementById("totalStudents").textContent =
            students.length;

        document.getElementById("totalRecords").textContent =
            students.length;

        document.getElementById("directoryCount").textContent =
            `${students.length} registered students`;

        document.getElementById("apiStatus").textContent =
            "Connected successfully";

        document.querySelector(".status-indicator").style.background =
            "#7b9a88";

    }

    catch (error) {

        console.error(error);

        studentTable.innerHTML = `
            <tr>
                <td colspan="5" class="empty-state">
                    Unable to connect to the backend.
                </td>
            </tr>
        `;

        dashboardStudentTable.innerHTML = `
            <tr>
                <td colspan="4" class="empty-state">
                    Backend connection unavailable.
                </td>
            </tr>
        `;

        document.getElementById("apiStatus").textContent =
            "Connection unavailable";

        document.querySelector(".status-indicator").style.background =
            "#c34e65";

    }

}


// --------------------------------
// DISPLAY STUDENTS
// --------------------------------

function renderStudents(studentList) {

    if (!studentList.length) {

        studentTable.innerHTML = `
            <tr>
                <td colspan="5" class="empty-state">
                    No students found.
                </td>
            </tr>
        `;

        dashboardStudentTable.innerHTML = `
            <tr>
                <td colspan="4" class="empty-state">
                    No students registered yet.
                </td>
            </tr>
        `;

        return;

    }


    studentTable.innerHTML = studentList.map(student => {

        const name = escapeHTML(student.full_name);
        const matric = escapeHTML(student.matric_number);
        const department = escapeHTML(student.department || "Not specified");
        const level = escapeHTML(student.level || "Not specified");

        return `
            <tr>

                <td>
                    <div class="student-name">
                        <div class="student-initial">
                            ${name.charAt(0).toUpperCase()}
                        </div>
                        ${name}
                    </div>
                </td>

                <td>${matric}</td>

                <td>${department}</td>

                <td>
                    <span class="level-badge">
                        ${level}${student.level ? " Level" : ""}
                    </span>
                </td>

                <td>
                    <button
                        class="action-delete"
                        onclick="deleteStudent(${Number(student.id)})"
                    >
                        Delete
                    </button>
                </td>

            </tr>
        `;

    }).join("");


    const recentStudents = studentList.slice(0, 5);

    dashboardStudentTable.innerHTML = recentStudents.map(student => {

        const name = escapeHTML(student.full_name);
        const matric = escapeHTML(student.matric_number);
        const department = escapeHTML(student.department || "Not specified");

        return `
            <tr>

                <td>
                    <div class="student-name">
                        <div class="student-initial">
                            ${name.charAt(0).toUpperCase()}
                        </div>
                        ${name}
                    </div>
                </td>

                <td>${matric}</td>

                <td>${department}</td>

                <td>
                    <span class="level-badge">
                        ${escapeHTML(student.level || "N/A")}
                    </span>
                </td>

            </tr>
        `;

    }).join("");

}


// --------------------------------
// REGISTER STUDENT
// --------------------------------

document.getElementById("studentForm")
    .addEventListener("submit", async event => {

        event.preventDefault();

        const student = {

            full_name: document.getElementById("fullName").value.trim(),

            matric_number: document.getElementById("matricNumber").value.trim(),

            department: document.getElementById("department").value.trim() || null,

            level: document.getElementById("level").value
                ? Number(document.getElementById("level").value)
                : null

        };


        try {

            const response = await fetch(`${API_URL}/students`, {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify(student)

            });


            const data = await response.json();

            if (!response.ok) {

                throw new Error(
                    data.detail || "Unable to register student."
                );

            }


            showMessage(
                "formMessage",
                "Student registered successfully!",
                "success"
            );

            document.getElementById("studentForm").reset();

            await loadStudents();

            setTimeout(() => {
                closeStudentForm();
            }, 1000);

        }

        catch (error) {

            showMessage(
                "formMessage",
                error.message,
                "error"
            );

        }

    });


// --------------------------------
// DELETE STUDENT
// --------------------------------

async function deleteStudent(studentId) {

    const confirmed = confirm(
        "Are you sure you want to delete this student and their records?"
    );

    if (!confirmed) return;


    try {

        const response = await fetch(
            `${API_URL}/students/${studentId}`,
            {
                method: "DELETE"
            }
        );

        if (!response.ok) {
            const data = await response.json();
            throw new Error(data.detail || "Unable to delete student.");
        }

        await loadStudents();

        alert("Student deleted successfully.");

    }

    catch (error) {

        alert(error.message);

    }

}


// --------------------------------
// STUDENT SEARCH
// --------------------------------

function filterStudents(searchValue) {

    const query = searchValue.toLowerCase().trim();

    const filtered = students.filter(student => {

        return (

            student.full_name.toLowerCase().includes(query) ||

            student.matric_number.toLowerCase().includes(query) ||

            (student.department || "").toLowerCase().includes(query)

        );

    });

    renderStudents(filtered);

}


document.getElementById("studentSearch")
    .addEventListener("input", event => {

        filterStudents(event.target.value);

    });


document.getElementById("globalSearch")
    .addEventListener("input", event => {

        showPage("students");

        document.getElementById("studentSearch").value =
            event.target.value;

        filterStudents(event.target.value);

    });


// --------------------------------
// KEYBOARD SEARCH SHORTCUT
// --------------------------------

document.addEventListener("keydown", event => {

    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {

        event.preventDefault();

        document.getElementById("globalSearch").focus();

    }

});


// --------------------------------
// ADD GPA COURSE INPUT
// --------------------------------

document.getElementById("addCourse")
    .addEventListener("click", () => {

        const courseInputs = document.getElementById("courseInputs");

        const newRow = document.createElement("div");

        newRow.className = "course-row";

        newRow.innerHTML = `
            <input type="text" class="course-code" placeholder="Course code">
            <input type="text" class="course-name" placeholder="Course title">
            <input type="number" class="course-unit" placeholder="Units" min="1" max="10">
            <input type="number" class="course-score" placeholder="Score" min="0" max="100">
        `;

        courseInputs.appendChild(newRow);

    });


// --------------------------------
// CALCULATE GPA
// --------------------------------

document.getElementById("calculateGPA")
    .addEventListener("click", async () => {

        const rows = document.querySelectorAll(".course-row");

        const courses = [];

        let valid = true;


        rows.forEach(row => {

            const courseCode = row.querySelector(".course-code").value.trim();

            const courseName = row.querySelector(".course-name").value.trim();

            const creditUnit = Number(row.querySelector(".course-unit").value);

            const score = Number(row.querySelector(".course-score").value);


            if (
                !courseCode ||
                !courseName ||
                !row.querySelector(".course-unit").value ||
                !row.querySelector(".course-score").value ||
                !Number.isInteger(creditUnit) ||
                creditUnit < 1 ||
                creditUnit > 10 ||
                !Number.isFinite(score) ||
                score < 0 ||
                score > 100
            ) {

                valid = false;

            }


            courses.push({

                course_code: courseCode,

                course_name: courseName,

                credit_unit: creditUnit,

                score: score

            });

        });


        if (!valid) {

            showMessage(
                "calculatorMessage",
                "Please complete every course field with valid values.",
                "error"
            );

            return;

        }


        try {

            const response = await fetch(`${API_URL}/calculate-gpa`, {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    courses: courses
                })

            });


            const data = await response.json();

            if (!response.ok) {

                throw new Error(
                    data.detail || "Unable to calculate GPA."
                );

            }


            document.getElementById("gpaResult").textContent =
                Number(data.gpa).toFixed(2);

            document.getElementById("resultUnits").textContent =
                data.total_units;

            document.getElementById("resultPassed").textContent =
                data.courses_passed;

            document.getElementById("resultFailed").textContent =
                data.courses_failed;


            // DISPLAY COURSE RESULTS

            const results = data.course_results || [];

            document.getElementById("courseResults").innerHTML =
                results.map(course => `

                    <tr>
                        <td>${escapeHTML(course.course_code)}</td>
                        <td>${course.credit_unit}</td>
                        <td>${course.score}</td>
                        <td>${escapeHTML(course.grade)}</td>
                        <td>${course.grade_point}</td>
                    </tr>

                `).join("");


            document.getElementById("courseResultsCard")
                .classList.remove("hidden");


            showMessage(
                "calculatorMessage",
                "GPA calculated successfully!",
                "success"
            );

        }

        catch (error) {

            showMessage(
                "calculatorMessage",
                error.message,
                "error"
            );

        }

    });


// --------------------------------
// API HEALTH CHECK
// --------------------------------

async function checkBackend() {

    try {

        const response = await fetch(`${API_URL}/health`);

        if (!response.ok) {
            throw new Error("Backend unavailable");
        }

        document.getElementById("apiStatus").textContent =
            "Connected successfully";

    }

    catch {

        document.getElementById("apiStatus").textContent =
            "Connection unavailable";

    }

}

// SWITCH BETWEEN LOGIN AND REGISTER
document.getElementById("showRegister").addEventListener("click", () => {
    document.getElementById("loginFormContainer").classList.add("hidden");
    document.getElementById("registerFormContainer").classList.remove("hidden");
});

document.getElementById("showLogin").addEventListener("click", () => {
    document.getElementById("registerFormContainer").classList.add("hidden");
    document.getElementById("loginFormContainer").classList.remove("hidden");
});


// REGISTER
document.getElementById("registerForm").addEventListener("submit", async (event) => {
    event.preventDefault();

    const message = document.getElementById("registerMessage");
    message.textContent = "Creating your account...";

    const payload = {
        full_name: document.getElementById("registerName").value,
        email: document.getElementById("registerEmail").value,
        password: document.getElementById("registerPassword").value,
        matric_number: document.getElementById("registerMatric").value
    };

    try {
        const response = await fetch(`${API_URL}/auth/register`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || "Registration failed.");
        }

        localStorage.setItem("access_token", data.access_token);
        window.location.reload();

    } catch (error) {
        message.textContent = error.message;
    }
});


// LOGIN
document.getElementById("loginForm").addEventListener("submit", async (event) => {
    event.preventDefault();

    const message = document.getElementById("loginMessage");
    message.textContent = "Signing in...";

    const payload = {
        email: document.getElementById("loginEmail").value,
        password: document.getElementById("loginPassword").value
    };

    try {
        const response = await fetch(`${API_URL}/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || "Login failed.");
        }

        localStorage.setItem("access_token", data.access_token);

        await initializeApp();

    } catch (error) {
        message.textContent = error.message;
    }
});


// --------------------------------
// INITIALISE APPLICATION
// --------------------------------

async function initializeApp() {
    const token = getToken();

    if (!token) {
        showLoginScreen();
        return;
    }

    try {
        const response = await fetch(`${API_URL}/students`, {
            headers: authHeaders()
        });

        if (!response.ok) {
            localStorage.removeItem("access_token");
            showLoginScreen();
            return;
        }

        const students = await response.json();

        if (!students.length) {
            throw new Error("Student profile not found.");
        }

        showDashboard();
        await loadStudents();
        checkBackend();

    } catch (error) {
        console.error("Initialization error:", error);
        showLoginScreen();
    }
}

initializeApp();

// LOGOUT
const logoutButton = document.getElementById("logoutButton");

if (logoutButton) {
    logoutButton.addEventListener("click", () => {
        localStorage.removeItem("access_token");
        showLoginScreen();
    });
}


// SCHOLARTRACK THEME SWITCHER

const darkStylesheet = document.getElementById("darkModeStylesheet");

const themeButtons = [
    document.getElementById("themeToggle"),
    document.getElementById("authThemeToggle")
].filter(Boolean);

const savedTheme = localStorage.getItem("scholartrack-theme") || "dark";

function applyTheme(theme) {
    darkStylesheet.disabled = theme !== "dark";

    themeButtons.forEach(button => {
        button.textContent =
            theme === "dark" ? "☀️ Light Mode" : "🌙 Dark Mode";
    });

    localStorage.setItem("scholartrack-theme", theme);
}

applyTheme(savedTheme);

themeButtons.forEach(button => {
    button.addEventListener("click", () => {
        const currentTheme =
            darkStylesheet.disabled ? "light" : "dark";

        applyTheme(currentTheme === "dark" ? "light" : "dark");
    });
});