/**
 * Student Task Manager - Dashboard Application Logic
 */

const ICONS = {
  calendar: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="18" x="3" y="4" rx="2" ry="2"></rect><line x1="16" x2="16" y1="2" y2="6"></line><line x1="8" x2="8" y1="2" y2="6"></line><line x1="3" x2="21" y1="10" y2="10"></line></svg>',
  edit: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"></path><path d="m15 5 4 4"></path></svg>',
  trash: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"></path><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path></svg>',
  search: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"></circle><path d="m21 21-4.3-4.3"></path></svg>',
  clipboard: '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="8" height="4" x="8" y="2" rx="1" ry="1"></rect><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"></path></svg>',
  alert: '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"></path><line x1="12" x2="12" y1="9" y2="13"></line><line x1="12" x2="12.01" y1="17" y2="17"></line></svg>',
  checkSmall: '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"></polyline></svg>'
};

document.addEventListener('DOMContentLoaded', () => {
  // 1. Guard check: Ensure user is logged in
  if (!api.isAuthenticated()) {
    window.location.href = 'index.html';
    return;
  }

  // State
  let currentTasks = [];
  let activeView = 'all';
  let editingTaskId = null;
  let searchTimeout = null;
  let modalSubtasks = [];
  let expandedSubtasks = new Set();
  let selectMode = false;
  let selectedIds = new Set();
  let deleteMode = 'single'; // 'single' | 'bulk'
  let deletingTaskId = null;
  let displayedPct = 0;
  let justLoggedIn = sessionStorage.getItem('stm_just_logged_in') === '1';
  if (justLoggedIn) {
    sessionStorage.removeItem('stm_just_logged_in');
  }

  // DOM Elements
  const userNameEl = document.getElementById('user-name');
  const userGreetingPrefixEl = document.getElementById('greeting-prefix');
  const userGreetingNameEl = document.getElementById('greeting-user-name');
  const userEmailEl = document.getElementById('user-email');
  const userAvatarEl = document.getElementById('user-avatar');
  const currentDateEl = document.getElementById('current-date');
  const logoutBtn = document.getElementById('logout-btn');

  // Progress & Motion Elements
  const progressPanel = document.getElementById('progress-panel');
  const progressTitleEl = document.getElementById('progress-status-title');
  const progressSubEl = document.getElementById('progress-status-sub');
  const progressPercentEl = document.getElementById('progress-percent');
  const progressTrackEl = document.getElementById('progress-track');
  const progressFillEl = document.getElementById('progress-fill');
  const progressRatioEl = document.getElementById('progress-ratio');
  const weeklyTotalEl = document.getElementById('weekly-total');
  const weeklyBarsEl = document.getElementById('weekly-bars');

  // Stats Elements
  const statTotalEl = document.getElementById('stat-total');
  const statCompletedEl = document.getElementById('stat-completed');
  const statPendingEl = document.getElementById('stat-pending');
  const statHighEl = document.getElementById('stat-high');

  // View Tab Elements
  const viewTabs = document.querySelectorAll('.view-tab');
  const tabCountEls = {
    all: document.getElementById('tab-count-all'),
    overdue: document.getElementById('tab-count-overdue'),
    today: document.getElementById('tab-count-today'),
    week: document.getElementById('tab-count-week'),
    pending: document.getElementById('tab-count-pending'),
    completed: document.getElementById('tab-count-completed')
  };

  // Toolbar & Filter Elements
  const searchInput = document.getElementById('search-input');
  const filterSubject = document.getElementById('filter-subject');
  const filterPriority = document.getElementById('filter-priority');
  const filterSort = document.getElementById('filter-sort');
  const btnToggleSelect = document.getElementById('btn-toggle-select');
  const btnExportCsv = document.getElementById('btn-export-csv');
  const btnOpenAddModal = document.getElementById('btn-open-add-modal');
  const tasksContainer = document.getElementById('tasks-container');

  // Bulk Bar Elements
  const bulkBar = document.getElementById('bulk-bar');
  const bulkCountEl = document.getElementById('bulk-count');
  const btnBulkSelectAll = document.getElementById('btn-bulk-select-all');
  const btnBulkComplete = document.getElementById('btn-bulk-complete');
  const btnBulkPending = document.getElementById('btn-bulk-pending');
  const btnBulkDelete = document.getElementById('btn-bulk-delete');
  const btnBulkCancel = document.getElementById('btn-bulk-cancel');

  // Task Modal Elements
  const taskModal = document.getElementById('task-modal');
  const modalTitle = document.getElementById('modal-title');
  const taskForm = document.getElementById('task-form');
  const inputTaskId = document.getElementById('task-id');
  const inputTitle = document.getElementById('task-title');
  const inputSubject = document.getElementById('task-subject');
  const subjectSuggestionsEl = document.getElementById('subject-suggestions');
  const inputDescription = document.getElementById('task-description');
  const inputPriority = document.getElementById('task-priority');
  const inputDueDate = document.getElementById('task-due-date');
  const subtaskInput = document.getElementById('subtask-input');
  const btnAddSubtask = document.getElementById('btn-add-subtask');
  const modalSubtaskList = document.getElementById('modal-subtask-list');
  const btnCloseModal = document.getElementById('btn-close-modal');
  const btnCancelModal = document.getElementById('btn-cancel-modal');
  const btnSaveTask = document.getElementById('btn-save-task');

  // Delete Confirm Modal Elements
  const deleteModal = document.getElementById('delete-modal');
  const deleteModalTitle = document.getElementById('delete-modal-title');
  const deleteModalMessage = document.getElementById('delete-modal-message');
  const btnCloseDeleteModal = document.getElementById('btn-close-delete-modal');
  const btnCancelDelete = document.getElementById('btn-cancel-delete');
  const btnConfirmDelete = document.getElementById('btn-confirm-delete');

  // Settings Modal Elements
  const btnOpenSettings = document.getElementById('btn-open-settings');
  const settingsModal = document.getElementById('settings-modal');
  const btnCloseSettings = document.getElementById('btn-close-settings');
  const settingsTabBtns = document.querySelectorAll('[data-settings-tab]');
  const settingsPanes = document.querySelectorAll('[data-settings-pane]');
  const profileForm = document.getElementById('profile-form');
  const settingsNameInput = document.getElementById('settings-name');
  const settingsEmailInput = document.getElementById('settings-email');
  const btnSaveProfile = document.getElementById('btn-save-profile');
  const passwordForm = document.getElementById('password-form');
  const currentPasswordInput = document.getElementById('settings-current-password');
  const newPasswordInput = document.getElementById('settings-new-password');
  const confirmPasswordInput = document.getElementById('settings-confirm-password');
  const btnSavePassword = document.getElementById('btn-save-password');

  // Helpers
  const escapeHtml = (str) => {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  };

  // Animate percentage count-up cleanly
  const animatePercentage = (targetPct) => {
    const startPct = justLoggedIn ? 0 : displayedPct;
    const duration = justLoggedIn ? 850 : 420;
    const startTime = performance.now();

    const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || startPct === targetPct) {
      progressPercentEl.textContent = `${targetPct}%`;
      displayedPct = targetPct;
      return;
    }

    const tick = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const value = Math.round(startPct + (targetPct - startPct) * eased);
      progressPercentEl.textContent = `${value}%`;
      if (progress < 1) {
        requestAnimationFrame(tick);
      } else {
        displayedPct = targetPct;
      }
    };

    requestAnimationFrame(tick);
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

  // 3. Render Completion Status Motion Banner & Weekly Summary
  const renderProgressBanner = (stats) => {
    const total = stats.total || 0;
    const completed = stats.completed || 0;
    const pending = stats.pending || 0;
    const pct = total > 0 ? (stats.completionRate ?? Math.round((completed / total) * 100)) : 0;

    progressPanel.classList.remove('state-empty', 'state-low', 'state-mid', 'state-high', 'just-logged-in');

    if (total === 0) {
      progressPanel.classList.add('state-empty');
      progressTitleEl.textContent = 'Ready to plan your week';
      progressSubEl.textContent = '';
    } else if (pct < 40) {
      progressPanel.classList.add('state-low');
      progressTitleEl.textContent = `${pending} task${pending === 1 ? '' : 's'} still pending`;
      progressSubEl.textContent = 'Needs focus';
    } else if (pct < 70) {
      progressPanel.classList.add('state-mid');
      progressTitleEl.textContent = 'Making steady progress';
      progressSubEl.textContent = 'Halfway there';
    } else {
      progressPanel.classList.add('state-high');
      progressTitleEl.textContent = pending === 0 ? 'All caught up' : 'Most tasks finished';
      progressSubEl.textContent = 'On track';
    }

    progressRatioEl.textContent = `${completed} of ${total} task${total === 1 ? '' : 's'} completed`;
    progressTrackEl.setAttribute('aria-valuenow', String(pct));

    if (justLoggedIn) {
      // Force smooth 0 -> pct sweep on first arrival after login
      progressFillEl.style.width = '0%';
      void progressPanel.offsetWidth;
      progressPanel.classList.add('just-logged-in');
      requestAnimationFrame(() => {
        progressFillEl.style.width = `${pct}%`;
      });
      animatePercentage(pct);
      justLoggedIn = false;
    } else {
      progressFillEl.style.width = `${pct}%`;
      animatePercentage(pct);
    }

    // Render 7-day completion bars
    const weekly = stats.weekly || { completedThisWeek: 0, days: [] };
    weeklyTotalEl.textContent = `${weekly.completedThisWeek || 0} done`;

    const days = weekly.days || [];
    const maxCount = Math.max(1, ...days.map((d) => d.count));

    weeklyBarsEl.innerHTML = days.map((day, index) => {
      const isToday = index === days.length - 1;
      const heightPct = day.count > 0 ? Math.max(16, Math.round((day.count / maxCount) * 100)) : 0;
      const tip = `${day.label}: ${day.count} completed`;
      return `
        <div class="weekly-bar-col ${isToday ? 'is-today' : ''}" title="${escapeHtml(tip)}">
          <div class="weekly-bar-track">
            <div class="weekly-bar-fill" style="height: ${heightPct}%;"></div>
          </div>
          <span class="weekly-bar-label">${escapeHtml(day.label)}</span>
        </div>
      `;
    }).join('');
  };

  // Populate Subject Filter & Modal Autocomplete
  const populateSubjects = (subjects = []) => {
    const currentValue = filterSubject.value;
    filterSubject.innerHTML = '<option value="All">Subject: All</option>' +
      subjects.map((sub) => `<option value="${escapeHtml(sub)}">${escapeHtml(sub)}</option>`).join('');

    if (currentValue && (currentValue === 'All' || subjects.includes(currentValue))) {
      filterSubject.value = currentValue;
    } else {
      filterSubject.value = 'All';
    }

    subjectSuggestionsEl.innerHTML = subjects
      .map((sub) => `<option value="${escapeHtml(sub)}"></option>`)
      .join('');
  };

  // 4. Fetch & Render Stats
  const loadStats = async () => {
    try {
      const data = await api.getStats();
      if (data.success && data.stats) {
        const s = data.stats;
        statTotalEl.textContent = s.total;
        statCompletedEl.textContent = s.completed;
        statPendingEl.textContent = s.pending;
        statHighEl.textContent = s.highPriority;

        // Tab badges
        if (s.counts) {
          Object.keys(tabCountEls).forEach((key) => {
            if (tabCountEls[key]) {
              tabCountEls[key].textContent = s.counts[key] ?? 0;
            }
          });
          if (tabCountEls.overdue) {
            tabCountEls.overdue.classList.toggle('has-items', (s.counts.overdue || 0) > 0);
          }
        }

        populateSubjects(s.subjects || []);
        renderProgressBanner(s);
      }
    } catch (error) {
      console.error('Error fetching statistics:', error);
    }
  };

  // 5. Fetch & Render Tasks
  const loadTasks = async () => {
    tasksContainer.innerHTML = `
      <div class="empty-state" style="border-style: solid; padding: 3rem 1.5rem;">
        <span class="spinner spinner-lg"></span>
        <p style="margin-top: 0.9rem; margin-bottom: 0; color: var(--ink-secondary);">Loading tasks...</p>
      </div>
    `;

    try {
      const params = {
        view: activeView,
        search: searchInput.value.trim(),
        subject: filterSubject.value,
        priority: filterPriority.value,
        sortBy: filterSort.value
      };

      const data = await api.getTasks(params);
      currentTasks = data.tasks || [];

      // Drop selected IDs that are no longer visible
      const visibleSet = new Set(currentTasks.map((t) => t._id));
      selectedIds.forEach((id) => {
        if (!visibleSet.has(id)) selectedIds.delete(id);
      });
      updateBulkBar();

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

  // Render subtasks block inside a task card
  const renderCardSubtasks = (task) => {
    const subtasks = Array.isArray(task.subtasks) ? task.subtasks : [];
    if (subtasks.length === 0) return '';

    const doneCount = subtasks.filter((st) => st.completed).length;
    const pct = Math.round((doneCount / subtasks.length) * 100);
    const isExpanded = expandedSubtasks.has(task._id);
    const visible = isExpanded ? subtasks : subtasks.slice(0, 4);
    const hiddenCount = subtasks.length - visible.length;

    return `
      <div class="card-subtasks">
        <div class="card-subtask-progress">
          <div class="mini-progress-track">
            <div class="mini-progress-fill ${doneCount === subtasks.length ? 'done' : ''}" style="width: ${pct}%;"></div>
          </div>
          <span>${doneCount}/${subtasks.length}</span>
        </div>
        <ul class="card-subtask-list">
          ${visible.map((st) => `
            <li class="card-subtask-item ${st.completed ? 'done' : ''}">
              <input
                type="checkbox"
                class="subtask-checkbox"
                data-task-id="${task._id}"
                data-subtask-id="${st._id}"
                ${st.completed ? 'checked' : ''}
                aria-label="Toggle subtask ${escapeHtml(st.title)}"
              />
              <span>${escapeHtml(st.title)}</span>
            </li>
          `).join('')}
        </ul>
        ${subtasks.length > 4 ? `
          <button type="button" class="btn-subtask-more" data-task-id="${task._id}">
            ${isExpanded ? 'Show less' : `Show ${hiddenCount} more`}
          </button>
        ` : ''}
      </div>
    `;
  };

  // 6. Render Tasks List into DOM
  const renderTasksList = (tasks) => {
    if (!tasks || tasks.length === 0) {
      const isFiltered = activeView !== 'all' || searchInput.value.trim() || filterSubject.value !== 'All' || filterPriority.value !== 'All';
      tasksContainer.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">${isFiltered ? ICONS.search : ICONS.clipboard}</div>
          <h3>${isFiltered ? 'No matching tasks' : 'No tasks yet'}</h3>
          <p>${isFiltered ? 'Try switching tabs or clearing your active filters.' : 'Add your first assignment, reading, or exam reminder to get started.'}</p>
          ${isFiltered ? '<button type="button" id="btn-clear-filters" class="btn btn-secondary">Show all tasks</button>' : '<button type="button" id="btn-empty-add" class="btn btn-primary">New task</button>'}
        </div>
      `;

      const clearBtn = document.getElementById('btn-clear-filters');
      if (clearBtn) {
        clearBtn.addEventListener('click', () => {
          setActiveView('all', false);
          searchInput.value = '';
          filterSubject.value = 'All';
          filterPriority.value = 'All';
          loadTasks();
        });
      }

      const emptyAddBtn = document.getElementById('btn-empty-add');
      if (emptyAddBtn) emptyAddBtn.addEventListener('click', openAddModal);
      return;
    }

    tasksContainer.innerHTML = tasks.map((task) => {
      const isCompleted = task.status === 'Completed';
      const priority = task.priority || 'Medium';
      const priorityClass = `priority-${priority.toLowerCase()}`;
      const statusClass = `status-${(task.status || 'Pending').toLowerCase()}`;
      const badgeClass = `badge-${priority.toLowerCase()}`;
      const isSelected = selectedIds.has(task._id);

      const dueInfo = task.dueDate && !isCompleted ? getDueStatus(task.dueDate) : { text: '', className: '' };
      const formattedDate = task.dueDate ? formatDate(task.dueDate) : null;

      return `
        <article class="task-card ${statusClass} ${priorityClass} ${selectMode ? 'is-selectable' : ''} ${isSelected ? 'is-selected' : ''}" data-id="${task._id}">
          <div>
            <div class="task-card-header">
              <div class="task-title-group">
                ${selectMode ? `
                  <span class="select-indicator" aria-hidden="true">${isSelected ? ICONS.checkSmall : ''}</span>
                ` : `
                  <input
                    type="checkbox"
                    class="task-checkbox"
                    ${isCompleted ? 'checked' : ''}
                    data-id="${task._id}"
                    aria-label="Mark ${escapeHtml(task.title)} as ${isCompleted ? 'pending' : 'completed'}"
                  />
                `}
                <h3 class="task-title">${escapeHtml(task.title)}</h3>
              </div>
            </div>

            ${task.description ? `<p class="task-desc">${escapeHtml(task.description)}</p>` : ''}
            ${renderCardSubtasks(task)}
          </div>

          <div class="task-meta">
            <div class="task-meta-left">
              <span class="badge ${badgeClass}">${escapeHtml(priority)}</span>
              ${task.subject ? `<span class="subject-tag">${escapeHtml(task.subject)}</span>` : ''}
              ${formattedDate ? `
                <span class="due-date ${dueInfo.className}">
                  ${ICONS.calendar}
                  <span>${escapeHtml(formattedDate)}${dueInfo.text ? ` · ${escapeHtml(dueInfo.text)}` : ''}</span>
                </span>
              ` : ''}
            </div>

            ${selectMode ? '' : `
              <div class="task-actions">
                <button type="button" class="btn-icon btn-edit" data-id="${task._id}" title="Edit task" aria-label="Edit task">
                  ${ICONS.edit}
                </button>
                <button type="button" class="btn-icon delete btn-delete" data-id="${task._id}" title="Delete task" aria-label="Delete task">
                  ${ICONS.trash}
                </button>
              </div>
            `}
          </div>
        </article>
      `;
    }).join('');

    attachTaskCardEvents();
  };

  // 7. Attach Card Interactions
  const attachTaskCardEvents = () => {
    if (selectMode) {
      document.querySelectorAll('.task-card').forEach((card) => {
        card.addEventListener('click', (e) => {
          if (e.target.closest('.subtask-checkbox') || e.target.closest('.btn-subtask-more')) return;
          const taskId = card.getAttribute('data-id');
          if (selectedIds.has(taskId)) selectedIds.delete(taskId);
          else selectedIds.add(taskId);
          updateBulkBar();
          renderTasksList(currentTasks);
        });
      });
    }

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

    document.querySelectorAll('.subtask-checkbox').forEach((checkbox) => {
      checkbox.addEventListener('change', async (e) => {
        e.stopPropagation();
        const taskId = e.target.getAttribute('data-task-id');
        const subtaskId = e.target.getAttribute('data-subtask-id');
        try {
          const res = await api.toggleSubtask(taskId, subtaskId);
          if (res.success && res.task) {
            const idx = currentTasks.findIndex((t) => t._id === taskId);
            if (idx !== -1) currentTasks[idx] = res.task;
            renderTasksList(currentTasks);
          }
        } catch (error) {
          showToast(error.message, 'error');
          e.target.checked = !e.target.checked;
        }
      });
    });

    document.querySelectorAll('.btn-subtask-more').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const taskId = btn.getAttribute('data-task-id');
        if (expandedSubtasks.has(taskId)) expandedSubtasks.delete(taskId);
        else expandedSubtasks.add(taskId);
        renderTasksList(currentTasks);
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

  // 8. Bulk Selection Controls
  const updateBulkBar = () => {
    const count = selectedIds.size;
    bulkCountEl.textContent = `${count} selected`;
    btnBulkSelectAll.textContent = (count > 0 && count === currentTasks.length) ? 'Deselect all' : 'Select all';
    btnBulkComplete.disabled = count === 0;
    btnBulkPending.disabled = count === 0;
    btnBulkDelete.disabled = count === 0;
    bulkBar.classList.toggle('active', selectMode);
  };

  const toggleSelectMode = (force) => {
    selectMode = typeof force === 'boolean' ? force : !selectMode;
    if (!selectMode) selectedIds.clear();
    btnToggleSelect.classList.toggle('active', selectMode);
    btnToggleSelect.setAttribute('aria-pressed', String(selectMode));
    updateBulkBar();
    renderTasksList(currentTasks);
  };

  btnToggleSelect.addEventListener('click', () => toggleSelectMode());
  btnBulkCancel.addEventListener('click', () => toggleSelectMode(false));

  btnBulkSelectAll.addEventListener('click', () => {
    if (selectedIds.size === currentTasks.length) {
      selectedIds.clear();
    } else {
      currentTasks.forEach((t) => selectedIds.add(t._id));
    }
    updateBulkBar();
    renderTasksList(currentTasks);
  });

  const runBulkAction = async (action) => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;

    try {
      const res = await api.bulkAction(ids, action);
      showToast(res.message || 'Updated selected tasks.', 'success');
      toggleSelectMode(false);
      loadStats();
      loadTasks();
    } catch (error) {
      showToast(error.message, 'error');
    }
  };

  btnBulkComplete.addEventListener('click', () => runBulkAction('complete'));
  btnBulkPending.addEventListener('click', () => runBulkAction('pending'));
  btnBulkDelete.addEventListener('click', () => {
    if (selectedIds.size === 0) return;
    deleteMode = 'bulk';
    deleteModalTitle.textContent = `Delete ${selectedIds.size} task${selectedIds.size === 1 ? '' : 's'}`;
    deleteModalMessage.textContent = `Are you sure you want to delete ${selectedIds.size} selected task${selectedIds.size === 1 ? '' : 's'}? This cannot be undone.`;
    deleteModal.classList.add('active');
  });

  // 9. CSV Export (with formula-injection protection)
  const csvCell = (val) => {
    let s = val == null ? '' : String(val);
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return `"${s.replace(/"/g, '""')}"`;
  };

  btnExportCsv.addEventListener('click', () => {
    if (!currentTasks.length) {
      showToast('No tasks to export.', 'warning');
      return;
    }

    const headers = ['Title', 'Subject', 'Priority', 'Status', 'Due Date', 'Subtasks Done', 'Subtasks Total', 'Notes'];
    const rows = currentTasks.map((t) => {
      const subtasks = Array.isArray(t.subtasks) ? t.subtasks : [];
      const doneCount = subtasks.filter((st) => st.completed).length;
      const dueStr = t.dueDate ? new Date(t.dueDate).toISOString().slice(0, 10) : '';
      return [
        t.title,
        t.subject || '',
        t.priority || 'Medium',
        t.status || 'Pending',
        dueStr,
        doneCount,
        subtasks.length,
        t.description || ''
      ].map(csvCell).join(',');
    });

    const csv = [headers.join(','), ...rows].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `taskbook-tasks-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast(`Exported ${currentTasks.length} task${currentTasks.length === 1 ? '' : 's'} to CSV.`, 'success');
  });

  // 10. Upcoming View Tabs
  const setActiveView = (view, reload = true) => {
    activeView = view;
    viewTabs.forEach((tab) => {
      const isMatch = tab.getAttribute('data-view') === view;
      tab.classList.toggle('active', isMatch);
      tab.setAttribute('aria-selected', String(isMatch));
    });
    if (reload) loadTasks();
  };

  viewTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      setActiveView(tab.getAttribute('data-view'));
    });
  });

  // 11. Modal Subtask Builder
  const renderModalSubtasks = () => {
    modalSubtaskList.innerHTML = modalSubtasks.map((st, idx) => `
      <li class="modal-subtask-item ${st.completed ? 'done' : ''}">
        <input type="checkbox" class="subtask-checkbox" data-modal-idx="${idx}" ${st.completed ? 'checked' : ''} aria-label="Toggle subtask" />
        <span>${escapeHtml(st.title)}</span>
        <button type="button" class="btn-remove-subtask" data-remove-idx="${idx}" aria-label="Remove subtask">&times;</button>
      </li>
    `).join('');

    modalSubtaskList.querySelectorAll('[data-modal-idx]').forEach((cb) => {
      cb.addEventListener('change', (e) => {
        const idx = Number(e.target.getAttribute('data-modal-idx'));
        modalSubtasks[idx].completed = e.target.checked;
        renderModalSubtasks();
      });
    });

    modalSubtaskList.querySelectorAll('[data-remove-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-remove-idx'));
        modalSubtasks.splice(idx, 1);
        renderModalSubtasks();
      });
    });
  };

  const addModalSubtask = () => {
    const title = subtaskInput.value.trim();
    if (!title) return;
    if (modalSubtasks.length >= 30) {
      showToast('Maximum 30 subtasks per task.', 'warning');
      return;
    }
    modalSubtasks.push({ title, completed: false });
    subtaskInput.value = '';
    renderModalSubtasks();
    subtaskInput.focus();
  };

  btnAddSubtask.addEventListener('click', addModalSubtask);
  subtaskInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addModalSubtask();
    }
  });

  // 12. Task Modal Handlers
  const openAddModal = () => {
    editingTaskId = null;
    modalTitle.textContent = 'New task';
    taskForm.reset();
    inputTaskId.value = '';
    inputSubject.value = filterSubject.value !== 'All' ? filterSubject.value : '';
    inputPriority.value = 'Medium';
    modalSubtasks = [];
    renderModalSubtasks();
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
    inputSubject.value = task.subject || '';
    inputDescription.value = task.description || '';
    inputPriority.value = task.priority || 'Medium';

    if (task.dueDate) {
      inputDueDate.value = new Date(task.dueDate).toISOString().split('T')[0];
    } else {
      inputDueDate.value = '';
    }

    modalSubtasks = Array.isArray(task.subtasks)
      ? task.subtasks.map((st) => ({ _id: st._id, title: st.title, completed: Boolean(st.completed) }))
      : [];
    renderModalSubtasks();

    taskModal.classList.add('active');
    setTimeout(() => inputTitle.focus(), 60);
  };

  const closeModal = () => {
    taskModal.classList.remove('active');
    taskForm.reset();
    modalSubtasks = [];
    renderModalSubtasks();
    editingTaskId = null;
  };

  taskForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const title = inputTitle.value.trim();
    const subject = inputSubject.value.trim();
    const description = inputDescription.value.trim();
    const priority = inputPriority.value;
    const dueDate = inputDueDate.value || null;

    if (!title) {
      showToast('Please enter a task title.', 'warning');
      return;
    }

    const payload = { title, subject, description, priority, dueDate, subtasks: modalSubtasks };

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

  // 13. Delete Modal Handlers
  const openDeleteModal = (taskId) => {
    deleteMode = 'single';
    deletingTaskId = taskId;
    deleteModalTitle.textContent = 'Delete task';
    deleteModalMessage.textContent = 'Are you sure you want to delete this task? This cannot be undone.';
    deleteModal.classList.add('active');
  };

  const closeDeleteModal = () => {
    deleteModal.classList.remove('active');
    deletingTaskId = null;
  };

  btnConfirmDelete.addEventListener('click', async () => {
    btnConfirmDelete.disabled = true;
    btnConfirmDelete.innerHTML = '<span class="spinner"></span> Deleting...';

    try {
      if (deleteMode === 'bulk') {
        await runBulkAction('delete');
      } else if (deletingTaskId) {
        await api.deleteTask(deletingTaskId);
        showToast('Task deleted.', 'success');
        loadStats();
        loadTasks();
      }
      closeDeleteModal();
    } catch (error) {
      showToast(error.message, 'error');
    } finally {
      btnConfirmDelete.disabled = false;
      btnConfirmDelete.innerHTML = 'Delete';
    }
  });

  // 14. Account Settings Modal Handlers
  const switchSettingsTab = (tabName) => {
    settingsTabBtns.forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-settings-tab') === tabName);
    });
    settingsPanes.forEach((pane) => {
      pane.classList.toggle('active', pane.getAttribute('data-settings-pane') === tabName);
    });
  };

  const openSettingsModal = () => {
    const user = api.getUser();
    settingsNameInput.value = user?.name || '';
    settingsEmailInput.value = user?.email || '';
    passwordForm.reset();
    switchSettingsTab('profile');
    settingsModal.classList.add('active');
    setTimeout(() => settingsNameInput.focus(), 60);
  };

  const closeSettingsModal = () => {
    settingsModal.classList.remove('active');
    passwordForm.reset();
  };

  btnOpenSettings.addEventListener('click', openSettingsModal);
  btnCloseSettings.addEventListener('click', closeSettingsModal);
  document.querySelectorAll('[data-close-settings]').forEach((btn) => {
    btn.addEventListener('click', closeSettingsModal);
  });
  settingsTabBtns.forEach((btn) => {
    btn.addEventListener('click', () => switchSettingsTab(btn.getAttribute('data-settings-tab')));
  });

  profileForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = settingsNameInput.value.trim();
    if (!name) {
      showToast('Please enter your full name.', 'warning');
      return;
    }

    const originalText = btnSaveProfile.innerHTML;
    btnSaveProfile.disabled = true;
    btnSaveProfile.innerHTML = '<span class="spinner"></span> Saving...';

    try {
      const res = await api.updateProfile({ name });
      if (res.success && res.user) {
        api.setAuth(api.getToken(), res.user);
        initUserHeader();
        showToast('Profile updated.', 'success');
        closeSettingsModal();
      }
    } catch (error) {
      showToast(error.message, 'error');
    } finally {
      btnSaveProfile.disabled = false;
      btnSaveProfile.innerHTML = originalText;
    }
  });

  passwordForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const currentPassword = currentPasswordInput.value;
    const newPassword = newPasswordInput.value;
    const confirmPassword = confirmPasswordInput.value;

    if (newPassword.length < 6) {
      showToast('New password must be at least 6 characters.', 'warning');
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast('New passwords do not match.', 'warning');
      return;
    }

    const originalText = btnSavePassword.innerHTML;
    btnSavePassword.disabled = true;
    btnSavePassword.innerHTML = '<span class="spinner"></span> Updating...';

    try {
      await api.changePassword({ currentPassword, newPassword });
      showToast('Password updated.', 'success');
      closeSettingsModal();
    } catch (error) {
      showToast(error.message, 'error');
    } finally {
      btnSavePassword.disabled = false;
      btnSavePassword.innerHTML = originalText;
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
      closeSettingsModal();
      if (selectMode) toggleSelectMode(false);
    }
  });

  taskModal.addEventListener('click', (e) => {
    if (e.target === taskModal) closeModal();
  });
  deleteModal.addEventListener('click', (e) => {
    if (e.target === deleteModal) closeDeleteModal();
  });
  settingsModal.addEventListener('click', (e) => {
    if (e.target === settingsModal) closeSettingsModal();
  });

  // Toolbar Listeners
  btnOpenAddModal.addEventListener('click', openAddModal);

  searchInput.addEventListener('input', () => {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(loadTasks, 300);
  });

  filterSubject.addEventListener('change', loadTasks);
  filterPriority.addEventListener('change', loadTasks);
  filterSort.addEventListener('change', loadTasks);

  // Logout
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
