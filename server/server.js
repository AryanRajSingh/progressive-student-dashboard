const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const morgan = require('morgan');
const pool = require('./db');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'demo_secret_for_student_dashboard';

app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

function createToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    JWT_SECRET,
    { expiresIn: '2h' }
  );
}

function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Missing auth token' });
  }

  const token = authHeader.split(' ')[1];

  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
}

async function getUserById(userId) {
  const [rows] = await pool.query(
    'SELECT id, name, email, role FROM users WHERE id = ?',
    [userId]
  );
  return rows[0];
}

function buildRecommendations(courseProgress) {
  if (courseProgress.length === 0) return [];

  return courseProgress.map((course) => {
    if (course.progressPercent === 0) {
      return {
        course: course.title,
        message: `Start ${course.title} today. Complete the first lesson and add 20 to 30 minutes.`,
        priority: 'High'
      };
    }

    if (course.progressPercent < 50) {
      return {
        course: course.title,
        message: `Continue ${course.title}. Finish ${course.pendingLessons} more lessons step by step.`,
        priority: 'Medium'
      };
    }

    if (course.progressPercent < 100) {
      return {
        course: course.title,
        message: `Good progress in ${course.title}. Complete the pending lessons and revise once.`,
        priority: 'Low'
      };
    }

    return {
      course: course.title,
      message: `${course.title} is complete. Try a small project or quiz for practice.`,
      priority: 'Done'
    };
  });
}

async function getCourseProgress(studentId) {
  const [rows] = await pool.query(
    `SELECT
      c.id AS courseId,
      c.title,
      c.category,
      c.description,
      COUNT(DISTINCT l.id) AS totalLessons,
      COUNT(DISTINCT CASE WHEN slp.completed = 1 THEN slp.lesson_id END) AS completedLessons,
      IFNULL(SUM(DISTINCT ae_total.total_minutes), 0) AS timeSpentMinutes,
      ROUND(
        IFNULL(
          COUNT(DISTINCT CASE WHEN slp.completed = 1 THEN slp.lesson_id END)
          / NULLIF(COUNT(DISTINCT l.id), 0) * 100,
          0
        )
      ) AS progressPercent
    FROM courses c
    LEFT JOIN lessons l ON l.course_id = c.id
    LEFT JOIN student_lesson_progress slp
      ON slp.course_id = c.id
      AND slp.lesson_id = l.id
      AND slp.student_id = ?
    LEFT JOIN (
      SELECT course_id, SUM(minutes) AS total_minutes
      FROM activity_events
      WHERE student_id = ?
      GROUP BY course_id
    ) ae_total ON ae_total.course_id = c.id
    GROUP BY c.id
    ORDER BY c.id`,
    [studentId, studentId]
  );

  return rows.map((item) => ({
    ...item,
    totalLessons: Number(item.totalLessons),
    completedLessons: Number(item.completedLessons),
    timeSpentMinutes: Number(item.timeSpentMinutes),
    pendingLessons: Number(item.totalLessons) - Number(item.completedLessons),
    progressPercent: Number(item.progressPercent)
  }));
}

async function getActivityTrend(studentId) {
  const [rows] = await pool.query(
    `SELECT
      DATE_FORMAT(activity_date, '%Y-%m-%d') AS date,
      SUM(minutes) AS minutes
    FROM activity_events
    WHERE student_id = ?
    GROUP BY activity_date
    ORDER BY activity_date`,
    [studentId]
  );

  return rows.map((row) => ({
    date: row.date,
    minutes: Number(row.minutes)
  }));
}

async function getStudentDashboard(studentId) {
  const student = await getUserById(studentId);
  const courseProgress = await getCourseProgress(studentId);
  const activityTrend = await getActivityTrend(studentId);

  const totalCompleted = courseProgress.reduce((sum, item) => sum + item.completedLessons, 0);
  const totalLessons = courseProgress.reduce((sum, item) => sum + item.totalLessons, 0);
  const totalTime = courseProgress.reduce((sum, item) => sum + item.timeSpentMinutes, 0);
  const averageProgress = totalLessons > 0 ? Math.round((totalCompleted / totalLessons) * 100) : 0;

  const completionStatus = [
    { name: 'Completed', value: totalCompleted },
    { name: 'Pending', value: totalLessons - totalCompleted }
  ];

  return {
    student,
    summary: {
      totalCourses: courseProgress.length,
      completedLessons: totalCompleted,
      totalLessons,
      totalTimeMinutes: totalTime,
      averageProgress
    },
    courseProgress,
    activityTrend,
    completionStatus,
    recommendations: buildRecommendations(courseProgress)
  };
}

async function getMentorDashboard() {
  const [students] = await pool.query(
    `SELECT id, name, email
    FROM users
    WHERE role = 'student'
    ORDER BY name`
  );

  const results = [];

  for (const student of students) {
    const dashboard = await getStudentDashboard(student.id);
    results.push({
      id: student.id,
      name: student.name,
      email: student.email,
      averageProgress: dashboard.summary.averageProgress,
      completedLessons: dashboard.summary.completedLessons,
      totalLessons: dashboard.summary.totalLessons,
      totalTimeMinutes: dashboard.summary.totalTimeMinutes
    });
  }

  return results;
}

app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ message: 'Student dashboard API and MySQL are running' });
  } catch (error) {
    res.status(500).json({ message: 'API running, but MySQL connection failed' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const [rows] = await pool.query(
      `SELECT id, name, email, role
      FROM users
      WHERE email = ? AND password = ?`,
      [email, password]
    );

    const user = rows[0];

    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    res.json({ token: createToken(user), user });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Login failed because of server error' });
  }
});

app.get('/api/dashboard', authMiddleware, async (req, res) => {
  try {
    if (req.user.role === 'mentor') {
      const mentor = await getUserById(req.user.id);
      const students = await getMentorDashboard();

      return res.json({
        role: 'mentor',
        mentor,
        students
      });
    }

    const dashboard = await getStudentDashboard(req.user.id);

    return res.json({
      role: 'student',
      ...dashboard
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Unable to load dashboard data' });
  }
});

app.get('/api/courses', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'student') {
      return res.status(403).json({ message: 'Only students can view course actions' });
    }

    const courses = await getCourseProgress(req.user.id);
    res.json({ courses });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Unable to load courses' });
  }
});

app.get('/api/courses/:courseId/lessons', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'student') {
      return res.status(403).json({ message: 'Only students can view lessons' });
    }

    const [lessons] = await pool.query(
      `SELECT
        l.id,
        l.course_id AS courseId,
        l.title,
        l.duration_minutes AS durationMinutes,
        l.lesson_order AS lessonOrder,
        CASE WHEN slp.completed = 1 THEN 1 ELSE 0 END AS completed,
        IFNULL(SUM(ae.minutes), 0) AS minutesSpent
      FROM lessons l
      LEFT JOIN student_lesson_progress slp
        ON slp.lesson_id = l.id
        AND slp.student_id = ?
      LEFT JOIN activity_events ae
        ON ae.lesson_id = l.id
        AND ae.student_id = ?
      WHERE l.course_id = ?
      GROUP BY l.id, slp.completed
      ORDER BY l.lesson_order`,
      [req.user.id, req.user.id, req.params.courseId]
    );

    res.json({
      lessons: lessons.map((lesson) => ({
        ...lesson,
        completed: Boolean(lesson.completed),
        minutesSpent: Number(lesson.minutesSpent)
      }))
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Unable to load lessons' });
  }
});

// Old route kept for compatibility
app.get('/api/lessons/:courseId', authMiddleware, async (req, res) => {
  try {
    const [lessons] = await pool.query(
      `SELECT
        id,
        course_id AS courseId,
        title,
        duration_minutes AS durationMinutes,
        lesson_order AS lessonOrder
      FROM lessons
      WHERE course_id = ?
      ORDER BY lesson_order`,
      [req.params.courseId]
    );

    res.json({ lessons });
  } catch (error) {
    res.status(500).json({ message: 'Unable to load lessons' });
  }
});

app.post('/api/activities', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'student') {
      return res.status(403).json({ message: 'Only students can add activity' });
    }

    const { courseId, lessonId, minutesSpent, completed } = req.body;

    if (!courseId || !lessonId || !minutesSpent || Number(minutesSpent) <= 0) {
      return res.status(400).json({
        message: 'Course, lesson, and positive minutes are required'
      });
    }

    const [lessonRows] = await pool.query(
      'SELECT id, title FROM lessons WHERE id = ? AND course_id = ?',
      [lessonId, courseId]
    );

    if (!lessonRows[0]) {
      return res.status(404).json({ message: 'Lesson not found for selected course' });
    }

    if (completed) {
      await pool.query(
        `INSERT INTO student_lesson_progress (student_id, course_id, lesson_id, completed)
        VALUES (?, ?, ?, 1)
        ON DUPLICATE KEY UPDATE completed = 1, completed_at = CURRENT_TIMESTAMP`,
        [req.user.id, courseId, lessonId]
      );
    }

    await pool.query(
      `INSERT INTO activity_events
      (student_id, course_id, lesson_id, activity_date, minutes, note)
      VALUES (?, ?, ?, CURDATE(), ?, ?)`,
      [
        req.user.id,
        courseId,
        lessonId,
        Number(minutesSpent),
        completed ? `Completed ${lessonRows[0].title}` : `Studied ${lessonRows[0].title}`
      ]
    );

    res.status(201).json({ message: 'Activity saved successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Unable to save activity' });
  }
});

// Old route kept for compatibility
app.post('/api/activity', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'student') {
      return res.status(403).json({ message: 'Only students can add activity' });
    }

    const { activityDate, minutes, note } = req.body;

    const [firstLesson] = await pool.query(
      'SELECT id, course_id AS courseId FROM lessons ORDER BY id LIMIT 1'
    );

    await pool.query(
      `INSERT INTO activity_events (student_id, course_id, lesson_id, activity_date, minutes, note)
      VALUES (?, ?, ?, ?, ?, ?)`,
      [
        req.user.id,
        firstLesson[0].courseId,
        firstLesson[0].id,
        activityDate,
        minutes,
        note || 'Learning activity'
      ]
    );

    res.status(201).json({ message: 'Activity added successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Unable to save activity' });
  }
});

app.get('/api/export/progress.csv', authMiddleware, async (req, res) => {
  try {
    const studentId = req.user.role === 'student' ? req.user.id : 1;
    const progress = await getCourseProgress(studentId);

    const rows = [
      ['Course', 'Completed Lessons', 'Total Lessons', 'Progress %', 'Time Spent Minutes'],
      ...progress.map((item) => [
        item.title,
        item.completedLessons,
        item.totalLessons,
        item.progressPercent,
        item.timeSpentMinutes
      ])
    ];

    const csv = rows.map((row) => row.join(',')).join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="progress-report.csv"');
    res.send(csv);
  } catch (error) {
    res.status(500).json({ message: 'Unable to export progress report' });
  }
});

app.listen(PORT, () => {
  console.log(`API running on http://localhost:${PORT}`);
});
