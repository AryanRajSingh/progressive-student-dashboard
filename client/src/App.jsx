import { useEffect, useState } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar
} from 'recharts';
import { BookOpen, Clock, GraduationCap, LogOut, TrendingUp } from 'lucide-react';
import {
  getCourses,
  getDashboard,
  getExportUrl,
  getLessons,
  loginUser,
  saveActivity
} from './api';

function LoginPage({ onLogin }) {
  const [email, setEmail] = useState('aryan.student@example.com');
  const [password, setPassword] = useState('student123');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setLoading(true);

    try {
      const result = await loginUser(email, password);
      localStorage.setItem('student_token', result.token);
      localStorage.setItem('student_user', JSON.stringify(result.user));
      onLogin(result.user, result.token);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-card">
        <div className="brand-circle">
          <GraduationCap size={32} />
        </div>

        <h1>Progressive Student Dashboard</h1>
        <p className="muted">
          Track progress, learning time, course status, and next recommendations.
        </p>

        <form onSubmit={handleSubmit} className="login-form">
          <label>Email</label>
          <input value={email} onChange={(event) => setEmail(event.target.value)} />

          <label>Password</label>
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />

          {error && <p className="error-text">{error}</p>}

          <button disabled={loading}>{loading ? 'Signing in...' : 'Login'}</button>
        </form>

        <div className="demo-box">
          <strong>Demo Accounts</strong>
          <span>Student: aryan.student@example.com / student123</span>
          <span>Mentor: mentor@example.com / mentor123</span>
        </div>
      </section>
    </main>
  );
}

function SummaryCard({ icon, title, value, note }) {
  return (
    <article className="summary-card">
      <div className="summary-icon">{icon}</div>
      <div>
        <p>{title}</p>
        <h2>{value}</h2>
        <span>{note}</span>
      </div>
    </article>
  );
}

function exportCsvFile(token) {
  fetch(getExportUrl(), {
    headers: { Authorization: `Bearer ${token}` }
  })
    .then((response) => response.blob())
    .then((blob) => {
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'progress-report.csv';
      link.click();
      window.URL.revokeObjectURL(url);
    });
}

function StudentDashboard({ data, token }) {
  const chartColors = ['#2563eb', '#e5e7eb'];
  const safeCompletionStatus =
    data.completionStatus[0].value === 0 && data.completionStatus[1].value === 0
      ? [
          { name: 'Completed', value: 0 },
          { name: 'Pending', value: 1 }
        ]
      : data.completionStatus;

  return (
    <>
      <section className="hero">
        <div>
          <p className="eyebrow">Student Panel</p>
          <h1>Welcome back, {data.student.name}</h1>
          <p className="muted">
            Complete lessons from Courses page and this dashboard will update automatically.
          </p>
        </div>
        <button className="secondary-btn" onClick={() => exportCsvFile(token)}>Export CSV</button>
      </section>

      <section className="summary-grid">
        <SummaryCard
          icon={<BookOpen size={24} />}
          title="Completed Lessons"
          value={`${data.summary.completedLessons}/${data.summary.totalLessons}`}
          note="Based on marked lessons"
        />
        <SummaryCard
          icon={<Clock size={24} />}
          title="Time Spent"
          value={`${data.summary.totalTimeMinutes} min`}
          note="Based on saved activity"
        />
        <SummaryCard
          icon={<TrendingUp size={24} />}
          title="Average Progress"
          value={`${data.summary.averageProgress}%`}
          note="Auto calculated"
        />
      </section>

      <section className="dashboard-grid">
        <article className="panel wide-panel">
          <h2>Daily Learning Trend</h2>
          {data.activityTrend.length === 0 ? (
            <p className="empty-text">No activity yet. Go to Courses and save your first learning activity.</p>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={data.activityTrend}>
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="minutes" strokeWidth={3} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </article>

        <article className="panel">
          <h2>Completion Status</h2>
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie data={safeCompletionStatus} dataKey="value" nameKey="name" innerRadius={60} outerRadius={95}>
                {safeCompletionStatus.map((entry, index) => (
                  <Cell key={entry.name} fill={chartColors[index]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </article>
      </section>

      <section className="panel">
        <h2>Recommended Next Steps</h2>
        <div className="recommendation-list">
          {data.recommendations.map((item) => (
            <article className="recommendation" key={item.course}>
              <span>{item.priority}</span>
              <h3>{item.course}</h3>
              <p>{item.message}</p>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}

function StudentCourses({ token, dashboard, refreshDashboard }) {
  const [courses, setCourses] = useState(dashboard.courseProgress || []);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [minutes, setMinutes] = useState({});
  const [message, setMessage] = useState('');
  const [loadingLessons, setLoadingLessons] = useState(false);

  async function refreshCourses() {
    const result = await getCourses(token);
    setCourses(result.courses);
  }

  async function openCourse(course) {
    setSelectedCourse(course);
    setLoadingLessons(true);
    setMessage('');

    try {
      const result = await getLessons(token, course.courseId);
      setLessons(result.lessons);
    } catch (err) {
      setMessage(err.message);
    } finally {
      setLoadingLessons(false);
    }
  }

  async function handleSaveActivity(lesson, shouldComplete) {
    const enteredMinutes = Number(minutes[lesson.id] || lesson.durationMinutes || 25);

    if (enteredMinutes <= 0) {
      setMessage('Please enter valid minutes greater than 0.');
      return;
    }

    try {
      await saveActivity(token, {
        courseId: lesson.courseId,
        lessonId: lesson.id,
        minutesSpent: enteredMinutes,
        completed: shouldComplete
      });

      setMessage('Activity saved. Dashboard, reports, and chart are updated now.');
      await refreshDashboard();
      await refreshCourses();

      if (selectedCourse) {
        const result = await getLessons(token, selectedCourse.courseId);
        setLessons(result.lessons);
      }
    } catch (err) {
      setMessage(err.message);
    }
  }

  return (
    <>
      <section className="hero">
        <div>
          <p className="eyebrow">Course Actions</p>
          <h1>Update Your Real Progress</h1>
          <p className="muted">
            Select a course, add minutes, and mark lessons complete. Dashboard data will change from MySQL.
          </p>
        </div>
      </section>

      {message && <p className="success-text">{message}</p>}

      <section className="panel">
        <h2>Courses</h2>
        <div className="course-list">
          {courses.map((course) => (
            <article className="course-item" key={course.courseId}>
              <div>
                <h3>{course.title}</h3>
                <p>{course.completedLessons} of {course.totalLessons} lessons completed</p>
              </div>

              <div className="progress-area">
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${course.progressPercent}%` }} />
                </div>
                <strong>{course.progressPercent}%</strong>
                <button className="small-btn" onClick={() => openCourse(course)}>View Lessons</button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {selectedCourse && (
        <section className="panel">
          <h2>{selectedCourse.title} Lessons</h2>
          <p className="muted">Add your study minutes and mark lessons complete.</p>

          {loadingLessons ? (
            <p className="loading-text">Loading lessons...</p>
          ) : (
            <div className="lesson-list">
              {lessons.map((lesson) => (
                <article className="lesson-card" key={lesson.id}>
                  <div>
                    <h3>{lesson.lessonOrder}. {lesson.title}</h3>
                    <p>
                      Suggested duration: {lesson.durationMinutes} min | Your saved time: {lesson.minutesSpent} min
                    </p>
                    <span className={lesson.completed ? 'status done' : 'status pending'}>
                      {lesson.completed ? 'Completed' : 'Pending'}
                    </span>
                  </div>

                  <div className="lesson-actions">
                    <input
                      type="number"
                      min="1"
                      placeholder="Minutes"
                      value={minutes[lesson.id] || ''}
                      onChange={(event) =>
                        setMinutes({ ...minutes, [lesson.id]: event.target.value })
                      }
                    />

                    <button className="small-btn" onClick={() => handleSaveActivity(lesson, false)}>
                      Add Time
                    </button>

                    <button className="small-btn primary-small" onClick={() => handleSaveActivity(lesson, true)}>
                      Mark Complete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </>
  );
}

function StudentReports({ data, token }) {
  return (
    <>
      <section className="hero">
        <div>
          <p className="eyebrow">Reports</p>
          <h1>Learning Report</h1>
          <p className="muted">This report is generated from your saved lesson activities.</p>
        </div>
        <button className="secondary-btn" onClick={() => exportCsvFile(token)}>Export CSV</button>
      </section>

      <section className="summary-grid">
        <SummaryCard
          icon={<BookOpen size={24} />}
          title="Total Lessons"
          value={data.summary.totalLessons}
          note="All course lessons"
        />
        <SummaryCard
          icon={<TrendingUp size={24} />}
          title="Completed"
          value={data.summary.completedLessons}
          note="Marked complete"
        />
        <SummaryCard
          icon={<Clock size={24} />}
          title="Time Spent"
          value={`${data.summary.totalTimeMinutes} min`}
          note="Total saved minutes"
        />
      </section>

      <section className="panel">
        <h2>Course Report</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Course</th>
                <th>Completed</th>
                <th>Total</th>
                <th>Progress</th>
                <th>Time Spent</th>
              </tr>
            </thead>
            <tbody>
              {data.courseProgress.map((course) => (
                <tr key={course.courseId}>
                  <td>{course.title}</td>
                  <td>{course.completedLessons}</td>
                  <td>{course.totalLessons}</td>
                  <td>{course.progressPercent}%</td>
                  <td>{course.timeSpentMinutes} min</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel">
        <h2>Daily Activity</h2>
        {data.activityTrend.length === 0 ? (
          <p className="empty-text">No activity saved yet.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Minutes</th>
                </tr>
              </thead>
              <tbody>
                {data.activityTrend.map((item) => (
                  <tr key={item.date}>
                    <td>{item.date}</td>
                    <td>{item.minutes} min</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}

function MentorDashboard({ data }) {
  return (
    <>
      <section className="hero">
        <div>
          <p className="eyebrow">Mentor Panel</p>
          <h1>Student Progress Overview</h1>
          <p className="muted">Monitor student activity and identify who needs guidance.</p>
        </div>
      </section>

      <section className="panel">
        <h2>Progress Comparison</h2>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={data.students}>
            <XAxis dataKey="name" />
            <YAxis />
            <Tooltip />
            <Bar dataKey="averageProgress" />
          </BarChart>
        </ResponsiveContainer>
      </section>

      <section className="panel">
        <h2>Students</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Progress</th>
                <th>Completed Lessons</th>
                <th>Time Spent</th>
              </tr>
            </thead>
            <tbody>
              {data.students.map((student) => (
                <tr key={student.id}>
                  <td>{student.name}</td>
                  <td>{student.email}</td>
                  <td>{student.averageProgress}%</td>
                  <td>{student.completedLessons}/{student.totalLessons}</td>
                  <td>{student.totalTimeMinutes} min</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

function Sidebar({ activePage, setActivePage, onLogout }) {
  return (
    <aside className="sidebar">
      <div className="logo-row">
        <GraduationCap />
        <strong>NavGurukul Assignment</strong>
      </div>

      <nav>
        <button
          className={activePage === 'dashboard' ? 'active-link' : ''}
          onClick={() => setActivePage('dashboard')}
        >
          Dashboard
        </button>
        <button
          className={activePage === 'courses' ? 'active-link' : ''}
          onClick={() => setActivePage('courses')}
        >
          Courses
        </button>
        <button
          className={activePage === 'reports' ? 'active-link' : ''}
          onClick={() => setActivePage('reports')}
        >
          Reports
        </button>
      </nav>

      <button className="logout-btn" onClick={onLogout}>
        <LogOut size={18} /> Logout
      </button>
    </aside>
  );
}

function App() {
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem('student_user');
    return savedUser ? JSON.parse(savedUser) : null;
  });
  const [token, setToken] = useState(() => localStorage.getItem('student_token'));
  const [dashboard, setDashboard] = useState(null);
  const [error, setError] = useState('');
  const [activePage, setActivePage] = useState('dashboard');

  async function refreshDashboard() {
    if (!token) return;

    try {
      const result = await getDashboard(token);
      setDashboard(result);
      setError('');
    } catch (err) {
      setError(err.message);
      localStorage.removeItem('student_token');
      localStorage.removeItem('student_user');
    }
  }

  useEffect(() => {
    refreshDashboard();
  }, [token]);

  function handleLogin(loggedInUser, authToken) {
    setUser(loggedInUser);
    setToken(authToken);
    setActivePage('dashboard');
  }

  function handleLogout() {
    localStorage.removeItem('student_token');
    localStorage.removeItem('student_user');
    setUser(null);
    setToken(null);
    setDashboard(null);
    setActivePage('dashboard');
  }

  function renderPage() {
    if (!dashboard) {
      return <p className="loading-text">Loading dashboard...</p>;
    }

    if (dashboard.role === 'mentor') {
      return <MentorDashboard data={dashboard} />;
    }

    if (activePage === 'courses') {
      return (
        <StudentCourses
          token={token}
          dashboard={dashboard}
          refreshDashboard={refreshDashboard}
        />
      );
    }

    if (activePage === 'reports') {
      return <StudentReports data={dashboard} token={token} />;
    }

    return <StudentDashboard data={dashboard} token={token} />;
  }

  if (!user || !token) {
    return <LoginPage onLogin={handleLogin} />;
  }

  return (
    <div className="app-shell">
      <Sidebar
        activePage={activePage}
        setActivePage={setActivePage}
        onLogout={handleLogout}
      />

      <main className="main-content">
        {error && <p className="error-text">{error}</p>}
        {renderPage()}
      </main>
    </div>
  );
}

export default App;
