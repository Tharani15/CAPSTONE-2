const BASE_URL = 'http://localhost:8080/api';

const formatDateOffset = (days) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().split('T')[0];
};

const INITIAL_MOCK_TASKS = [
  {
    id: 1,
    title: 'Finish login page UI',
    description: 'Form validation and JWT session persistence',
    status: 'Completed',
    priority: 'High',
    category: 'Work',
    dueDate: formatDateOffset(-1)
  },
  {
    id: 2,
    title: 'Connect tasks page to API',
    description: 'Integrate Spring Boot REST endpoints with Bearer auth',
    status: 'In Progress',
    priority: 'High',
    category: 'Work',
    dueDate: formatDateOffset(1)
  },
  {
    id: 3,
    title: 'Set up React project',
    description: 'Configure Vite, React Router, and modular CSS',
    status: 'Completed',
    priority: 'Medium',
    category: 'Study',
    dueDate: formatDateOffset(-2)
  },
  {
    id: 4,
    title: 'Prepare team presentation',
    description: 'Architecture slides, H2 console walkthrough, and live demo',
    status: 'Pending',
    priority: 'High',
    category: 'Study',
    dueDate: formatDateOffset(3)
  },
  {
    id: 5,
    title: 'Review JPA entity mappings',
    description: 'Verify @ManyToOne relationship and Hibernate DDL logs',
    status: 'In Progress',
    priority: 'Medium',
    category: 'Study',
    dueDate: formatDateOffset(2)
  },
  {
    id: 6,
    title: 'Update project documentation',
    description: 'Verify README setup steps and API payload examples',
    status: 'Pending',
    priority: 'Low',
    category: 'General',
    dueDate: formatDateOffset(5)
  }
];

const initStorage = () => {
  if (!localStorage.getItem('mock_tasks')) {
    localStorage.setItem('mock_tasks', JSON.stringify(INITIAL_MOCK_TASKS));
  }
  if (!localStorage.getItem('mock_users')) {
    const defaultUser = {
      name: 'Priya',
      email: 'priya@virtusa.com',
      password: 'password123',
      role: 'ROLE_USER'
    };
    localStorage.setItem('mock_users', JSON.stringify([defaultUser]));
  }
};

initStorage();

const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
  const headers = { 'Content-Type': 'application/json' };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
};

const isNetworkFailure = (error) =>
  Boolean(
    error &&
      (error.name === 'TypeError' ||
        (error.message &&
          (error.message.includes('fetch') ||
            error.message.includes('NetworkError') ||
            error.message.includes('Failed to fetch'))))
  );

const handleApiError = async (response, defaultMessage) => {
  const data = await response.json().catch(() => ({}));
  if (response.status === 401) {
    throw new Error('Session expired or invalid JWT. Please sign out and log in again.');
  }
  throw new Error(data.message || defaultMessage);
};

export const signup = async (userData) => {
  try {
    const response = await fetch(`${BASE_URL}/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userData)
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.message || 'Signup failed');
    }

    return {
      success: true,
      user: data.user,
      token: data.token
    };
  } catch (error) {
    if (isNetworkFailure(error)) {
      console.warn('Spring Boot backend is offline on http://localhost:8080. Using local mock fallback.');
      return signupMock(userData);
    }
    throw error;
  }
};

export const login = async (credentials) => {
  try {
    const response = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials)
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.message || 'Invalid email or password.');
    }

    return {
      success: true,
      user: data.user,
      token: data.token
    };
  } catch (error) {
    if (isNetworkFailure(error)) {
      console.warn('Spring Boot backend is offline on http://localhost:8080. Using local mock fallback.');
      return loginMock(credentials);
    }
    throw error;
  }
};

export const getProfile = async () => {
  try {
    const response = await fetch(`${BASE_URL}/auth/me`, {
      headers: getAuthHeaders()
    });
    if (!response.ok) {
      await handleApiError(response, 'Failed to verify session');
    }
    return { ...(await response.json()), verifiedByServer: true, offline: false };
  } catch (error) {
    if (isNetworkFailure(error)) {
      const savedUser = localStorage.getItem('user');
      const user = savedUser ? JSON.parse(savedUser) : { name: 'User', email: '' };
      return { ...user, role: 'ROLE_USER', verifiedByServer: false, offline: true };
    }
    throw error;
  }
};

export const getTasks = async (filters = {}) => {
  try {
    const params = new URLSearchParams();
    if (filters.status && filters.status !== 'All') params.append('status', filters.status);
    if (filters.priority && filters.priority !== 'All') params.append('priority', filters.priority);
    if (filters.search && filters.search.trim()) params.append('search', filters.search.trim());

    const queryString = params.toString();
    const url = queryString ? `${BASE_URL}/tasks?${queryString}` : `${BASE_URL}/tasks`;

    const response = await fetch(url, {
      headers: getAuthHeaders()
    });

    if (!response.ok) {
      await handleApiError(response, 'Failed to fetch tasks');
    }

    return await response.json();
  } catch (error) {
    if (isNetworkFailure(error)) {
      console.warn('Spring Boot backend is offline. Using local mock fallback.');
      return getTasksMock(filters);
    }
    throw error;
  }
};

export const getTaskStats = async () => {
  try {
    const response = await fetch(`${BASE_URL}/tasks/stats`, {
      headers: getAuthHeaders()
    });

    if (!response.ok) {
      await handleApiError(response, 'Failed to load task statistics');
    }

    return await response.json();
  } catch (error) {
    if (isNetworkFailure(error)) {
      return getTaskStatsMock();
    }
    throw error;
  }
};

export const createTask = async (taskData) => {
  try {
    const payload = {
      ...taskData,
      dueDate: taskData.dueDate ? taskData.dueDate : null
    };
    const response = await fetch(`${BASE_URL}/tasks`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data.message || 'Failed to create task');
    }

    return await response.json();
  } catch (error) {
    if (isNetworkFailure(error)) {
      console.warn('Spring Boot backend is offline. Using local mock fallback.');
      return createTaskMock(taskData);
    }
    throw error;
  }
};

export const updateTask = async (id, updatedFields) => {
  try {
    const payload = {
      ...updatedFields,
      dueDate: updatedFields.dueDate ? updatedFields.dueDate : null
    };
    const response = await fetch(`${BASE_URL}/tasks/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data.message || 'Failed to update task');
    }

    return await response.json();
  } catch (error) {
    if (isNetworkFailure(error)) {
      console.warn('Spring Boot backend is offline. Using local mock fallback.');
      return updateTaskMock(id, updatedFields);
    }
    throw error;
  }
};

export const updateTaskStatus = async (id, status) => {
  try {
    const response = await fetch(`${BASE_URL}/tasks/${id}/status`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ status })
    });

    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data.message || 'Failed to update task status');
    }

    return await response.json();
  } catch (error) {
    if (isNetworkFailure(error)) {
      return updateTaskMock(id, { status });
    }
    throw error;
  }
};

export const deleteTask = async (id) => {
  try {
    const response = await fetch(`${BASE_URL}/tasks/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });

    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data.message || 'Failed to delete task');
    }

    return { success: true };
  } catch (error) {
    if (isNetworkFailure(error)) {
      console.warn('Spring Boot backend is offline. Using local mock fallback.');
      return deleteTaskMock(id);
    }
    throw error;
  }
};

const signupMock = async (userData) => {
  await new Promise((resolve) => setTimeout(resolve, 300));
  const users = JSON.parse(localStorage.getItem('mock_users') || '[]');
  const existingUser = users.find((u) => u.email.toLowerCase() === userData.email.toLowerCase());

  if (existingUser) {
    throw new Error('An account with this email already exists.');
  }

  const newUser = {
    name: userData.name.trim(),
    email: userData.email.trim(),
    password: userData.password,
    role: 'ROLE_USER'
  };

  users.push(newUser);
  localStorage.setItem('mock_users', JSON.stringify(users));

  return {
    success: true,
    user: {
      name: newUser.name,
      email: newUser.email,
      role: newUser.role
    },
    token: 'mock-jwt-token-' + Date.now()
  };
};

const loginMock = async (credentials) => {
  await new Promise((resolve) => setTimeout(resolve, 300));
  const users = JSON.parse(localStorage.getItem('mock_users') || '[]');
  const matchedUser = users.find(
    (u) =>
      u.email.toLowerCase() === credentials.email.trim().toLowerCase() &&
      u.password === credentials.password
  );

  if (!matchedUser) {
    throw new Error('Invalid email or password.');
  }

  return {
    success: true,
    user: {
      name: matchedUser.name,
      email: matchedUser.email,
      role: matchedUser.role || 'ROLE_USER'
    },
    token: 'mock-jwt-token-' + Date.now()
  };
};

const getTasksMock = async (filters = {}) => {
  await new Promise((resolve) => setTimeout(resolve, 150));
  let tasks = JSON.parse(localStorage.getItem('mock_tasks') || '[]');

  if (filters.status && filters.status !== 'All') {
    tasks = tasks.filter((t) => (t.status || '').toLowerCase() === filters.status.toLowerCase());
  }
  if (filters.priority && filters.priority !== 'All') {
    tasks = tasks.filter((t) => (t.priority || 'Medium').toLowerCase() === filters.priority.toLowerCase());
  }
  if (filters.search && filters.search.trim()) {
    const q = filters.search.trim().toLowerCase();
    tasks = tasks.filter(
      (t) =>
        (t.title || '').toLowerCase().includes(q) ||
        (t.description || '').toLowerCase().includes(q) ||
        (t.category || '').toLowerCase().includes(q)
    );
  }
  return tasks;
};

const getTaskStatsMock = async () => {
  const tasks = JSON.parse(localStorage.getItem('mock_tasks') || '[]');
  const today = new Date().toISOString().split('T')[0];

  const total = tasks.length;
  const pending = tasks.filter((t) => (t.status || '').toLowerCase() === 'pending').length;
  const inProgress = tasks.filter((t) => (t.status || '').toLowerCase() === 'in progress').length;
  const completed = tasks.filter((t) => (t.status || '').toLowerCase() === 'completed').length;
  const highPriority = tasks.filter((t) => (t.priority || 'Medium').toLowerCase() === 'high').length;
  const mediumPriority = tasks.filter((t) => (t.priority || 'Medium').toLowerCase() === 'medium').length;
  const lowPriority = tasks.filter((t) => (t.priority || 'Medium').toLowerCase() === 'low').length;
  const overdue = tasks.filter(
    (t) => t.dueDate && t.dueDate < today && (t.status || '').toLowerCase() !== 'completed'
  ).length;
  const completionRate = total > 0 ? Math.round((completed * 100) / total) : 0;

  return {
    total,
    pending,
    inProgress,
    completed,
    highPriority,
    mediumPriority,
    lowPriority,
    overdue,
    completionRate
  };
};

const createTaskMock = async (taskData) => {
  await new Promise((resolve) => setTimeout(resolve, 150));
  const tasks = JSON.parse(localStorage.getItem('mock_tasks') || '[]');

  const newTask = {
    id: Date.now(),
    title: taskData.title.trim(),
    description: taskData.description ? taskData.description.trim() : '',
    status: taskData.status || 'Pending',
    priority: taskData.priority || 'Medium',
    category: taskData.category || 'General',
    dueDate: taskData.dueDate || null
  };

  tasks.unshift(newTask);
  localStorage.setItem('mock_tasks', JSON.stringify(tasks));
  return newTask;
};

const updateTaskMock = async (id, updatedFields) => {
  await new Promise((resolve) => setTimeout(resolve, 150));
  const tasks = JSON.parse(localStorage.getItem('mock_tasks') || '[]');
  const taskIndex = tasks.findIndex((t) => t.id === Number(id));

  if (taskIndex === -1) {
    throw new Error('Task not found');
  }

  tasks[taskIndex] = {
    ...tasks[taskIndex],
    ...updatedFields,
    title: updatedFields.title ? updatedFields.title.trim() : tasks[taskIndex].title,
    description:
      updatedFields.description !== undefined
        ? updatedFields.description.trim()
        : tasks[taskIndex].description
  };

  localStorage.setItem('mock_tasks', JSON.stringify(tasks));
  return tasks[taskIndex];
};

const deleteTaskMock = async (id) => {
  await new Promise((resolve) => setTimeout(resolve, 150));
  const tasks = JSON.parse(localStorage.getItem('mock_tasks') || '[]');
  const filtered = tasks.filter((t) => t.id !== Number(id));
  localStorage.setItem('mock_tasks', JSON.stringify(filtered));
  return { success: true };
};
