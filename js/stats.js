/* ==========================================================================
   Cadence — Pure Analytics, Filtering & Sorting Selectors
   ========================================================================== */

(function (global) {
  'use strict';

  const Cadence = (global.Cadence = global.Cadence || {});
  const stats = (Cadence.stats = {});

  /**
   * Computes high-level workspace statistics and breakdowns.
   */
  stats.computeSummary = function (tasks, categories) {
    const todayISO = Cadence.utils.getTodayISO();
    const total = tasks.length;
    let todo = 0;
    let inProgress = 0;
    let inReview = 0;
    let done = 0;
    let overdue = 0;
    let dueToday = 0;
    let upcoming = 0;
    let completedThisWeek = 0;

    const sevenDaysAgo = Date.now() - 7 * 86400000;

    const byPriority = {
      urgent: 0,
      high: 0,
      medium: 0,
      low: 0
    };

    const byCategory = {};
    categories.forEach(function (c) {
      byCategory[c.id] = { id: c.id, name: c.name, color: c.color, total: 0, done: 0 };
    });

    tasks.forEach(function (t) {
      if (t.status === 'todo') todo++;
      else if (t.status === 'in_progress') inProgress++;
      else if (t.status === 'in_review') inReview++;
      else if (t.status === 'done') done++;

      if (t.status === 'done' && t.completedAt) {
        const ts = Date.parse(t.completedAt);
        if (!isNaN(ts) && ts >= sevenDaysAgo) completedThisWeek++;
      }

      if (t.status !== 'done') {
        if (byPriority[t.priority] !== undefined) byPriority[t.priority]++;
        if (t.dueDate) {
          const diff = Cadence.utils.diffDaysFromToday(t.dueDate);
          if (diff < 0) overdue++;
          else if (diff === 0) dueToday++;
          else upcoming++;
        }
      }

      if (byCategory[t.categoryId]) {
        byCategory[t.categoryId].total++;
        if (t.status === 'done') byCategory[t.categoryId].done++;
      }
    });

    const active = total - done;
    const completionRate = total > 0 ? Math.round((done / total) * 100) : 0;

    const categoryList = Object.keys(byCategory)
      .map(function (k) { return byCategory[k]; })
      .sort(function (a, b) {
        return b.total - a.total || a.name.localeCompare(b.name);
      });

    return {
      todayISO: todayISO,
      total: total,
      active: active,
      todo: todo,
      inProgress: inProgress,
      inReview: inReview,
      done: done,
      overdue: overdue,
      dueToday: dueToday,
      todayBadgeCount: overdue + dueToday,
      upcoming: upcoming,
      completedThisWeek: completedThisWeek,
      completionRate: completionRate,
      byPriority: byPriority,
      categories: categoryList
    };
  };

  /**
   * Filters tasks based on active view, category nav, search, and facet filters.
   */
  stats.filterTasks = function (tasks, categories, ui) {
    const catMap = {};
    categories.forEach(function (c) {
      catMap[c.id] = c.name.toLowerCase();
    });

    const query = (ui.search || '').trim().toLowerCase();

    return tasks.filter(function (t) {
      // Primary navigation view scope
      if (ui.activeView === 'today') {
        if (t.status === 'done' || !t.dueDate) return false;
        const diff = Cadence.utils.diffDaysFromToday(t.dueDate);
        if (diff === null || diff > 0) return false;
      } else if (ui.activeView === 'upcoming') {
        if (t.status === 'done' || !t.dueDate) return false;
        const diff = Cadence.utils.diffDaysFromToday(t.dueDate);
        if (diff === null || diff < 1) return false;
      } else if (ui.activeView === 'completed') {
        if (t.status !== 'done') return false;
      } else if (ui.activeView === 'category' && ui.selectedCategoryId) {
        if (t.categoryId !== ui.selectedCategoryId) return false;
      }

      // Toolbar facet filters
      if (ui.filters.status !== 'all' && t.status !== ui.filters.status) {
        return false;
      }
      if (ui.filters.priority !== 'all' && t.priority !== ui.filters.priority) {
        return false;
      }
      if (ui.activeView !== 'category' && ui.filters.categoryId !== 'all' && t.categoryId !== ui.filters.categoryId) {
        return false;
      }

      if (ui.filters.due !== 'all') {
        const diff = t.dueDate ? Cadence.utils.diffDaysFromToday(t.dueDate) : null;
        if (ui.filters.due === 'overdue') {
          if (diff === null || diff >= 0 || t.status === 'done') return false;
        } else if (ui.filters.due === 'today') {
          if (diff !== 0) return false;
        } else if (ui.filters.due === 'week') {
          if (diff === null || diff < 0 || diff > 7) return false;
        } else if (ui.filters.due === 'none') {
          if (t.dueDate) return false;
        }
      }

      // Full-text search
      if (query) {
        const haystack = [
          t.title,
          t.description,
          catMap[t.categoryId] || '',
          (t.tags || []).join(' '),
          (t.subtasks || []).map(function (s) { return s.title; }).join(' ')
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(query)) return false;
      }

      return true;
    });
  };

  /**
   * Sorts a filtered array of tasks without mutating the source array.
   */
  stats.sortTasks = function (tasks, sortBy) {
    const mode = sortBy || 'smart';
    return tasks.slice().sort(function (a, b) {
      if (mode === 'title_asc') {
        return a.title.localeCompare(b.title);
      }
      if (mode === 'created_desc') {
        return Date.parse(b.createdAt) - Date.parse(a.createdAt);
      }
      if (mode === 'priority_desc') {
        const pa = (Cadence.PRIORITY_MAP[a.priority] || { rank: 0 }).rank;
        const pb = (Cadence.PRIORITY_MAP[b.priority] || { rank: 0 }).rank;
        if (pa !== pb) return pb - pa;
        return compareDueAsc(a, b);
      }
      if (mode === 'due_asc') {
        return compareDueAsc(a, b);
      }
      if (mode === 'due_desc') {
        return compareDueDesc(a, b);
      }
      if (mode === 'status') {
        const sa = (Cadence.STATUS_MAP[a.status] || { order: 0 }).order;
        const sb = (Cadence.STATUS_MAP[b.status] || { order: 0 }).order;
        if (sa !== sb) return sa - sb;
        return compareSmart(a, b);
      }
      return compareSmart(a, b);
    });
  };

  function compareDueAsc(a, b) {
    if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate);
    if (a.dueDate) return -1;
    if (b.dueDate) return 1;
    return Date.parse(b.createdAt) - Date.parse(a.createdAt);
  }

  function compareDueDesc(a, b) {
    if (a.dueDate && b.dueDate) return b.dueDate.localeCompare(a.dueDate);
    if (a.dueDate) return -1;
    if (b.dueDate) return 1;
    return Date.parse(b.createdAt) - Date.parse(a.createdAt);
  }

  function compareSmart(a, b) {
    // Completed tasks sink to bottom in mixed lists
    const aDone = a.status === 'done' ? 1 : 0;
    const bDone = b.status === 'done' ? 1 : 0;
    if (aDone !== bDone) return aDone - bDone;

    // Overdue tasks float up
    const aOver = Cadence.utils.isOverdue(a) ? 0 : 1;
    const bOver = Cadence.utils.isOverdue(b) ? 0 : 1;
    if (aOver !== bOver) return aOver - bOver;

    // Higher priority next
    const pa = (Cadence.PRIORITY_MAP[a.priority] || { rank: 0 }).rank;
    const pb = (Cadence.PRIORITY_MAP[b.priority] || { rank: 0 }).rank;
    if (pa !== pb) return pb - pa;

    // Soonest due date
    return compareDueAsc(a, b);
  }

  /**
   * Groups tasks into clean logical sections for list views.
   */
  stats.groupTasksForList = function (tasks, activeView, sortBy) {
    if (activeView === 'completed') {
      return [{ id: 'completed', label: 'Completed Tasks', tone: 'neutral', tasks: tasks }];
    }

    if (sortBy === 'title_asc' || sortBy === 'created_desc' || sortBy === 'priority_desc') {
      return [{ id: 'all', label: 'Tasks', tone: 'neutral', tasks: tasks }];
    }

    if (sortBy === 'status') {
      return Cadence.STATUSES.map(function (st) {
        return {
          id: 'status_' + st.id,
          label: st.label,
          tone: 'neutral',
          dotColor: st.dotColor,
          tasks: tasks.filter(function (t) { return t.status === st.id; })
        };
      }).filter(function (g) { return g.tasks.length > 0; });
    }

    const overdue = [];
    const today = [];
    const tomorrow = [];
    const thisWeek = [];
    const later = [];
    const noDate = [];
    const done = [];

    tasks.forEach(function (t) {
      if (t.status === 'done') {
        done.push(t);
        return;
      }
      if (!t.dueDate) {
        noDate.push(t);
        return;
      }
      const diff = Cadence.utils.diffDaysFromToday(t.dueDate);
      if (diff < 0) overdue.push(t);
      else if (diff === 0) today.push(t);
      else if (diff === 1) tomorrow.push(t);
      else if (diff <= 7) thisWeek.push(t);
      else later.push(t);
    });

    const groups = [
      { id: 'overdue', label: 'Overdue', tone: 'overdue', tasks: overdue },
      { id: 'today', label: 'Due Today', tone: 'today', tasks: today },
      { id: 'tomorrow', label: 'Tomorrow', tone: 'neutral', tasks: tomorrow },
      { id: 'week', label: 'Next 7 Days', tone: 'neutral', tasks: thisWeek },
      { id: 'later', label: 'Later', tone: 'neutral', tasks: later },
      { id: 'nodate', label: 'No Due Date', tone: 'neutral', tasks: noDate },
      { id: 'done', label: 'Completed', tone: 'neutral', tasks: done }
    ];

    return groups.filter(function (g) { return g.tasks.length > 0; });
  };
})(window);
