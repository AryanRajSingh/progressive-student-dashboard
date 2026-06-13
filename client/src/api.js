const API_BASE_URL = 'http://localhost:5000/api';

export async function loginUser(email, password) {
  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });

  if (!response.ok) {
    throw new Error('Login failed. Please check your email and password.');
  }

  return response.json();
}

export async function getDashboard(token) {
  const response = await fetch(`${API_BASE_URL}/dashboard`, {
    headers: { Authorization: `Bearer ${token}` }
  });

  if (!response.ok) {
    throw new Error('Unable to load dashboard data.');
  }

  return response.json();
}

export async function getCourses(token) {
  const response = await fetch(`${API_BASE_URL}/courses`, {
    headers: { Authorization: `Bearer ${token}` }
  });

  if (!response.ok) {
    throw new Error('Unable to load courses.');
  }

  return response.json();
}

export async function getLessons(token, courseId) {
  const response = await fetch(`${API_BASE_URL}/courses/${courseId}/lessons`, {
    headers: { Authorization: `Bearer ${token}` }
  });

  if (!response.ok) {
    throw new Error('Unable to load lessons.');
  }

  return response.json();
}

export async function saveActivity(token, activity) {
  const response = await fetch(`${API_BASE_URL}/activities`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(activity)
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || 'Unable to save activity.');
  }

  return data;
}

export function getExportUrl() {
  return `${API_BASE_URL}/export/progress.csv`;
}
