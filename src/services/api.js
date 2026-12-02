
const BASE_URL = 'http://localhost:8080/api';


const INITIAL_MOCK_TASKS = [
  {
    id: 1,
    title: 'Finish login page UI',
    description: 'Form and validation',
    status: 'Pending'
  },
  {
    id: 2,
    title: 'Connect tasks page to API',
    description: 'Replace mock data',
    status: 'Pending'
  },
  {
    id: 3,
    title: 'Set up React project',
    description: 'Vite and router',
    status: 'Completed'
  },
  {
    id: 4,
    title: 'Prepare team presentation',
    description: 'Slides and demo',
    status: 'Pending'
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
      password: 'password123'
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

    if (error.message && (error.message.includes('fetch') || error.message.includes('NetworkError') || error.message.includes('Failed to fetch'))) {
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

    if (error.message && (error.message.includes('fetch') || error.message.includes('NetworkError') || error.message.includes('Failed to fetch'))) {
      console.warn('Spring Boot backend is offline on http://localhost:8080. Using local mock fallback.');
      return loginMock(credentials);
    }
    throw error;
  }
};


export const getTasks = async () => {
  try {
    const response = await fetch(`${BASE_URL}/tasks`, {
      headers: getAuthHeaders()
    });

    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data.message || 'Failed to fetch tasks');
    }

    return await response.json();
  } catch (error) {
    if (error.message && (error.message.includes('fetch') || error.message.includes('NetworkError') || error.message.includes('Failed to fetch'))) {
      console.warn('Spring Boot backend is offline. Using local mock fallback.');
      return getTasksMock();
    }
    throw error;
  }
};


export const createTask = async (taskData) => {
  try {
    const response = await fetch(`${BASE_URL}/tasks`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(taskData)
    });

    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data.message || 'Failed to create task');
    }

    return await response.json();
  } catch (error) {
    if (error.message && (error.message.includes('fetch') || error.message.includes('NetworkError') || error.message.includes('Failed to fetch'))) {
      console.warn('Spring Boot backend is offline. Using local mock fallback.');
      return createTaskMock(taskData);
    }
    throw error;
  }
};


export const updateTask = async (id, updatedFields) => {
  try {
    const response = await fetch(`${BASE_URL}/tasks/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(updatedFields)
    });

    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data.message || 'Failed to update task');
    }

    return await response.json();
  } catch (error) {
    if (error.message && (error.message.includes('fetch') || error.message.includes('NetworkError') || error.message.includes('Failed to fetch'))) {
      console.warn('Spring Boot backend is offline. Using local mock fallback.');
      return updateTaskMock(id, updatedFields);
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
    if (error.message && (error.message.includes('fetch') || error.message.includes('NetworkError') || error.message.includes('Failed to fetch'))) {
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
    password: userData.password
  };

  users.push(newUser);
  localStorage.setItem('mock_users', JSON.stringify(users));

  return {
    success: true,
    user: {
      name: newUser.name,
      email: newUser.email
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
      email: matchedUser.email
    },
    token: 'mock-jwt-token-' + Date.now()
  };
};

const getTasksMock = async () => {
  await new Promise((resolve) => setTimeout(resolve, 200));
  return JSON.parse(localStorage.getItem('mock_tasks') || '[]');
};

const createTaskMock = async (taskData) => {
  await new Promise((resolve) => setTimeout(resolve, 200));
  const tasks = JSON.parse(localStorage.getItem('mock_tasks') || '[]');

  const newTask = {
    id: Date.now(),
    title: taskData.title.trim(),
    description: taskData.description ? taskData.description.trim() : '',
    status: taskData.status || 'Pending'
  };

  tasks.unshift(newTask);
  localStorage.setItem('mock_tasks', JSON.stringify(tasks));
  return newTask;
};

const updateTaskMock = async (id, updatedFields) => {
  await new Promise((resolve) => setTimeout(resolve, 200));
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
  await new Promise((resolve) => setTimeout(resolve, 200));
  const tasks = JSON.parse(localStorage.getItem('mock_tasks') || '[]');
  const filtered = tasks.filter((t) => t.id !== Number(id));
  localStorage.setItem('mock_tasks', JSON.stringify(filtered));
  return { success: true };
};
