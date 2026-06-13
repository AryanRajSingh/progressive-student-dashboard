USE progressive_student_dashboard;

INSERT INTO users (name, email, password, role) VALUES
('Aryan Raj', 'aryan.student@example.com', 'student123', 'student'),
('Neha Mentor', 'mentor@example.com', 'mentor123', 'mentor'),
('Rahul Kumar', 'rahul.student@example.com', 'student123', 'student');

INSERT INTO courses (title, category, description) VALUES
('JavaScript Basics', 'Frontend', 'Learn variables, functions, arrays, objects, and DOM basics.'),
('React Fundamentals', 'Frontend', 'Learn components, props, state, hooks, and routing.'),
('Backend with Node.js', 'Backend', 'Learn Express, REST APIs, MySQL connection, and backend structure.');

INSERT INTO lessons (course_id, title, duration_minutes, lesson_order) VALUES
(1, 'Variables and Data Types', 25, 1),
(1, 'Functions', 30, 2),
(1, 'Arrays', 35, 3),
(1, 'Objects', 40, 4),
(1, 'DOM Basics', 35, 5),
(1, 'Events in JavaScript', 30, 6),
(1, 'Mini Project Practice', 45, 7),

(2, 'Components', 30, 1),
(2, 'Props and State', 45, 2),
(2, 'React Hooks', 50, 3),
(2, 'Conditional Rendering', 35, 4),
(2, 'React Router', 40, 5),
(2, 'API Calling in React', 45, 6),

(3, 'Express Server', 35, 1),
(3, 'REST APIs', 45, 2),
(3, 'MySQL Connection', 40, 3),
(3, 'JWT Authentication', 45, 4),
(3, 'Project API Testing', 35, 5);

-- Aryan starts with zero learning activity.
-- Use the Courses page to mark lessons complete and add minutes.

-- Sample data only for Rahul, so mentor dashboard has something to compare.
INSERT INTO student_lesson_progress (student_id, course_id, lesson_id, completed) VALUES
(3, 1, 1, 1),
(3, 1, 2, 1),
(3, 2, 8, 1),
(3, 2, 9, 1),
(3, 3, 14, 1);

INSERT INTO activity_events (student_id, course_id, lesson_id, activity_date, minutes, note) VALUES
(3, 1, 1, CURDATE(), 30, 'Completed Variables and Data Types'),
(3, 1, 2, CURDATE(), 25, 'Completed Functions'),
(3, 2, 8, CURDATE(), 40, 'Completed Components'),
(3, 2, 9, CURDATE(), 35, 'Completed Props and State'),
(3, 3, 14, CURDATE(), 45, 'Completed Express Server');
