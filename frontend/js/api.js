/**
 * Student Task Manager - API & Utilities Client Module
 */

const API_BASE_URL = 'https://student-task-manager-fjft.onrender.com/api';

// Toast Notification Manager
const showToast = (message, type = 'info') => {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const icons = {
    success: '✅',
    error: '❌',
    warning: '⚠️',
    info: 'ℹ️'
  };

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `
    <span class="toast-icon">${icons[type] || 'ℹ️'}</span>
    <div class="toast-content">${message}</div>
    <button class="toast-close" aria-label="Close">&times;</button>
  `;

  toast.querySelector('.toast-close').addEventListener('click', () => {
    toast.remove();
  });

  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(50px)';
    setTimeout(() => toast.remove(), 300);
  }, 4000);
};

// API Fetch Client Wrapper
const api = {
  getToken() {
    return localStorage.getItem('stm_token');
  },

  setAuth(token, user) {
    localStorage.setItem('stm_token', token);
    localStorage.setItem('stm_user', JSON.stringify(user));
  },

  getUser() {
    try {
      const user = localStorage.getItem('stm_user');
      return user ? JSON.parse(user) : null;
    } catch {
      return null;
    }
  },

  clearAuth() {
    localStorage.removeItem('stm_token');
    localStorage.removeItem('stm_user');
  },

  isAuthenticated() {
    return !!this.getToken();
  },

  async request(endpoint, options = {}) {
    const token = this.getToken();
    const headers = {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const config = {
      ...options,
      headers
    };

    try {
      const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
      const data = await response.json();

      if (!response.ok) {
        // Auto-handle expired or invalid token
        if (response.status === 401 && !endpoint.startsWith('/auth/login') && !endpoint.startsWith('/auth/register')) {
          this.clearAuth();
          showToast('Session expired. Redirecting to login...', 'warning');
          setTimeout(() => {
            window.location.href = 'index.html';
          }, 1200);
        }
        throw new Error(data.message || 'Something went wrong');
      }

      return data;
    } catch (error) {
      throw error;
    }
  },

  // Auth Methods
  register(userData) {
    return this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData)
    });
  },

  login(credentials) {
    return this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials)
    });
  },

  getProfile() {
    return this.request('/auth/me');
  },

  // Task Methods
  getTasks(params = {}) {
    const query = new URLSearchParams();
    if (params.status && params.status !== 'All') query.append('status', params.status);
    if (params.priority && params.priority !== 'All') query.append('priority', params.priority);
    if (params.search) query.append('search', params.search);
    if (params.sortBy) query.append('sortBy', params.sortBy);

    const queryString = query.toString() ? `?${query.toString()}` : '';
    return this.request(`/tasks${queryString}`);
  },

  getStats() {
    return this.request('/tasks/stats');
  },

  getTask(id) {
    return this.request(`/tasks/${id}`);
  },

  createTask(taskData) {
    return this.request('/tasks', {
      method: 'POST',
      body: JSON.stringify(taskData)
    });
  },

  updateTask(id, taskData) {
    return this.request(`/tasks/${id}`, {
      method: 'PUT',
      body: JSON.stringify(taskData)
    });
  },

  toggleTaskStatus(id, status) {
    return this.request(`/tasks/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify(status ? { status } : {})
    });
  },

  deleteTask(id) {
    return this.request(`/tasks/${id}`, {
      method: 'DELETE'
    });
  }
};

// Date Format Helpers
const formatDate = (dateStr) => {
  if (!dateStr) return null;
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
};

const getDueStatus = (dateStr) => {
  if (!dateStr) return { text: '', className: '' };

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const due = new Date(dateStr);
  due.setHours(0, 0, 0, 0);

  const diffTime = due.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return { text: `Overdue by ${Math.abs(diffDays)}d`, className: 'overdue' };
  } else if (diffDays === 0) {
    return { text: 'Due Today', className: 'due-today' };
  } else if (diffDays === 1) {
    return { text: 'Due Tomorrow', className: '' };
  } else {
    return { text: `Due in ${diffDays}d`, className: '' };
  }
};
