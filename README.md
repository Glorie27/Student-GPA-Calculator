# ScholarTrack 🎓

### Your Academic Journey, Organised.

ScholarTrack is a web-based student academic management platform designed to help university students organise their academic records, manage courses, and monitor their academic performance.

The platform allows students to manage their course information and calculate their Grade Point Average (GPA) and Cumulative Grade Point Average (CGPA) through a simple and accessible interface.

**ScholarTrack V1.0 is the first deployed version of the project.** It represents an ongoing journey of learning, development, experimentation, and improvement.

---

## 🌐 Live Application

- **Website:** https://scholartrack-pink.vercel.app
- **API:** https://scholartrack-api-uh89.onrender.com
- **API Documentation:** https://scholartrack-api-uh89.onrender.com/docs

---

## ✨ Features

- **User Authentication:** Create an account and securely log in.
- **Student Records:** Manage individual academic information.
- **Course Management:** Add, view, update, and delete courses.
- **GPA Calculator:** Calculate semester Grade Point Average.
- **CGPA Calculator:** Calculate cumulative academic performance.
- **Academic History:** Organise courses by semester and academic session.
- **Dashboard:** Access academic information through a central interface.
- **Light and Dark Modes:** Switch between available interface themes.
- **Personalised Records:** Each student has their own academic records.

---

## 🛠️ Technologies Used

ScholarTrack is built using the following technologies:

### Backend
- Python
- FastAPI
- SQLAlchemy
- PostgreSQL
- Pydantic
- Alembic
- JWT Authentication

### Frontend
- HTML5
- CSS3
- JavaScript

### Database and Deployment
- Neon PostgreSQL – Database hosting
- Render – Backend hosting
- Vercel – Frontend hosting
- GitHub – Version control and source code management

---

## 📂 Project Structure

```text
Student GPA Calculator/
│
├── app/
│   ├── __init__.py
│   ├── auth.py
│   ├── calculator.py
│   ├── database.py
│   ├── main.py
│   └── models.py
│
├── frontend/
│   ├── index.html
│   ├── style.css
│   ├── dark-mode.css
│   ├── scholartrack-update.css
│   └── script.js
│
├── cli/
│   └── main.py
│
├── migrations/
│
├── alembic.ini
├── requirements.txt
├── .env
└── .gitignore
```

---

## ⚙️ Running Locally

To run ScholarTrack locally:

### 1. Clone the repository

```bash
git clone https://github.com/Glorie27/Student-GPA-Calculator.git
```

### 2. Enter the project directory

```bash
cd Student-GPA-Calculator
```

### 3. Create a virtual environment

```bash
python -m venv venv
```

Activate it on Windows:

```bash
venv\Scripts\activate
```

### 4. Install dependencies

```bash
pip install -r requirements.txt
```

### 5. Configure environment variables

Create a `.env` file in the project root.

Add:

```env
DATABASE_URL=your_postgresql_database_url
SECRET_KEY=your_secret_key
```

Replace the placeholders with your own database connection string and secret key.

Never commit your actual `.env` credentials to GitHub.

### 6. Run database migrations

```bash
alembic upgrade head
```

### 7. Start the backend

```bash
uvicorn app.main:app --reload
```

The API will be available at:

```text
http://127.0.0.1:8000
```

API documentation:

```text
http://127.0.0.1:8000/docs
```

### 8. Open the frontend

Open `frontend/index.html` using a local development server, such as the VS Code Live Server extension.

---

## 🗺️ Development Roadmap

ScholarTrack is an evolving project. Future versions may introduce:

- Improved student profiles.
- More detailed academic performance analytics.
- GPA progression visualisations.
- Downloadable academic reports and transcripts.
- Password recovery.
- Improved mobile responsiveness.
- Additional student academic management tools.
- Further security and performance improvements.

Features will be introduced progressively as the project develops.

---

## 📌 Current Version

**Version:** 1.0.0  
**Status:** First deployment completed  
**Development:** Ongoing

ScholarTrack V1.0 establishes the foundation of the platform, including user authentication, course management, GPA/CGPA calculations, database integration, and online deployment.

---

## 👩🏽‍💻 About the Project

ScholarTrack is also a personal software development journey.

It is being developed progressively while exploring and improving skills in Python programming, backend development, databases, frontend development, API integration, and software engineering.

The goal is not simply to build an application, but to understand how real-world software systems are designed, developed, deployed, maintained, and improved.

This is only the beginning.

**More versions, more learning, and more improvements to come.**

---

### Built with curiosity, learning, and continuous improvement. 🚀
