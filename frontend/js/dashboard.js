/**
 * Student Task Manager - Dashboard Application Logic
 */

const ICONS = {
  calendar: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="18" x="3" y="4" rx="2" ry="2"></rect><line x1="16" x2="16" y1="2" y2="6"></line><line x1="8" x2="8" y1="2" y2="6"></line><line x1="3" x2="21" y1="10" y2="10"></line></svg>',
  edit: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"></path><path d="m15 5 4 4"></path></svg>',
  trash: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"></path><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path></svg>',
  search: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"></circle><path d="m21 21-4.3-4.3"></path></svg>',
  clipboard: '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="8" height="4" x="8" y="2" rx="1" ry="1"></rect><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"></path></svg>',
  alert: '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"></path><line x1="12" x2="12" y1="9" y2="13"></line><line x1="12" x2="12.01" y1="17" y2="17"></line></svg>'
};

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
  const userGreetingPrefixEl = document.getElementById('greeting-prefix');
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

  // Helper to escape HTML characters
  const escapeHtml = (str) => {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  };

  // 2. Initialize User Header & Date
  const initUserHeader = () => {
    const user = api.getUser();
    if (user) {
      const name = user.name || 'Student';
      const firstName = name.trim().split(/\s+/)[0];
      userNameEl.textContent = name;
      userGreetingNameEl.textContent = firstName;
      userEmailEl.textContent = user.email || '';
      userAvatarEl.textContent = name.charAt(0).toUpperCase();
    }

    if (userGreetingPrefixEl) {
      const hour = new Date().getHours();
      if (hour < 12) userGreetingPrefixEl.textContent = 'Good morning';
      else if (hour < 17) userGreetingPrefixEl.textContent = 'Good afternoon';
      else userGreetingPrefixEl.textContent = 'Good evening';
    }

    if (currentDateEl) {
      const options = { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' };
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
      <div class="empty-state" style="border-style: solid; padding: 3rem 1.5rem;">
        <span class="spinner spinner-lg"></span>
        <p style="margin-top: 0.9rem; margin-bottom: 0; color: var(--ink-secondary);">Loading tasks...</p>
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
          <div class="empty-icon">${ICONS.alert}</div>
          <h3>Could not load tasks</h3>
          <p>${escapeHtml(error.message)}</p>
          <button type="button" class="btn btn-secondary" id="btn-retry-tasks">Try again</button>
        </div>
      `;
      const retryBtn = document.getElementById('btn-retry-tasks');
      if (retryBtn) retryBtn.addEventListener('click', loadTasks);
    }
  };

  // 5. Render Tasks List into DOM
  const renderTasksList = (tasks) => {
    if (!tasks || tasks.length === 0) {
      const isFiltered = searchInput.value.trim() || filterStatus.value !== 'All' || filterPriority.value !== 'All';
      tasksContainer.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">${isFiltered ? ICONS.search : ICONS.clipboard}</div>
          <h3>${isFiltered ? 'No matching tasks' : 'No tasks yet'}</h3>
          <p>${isFiltered ? 'Try adjusting your search or clearing the active filters.' : 'Add your first assignment, reading, or exam reminder to get started.'}</p>
          ${isFiltered ? '<button type="button" id="btn-clear-filters" class="btn btn-secondary">Clear filters</button>' : '<button type="button" id="btn-empty-add" class="btn btn-primary">New task</button>'}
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
      const priority = task.priority || 'Medium';
      const priorityClass = `priority-${priority.toLowerCase()}`;
      const statusClass = `status-${(task.status || 'Pending').toLowerCase()}`;
      const badgeClass = `badge-${priority.toLowerCase()}`;

      const dueInfo = task.dueDate && !isCompleted ? getDueStatus(task.dueDate) : { text: '', className: '' };
      const formattedDate = task.dueDate ? formatDate(task.dueDate) : null;

      return `
        <article class="task-card ${statusClass} ${priorityClass}" data-id="${task._id}">
          <div>
            <div class="task-card-header">
              <div class="task-title-group">
                <input
                  type="checkbox"
                  class="task-checkbox"
                  ${isCompleted ? 'checked' : ''}
                  data-id="${task._id}"
                  aria-label="Mark ${escapeHtml(task.title)} as ${isCompleted ? 'pending' : 'completed'}"
                />
                <h3 class="task-title">${escapeHtml(task.title)}</h3>
              </div>
            </div>

            ${task.description ? `<p class="task-desc">${escapeHtml(task.description)}</p>` : ''}
          </div>

          <div class="task-meta">
            <div class="task-meta-left">
              <span class="badge ${badgeClass}">${escapeHtml(priority)}</span>
              ${formattedDate ? `
                <span class="due-date ${dueInfo.className}">
                  ${ICONS.calendar}
                  <span>${escapeHtml(formattedDate)}${dueInfo.text ? ` · ${escapeHtml(dueInfo.text)}` : ''}</span>
                </span>
              ` : ''}
            </div>

            <div class="task-actions">
              <button type="button" class="btn-icon btn-edit" data-id="${task._id}" title="Edit task" aria-label="Edit task">
                ${ICONS.edit}
              </button>
              <button type="button" class="btn-icon delete btn-delete" data-id="${task._id}" title="Delete task" aria-label="Delete task">
                ${ICONS.trash}
              </button>
            </div>
          </div>
        </article>
      `;
    }).join('');

    attachTaskCardEvents();
  };

  // 6. Attach Card Interactions (Status Checkbox, Edit, Delete)
  const attachTaskCardEvents = () => {
    document.querySelectorAll('.task-checkbox').forEach((checkbox) => {
      checkbox.addEventListener('change', async (e) => {
        const taskId = e.target.getAttribute('data-id');
        const isChecked = e.target.checked;
        const newStatus = isChecked ? 'Completed' : 'Pending';

        try {
          await api.toggleTaskStatus(taskId, newStatus);
          showToast(`Marked as ${newStatus.toLowerCase()}.`, 'success');
          loadStats();
          loadTasks();
        } catch (error) {
          showToast(error.message, 'error');
          e.target.checked = !isChecked;
        }
      });
    });

    document.querySelectorAll('.btn-edit').forEach((btn) => {
      btn.addEventListener('click', () => {
        openEditModal(btn.getAttribute('data-id'));
      });
    });

    document.querySelectorAll('.btn-delete').forEach((btn) => {
      btn.addEventListener('click', () => {
        openDeleteModal(btn.getAttribute('data-id'));
      });
    });
  };

  // 7. Modal Handlers
  const openAddModal = () => {
    editingTaskId = null;
    modalTitle.textContent = 'New task';
    taskForm.reset();
    inputTaskId.value = '';
    inputPriority.value = 'Medium';
    taskModal.classList.add('active');
    setTimeout(() => inputTitle.focus(), 60);
  };

  const openEditModal = (taskId) => {
    const task = currentTasks.find((t) => t._id === taskId);
    if (!task) return;

    editingTaskId = taskId;
    modalTitle.textContent = 'Edit task';
    inputTaskId.value = task._id;
    inputTitle.value = task.title;
    inputDescription.value = task.description || '';
    inputPriority.value = task.priority || 'Medium';

    if (task.dueDate) {
      const d = new Date(task.dueDate);
      inputDueDate.value = d.toISOString().split('T')[0];
    } else {
      inputDueDate.value = '';
    }

    taskModal.classList.add('active');
    setTimeout(() => inputTitle.focus(), 60);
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
      showToast('Please enter a task title.', 'warning');
      return;
    }

    const payload = { title, description, priority, dueDate };

    const originalText = btnSaveTask.innerHTML;
    btnSaveTask.disabled = true;
    btnSaveTask.innerHTML = '<span class="spinner"></span> Saving...';

    try {
      if (editingTaskId) {
        await api.updateTask(editingTaskId, payload);
        showToast('Task updated.', 'success');
      } else {
        await api.createTask(payload);
        showToast('Task added.', 'success');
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
      showToast('Task deleted.', 'success');
      closeDeleteModal();
      loadStats();
      loadTasks();
    } catch (error) {
      showToast(error.message, 'error');
    } finally {
      btnConfirmDelete.disabled = false;
      btnConfirmDelete.innerHTML = 'Delete task';
    }
  });

  // Modal Close Events
  btnCloseModal.addEventListener('click', closeModal);
  btnCancelModal.addEventListener('click', closeModal);
  btnCloseDeleteModal.addEventListener('click', closeDeleteModal);
  btnCancelDelete.addEventListener('click', closeDeleteModal);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeModal();
      closeDeleteModal();
    }
  });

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
    searchTimeout = setTimeout(loadTasks, 300);
  });

  filterStatus.addEventListener('change', loadTasks);
  filterPriority.addEventListener('change', loadTasks);
  filterSort.addEventListener('change', loadTasks);

  // 9. Logout handler
  logoutBtn.addEventListener('click', () => {
    api.clearAuth();
    showToast('Signed out.', 'info');
    setTimeout(() => {
      window.location.href = 'index.html';
    }, 400);
  });

  // Initial Load
  initUserHeader();
  loadStats();
  loadTasks();
});
