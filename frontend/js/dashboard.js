/**
 * Student Task Manager - Dashboard Application Logic
 */

document.addEventListener('DOMContentLoaded', () => {
  // 1. Guard check: Ensure user is logged in
  if (!api.isAuthenticated()) {
    window.location.href = 'index.html';
    return;
  }

  // State
  let currentTasks = [];
  let editingTaskId = null;
  let searchTimeout = null;

  // DOM Elements
  const userNameEl = document.getElementById('user-name');
  const userGreetingNameEl = document.getElementById('greeting-user-name');
  const userEmailEl = document.getElementById('user-email');
  const userAvatarEl = document.getElementById('user-avatar');
  const currentDateEl = document.getElementById('current-date');
  const logoutBtn = document.getElementById('logout-btn');

  // Stats Elements
  const statTotalEl = document.getElementById('stat-total');
  const statCompletedEl = document.getElementById('stat-completed');
  const statPendingEl = document.getElementById('stat-pending');
  const statHighEl = document.getElementById('stat-high');

  // Toolbar & Filter Elements
  const searchInput = document.getElementById('search-input');
  const filterStatus = document.getElementById('filter-status');
  const filterPriority = document.getElementById('filter-priority');
  const filterSort = document.getElementById('filter-sort');
  const btnOpenAddModal = document.getElementById('btn-open-add-modal');
  const tasksContainer = document.getElementById('tasks-container');

  // Modal Elements
  const taskModal = document.getElementById('task-modal');
  const modalTitle = document.getElementById('modal-title');
  const taskForm = document.getElementById('task-form');
  const inputTaskId = document.getElementById('task-id');
  const inputTitle = document.getElementById('task-title');
  const inputDescription = document.getElementById('task-description');
  const inputPriority = document.getElementById('task-priority');
  const inputDueDate = document.getElementById('task-due-date');
  const btnCloseModal = document.getElementById('btn-close-modal');
  const btnCancelModal = document.getElementById('btn-cancel-modal');
  const btnSaveTask = document.getElementById('btn-save-task');

  // Delete Confirm Modal Elements
  const deleteModal = document.getElementById('delete-modal');
  const btnCloseDeleteModal = document.getElementById('btn-close-delete-modal');
  const btnCancelDelete = document.getElementById('btn-cancel-delete');
  const btnConfirmDelete = document.getElementById('btn-confirm-delete');
  let deletingTaskId = null;

  // 2. Initialize User Header & Date
  const initUserHeader = () => {
    const user = api.getUser();
    if (user) {
      const name = user.name || 'Student';
      userNameEl.textContent = name;
      userGreetingNameEl.textContent = name;
      userEmailEl.textContent = user.email || '';
      userAvatarEl.textContent = name.charAt(0).toUpperCase();
    }

    if (currentDateEl) {
      const options = { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' };
      currentDateEl.textContent = new Date().toLocaleDateString('en-US', options);
    }
  };

  // 3. Fetch & Render Stats
  const loadStats = async () => {
    try {
      const data = await api.getStats();
      if (data.success && data.stats) {
        statTotalEl.textContent = data.stats.total;
        statCompletedEl.textContent = data.stats.completed;
        statPendingEl.textContent = data.stats.pending;
        statHighEl.textContent = data.stats.highPriority;
      }
    } catch (error) {
      console.error('Error fetching statistics:', error);
    }
  };

  // 4. Fetch & Render Tasks
  const loadTasks = async () => {
    tasksContainer.innerHTML = `
      <div class="empty-state" style="grid-column: 1 / -1; padding: 3rem 1rem;">
        <span class="spinner" style="width: 32px; height: 32px; border-width: 3px; border-color: rgba(99,102,241,0.2); border-top-color: var(--primary);"></span>
        <p style="margin-top: 1rem; color: var(--text-secondary);">Loading your tasks...</p>
      </div>
    `;

    try {
      const params = {
        search: searchInput.value.trim(),
        status: filterStatus.value,
        priority: filterPriority.value,
        sortBy: filterSort.value
      };

      const data = await api.getTasks(params);
      currentTasks = data.tasks || [];
      renderTasksList(currentTasks);
    } catch (error) {
      tasksContainer.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">⚠️</div>
          <h3>Failed to load tasks</h3>
          <p>${error.message}</p>
          <button class="btn btn-secondary" onclick="window.location.reload()">Retry</button>
        </div>
      `;
    }
  };

  // 5. Render Tasks List into DOM
  const renderTasksList = (tasks) => {
    if (!tasks || tasks.length === 0) {
      const isFiltered = searchInput.value || filterStatus.value !== 'All' || filterPriority.value !== 'All';
      tasksContainer.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">${isFiltered ? '🔍' : '📝'}</div>
          <h3>${isFiltered ? 'No matching tasks found' : 'No tasks yet'}</h3>
          <p>${isFiltered ? 'Try clearing your filters or search query.' : 'Get started by creating your first task using the "+ Add Task" button above!'}</p>
          ${isFiltered ? '<button id="btn-clear-filters" class="btn btn-secondary">Clear Filters</button>' : '<button id="btn-empty-add" class="btn btn-primary">+ Create New Task</button>'}
        </div>
      `;

      const clearBtn = document.getElementById('btn-clear-filters');
      if (clearBtn) {
        clearBtn.addEventListener('click', () => {
          searchInput.value = '';
          filterStatus.value = 'All';
          filterPriority.value = 'All';
          loadTasks();
        });
      }

      const emptyAddBtn = document.getElementById('btn-empty-add');
      if (emptyAddBtn) {
        emptyAddBtn.addEventListener('click', openAddModal);
      }
      return;
    }

    tasksContainer.innerHTML = tasks.map((task) => {
      const isCompleted = task.status === 'Completed';
      const priorityClass = `priority-${task.priority.toLowerCase()}`;
      const statusClass = `status-${task.status.toLowerCase()}`;
      const badgeClass = `badge-${task.priority.toLowerCase()}`;

      const dueInfo = task.dueDate ? getDueStatus(task.dueDate) : null;
      const formattedDate = task.dueDate ? formatDate(task.dueDate) : null;

      return `
        <div class="task-card ${statusClass} ${priorityClass}" data-id="${task._id}">
          <div>
            <div class="task-card-header">
              <div class="task-title-group">
                <input 
                  type="checkbox" 
                  class="task-checkbox" 
                  ${isCompleted ? 'checked' : ''} 
                  data-id="${task._id}"
                  title="Mark as ${isCompleted ? 'Pending' : 'Completed'}"
                />
                <h3 class="task-title">${escapeHtml(task.title)}</h3>
              </div>
            </div>

            ${task.description ? `<p class="task-desc">${escapeHtml(task.description)}</p>` : ''}
          </div>

          <div class="task-meta">
            <div style="display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap;">
              <span class="badge ${badgeClass}">${task.priority} Priority</span>
              ${formattedDate ? `
                <span class="due-date ${dueInfo.className}">
                  📅 ${formattedDate} ${dueInfo.text ? `(${dueInfo.text})` : ''}
                </span>
              ` : ''}
            </div>

            <div class="task-actions">
              <button class="btn-icon btn-edit" data-id="${task._id}" title="Edit Task">
                ✏️
              </button>
              <button class="btn-icon delete btn-delete" data-id="${task._id}" title="Delete Task">
                🗑️
              </button>
            </div>
          </div>
        </div>
      `;
    }).join('');

    // Attach Event Listeners to rendered cards
    attachTaskCardEvents();
  };

  // Helper to escape HTML characters
  const escapeHtml = (str) => {
    if (!str) return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  };

  // 6. Attach Card Interactions (Status Checkbox, Edit, Delete)
  const attachTaskCardEvents = () => {
    // Checkbox status toggle
    document.querySelectorAll('.task-checkbox').forEach((checkbox) => {
      checkbox.addEventListener('change', async (e) => {
        const taskId = e.target.getAttribute('data-id');
        const isChecked = e.target.checked;
        const newStatus = isChecked ? 'Completed' : 'Pending';

        try {
          await api.toggleTaskStatus(taskId, newStatus);
          showToast(`Task marked as ${newStatus}`, 'success');
          loadStats();
          loadTasks();
        } catch (error) {
          showToast(error.message, 'error');
          e.target.checked = !isChecked; // Revert
        }
      });
    });

    // Edit button
    document.querySelectorAll('.btn-edit').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        const taskId = btn.getAttribute('data-id');
        openEditModal(taskId);
      });
    });

    // Delete button
    document.querySelectorAll('.btn-delete').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        const taskId = btn.getAttribute('data-id');
        openDeleteModal(taskId);
      });
    });
  };

  // 7. Modal Handlers
  const openAddModal = () => {
    editingTaskId = null;
    modalTitle.textContent = 'Add New Task';
    taskForm.reset();
    inputTaskId.value = '';
    inputPriority.value = 'Medium';
    taskModal.classList.add('active');
    setTimeout(() => inputTitle.focus(), 100);
  };

  const openEditModal = (taskId) => {
    const task = currentTasks.find((t) => t._id === taskId);
    if (!task) return;

    editingTaskId = taskId;
    modalTitle.textContent = 'Edit Task';
    inputTaskId.value = task._id;
    inputTitle.value = task.title;
    inputDescription.value = task.description || '';
    inputPriority.value = task.priority || 'Medium';

    if (task.dueDate) {
      // Format to YYYY-MM-DD for date input
      const d = new Date(task.dueDate);
      const formatted = d.toISOString().split('T')[0];
      inputDueDate.value = formatted;
    } else {
      inputDueDate.value = '';
    }

    taskModal.classList.add('active');
    setTimeout(() => inputTitle.focus(), 100);
  };

  const closeModal = () => {
    taskModal.classList.remove('active');
    taskForm.reset();
    editingTaskId = null;
  };

  // Save / Submit Task Form
  taskForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const title = inputTitle.value.trim();
    const description = inputDescription.value.trim();
    const priority = inputPriority.value;
    const dueDate = inputDueDate.value || null;

    if (!title) {
      showToast('Please enter a task title', 'warning');
      return;
    }

    const payload = {
      title,
      description,
      priority,
      dueDate
    };

    const originalText = btnSaveTask.innerHTML;
    btnSaveTask.disabled = true;
    btnSaveTask.innerHTML = '<span class="spinner"></span> Saving...';

    try {
      if (editingTaskId) {
        await api.updateTask(editingTaskId, payload);
        showToast('Task updated successfully!', 'success');
      } else {
        await api.createTask(payload);
        showToast('Task created successfully!', 'success');
      }

      closeModal();
      loadStats();
      loadTasks();
    } catch (error) {
      showToast(error.message, 'error');
    } finally {
      btnSaveTask.disabled = false;
      btnSaveTask.innerHTML = originalText;
    }
  });

  // Delete Modal Handlers
  const openDeleteModal = (taskId) => {
    deletingTaskId = taskId;
    deleteModal.classList.add('active');
  };

  const closeDeleteModal = () => {
    deleteModal.classList.remove('active');
    deletingTaskId = null;
  };

  btnConfirmDelete.addEventListener('click', async () => {
    if (!deletingTaskId) return;

    btnConfirmDelete.disabled = true;
    btnConfirmDelete.innerHTML = '<span class="spinner"></span> Deleting...';

    try {
      await api.deleteTask(deletingTaskId);
      showToast('Task deleted successfully', 'success');
      closeDeleteModal();
      loadStats();
      loadTasks();
    } catch (error) {
      showToast(error.message, 'error');
    } finally {
      btnConfirmDelete.disabled = false;
      btnConfirmDelete.innerHTML = 'Delete Task';
    }
  });

  // Modal Close Events
  btnCloseModal.addEventListener('click', closeModal);
  btnCancelModal.addEventListener('click', closeModal);
  btnCloseDeleteModal.addEventListener('click', closeDeleteModal);
  btnCancelDelete.addEventListener('click', closeDeleteModal);

  // Close modals on Escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeModal();
      closeDeleteModal();
    }
  });

  // Close modals on clicking outside
  taskModal.addEventListener('click', (e) => {
    if (e.target === taskModal) closeModal();
  });

  deleteModal.addEventListener('click', (e) => {
    if (e.target === deleteModal) closeDeleteModal();
  });

  // 8. Toolbar & Search Debounce
  btnOpenAddModal.addEventListener('click', openAddModal);

  searchInput.addEventListener('input', () => {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => {
      loadTasks();
    }, 300);
  });

  filterStatus.addEventListener('change', loadTasks);
  filterPriority.addEventListener('change', loadTasks);
  filterSort.addEventListener('change', loadTasks);

  // 9. Logout handler
  logoutBtn.addEventListener('click', () => {
    api.clearAuth();
    showToast('Logged out successfully', 'info');
    setTimeout(() => {
      window.location.href = 'index.html';
    }, 500);
  });

  // Initial Load
  initUserHeader();
  loadStats();
  loadTasks();
});
