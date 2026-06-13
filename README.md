# Progressive Student Dashboard - MySQL Real Activity Version

This project is a beginner-friendly full-stack student progress dashboard.

Now the dashboard is not static. The student can:

- open Courses
- view lessons
- add learning minutes
- mark lessons complete
- automatically update dashboard cards, chart, reports, recommendations, and CSV export

## Stack

- React + Vite frontend
- Node.js + Express backend
- MySQL database
- JWT login
- Recharts charts

## Demo Accounts

Student:

```txt
aryan.student@example.com
student123
```

Mentor:

```txt
mentor@example.com
mentor123
```

## Step 1: Create MySQL Database

Open CMD:

```bash
mysql -u root -p
```

Then run these commands. Change the folder path according to your laptop:

```sql
SOURCE C:/Users/DELL/Desktop/NavgurukulAssignment/progressive-student-dashboard/server/sql/schema.sql;
SOURCE C:/Users/DELL/Desktop/NavgurukulAssignment/progressive-student-dashboard/server/sql/seed.sql;
```

Check tables:

```sql
USE progressive_student_dashboard;
SHOW TABLES;
SELECT * FROM users;
SELECT * FROM courses;
SELECT * FROM lessons;
SELECT * FROM student_lesson_progress;
SELECT * FROM activity_events;
```

## Step 2: Setup Backend

```bash
cd server
npm install
copy .env.example .env
npm run dev
```

Backend runs at:

```txt
http://localhost:5000
```

## Step 3: Setup Frontend

Open another CMD:

```bash
cd client
npm install
npm run dev
```

Frontend runs at:

```txt
http://localhost:5173
```

## How to Test Real Functionality

1. Login as student.
2. Open Courses from sidebar.
3. Click View Lessons for any course.
4. Add minutes like 25.
5. Click Mark Complete.
6. Open Dashboard again.
7. Completed lessons, time spent, chart, report, and recommendation will update.

## Important Notes

This is a demo project. Passwords are stored in simple text for beginner learning only. In a real project, use bcrypt password hashing.
