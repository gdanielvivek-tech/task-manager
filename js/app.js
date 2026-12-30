/* ==========================================================================
   Cadence — Application Entry Point, Events, Drag-and-Drop & Shortcuts
   ========================================================================== */

(function (global) {
  'use strict';

  const Cadence = (global.Cadence = global.Cadence || {});

  let draggedTaskId = null;

  function isEditableElement(el) {
    if (!el) return false;
    const tag = el.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
  }

  function handleToggleTask(taskId) {
    const res = Cadence.store.toggleComplete(taskId);
    if (!res) return;
    const completedNow = res.task.status === 'done';
    Cadence.toast.show(completedNow ? 'Task completed.' : 'Task reopened.', {
      type: completedNow ? 'success' : 'info',
      actionLabel: 'Undo',
      onAction: function () {
        Cadence.store.restoreTaskSnapshot(res.previous);
      }
    });
  }

  function handleDeleteTask(taskId) {
    const removed = Cadence.store.deleteTask(taskId);
    if (!removed) return;
    Cadence.toast.show('Task deleted.', {
      type: 'info',
      actionLabel: 'Undo',
      onAction: function () {
        Cadence.store.restoreTaskSnapshot(removed);
      }
    });
  }

  function handleClearCompleted() {
    const doneCount = Cadence.store.getState().tasks.filter(function (t) { return t.status === 'done'; }).length;
    if (doneCount === 0) return;

    Cadence.modal.confirm({
      title: 'Clear completed tasks?',
      message: 'This will remove ' + doneCount + ' completed ' + (doneCount === 1 ? 'task' : 'tasks') + ' from your archive.',
      confirmLabel: 'Clear archive',
      tone: 'danger',
      onConfirm: function () {
        const removed = Cadence.store.clearCompleted();
        if (removed.length > 0) {
          Cadence.toast.show('Cleared ' + removed.length + ' completed task(s).', {
            type: 'info',
            actionLabel: 'Undo',
            onAction: function () {
              Cadence.store.restoreMultipleTasks(removed);
            }
          });
        }
      }
    });
  }

  function bindGlobalClicks() {
    document.addEventListener('click', function (e) {
      const target = e.target.closest('[data-action]');
      if (!target) return;

      const action = target.getAttribute('data-action');
      const taskId = target.getAttribute('data-task-id');

      if (action === 'nav-view') {
        e.preventDefault();
        Cadence.store.setView(target.getAttribute('data-view') || 'overview');
      } else if (action === 'nav-category') {
        e.preventDefault();
        Cadence.store.setView('category', target.getAttribute('data-category-id'));
      } else if (action === 'open-new-task') {
        e.preventDefault();
        Cadence.forms.openTaskModal({
          defaultStatus: target.getAttribute('data-default-status') || 'todo'
        });
      } else if (action === 'edit-task' && taskId) {
        Cadence.forms.openTaskModal({ taskId: taskId });
      } else if (action === 'toggle-task' && taskId) {
        handleToggleTask(taskId);
      } else if (action === 'duplicate-task' && taskId) {
        const copy = Cadence.store.duplicateTask(taskId);
        if (copy) Cadence.toast.show('Task duplicated.', { type: 'success' });
      } else if (action === 'delete-task' && taskId) {
        handleDeleteTask(taskId);
      } else if (action === 'set-layout') {
        Cadence.store.setLayout(target.getAttribute('data-layout'));
      } else if (action === 'set-filter-status') {
        Cadence.store.setFilter('status', target.getAttribute('data-status') || 'all');
      } else if (action === 'filter-status-view') {
        Cadence.store.resetFilters();
        Cadence.store.setView('all');
        Cadence.store.setFilter('status', target.getAttribute('data-status') || 'all');
      } else if (action === 'filter-overdue') {
        Cadence.store.resetFilters();
        Cadence.store.setView('all');
        Cadence.store.setFilter('due', 'overdue');
      } else if (action === 'reset-filters') {
        Cadence.store.resetFilters();
      } else if (action === 'clear-completed') {
        handleClearCompleted();
      } else if (action === 'toggle-theme') {
        Cadence.store.toggleTheme();
      } else if (action === 'open-categories') {
        Cadence.forms.openCategoryModal();
      } else if (action === 'open-shortcuts') {
        Cadence.forms.openShortcutsModal();
      } else if (action === 'open-data') {
        Cadence.forms.openDataModal();
      }
    });
  }

  function bindGlobalChanges() {
    document.addEventListener('change', function (e) {
      const target = e.target;
      const action = target.getAttribute('data-action');

      if (action === 'change-status') {
        const taskId = target.getAttribute('data-task-id');
        const nextStatus = target.value;
        const res = Cadence.store.changeStatus(taskId, nextStatus);
        if (res) {
          const label = (Cadence.STATUS_MAP[nextStatus] || { label: nextStatus }).label;
          Cadence.toast.show('Moved to ' + label + '.', {
            type: 'info',
            actionLabel: 'Undo',
            onAction: function () {
              Cadence.store.restoreTaskSnapshot(res.previous);
            }
          });
        }
      } else if (action === 'filter-select') {
        const key = target.getAttribute('data-filter-key');
        if (key) Cadence.store.setFilter(key, target.value);
      } else if (action === 'sort-select') {
        Cadence.store.setSortBy(target.value);
      }
    });
  }

  function bindQuickAdd() {
    document.addEventListener('submit', function (e) {
      const form = e.target.closest('form[data-form="quick-add"]');
      if (!form) return;
      e.preventDefault();

      const titleInput = form.querySelector('input[name="title"]');
      const catSelect = form.querySelector('select[name="categoryId"]');
      const priSelect = form.querySelector('select[name="priority"]');
      const rawTitle = titleInput ? titleInput.value.trim() : '';

      if (!rawTitle) {
        if (titleInput) titleInput.focus();
        return;
      }

      const activeView = Cadence.store.getState().ui.activeView;
      const dueDate =
        activeView === 'overview' || activeView === 'today'
          ? Cadence.utils.getTodayISO()
          : activeView === 'upcoming'
            ? Cadence.utils.addDaysISO(1)
            : null;

      const res = Cadence.store.addTask({
        title: rawTitle,
        description: '',
        status: 'todo',
        priority: priSelect ? priSelect.value : 'medium',
        categoryId: catSelect ? catSelect.value : '',
        dueDate: dueDate,
        tags: [],
        subtasks: []
      });

      if (!res.ok) {
        const msg = (res.errors && res.errors.title) || 'Could not add task.';
        Cadence.toast.show(msg, { type: 'error' });
        return;
      }

      Cadence.toast.show('Task added.', { type: 'success' });
      const nextInput = document.getElementById('quick-add-title');
      if (nextInput) {
        nextInput.value = '';
        nextInput.focus();
      }
    });
  }

  function bindSearch() {
    const searchInput = document.getElementById('global-search');
    const clearBtn = document.getElementById('search-clear-btn');

    const applySearch = Cadence.utils.debounce(function (val) {
      Cadence.store.setSearch(val);
    }, 100);

    if (searchInput) {
      searchInput.addEventListener('input', function () {
        const val = searchInput.value;
        const hasVal = val.length > 0;
        if (clearBtn) clearBtn.classList.toggle('hidden', !hasVal);
        const kbd = document.getElementById('search-kbd');
        if (kbd) kbd.classList.toggle('hidden', hasVal);
        applySearch(val);
      });
    }

    if (clearBtn && searchInput) {
      clearBtn.addEventListener('click', function () {
        searchInput.value = '';
        Cadence.store.setSearch('');
        searchInput.focus();
      });
    }
  }

  function bindMobileDrawer() {
    const menuBtn = document.getElementById('menu-toggle-btn');
    const closeBtn = document.getElementById('sidebar-close-btn');
    const backdrop = document.getElementById('sidebar-backdrop');

    if (menuBtn) {
      menuBtn.addEventListener('click', function () {
        Cadence.store.setMobileSidebarOpen(!Cadence.store.getState().ui.mobileSidebarOpen);
      });
    }
    if (closeBtn) {
      closeBtn.addEventListener('click', function () {
        Cadence.store.setMobileSidebarOpen(false);
      });
    }
    if (backdrop) {
      backdrop.addEventListener('click', function () {
        Cadence.store.setMobileSidebarOpen(false);
      });
    }
  }

  function bindDragAndDrop() {
    document.addEventListener('dragstart', function (e) {
      const card = e.target.closest('.board-card[data-task-id]');
      if (!card) return;
      draggedTaskId = card.getAttribute('data-task-id');
      card.classList.add('is-dragging');
      if (e.dataTransfer) {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', draggedTaskId);
      }
    });

    document.addEventListener('dragend', function (e) {
      const card = e.target.closest('.board-card');
      if (card) card.classList.remove('is-dragging');
      document.querySelectorAll('.board-column.is-drag-over').forEach(function (col) {
        col.classList.remove('is-drag-over');
      });
      draggedTaskId = null;
    });

    document.addEventListener('dragover', function (e) {
      const col = e.target.closest('.board-column[data-drop-status]');
      if (!col || !draggedTaskId) return;
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
      if (!col.classList.contains('is-drag-over')) {
        document.querySelectorAll('.board-column.is-drag-over').forEach(function (c) {
          c.classList.remove('is-drag-over');
        });
        col.classList.add('is-drag-over');
      }
    });

    document.addEventListener('dragleave', function (e) {
      const col = e.target.closest('.board-column[data-drop-status]');
      if (!col) return;
      if (!col.contains(e.relatedTarget)) {
        col.classList.remove('is-drag-over');
      }
    });

    document.addEventListener('drop', function (e) {
      const col = e.target.closest('.board-column[data-drop-status]');
      if (!col) return;
      e.preventDefault();
      col.classList.remove('is-drag-over');

      const taskId =
        draggedTaskId || (e.dataTransfer ? e.dataTransfer.getData('text/plain') : null);
      const nextStatus = col.getAttribute('data-drop-status');
      draggedTaskId = null;

      if (!taskId || !nextStatus) return;
      const res = Cadence.store.changeStatus(taskId, nextStatus);
      if (res) {
        const label = (Cadence.STATUS_MAP[nextStatus] || { label: nextStatus }).label;
        Cadence.toast.show('Moved to ' + label + '.', {
          type: 'info',
          actionLabel: 'Undo',
          onAction: function () {
            Cadence.store.restoreTaskSnapshot(res.previous);
          }
        });
      }
    });
  }

  function bindKeyboardShortcuts() {
    const viewKeys = {
      '1': 'overview',
      '2': 'all',
      '3': 'today',
      '4': 'upcoming',
      '5': 'completed'
    };

    document.addEventListener('keydown', function (e) {
      // Ctrl/Cmd+K works even inside inputs
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (Cadence.modal.isOpen()) return;
        const searchEl = document.getElementById('global-search');
        if (searchEl) {
          searchEl.focus();
          searchEl.select();
        }
        return;
      }

      if (e.key === 'Escape') {
        if (Cadence.modal.isOpen()) return;
        if (Cadence.store.getState().ui.mobileSidebarOpen) {
          Cadence.store.setMobileSidebarOpen(false);
        } else if (document.activeElement && document.activeElement.id === 'global-search') {
          document.activeElement.blur();
        }
        return;
      }

      if (Cadence.modal.isOpen() || isEditableElement(document.activeElement) || e.ctrlKey || e.metaKey || e.altKey) {
        return;
      }

      const key = e.key;
      if (key === '/') {
        e.preventDefault();
        const searchEl = document.getElementById('global-search');
        if (searchEl) searchEl.focus();
      } else if (key.toLowerCase() === 'n') {
        e.preventDefault();
        Cadence.forms.openTaskModal();
      } else if (key.toLowerCase() === 'v') {
        const state = Cadence.store.getState();
        if (state.ui.activeView !== 'overview' && state.ui.activeView !== 'completed') {
          e.preventDefault();
          Cadence.store.setLayout(state.preferences.layout === 'board' ? 'list' : 'board');
        }
      } else if (key.toLowerCase() === 't') {
        e.preventDefault();
        Cadence.store.toggleTheme();
      } else if (key === '?') {
        e.preventDefault();
        Cadence.forms.openShortcutsModal();
      } else if (Object.prototype.hasOwnProperty.call(viewKeys, key)) {
        e.preventDefault();
        Cadence.store.setView(viewKeys[key]);
      }
    });
  }

  function bindImportInput() {
    const fileInput = document.getElementById('import-file-input');
    if (fileInput) {
      fileInput.addEventListener('change', function () {
        const file = fileInput.files && fileInput.files[0];
        if (file) Cadence.forms.handleImportFile(file);
        fileInput.value = '';
      });
    }
  }

  function init() {
    Cadence.store.subscribe(Cadence.render.update);

    bindGlobalClicks();
    bindGlobalChanges();
    bindQuickAdd();
    bindSearch();
    bindMobileDrawer();
    bindDragAndDrop();
    bindKeyboardShortcuts();
    bindImportInput();

    const notice = Cadence.store.init();
    if (notice) {
      Cadence.toast.show(notice, { type: 'warning', duration: 6000 });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
