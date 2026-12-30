/* ==========================================
   SCHOLARTRACK
   Frontend Application Logic
========================================== */

const API_BASE = "https://scholartrack-api-uh89.onrender.com";

let token = localStorage.getItem("scholartrack_token");
let currentStudent = null;
let allCourses = [];
let editingCourseId = null;


/* ==========================================
   DOM HELPERS
========================================== */

const $ = (id) => document.getElementById(id);

function showMessage(elementId, message, type = "error") {
    const element = $(elementId);

    if (!element) return;

    element.textContent = message;
    element.className = `message ${type}`;
}

function clearMessage(elementId) {
    const element = $(elementId);

    if (element) {
        element.textContent = "";
        element.className = "message";
    }
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

function gradeFromScore(score) {
    if (score >= 70) return "A";
    if (score >= 60) return "B";
    if (score >= 50) return "C";
    if (score >= 45) return "D";
    if (score >= 40) return "E";
    return "F";
}

function gradePoint(score) {
    if (score >= 70) return 5;
    if (score >= 60) return 4;
    if (score >= 50) return 3;
    if (score >= 45) return 2;
    if (score >= 40) return 1;
    return 0;
}

async function apiRequest(endpoint, options = {}) {
    const headers = {
        "Content-Type": "application/json",
        ...(options.headers || {})
    };

    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE}${endpoint}`, {
        ...options,
        headers
    });

    let data = {};

    try {
        data = await response.json();
    } catch {
        data = {};
    }

    if (!response.ok) {
        if (response.status === 401) {
            logout(false);
        }

        throw new Error(
            data.detail || data.message || `Request failed (${response.status})`
        );
    }

    return data;
}


/* ==========================================
   AUTHENTICATION
========================================== */

function showLoginForm() {
    $("loginFormContainer")?.classList.remove("hidden");
    $("registerFormContainer")?.classList.add("hidden");

    clearMessage("loginMessage");
    clearMessage("registerMessage");
}

function showRegisterForm() {
    $("registerFormContainer")?.classList.remove("hidden");
    $("loginFormContainer")?.classList.add("hidden");

    clearMessage("loginMessage");
    clearMessage("registerMessage");
}

$("showRegister")?.addEventListener("click", showRegisterForm);
$("showLogin")?.addEventListener("click", showLoginForm);


$("registerForm")?.addEventListener("submit", async event => {
    event.preventDefault();

    const full_name = $("registerName").value.trim();
    const email = $("registerEmail").value.trim();
    const password = $("registerPassword").value;
    const matric_number = $("registerMatric").value.trim();

    if (!full_name || !email || !password || !matric_number) {
        showMessage("registerMessage", "Please complete all fields.");
        return;
    }

    try {
        showMessage("registerMessage", "Creating your account...", "success");

        await apiRequest("/auth/register", {
            method: "POST",
            body: JSON.stringify({
                full_name,
                email,
                password,
                matric_number
            })
        });

        showMessage(
            "registerMessage",
            "Account created successfully. You can now log in.",
            "success"
        );

        $("registerForm").reset();

        setTimeout(showLoginForm, 1500);

    } catch (error) {
        showMessage("registerMessage", error.message);
    }
});


$("loginForm")?.addEventListener("submit", async event => {
    event.preventDefault();

    const email = $("loginEmail").value.trim();
    const password = $("loginPassword").value;

    try {
        showMessage("loginMessage", "Signing you in...", "success");

        const result = await apiRequest("/auth/login", {
            method: "POST",
            body: JSON.stringify({ email, password })
        });

        token = result.access_token;

        localStorage.setItem("scholartrack_token", token);

        await initializeApp();

    } catch (error) {
        showMessage("loginMessage", error.message);
    }
});


/* ==========================================
   APPLICATION INITIALIZATION
========================================== */

async function initializeApp() {
    if (!token) {
        showAuthentication();
        return;
    }

    try {
        const students = await apiRequest("/students");

        if (!Array.isArray(students) || students.length === 0) {
            throw new Error("Student profile could not be found.");
        }

        currentStudent = students[0];

        showMainApp();

        updateStudentProfile();

        await loadCourses();

        showPage("dashboard");

        updateConnectionStatus(true);

    } catch (error) {
        console.error("Initialization error:", error);

        updateConnectionStatus(false);

        if (error.message.includes("401")) {
            logout(false);
        } else {
            showAuthentication();
            showMessage("loginMessage", error.message);
        }
    }
}

function showAuthentication() {
    $("authSection")?.classList.remove("hidden");
    $("appContainer")?.classList.add("hidden");
}

function showMainApp() {
    $("authSection")?.classList.add("hidden");
    $("appContainer")?.classList.remove("hidden");
}


/* ==========================================
   STUDENT PROFILE
========================================== */

function updateStudentProfile() {
    if (!currentStudent) return;

    const name = currentStudent.full_name || "Student";
    const matric = currentStudent.matric_number || "Not provided";
    const department = currentStudent.department || "Not specified";

    const levelValue =
        currentStudent.level ??
        currentStudent.academic_level ??
        "";

    const level = levelValue
        ? `${String(levelValue).replace(/\s*Level/i, "")} Level`
        : "Not yet set";

    const initial = name.charAt(0).toUpperCase();

    const profileFields = {
        sidebarInitial: initial,
        sidebarName: name,
        sidebarMatric: matric,
        dashboardStudentName: name,
        profileFullName: name,
        profileMatric: matric,
        profileDepartment: department,
        profileLevel: level,
        dashboardLevel: levelValue
            ? `${String(levelValue).replace(/\s*Level/i, "")}L`
            : "Not set",
        topInitial: initial,
        breadcrumbName: name
    };

    Object.entries(profileFields).forEach(([id, value]) => {
        if ($(id)) {
            $(id).textContent = value;
        }
    });

    if ($("settingsName")) {
        $("settingsName").textContent = name;
    }

    if ($("settingsMatric")) {
        $("settingsMatric").textContent = matric;
    }

    if ($("settingsDepartment")) {
        $("settingsDepartment").textContent = department;
    }

    if ($("settingsLevel")) {
        $("settingsLevel").textContent = level;
    }

    if ($("settingsEmail")) {
        $("settingsEmail").value = currentStudent.email || "";
    }
}


/* ==========================================
   NAVIGATION
========================================== */

function showPage(pageName) {
    document.querySelectorAll(".page-section").forEach(section => {
        section.classList.add("hidden");
    });

    const target = $(pageName);

    if (target) {
        target.classList.remove("hidden");
    }

    document.querySelectorAll(".nav-link").forEach(link => {
        link.classList.toggle(
            "active",
            link.getAttribute("href") === `#${pageName}`
        );
    });

    const titles = {
        dashboard: "Dashboard",
        records: "Academic Records",
        calculator: "GPA Calculator",
        settings: "Settings",
        help: "Help Centre"
    };

    const breadcrumb = $("currentPageName");

    if (breadcrumb) {
        breadcrumb.textContent = titles[pageName] || "Dashboard";
    }

    $("sidebar")?.classList.remove("open");

    if (pageName === "calculator") {
        loadCalculatorHistory();
    }
}

document.querySelectorAll(".nav-link").forEach(link => {
    link.addEventListener("click", event => {
        event.preventDefault();

        const page = link.getAttribute("href").replace("#", "");

        showPage(page);
    });
});

$("menuButton")?.addEventListener("click", () => {
    $("sidebar")?.classList.toggle("open");
});

// DASHBOARD SHORTCUTS

const dashboardShortcuts = [
    ["dashboardAddCourse", "records"],
    ["dashboardCalculateGPA", "calculator"],
    ["dashboardAccountSettings", "settings"]
];

dashboardShortcuts.forEach(([buttonId, page]) => {
    const button = document.getElementById(buttonId);

    if (button) {
        button.addEventListener("click", event => {
            event.preventDefault();
            showPage(page);
        });
    }
});

/* ==========================================
   COURSE RECORDS
========================================== */

async function loadCourses() {
    if (!currentStudent) return;

    try {
        allCourses = await apiRequest(
            `/students/${currentStudent.id}/courses`
        );

        if (!Array.isArray(allCourses)) {
            allCourses = [];
        }

        renderCourses();
        updateDashboard();

    } catch (error) {
        console.error("Could not load courses:", error);
        showMessage("courseFormMessage", error.message);
    }
}


$("courseForm")?.addEventListener("submit", async event => {
    event.preventDefault();

    const course = {
        course_code: $("recordCourseCode").value.trim().toUpperCase(),
        course_name: $("recordCourseName").value.trim(),
        credit_unit: Number($("recordCreditUnit").value),
        score: Number($("recordScore").value),
        semester: $("recordSemester").value,
        academic_session: $("recordSession").value.trim()
    };

    if (
        !course.course_code ||
        !course.course_name ||
        !course.academic_session ||
        !Number.isFinite(course.credit_unit) ||
        !Number.isFinite(course.score)
    ) {
        showMessage("courseFormMessage", "Please enter valid course details.");
        return;
    }

    if (course.credit_unit < 1 || course.score < 0 || course.score > 100) {
        showMessage(
            "courseFormMessage",
            "Check the credit unit and score. Score must be between 0 and 100."
        );
        return;
    }

    try {
        const isEditing = Boolean(editingCourseId);

        const endpoint = isEditing
            ? `/courses/${editingCourseId}`
            : `/students/${currentStudent.id}/courses`;

        await apiRequest(endpoint, {
            method: isEditing ? "PATCH" : "POST",
            body: JSON.stringify(course)
        });

        showMessage(
            "courseFormMessage",
            isEditing ? "Course updated successfully." : "Course saved successfully.",
            "success"
        );

        resetCourseForm();

        await loadCourses();

    } catch (error) {
        showMessage("courseFormMessage", error.message);
    }
});


function renderCourses() {
    const table = $("recordsTable");

    if (!table) return;

    const search = ($("recordsSearch")?.value || "").toLowerCase();

    const session = $("recordsSessionFilter")?.value || "";
    const semester = $("recordsSemesterFilter")?.value || "";

    const filtered = allCourses.filter(course => {
        const matchesSearch =
            course.course_code.toLowerCase().includes(search) ||
            course.course_name.toLowerCase().includes(search);

        const matchesSession =
            !session || course.academic_session === session;

        const matchesSemester =
            !semester || course.semester === semester;

        return matchesSearch && matchesSession && matchesSemester;
    });

    const count = $("recordsCount");

    if (count) {
        count.textContent = `${filtered.length} course(s)`;
    }

    if (filtered.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="8" class="empty-state">
                    No course records found.
                </td>
            </tr>
        `;

        return;
    }

    table.innerHTML = filtered.map(course => {
        const grade = gradeFromScore(Number(course.score));

        return `
            <tr>
                <td>${escapeHTML(course.course_code)}</td>
                <td>${escapeHTML(course.course_name)}</td>
                <td>${escapeHTML(course.credit_unit)}</td>
                <td>${escapeHTML(course.score)}</td>
                <td>${grade}</td>
                <td>${escapeHTML(course.semester)}</td>
                <td>${escapeHTML(course.academic_session)}</td>
                <td>
                    <button
                        class="edit-record"
                        data-action="edit"
                        data-id="${course.id}">
                        Edit
                    </button>

                    <button
                        class="delete-record"
                        data-action="delete"
                        data-id="${course.id}">
                        Delete
                    </button>
                </td>
            </tr>
        `;
    }).join("");
}


$("recordsSearch")?.addEventListener("input", renderCourses);
$("recordsSessionFilter")?.addEventListener("change", renderCourses);
$("recordsSemesterFilter")?.addEventListener("change", renderCourses);


$("recordsTable")?.addEventListener("click", async event => {
    const button = event.target.closest("button[data-action]");

    if (!button) return;

    const courseId = Number(button.dataset.id);
    const action = button.dataset.action;

    const course = allCourses.find(item => item.id === courseId);

    if (!course) return;

    if (action === "edit") {
        editCourse(course);
    }

    if (action === "delete") {
        await deleteCourse(courseId);
    }
});


function editCourse(course) {
    editingCourseId = course.id;

    $("recordCourseCode").value = course.course_code;
    $("recordCourseName").value = course.course_name;
    $("recordCreditUnit").value = course.credit_unit;
    $("recordScore").value = course.score;
    $("recordSemester").value = course.semester;
    $("recordSession").value = course.academic_session;

    if ($("courseFormTitle")) {
        $("courseFormTitle").textContent = "Edit Course";
    }

    if ($("courseFormKicker")) {
        $("courseFormKicker").textContent = "UPDATE RECORD";
    }

    $("saveCourseButton").textContent = "Update Course";

    $("cancelEditButton")?.classList.remove("hidden");

    $("courseForm")?.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });
}


async function deleteCourse(courseId) {
    const confirmed = confirm(
        "Are you sure you want to delete this course record?"
    );

    if (!confirmed) return;

    try {
        await apiRequest(`/courses/${courseId}`, {
            method: "DELETE"
        });

        await loadCourses();

    } catch (error) {
        alert(error.message);
    }
}


function resetCourseForm() {
    $("courseForm")?.reset();

    editingCourseId = null;

    if ($("courseFormTitle")) {
        $("courseFormTitle").textContent = "Add Course";
    }

    if ($("courseFormKicker")) {
        $("courseFormKicker").textContent = "NEW RECORD";
    }

    if ($("saveCourseButton")) {
        $("saveCourseButton").textContent = "Save Course";
    }

    $("cancelEditButton")?.classList.add("hidden");

    clearMessage("courseFormMessage");
}

$("cancelEditButton")?.addEventListener("click", resetCourseForm);


/* ==========================================
   GPA CALCULATOR — ACADEMIC HISTORY
========================================== */

let calculatorCourses = [];

function getAvailableSessions() {
    return [...new Set(
        allCourses.map(course => course.academic_session)
    )].filter(Boolean).sort().reverse();
}

function populateCalculatorSessions() {
    const sessionSelect = $("calculatorSession");

    if (!sessionSelect) return;

    const sessions = getAvailableSessions();

    const dashboardSession = $("academicSessionSelect")?.value;

    const previousValue = sessionSelect.value;

    sessionSelect.innerHTML = "";

    if (!sessions.length) {
        sessionSelect.innerHTML =
            `<option value="">No recorded sessions</option>`;

        return;
    }

    sessions.forEach(session => {
        const option = document.createElement("option");

        option.value = session;
        option.textContent = session;

        sessionSelect.appendChild(option);
    });

    if (sessions.includes(previousValue)) {
        sessionSelect.value = previousValue;
    } else if (sessions.includes(dashboardSession)) {
        sessionSelect.value = dashboardSession;
    } else {
        sessionSelect.value = sessions[0];
    }
}

function loadCalculatorHistory() {
    populateCalculatorSessions();

    const session = $("calculatorSession")?.value;
    const semester = $("calculatorSemester")?.value;

    calculatorCourses = allCourses.filter(course =>
        course.academic_session === session &&
        course.semester === semester
    );

    renderCalculatorCourses();

    if (!calculatorCourses.length) {
        showMessage(
            "calculatorHistoryMessage",
            "No courses found for this semester. Add courses under Academic Records first.",
            "error"
        );
    } else {
        showMessage(
            "calculatorHistoryMessage",
            `${calculatorCourses.length} course(s) loaded from your academic history.`,
            "success"
        );
    }
}

function renderCalculatorCourses() {
    const container = $("courseInputs");

    if (!container) return;

    container.innerHTML = "";

    if (!calculatorCourses.length) {
        container.innerHTML = `
            <p class="empty-state">
                No courses available for this semester.
            </p>
        `;

        return;
    }

    calculatorCourses.forEach(course => {
        const row = document.createElement("div");

        row.className = "course-row";

        row.innerHTML = `
            <input
                type="text"
                class="course-code"
                value="${escapeHTML(course.course_code)}"
                readonly
            >

            <input
                type="text"
                class="course-name"
                value="${escapeHTML(course.course_name)}"
                readonly
            >

            <input
                type="number"
                class="course-unit"
                value="${Number(course.credit_unit)}"
                readonly
            >

            <input
                type="number"
                class="course-score"
                value="${Number(course.score)}"
                min="0"
                max="100"
                readonly
            >
        `;

        container.appendChild(row);
    });
}

$("calculatorSession")?.addEventListener(
    "change",
    loadCalculatorHistory
);

$("calculatorSemester")?.addEventListener(
    "change",
    loadCalculatorHistory
);

$("refreshCalculator")?.addEventListener("click", async () => {
    await loadCourses();
    loadCalculatorHistory();
});

$("resetCalculator")?.addEventListener("click", () => {
    calculatorCourses = [];

    renderCalculatorCourses();

    $("gpaResult").textContent = "0.00";
    $("resultUnits").textContent = "0";
    $("resultPassed").textContent = "0";
    $("resultFailed").textContent = "0";

    $("courseResults").innerHTML = "";

    $("courseResultsCard")?.classList.add("hidden");

    clearMessage("calculatorMessage");

    showMessage(
        "calculatorHistoryMessage",
        "Calculator cleared. Your academic records are still safe.",
        "success"
    );
});


$("addCourse")?.addEventListener("click", () => {
    const container = $("courseInputs");

    if (!container) return;

    const row = document.createElement("div");

    row.className = "course-row";

    row.innerHTML = `
        <input type="text" class="course-code" placeholder="Course code">
        <input type="text" class="course-name" placeholder="Course name">
        <input type="number" class="course-unit" placeholder="Units" min="1">
        <input type="number" class="course-score" placeholder="Score" min="0" max="100">
    `;

    container.appendChild(row);
});


$("calculateGPA")?.addEventListener("click", () => {

    const rows = document.querySelectorAll(
        "#courseInputs .course-row"
    );

    const courses = [];

    for (const row of rows) {

        const unitInput = row.querySelector(".course-unit");
        const scoreInput = row.querySelector(".course-score");

        const unit = Number(unitInput.value);
        const score = Number(scoreInput.value);

        if (
            !unitInput.value ||
            !scoreInput.value ||
            !Number.isInteger(unit) ||
            unit < 1 ||
            !Number.isFinite(score) ||
            score < 0 ||
            score > 100
        ) {
            showMessage(
                "calculatorMessage",
                "Please enter valid credit units and scores."
            );

            return;
        }

        courses.push({
            course_code: row.querySelector(".course-code").value,
            course_name: row.querySelector(".course-name").value,
            credit_unit: unit,
            score: score
        });
    }

    if (!courses.length) {
        showMessage(
            "calculatorMessage",
            "Add or load at least one course."
        );

        return;
    }

    const totalUnits = courses.reduce(
        (sum, course) => sum + course.credit_unit,
        0
    );

    const totalPoints = courses.reduce(
        (sum, course) =>
            sum + gradePoint(course.score) * course.credit_unit,
        0
    );

    const gpa = totalPoints / totalUnits;

    const passed = courses.filter(
        course => course.score >= 40
    ).length;

    const failed = courses.length - passed;

    $("gpaResult").textContent = gpa.toFixed(2);
    $("resultUnits").textContent = totalUnits;
    $("resultPassed").textContent = passed;
    $("resultFailed").textContent = failed;

    $("courseResultsCard")?.classList.remove("hidden");

    $("courseResults").innerHTML = courses.map(course => `
        <tr>
            <td>${escapeHTML(course.course_code || "—")}</td>
            <td>${course.credit_unit}</td>
            <td>${course.score}</td>
            <td>${gradeFromScore(course.score)}</td>
            <td>${gradePoint(course.score) * course.credit_unit}</td>
        </tr>
    `).join("");

    clearMessage("calculatorMessage");
});


/* ==========================================
   DASHBOARD
========================================== */

function updateDashboard() {
    if (!allCourses.length) {
        $("dashboardGPA").textContent = "0.00";
        $("dashboardCGPA").textContent = "0.00";
        $("dashboardCourseCount").textContent = "0";

        if ($("dashboardCourses")) {
            $("dashboardCourses").innerHTML = `
                <tr>
                    <td colspan="5" class="empty-state">
                        Your course records will appear here.
                    </td>
                </tr>
            `;
        }

        return;
    }

    const selectedSession =
        $("academicSessionSelect")?.value || "2026/2027";

    const selectedSemester =
        $("semesterSelect")?.value || "First Semester";

    const semesterCourses = allCourses.filter(course =>
        course.academic_session === selectedSession &&
        course.semester === selectedSemester
    );

    const calculate = courses => {
        const units = courses.reduce(
            (total, course) => total + Number(course.credit_unit),
            0
        );

        const points = courses.reduce(
            (total, course) =>
                total +
                gradePoint(Number(course.score)) *
                Number(course.credit_unit),
            0
        );

        return units ? points / units : 0;
    };

    const gpa = calculate(semesterCourses);
    const cgpa = calculate(allCourses);

    $("dashboardGPA").textContent = gpa.toFixed(2);
    $("dashboardCGPA").textContent = cgpa.toFixed(2);

    $("dashboardCourseCount").textContent = allCourses.length;

    if ($("dashboardCourses")) {
        const recentCourses = [...allCourses].reverse().slice(0, 5);

        $("dashboardCourses").innerHTML = recentCourses.map(course => `
            <tr>
                <td>${escapeHTML(course.course_code)}</td>
                <td>${escapeHTML(course.course_name)}</td>
                <td>${course.credit_unit}</td>
                <td>${course.score}</td>
                <td>${gradeFromScore(Number(course.score))}</td>
            </tr>
        `).join("");
    }
}

$("academicSessionSelect")?.addEventListener("change", updateDashboard);
$("semesterSelect")?.addEventListener("change", updateDashboard);


/* ==========================================
   THEME SWITCHER
========================================== */

function toggleTheme() {
    document.body.classList.toggle("dark-mode");

    const isDark = document.body.classList.contains("dark-mode");

    localStorage.setItem("scholartrack_theme", isDark ? "dark" : "light");
}

$("themeToggle")?.addEventListener("click", toggleTheme);
$("authThemeToggle")?.addEventListener("click", toggleTheme);

function loadTheme() {
    const savedTheme = localStorage.getItem("scholartrack_theme");

    if (savedTheme === "dark") {
        document.body.classList.add("dark-mode");
    }
}

loadTheme();


/* ==========================================
   CONNECTION STATUS
========================================== */

function updateConnectionStatus(connected) {
    const indicator = $("statusIndicator");
    const text = $("apiStatus");

    if (indicator) {
        indicator.style.background = connected ? "#568b70" : "#c34e65";
    }

    if (text) {
        text.textContent = connected ? "Connected" : "Disconnected";
    }
}


/* ==========================================
   LOGOUT
========================================== */

function logout(redirect = true) {
    token = null;
    currentStudent = null;
    allCourses = [];

    localStorage.removeItem("scholartrack_token");

    if (redirect) {
        showAuthentication();
        showLoginForm();
    }
}

$("logoutButton")?.addEventListener("click", () => logout());


/* ==========================================
   APPLICATION START
========================================== */

document.addEventListener("DOMContentLoaded", () => {
    if (token) {
        initializeApp();
    } else {
        showAuthentication();
    }
});