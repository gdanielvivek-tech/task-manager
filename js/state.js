/* ==========================================================================
   Cadence — Centralized State Store, Actions, Persistence & Pub/Sub
   ========================================================================== */

(function (global) {
  'use strict';

  const Cadence = (global.Cadence = global.Cadence || {});

  const listeners = new Set();
  let lastStorageNoticeShown = null;

  const state = {
    tasks: [],
    categories: [],
    preferences: Cadence.getDefaultPreferences(),
    ui: {
      activeView: 'overview', // overview | all | today | upcoming | completed | category
      selectedCategoryId: null,
      search: '',
      filters: {
        status: 'all',
        priority: 'all',
        categoryId: 'all',
        due: 'all'
      },
      mobileSidebarOpen: false
    }
  };

  function emit() {
    listeners.forEach(function (fn) {
      try {
        fn(state);
      } catch (err) {
        console.error('Subscriber error:', err);
      }
    });
  }

  function persist() {
    const res = Cadence.storage.save({
      tasks: state.tasks,
      categories: state.categories,
      preferences: state.preferences
    });
    if (!res.ok && res.error !== lastStorageNoticeShown) {
      lastStorageNoticeShown = res.error;
      if (Cadence.toast) Cadence.toast.show(res.error, { type: 'error', duration: 6000 });
    } else if (res.ok) {
      lastStorageNoticeShown = null;
    }
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#0e1015' : '#4f46e5');
  }

  Cadence.store = {
    init: function () {
      const loaded = Cadence.storage.load();
      state.tasks = loaded.data.tasks;
      state.categories = loaded.data.categories;
      state.preferences = Object.assign(
        Cadence.getDefaultPreferences(),
        loaded.data.preferences || {}
      );
      applyTheme(state.preferences.theme);
      emit();
      return loaded.notice;
    },

    subscribe: function (fn) {
      listeners.add(fn);
      return function () {
        listeners.delete(fn);
      };
    },

    getState: function () {
      return state;
    },

    getTaskById: function (id) {
      return state.tasks.find(function (t) { return t.id === id; }) || null;
    },

    getCategoryById: function (id) {
      return state.categories.find(function (c) { return c.id === id; }) || null;
    },

    /* ---- Navigation & UI Actions ---- */
    setView: function (viewId, categoryId) {
      state.ui.activeView = viewId;
      state.ui.selectedCategoryId = viewId === 'category' ? categoryId || null : null;
      state.ui.mobileSidebarOpen = false;
      // Reset conflicting status filter when navigating to Completed
      if (viewId === 'completed') {
        state.ui.filters.status = 'all';
      }
      if (viewId === 'category') {
        state.ui.filters.categoryId = 'all';
      }
      emit();
    },

    setSearch: function (value) {
      state.ui.search = value;
      // Jump to All Tasks automatically if user starts searching from Overview
      if (value && value.trim() && state.ui.activeView === 'overview') {
        state.ui.activeView = 'all';
      }
      emit();
    },

    setFilter: function (key, value) {
      if (Object.prototype.hasOwnProperty.call(state.ui.filters, key)) {
        state.ui.filters[key] = value;
        emit();
      }
    },

    resetFilters: function () {
      state.ui.search = '';
      state.ui.filters = {
        status: 'all',
        priority: 'all',
        categoryId: 'all',
        due: 'all'
      };
      emit();
    },

    hasActiveFilters: function () {
      const f = state.ui.filters;
      return Boolean(
        (state.ui.search || '').trim() ||
        f.status !== 'all' ||
        f.priority !== 'all' ||
        f.categoryId !== 'all' ||
        f.due !== 'all'
      );
    },

    setLayout: function (layout) {
      if (layout !== 'list' && layout !== 'board') return;
      state.preferences.layout = layout;
      persist();
      emit();
    },

    setSortBy: function (sortBy) {
      state.preferences.sortBy = sortBy;
      persist();
      emit();
    },

    toggleTheme: function () {
      state.preferences.theme = state.preferences.theme === 'dark' ? 'light' : 'dark';
      applyTheme(state.preferences.theme);
      persist();
      emit();
    },

    setMobileSidebarOpen: function (isOpen) {
      state.ui.mobileSidebarOpen = Boolean(isOpen);
      emit();
    },

    /* ---- Task CRUD Actions ---- */
    addTask: function (payload) {
      const validated = Cadence.validation.validateTask(payload, state.categories);
      if (!validated.valid) return { ok: false, errors: validated.errors };

      const now = new Date().toISOString();
      const task = Object.assign(
        {
          id: Cadence.utils.uid('tsk'),
          createdAt: now,
          updatedAt: now,
          completedAt: validated.value.status === 'done' ? now : null
        },
        validated.value
      );
      state.tasks.unshift(task);
      persist();
      emit();
      return { ok: true, task: task };
    },

    updateTask: function (id, payload) {
      const idx = state.tasks.findIndex(function (t) { return t.id === id; });
      if (idx === -1) return { ok: false, errors: { _form: 'Task not found.' } };

      const existing = state.tasks[idx];
      const merged = Object.assign({}, existing, payload);
      const validated = Cadence.validation.validateTask(merged, state.categories);
      if (!validated.valid) return { ok: false, errors: validated.errors };

      const now = new Date().toISOString();
      const updated = Object.assign({}, existing, validated.value, {
        updatedAt: now,
        completedAt:
          validated.value.status === 'done'
            ? existing.completedAt || now
            : null
      });
      state.tasks[idx] = updated;
      persist();
      emit();
      return { ok: true, task: updated };
    },

    toggleComplete: function (id) {
      const task = Cadence.store.getTaskById(id);
      if (!task) return null;
      const previous = Cadence.utils.clone(task);
      const nextStatus = task.status === 'done' ? 'todo' : 'done';
      const now = new Date().toISOString();
      task.status = nextStatus;
      task.updatedAt = now;
      task.completedAt = nextStatus === 'done' ? now : null;
      persist();
      emit();
      return { task: task, previous: previous };
    },

    changeStatus: function (id, nextStatus) {
      if (!Cadence.STATUS_MAP[nextStatus]) return null;
      const task = Cadence.store.getTaskById(id);
      if (!task || task.status === nextStatus) return null;
      const previous = Cadence.utils.clone(task);
      const now = new Date().toISOString();
      task.status = nextStatus;
      task.updatedAt = now;
      task.completedAt = nextStatus === 'done' ? task.completedAt || now : null;
      persist();
      emit();
      return { task: task, previous: previous };
    },

    restoreTaskSnapshot: function (snapshot) {
      if (!snapshot || !snapshot.id) return;
      const idx = state.tasks.findIndex(function (t) { return t.id === snapshot.id; });
      if (idx >= 0) {
        state.tasks[idx] = Cadence.utils.clone(snapshot);
      } else {
        state.tasks.unshift(Cadence.utils.clone(snapshot));
      }
      persist();
      emit();
    },

    duplicateTask: function (id) {
      const original = Cadence.store.getTaskById(id);
      if (!original) return null;
      const now = new Date().toISOString();
      const copy = Cadence.utils.clone(original);
      copy.id = Cadence.utils.uid('tsk');
      copy.title = (original.title + ' (Copy)').slice(0, Cadence.LIMITS.TITLE_MAX);
      copy.status = 'todo';
      copy.completedAt = null;
      copy.createdAt = now;
      copy.updatedAt = now;
      copy.subtasks = (copy.subtasks || []).map(function (s) {
        return { id: Cadence.utils.uid('sub'), title: s.title, completed: false };
      });
      state.tasks.unshift(copy);
      persist();
      emit();
      return copy;
    },

    deleteTask: function (id) {
      const idx = state.tasks.findIndex(function (t) { return t.id === id; });
      if (idx === -1) return null;
      const removed = state.tasks.splice(idx, 1)[0];
      persist();
      emit();
      return removed;
    },

    clearCompleted: function () {
      const removed = state.tasks.filter(function (t) { return t.status === 'done'; });
      if (removed.length === 0) return [];
      state.tasks = state.tasks.filter(function (t) { return t.status !== 'done'; });
      persist();
      emit();
      return removed;
    },

    restoreMultipleTasks: function (tasksList) {
      if (!Array.isArray(tasksList) || tasksList.length === 0) return;
      const existingIds = new Set(state.tasks.map(function (t) { return t.id; }));
      tasksList.forEach(function (t) {
        if (!existingIds.has(t.id)) state.tasks.push(Cadence.utils.clone(t));
      });
      persist();
      emit();
    },

    /* ---- Category CRUD Actions ---- */
    addCategory: function (payload) {
      const validated = Cadence.validation.validateCategory(payload, state.categories, null);
      if (!validated.valid) return { ok: false, errors: validated.errors };
      const category = {
        id: Cadence.utils.uid('cat'),
        name: validated.value.name,
        color: validated.value.color
      };
      state.categories.push(category);
      persist();
      emit();
      return { ok: true, category: category };
    },

    updateCategory: function (id, payload) {
      const idx = state.categories.findIndex(function (c) { return c.id === id; });
      if (idx === -1) return { ok: false, errors: { name: 'Category not found.' } };
      const validated = Cadence.validation.validateCategory(payload, state.categories, id);
      if (!validated.valid) return { ok: false, errors: validated.errors };
      state.categories[idx] = {
        id: id,
        name: validated.value.name,
        color: validated.value.color
      };
      persist();
      emit();
      return { ok: true, category: state.categories[idx] };
    },

    deleteCategory: function (id) {
      if (state.categories.length <= 1) {
        return { ok: false, error: 'You must keep at least one category.' };
      }
      const idx = state.categories.findIndex(function (c) { return c.id === id; });
      if (idx === -1) return { ok: false, error: 'Category not found.' };
      const removed = state.categories.splice(idx, 1)[0];
      const fallbackId = state.categories[0].id;
      let reassigned = 0;
      state.tasks.forEach(function (t) {
        if (t.categoryId === id) {
          t.categoryId = fallbackId;
          reassigned++;
        }
      });
      if (state.ui.selectedCategoryId === id) {
        state.ui.activeView = 'all';
        state.ui.selectedCategoryId = null;
      }
      if (state.ui.filters.categoryId === id) {
        state.ui.filters.categoryId = 'all';
      }
      persist();
      emit();
      return { ok: true, removed: removed, reassigned: reassigned, fallbackName: state.categories[0].name };
    },

    /* ---- Workspace Data Actions ---- */
    replaceAllData: function (envelope) {
      state.tasks = envelope.tasks;
      state.categories = envelope.categories;
      if (envelope.preferences) {
        state.preferences = Object.assign({}, state.preferences, envelope.preferences);
        applyTheme(state.preferences.theme);
      }
      state.ui.activeView = 'overview';
      state.ui.selectedCategoryId = null;
      Cadence.store.resetFilters();
      persist();
      emit();
    },

    resetDemoData: function () {
      const seed = Cadence.createSeedData();
      seed.preferences.theme = state.preferences.theme;
      Cadence.store.replaceAllData(seed);
    },

    startFreshEmpty: function () {
      state.tasks = [];
      state.categories = Cadence.DEFAULT_CATEGORIES.map(function (c) {
        return { id: c.id, name: c.name, color: c.color };
      });
      state.ui.activeView = 'overview';
      state.ui.selectedCategoryId = null;
      state.ui.search = '';
      state.ui.filters = { status: 'all', priority: 'all', categoryId: 'all', due: 'all' };
      persist();
      emit();
    },

    getExportEnvelope: function () {
      return {
        tasks: state.tasks,
        categories: state.categories,
        preferences: state.preferences
      };
    }
  };
})(window);
