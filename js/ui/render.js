/* ==========================================================================
   Cadence — View & Chrome Renderer (Sidebar, Topbar, Overview, List, Board)
   ========================================================================== */

(function (global) {
  'use strict';

  const Cadence = (global.Cadence = global.Cadence || {});
  const render = (Cadence.render = {});
  const esc = Cadence.utils.escapeHTML;

  function getCategoryMap(categories) {
    const map = {};
    categories.forEach(function (c) {
      map[c.id] = c;
    });
    return map;
  }

  function getViewMeta(state, filteredCount) {
    const activeView = state.ui.activeView;
    if (activeView === 'category' && state.ui.selectedCategoryId) {
      const cat = state.categories.find(function (c) { return c.id === state.ui.selectedCategoryId; });
      return { title: cat ? cat.name : 'Category', count: filteredCount };
    }
    const found = Cadence.VIEWS.find(function (v) { return v.id === activeView; });
    if (activeView === 'overview') {
      const openCount = state.tasks.filter(function (t) { return t.status !== 'done'; }).length;
      return { title: 'Overview', count: openCount };
    }
    return { title: found ? found.label : 'All Tasks', count: filteredCount };
  }

  /* ---- Sidebar ---- */
  function renderSidebar(state, summary) {
    const navEl = document.getElementById('sidebar-nav');
    const footerEl = document.getElementById('sidebar-footer');
    const sidebarEl = document.getElementById('sidebar');
    const backdropEl = document.getElementById('sidebar-backdrop');
    const menuBtn = document.getElementById('menu-toggle-btn');

    if (sidebarEl) {
      sidebarEl.classList.toggle('is-open', state.ui.mobileSidebarOpen);
    }
    if (backdropEl) {
      backdropEl.classList.toggle('is-open', state.ui.mobileSidebarOpen);
    }
    if (menuBtn) {
      menuBtn.setAttribute('aria-expanded', state.ui.mobileSidebarOpen ? 'true' : 'false');
    }

    if (navEl) {
      const viewBadges = {
        overview: null,
        all: summary.active,
        today: summary.todayBadgeCount,
        upcoming: summary.upcoming,
        completed: summary.done
      };

      const viewsHTML = Cadence.VIEWS.map(function (v) {
        const isActive = state.ui.activeView === v.id;
        const badgeVal = viewBadges[v.id];
        const isTodayAlert = v.id === 'today' && summary.overdue > 0;
        const badgeHTML =
          badgeVal !== null && badgeVal !== undefined
            ? '<span class="nav-badge' + (isTodayAlert ? ' is-alert' : '') + '">' + badgeVal + '</span>'
            : '';

        return (
          '<button type="button" class="nav-item' + (isActive ? ' is-active' : '') + '" ' +
          'data-action="nav-view" data-view="' + esc(v.id) + '" ' +
          (isActive ? 'aria-current="page"' : '') + '>' +
          '  <span class="nav-item-main">' +
          Cadence.icons.get(v.icon, 16, 2) +
          '    <span class="nav-item-label">' + esc(v.label) + '</span>' +
          '  </span>' +
          badgeHTML +
          '</button>'
        );
      }).join('');

      const activeByCat = {};
      state.tasks.forEach(function (t) {
        if (t.status !== 'done') {
          activeByCat[t.categoryId] = (activeByCat[t.categoryId] || 0) + 1;
        }
      });

      const catsHTML = state.categories
        .map(function (c) {
          const isActive = state.ui.activeView === 'category' && state.ui.selectedCategoryId === c.id;
          const count = activeByCat[c.id] || 0;
          const safeColor = Cadence.utils.sanitizeColor(c.color);
          return (
            '<button type="button" class="nav-item' + (isActive ? ' is-active' : '') + '" ' +
            'data-action="nav-category" data-category-id="' + esc(c.id) + '" ' +
            (isActive ? 'aria-current="page"' : '') + '>' +
            '  <span class="nav-item-main">' +
            '    <span class="nav-dot" style="background:' + safeColor + ';"></span>' +
            '    <span class="nav-item-label">' + esc(c.name) + '</span>' +
            '  </span>' +
            '  <span class="nav-badge">' + count + '</span>' +
            '</button>'
          );
        })
        .join('');

      navEl.innerHTML =
        '<nav class="nav-section" aria-label="Primary views">' +
        '  <div class="nav-section-header">' +
        '    <span class="nav-section-label">Workspace</span>' +
        '  </div>' +
        viewsHTML +
        '</nav>' +
        '<nav class="nav-section" aria-label="Categories">' +
        '  <div class="nav-section-header">' +
        '    <span class="nav-section-label">Categories</span>' +
        '    <button type="button" class="nav-section-action" data-action="open-categories" title="Manage categories" aria-label="Manage categories">' +
        Cadence.icons.get('plus', 14, 2.2) +
        '    </button>' +
        '  </div>' +
        catsHTML +
        '</nav>';
    }

    if (footerEl) {
      const isDark = state.preferences.theme === 'dark';
      footerEl.innerHTML =
        '<button type="button" class="nav-item" data-action="toggle-theme" title="Toggle theme (T)">' +
        '  <span class="nav-item-main">' +
        Cadence.icons.get(isDark ? 'sun' : 'moon', 16, 2) +
        '    <span class="nav-item-label">' + (isDark ? 'Light mode' : 'Dark mode') + '</span>' +
        '  </span>' +
        '  <kbd class="kbd" aria-hidden="true">T</kbd>' +
        '</button>' +
        '<button type="button" class="nav-item" data-action="open-shortcuts" title="Keyboard shortcuts (?)">' +
        '  <span class="nav-item-main">' +
        Cadence.icons.get('keyboard', 16, 2) +
        '    <span class="nav-item-label">Shortcuts</span>' +
        '  </span>' +
        '  <kbd class="kbd" aria-hidden="true">?</kbd>' +
        '</button>' +
        '<button type="button" class="nav-item" data-action="open-data">' +
        '  <span class="nav-item-main">' +
        Cadence.icons.get('database', 16, 2) +
        '    <span class="nav-item-label">Data & backup</span>' +
        '  </span>' +
        '</button>';
    }
  }

  /* ---- Topbar ---- */
  function renderTopbar(state, filteredCount) {
    const titleEl = document.getElementById('topbar-title');
    const countEl = document.getElementById('topbar-count');
    const switcherEl = document.getElementById('layout-switcher');
    const searchInput = document.getElementById('global-search');
    const clearBtn = document.getElementById('search-clear-btn');
    const searchKbd = document.getElementById('search-kbd');

    const meta = getViewMeta(state, filteredCount);
    if (titleEl) titleEl.textContent = meta.title;
    if (countEl) countEl.textContent = String(meta.count);

    const showSwitcher = state.ui.activeView !== 'overview' && state.ui.activeView !== 'completed';
    if (switcherEl) {
      switcherEl.classList.toggle('hidden', !showSwitcher);
      const btns = switcherEl.querySelectorAll('[data-layout]');
      btns.forEach(function (btn) {
        const active = btn.getAttribute('data-layout') === state.preferences.layout;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
    }

    if (searchInput && document.activeElement !== searchInput && searchInput.value !== state.ui.search) {
      searchInput.value = state.ui.search;
    }
    const hasSearch = Boolean((state.ui.search || '').length);
    if (clearBtn) clearBtn.classList.toggle('hidden', !hasSearch);
    if (searchKbd) searchKbd.classList.toggle('hidden', hasSearch);
  }

  /* ---- Reusable Components ---- */
  function renderQuickAddBar(state, placeholder) {
    const defaultCatId =
      state.ui.activeView === 'category' && state.ui.selectedCategoryId
        ? state.ui.selectedCategoryId
        : state.categories[0]
          ? state.categories[0].id
          : '';

    const catOptions = state.categories
      .map(function (c) {
        return (
          '<option value="' + esc(c.id) + '"' + (c.id === defaultCatId ? ' selected' : '') + '>' +
          esc(c.name) +
          '</option>'
        );
      })
      .join('');

    const priOptions = Cadence.PRIORITIES.map(function (p) {
      return (
        '<option value="' + esc(p.id) + '"' + (p.id === 'medium' ? ' selected' : '') + '>' +
        esc(p.label) +
        '</option>'
      );
    }).join('');

    return (
      '<form class="quick-add-bar" data-form="quick-add" autocomplete="off">' +
      Cadence.icons.get('plus', 17, 2.2) +
      '  <label for="quick-add-title" class="sr-only">Quick add task title</label>' +
      '  <input id="quick-add-title" name="title" type="text" class="quick-add-input" ' +
      '    maxlength="' + Cadence.LIMITS.TITLE_MAX + '" placeholder="' + esc(placeholder || 'Add a task quickly and press Enter…') + '">' +
      '  <div class="quick-add-controls">' +
      '    <label for="quick-add-category" class="sr-only">Category</label>' +
      '    <select id="quick-add-category" name="categoryId" class="select-control">' + catOptions + '</select>' +
      '    <label for="quick-add-priority" class="sr-only">Priority</label>' +
      '    <select id="quick-add-priority" name="priority" class="select-control">' + priOptions + '</select>' +
      '    <button type="submit" class="btn btn-primary btn-sm">Add</button>' +
      '  </div>' +
      '</form>'
    );
  }

  function renderPriorityBadge(priorityId) {
    const p = Cadence.PRIORITY_MAP[priorityId] || Cadence.PRIORITY_MAP.medium;
    return '<span class="badge badge-priority-' + esc(p.id) + '">' + esc(p.label) + '</span>';
  }

  function renderDueBadge(task) {
    const info = Cadence.utils.formatDueDate(task.dueDate, task.status === 'done');
    if (!info) return '';
    const toneClass = info.tone === 'neutral' ? '' : ' is-' + info.tone;
    return (
      '<span class="badge badge-date' + toneClass + '">' +
      Cadence.icons.get('calendar', 11, 2.2) +
      ' ' + esc(info.label) +
      '</span>'
    );
  }

  function renderSubtasksBadge(task) {
    const list = task.subtasks || [];
    if (list.length === 0) return '';
    const done = list.filter(function (s) { return s.completed; }).length;
    const allDone = done === list.length;
    return (
      '<span class="badge badge-subtasks' + (allDone ? ' is-all-done' : '') + '">' +
      Cadence.icons.get('listChecks', 11, 2.2) +
      ' ' + done + '/' + list.length +
      '</span>'
    );
  }

  function renderCategoryBadge(category) {
    if (!category) return '';
    const safeColor = Cadence.utils.sanitizeColor(category.color);
    return (
      '<span class="badge badge-category">' +
      '  <span class="status-dot" style="background:' + safeColor + ';"></span>' +
      '  ' + esc(category.name) +
      '</span>'
    );
  }

  function renderTaskRow(task, catMap) {
    const isDone = task.status === 'done';
    const cat = catMap[task.categoryId];
    const tagsHTML = (task.tags || [])
      .slice(0, 3)
      .map(function (tag) {
        return '<span class="badge badge-tag">#' + esc(tag) + '</span>';
      })
      .join('');

    const statusOptions = Cadence.STATUSES.map(function (s) {
      return (
        '<option value="' + esc(s.id) + '"' + (s.id === task.status ? ' selected' : '') + '>' +
        esc(s.label) +
        '</option>'
      );
    }).join('');

    const completedNote =
      isDone && task.completedAt
        ? '<span class="badge badge-date">Completed ' + esc(Cadence.utils.formatTimestamp(task.completedAt)) + '</span>'
        : '';

    return (
      '<article class="task-row' + (isDone ? ' is-completed' : '') + '" data-priority="' + esc(task.priority) + '" data-task-id="' + esc(task.id) + '">' +
      '  <button type="button" class="task-check' + (isDone ? ' is-checked' : '') + '" ' +
      '    data-action="toggle-task" data-task-id="' + esc(task.id) + '" ' +
      '    aria-label="' + (isDone ? 'Mark task incomplete: ' : 'Complete task: ') + esc(task.title) + '" ' +
      '    aria-pressed="' + (isDone ? 'true' : 'false') + '">' +
      Cadence.icons.get('check', 13, 3) +
      '  </button>' +
      '  <div class="task-body">' +
      '    <div class="task-title-line">' +
      '      <button type="button" class="task-title-btn" data-action="edit-task" data-task-id="' + esc(task.id) + '">' +
      '        <span class="task-title">' + esc(task.title) + '</span>' +
      '      </button>' +
      '    </div>' +
      (task.description ? '<p class="task-desc">' + esc(task.description) + '</p>' : '') +
      '    <div class="task-meta">' +
      renderPriorityBadge(task.priority) +
      renderCategoryBadge(cat) +
      (completedNote || renderDueBadge(task)) +
      renderSubtasksBadge(task) +
      tagsHTML +
      '    </div>' +
      '  </div>' +
      '  <div class="task-right">' +
      '    <label class="sr-only" for="status-' + esc(task.id) + '">Status for ' + esc(task.title) + '</label>' +
      '    <select id="status-' + esc(task.id) + '" class="status-select" data-action="change-status" ' +
      '      data-task-id="' + esc(task.id) + '" data-status="' + esc(task.status) + '">' +
      statusOptions +
      '    </select>' +
      '    <div class="task-actions">' +
      '      <button type="button" class="icon-btn" data-action="edit-task" data-task-id="' + esc(task.id) + '" title="Edit task" aria-label="Edit ' + esc(task.title) + '">' +
      Cadence.icons.get('edit', 14, 2) +
      '      </button>' +
      '      <button type="button" class="icon-btn" data-action="duplicate-task" data-task-id="' + esc(task.id) + '" title="Duplicate task" aria-label="Duplicate ' + esc(task.title) + '">' +
      Cadence.icons.get('copy', 14, 2) +
      '      </button>' +
      '      <button type="button" class="icon-btn is-danger" data-action="delete-task" data-task-id="' + esc(task.id) + '" title="Delete task" aria-label="Delete ' + esc(task.title) + '">' +
      Cadence.icons.get('trash', 14, 2) +
      '      </button>' +
      '    </div>' +
      '  </div>' +
      '</article>'
    );
  }

  function renderAgendaRow(task, catMap) {
    const isDone = task.status === 'done';
    const cat = catMap[task.categoryId];
    return (
      '<div class="agenda-row">' +
      '  <button type="button" class="task-check' + (isDone ? ' is-checked' : '') + '" ' +
      '    data-action="toggle-task" data-task-id="' + esc(task.id) + '" ' +
      '    aria-label="' + (isDone ? 'Mark incomplete: ' : 'Complete: ') + esc(task.title) + '" ' +
      '    aria-pressed="' + (isDone ? 'true' : 'false') + '">' +
      Cadence.icons.get('check', 12, 3) +
      '  </button>' +
      '  <div class="agenda-main">' +
      '    <button type="button" class="agenda-title" data-action="edit-task" data-task-id="' + esc(task.id) + '">' +
      esc(task.title) +
      '    </button>' +
      '    <div class="agenda-sub">' +
      (cat
        ? '<span class="status-dot" style="background:' + Cadence.utils.sanitizeColor(cat.color) + ';"></span><span>' + esc(cat.name) + '</span><span>&middot;</span>'
        : '') +
      '      <span>' + esc((Cadence.PRIORITY_MAP[task.priority] || { label: 'Medium' }).label) + '</span>' +
      '    </div>' +
      '  </div>' +
      renderDueBadge(task) +
      '</div>'
    );
  }

  /* ---- Overview View ---- */
  function renderOverview(state, summary) {
    const catMap = getCategoryMap(state.categories);
    const todayFocus = Cadence.stats
      .sortTasks(
        state.tasks.filter(function (t) {
          if (t.status === 'done' || !t.dueDate) return false;
          const diff = Cadence.utils.diffDaysFromToday(t.dueDate);
          return diff !== null && diff <= 0;
        }),
        'smart'
      )
      .slice(0, 7);

    const upcomingPreview = Cadence.stats
      .sortTasks(
        state.tasks.filter(function (t) {
          if (t.status === 'done' || !t.dueDate) return false;
          const diff = Cadence.utils.diffDaysFromToday(t.dueDate);
          return diff !== null && diff > 0;
        }),
        'due_asc'
      )
      .slice(0, 5);

    const alertBanner =
      summary.overdue > 0
        ? '<div class="inline-alert" role="status">' +
          '  <span class="inline-alert-main">' +
          Cadence.icons.get('alert', 16, 2.2) +
          '    <span>You have <strong>' + summary.overdue + '</strong> overdue ' + (summary.overdue === 1 ? 'task' : 'tasks') + ' needing attention.</span>' +
          '  </span>' +
          '  <button type="button" class="btn btn-sm btn-secondary" data-action="filter-overdue">Review overdue</button>' +
          '</div>'
        : '';

    const subtitleText =
      summary.todayBadgeCount > 0
        ? summary.todayBadgeCount + ' ' + (summary.todayBadgeCount === 1 ? 'task' : 'tasks') + ' need focus today · ' + summary.inProgress + ' in progress.'
        : summary.active > 0
          ? 'All caught up for today! ' + summary.active + ' open ' + (summary.active === 1 ? 'task' : 'tasks') + ' across your workspace.'
          : 'Your workspace is clear. Add a task to kick off momentum.';

    const focusBody =
      todayFocus.length > 0
        ? '<div class="agenda-list">' +
          todayFocus.map(function (t) { return renderAgendaRow(t, catMap); }).join('') +
          '</div>'
        : '<div class="empty-state empty-state-compact">' +
          Cadence.icons.emptyState('today_clear') +
          '  <p class="empty-title">You\'re all caught up</p>' +
          '  <p class="empty-desc">Nothing overdue or due today. Enjoy the focus time or plan ahead.</p>' +
          '</div>';

    const upcomingBody =
      upcomingPreview.length > 0
        ? '<div class="agenda-list">' +
          upcomingPreview.map(function (t) { return renderAgendaRow(t, catMap); }).join('') +
          '</div>'
        : '<p style="font-size: var(--text-xs); color: var(--text-muted); padding: 6px 0;">No upcoming scheduled tasks yet.</p>';

    return (
      '<div class="overview-hero">' +
      '  <div>' +
      '    <h2 class="hero-title">' + esc(Cadence.utils.getGreeting()) + '</h2>' +
      '    <p class="hero-subtitle">' + esc(Cadence.utils.formatTodayHeading()) + ' — ' + esc(subtitleText) + '</p>' +
      '  </div>' +
      '  <button type="button" class="btn btn-secondary btn-sm" data-action="nav-view" data-view="all">' +
      '    Open all tasks ' + Cadence.icons.get('arrowRight', 13, 2.2) +
      '  </button>' +
      '</div>' +
      renderQuickAddBar(state, 'Quick add a task (defaults to Today)…') +
      alertBanner +
      '<div class="kpi-grid">' +
      '  <button type="button" class="kpi-card" data-action="nav-view" data-view="all">' +
      '    <div class="kpi-top">' +
      '      <span class="kpi-label">Total Tasks</span>' +
      '      <span class="kpi-icon is-total">' + Cadence.icons.get('layers', 16, 2) + '</span>' +
      '    </div>' +
      '    <div class="kpi-value-row">' +
      '      <span class="kpi-value">' + summary.total + '</span>' +
      '      <span class="kpi-meta">' + summary.active + ' active</span>' +
      '    </div>' +
      '  </button>' +
      '  <button type="button" class="kpi-card" data-action="filter-status-view" data-status="in_progress">' +
      '    <div class="kpi-top">' +
      '      <span class="kpi-label">In Progress</span>' +
      '      <span class="kpi-icon is-progress">' + Cadence.icons.get('zap', 16, 2) + '</span>' +
      '    </div>' +
      '    <div class="kpi-value-row">' +
      '      <span class="kpi-value">' + summary.inProgress + '</span>' +
      '      <span class="kpi-meta">' + summary.inReview + ' in review</span>' +
      '    </div>' +
      '  </button>' +
      '  <button type="button" class="kpi-card" data-action="nav-view" data-view="completed">' +
      '    <div class="kpi-top">' +
      '      <span class="kpi-label">Completed</span>' +
      '      <span class="kpi-icon is-done">' + Cadence.icons.get('checkCircle', 16, 2) + '</span>' +
      '    </div>' +
      '    <div class="kpi-value-row">' +
      '      <span class="kpi-value">' + summary.done + '</span>' +
      '      <span class="kpi-meta is-positive">' + summary.completionRate + '% rate</span>' +
      '    </div>' +
      '  </button>' +
      '  <button type="button" class="kpi-card" data-action="filter-overdue">' +
      '    <div class="kpi-top">' +
      '      <span class="kpi-label">Overdue</span>' +
      '      <span class="kpi-icon is-overdue">' + Cadence.icons.get('clock', 16, 2) + '</span>' +
      '    </div>' +
      '    <div class="kpi-value-row">' +
      '      <span class="kpi-value">' + summary.overdue + '</span>' +
      '      <span class="kpi-meta' + (summary.overdue > 0 ? ' is-danger' : '') + '">' + (summary.overdue > 0 ? 'Needs action' : 'On track') + '</span>' +
      '    </div>' +
      '  </button>' +
      '</div>' +
      '<div class="dashboard-grid">' +
      '  <div class="dashboard-col">' +
      '    <section class="card" aria-label="Focus today">' +
      '      <div class="card-header">' +
      '        <div>' +
      '          <h2 class="card-title">Today\'s focus</h2>' +
      '          <p class="card-subtitle">Overdue and tasks due today</p>' +
      '        </div>' +
      '        <button type="button" class="btn btn-ghost btn-sm" data-action="nav-view" data-view="today">' +
      '          See all ' + Cadence.icons.get('arrowRight', 13, 2.2) +
      '        </button>' +
      '      </div>' +
      '      <div class="card-body">' + focusBody + '</div>' +
      '    </section>' +
      '    <section class="card" aria-label="Upcoming schedule">' +
      '      <div class="card-header">' +
      '        <div>' +
      '          <h2 class="card-title">Coming up next</h2>' +
      '          <p class="card-subtitle">Chronological preview of upcoming deadlines</p>' +
      '        </div>' +
      '        <button type="button" class="btn btn-ghost btn-sm" data-action="nav-view" data-view="upcoming">' +
      '          Schedule ' + Cadence.icons.get('arrowRight', 13, 2.2) +
      '        </button>' +
      '      </div>' +
      '      <div class="card-body">' + upcomingBody + '</div>' +
      '    </section>' +
      '  </div>' +
      '  <div class="dashboard-col">' +
      Cadence.charts.renderCompletionCard(summary) +
      '    <div class="analytics-pair">' +
      Cadence.charts.renderPriorityBreakdown(summary) +
      Cadence.charts.renderCategoryBreakdown(summary) +
      '    </div>' +
      '  </div>' +
      '</div>'
    );
  }

  /* ---- Filter Toolbar ---- */
  function renderToolbar(state, summary, allViewTasks) {
    const f = state.ui.filters;
    const isCompletedView = state.ui.activeView === 'completed';

    const statusCounts = { all: allViewTasks.length };
    Cadence.STATUSES.forEach(function (s) {
      statusCounts[s.id] = allViewTasks.filter(function (t) { return t.status === s.id; }).length;
    });

    const statusPillsHTML = isCompletedView
      ? '<span class="nav-section-label" style="padding:0 4px;">' + summary.done + ' archived</span>'
      : [{ id: 'all', label: 'All' }]
          .concat(Cadence.STATUSES)
          .map(function (s) {
            const active = f.status === s.id;
            return (
              '<button type="button" class="filter-pill' + (active ? ' is-active' : '') + '" ' +
              'data-action="set-filter-status" data-status="' + esc(s.id) + '" ' +
              'aria-pressed="' + (active ? 'true' : 'false') + '">' +
              '  <span>' + esc(s.label) + '</span>' +
              '  <span class="filter-pill-count">' + (statusCounts[s.id] || 0) + '</span>' +
              '</button>'
            );
          })
          .join('');

    const priOptions =
      '<option value="all"' + (f.priority === 'all' ? ' selected' : '') + '>All priorities</option>' +
      Cadence.PRIORITIES.map(function (p) {
        return '<option value="' + esc(p.id) + '"' + (f.priority === p.id ? ' selected' : '') + '>' + esc(p.label) + '</option>';
      }).join('');

    const catSelectHTML =
      state.ui.activeView === 'category'
        ? ''
        : '<label for="filter-category" class="sr-only">Filter by category</label>' +
          '<select id="filter-category" class="select-control" data-action="filter-select" data-filter-key="categoryId">' +
          '  <option value="all"' + (f.categoryId === 'all' ? ' selected' : '') + '>All categories</option>' +
          state.categories
            .map(function (c) {
              return '<option value="' + esc(c.id) + '"' + (f.categoryId === c.id ? ' selected' : '') + '>' + esc(c.name) + '</option>';
            })
            .join('') +
          '</select>';

    const dueSelectHTML =
      isCompletedView || state.ui.activeView === 'today' || state.ui.activeView === 'upcoming'
        ? ''
        : '<label for="filter-due" class="sr-only">Filter by due date</label>' +
          '<select id="filter-due" class="select-control" data-action="filter-select" data-filter-key="due">' +
          Cadence.DUE_FILTERS.map(function (d) {
            return '<option value="' + esc(d.id) + '"' + (f.due === d.id ? ' selected' : '') + '>' + esc(d.label) + '</option>';
          }).join('') +
          '</select>';

    const sortOptions = Cadence.SORT_OPTIONS.map(function (s) {
      return '<option value="' + esc(s.id) + '"' + (state.preferences.sortBy === s.id ? ' selected' : '') + '>' + esc(s.label) + '</option>';
    }).join('');

    const hasFilters = Cadence.store.hasActiveFilters();
    const clearCompletedBtn =
      isCompletedView && summary.done > 0
        ? '<button type="button" class="btn btn-danger-ghost btn-sm" data-action="clear-completed">' +
          Cadence.icons.get('trash', 13, 2) + ' Clear completed</button>'
        : '';

    const resetBtn = hasFilters
      ? '<button type="button" class="btn btn-ghost btn-sm" data-action="reset-filters">Reset filters</button>'
      : '';

    return (
      '<div class="toolbar">' +
      '  <div class="filter-pills">' + statusPillsHTML + '</div>' +
      '  <div class="filter-selects">' +
      '    <label for="filter-priority" class="sr-only">Filter by priority</label>' +
      '    <select id="filter-priority" class="select-control" data-action="filter-select" data-filter-key="priority">' + priOptions + '</select>' +
      catSelectHTML +
      dueSelectHTML +
      '    <label for="sort-select" class="sr-only">Sort tasks</label>' +
      '    <select id="sort-select" class="select-control" data-action="sort-select">' + sortOptions + '</select>' +
      resetBtn +
      clearCompletedBtn +
      '  </div>' +
      '</div>'
    );
  }

  /* ---- Empty States ---- */
  function renderEmptyState(state) {
    if (Cadence.store.hasActiveFilters()) {
      return (
        '<div class="empty-state">' +
        Cadence.icons.emptyState('filtered') +
        '  <h2 class="empty-title">No matching tasks</h2>' +
        '  <p class="empty-desc">Try adjusting your search query or clearing active filters to see more tasks.</p>' +
        '  <div class="empty-actions">' +
        '    <button type="button" class="btn btn-secondary" data-action="reset-filters">Reset filters</button>' +
        '    <button type="button" class="btn btn-primary" data-action="open-new-task">New task</button>' +
        '  </div>' +
        '</div>'
      );
    }

    if (state.ui.activeView === 'today') {
      return (
        '<div class="empty-state">' +
        Cadence.icons.emptyState('today_clear') +
        '  <h2 class="empty-title">Nothing left for today</h2>' +
        '  <p class="empty-desc">Your overdue and today queues are completely clear. Add a task or browse upcoming work.</p>' +
        '  <div class="empty-actions">' +
        '    <button type="button" class="btn btn-secondary" data-action="nav-view" data-view="upcoming">View upcoming</button>' +
        '    <button type="button" class="btn btn-primary" data-action="open-new-task">Add task</button>' +
        '  </div>' +
        '</div>'
      );
    }

    if (state.ui.activeView === 'completed') {
      return (
        '<div class="empty-state">' +
        Cadence.icons.emptyState('completed') +
        '  <h2 class="empty-title">No completed tasks yet</h2>' +
        '  <p class="empty-desc">Check off tasks as you finish them to build your completion history here.</p>' +
        '  <div class="empty-actions">' +
        '    <button type="button" class="btn btn-primary" data-action="nav-view" data-view="all">Go to All Tasks</button>' +
        '  </div>' +
        '</div>'
      );
    }

    return (
      '<div class="empty-state">' +
      Cadence.icons.emptyState('empty') +
      '  <h2 class="empty-title">No tasks here yet</h2>' +
      '  <p class="empty-desc">Create your first task to start organizing priorities, deadlines, and subtasks.</p>' +
      '  <div class="empty-actions">' +
      '    <button type="button" class="btn btn-primary" data-action="open-new-task">' +
      Cadence.icons.get('plus', 15, 2.4) + ' New task</button>' +
      '  </div>' +
      '</div>'
    );
  }

  /* ---- List View ---- */
  function renderListView(tasks, state) {
    if (tasks.length === 0) return renderEmptyState(state);
    const catMap = getCategoryMap(state.categories);
    const groups = Cadence.stats.groupTasksForList(tasks, state.ui.activeView, state.preferences.sortBy);

    return (
      '<div class="task-groups">' +
      groups
        .map(function (g) {
          const toneClass = g.tone === 'overdue' ? ' is-overdue' : g.tone === 'today' ? ' is-today' : '';
          const dotHTML = g.dotColor
            ? '<span class="status-dot" style="background:' + Cadence.utils.sanitizeColor(g.dotColor) + ';"></span>'
            : '';
          return (
            '<section class="task-group" aria-label="' + esc(g.label) + '">' +
            '  <div class="task-group-header">' +
            '    <h2 class="task-group-title' + toneClass + '">' +
            dotHTML +
            '      <span>' + esc(g.label) + '</span>' +
            '      <span class="task-group-count">' + g.tasks.length + '</span>' +
            '    </h2>' +
            '  </div>' +
            '  <div class="task-list">' +
            g.tasks.map(function (t) { return renderTaskRow(t, catMap); }).join('') +
            '  </div>' +
            '</section>'
          );
        })
        .join('') +
      '</div>'
    );
  }

  /* ---- Kanban Board View ---- */
  function renderBoardView(tasks, state) {
    const catMap = getCategoryMap(state.categories);

    const columns = Cadence.STATUSES.map(function (st) {
      const colTasks = tasks.filter(function (t) { return t.status === st.id; });
      const cardsHTML =
        colTasks.length > 0
          ? colTasks
              .map(function (t) {
                const isDone = t.status === 'done';
                const cat = catMap[t.categoryId];
                return (
                  '<article class="board-card' + (isDone ? ' is-completed' : '') + '" ' +
                  'draggable="true" data-task-id="' + esc(t.id) + '" data-status="' + esc(st.id) + '">' +
                  '  <div class="board-card-top">' +
                  '    <button type="button" class="task-check' + (isDone ? ' is-checked' : '') + '" ' +
                  '      data-action="toggle-task" data-task-id="' + esc(t.id) + '" ' +
                  '      aria-label="' + (isDone ? 'Mark incomplete: ' : 'Complete: ') + esc(t.title) + '" ' +
                  '      aria-pressed="' + (isDone ? 'true' : 'false') + '">' +
                  Cadence.icons.get('check', 12, 3) +
                  '    </button>' +
                  '    <button type="button" class="board-card-title" data-action="edit-task" data-task-id="' + esc(t.id) + '">' +
                  esc(t.title) +
                  '    </button>' +
                  '  </div>' +
                  (t.description ? '<p class="board-card-desc">' + esc(t.description) + '</p>' : '') +
                  '  <div class="board-card-footer">' +
                  '    <div class="board-card-badges">' +
                  renderPriorityBadge(t.priority) +
                  renderCategoryBadge(cat) +
                  renderSubtasksBadge(t) +
                  '    </div>' +
                  renderDueBadge(t) +
                  '  </div>' +
                  '</article>'
                );
              })
              .join('')
          : '<div class="board-empty-hint">Drop a task here</div>';

      return (
        '<section class="board-column" data-drop-status="' + esc(st.id) + '" aria-label="' + esc(st.label) + ' column">' +
        '  <div class="board-col-header">' +
        '    <h2 class="board-col-title">' +
        '      <span class="status-dot" style="background:' + esc(st.dotColor) + ';"></span>' +
        '      <span>' + esc(st.label) + '</span>' +
        '    </h2>' +
        '    <span class="task-group-count">' + colTasks.length + '</span>' +
        '  </div>' +
        '  <div class="board-col-cards">' + cardsHTML + '</div>' +
        '  <button type="button" class="board-add-btn" data-action="open-new-task" data-default-status="' + esc(st.id) + '">' +
        Cadence.icons.get('plus', 13, 2.3) + ' Add task' +
        '  </button>' +
        '</section>'
      );
    }).join('');

    return '<div class="board-grid">' + columns + '</div>';
  }

  /* ---- Master Render Entry ---- */
  render.update = function (state) {
    const summary = Cadence.stats.computeSummary(state.tasks, state.categories);
    const mainEl = document.getElementById('main-content');

    // Compute tasks belonging to current view before facet filters (for accurate status pill counts)
    const viewOnlyUI = {
      activeView: state.ui.activeView,
      selectedCategoryId: state.ui.selectedCategoryId,
      search: state.ui.search,
      filters: { status: 'all', priority: 'all', categoryId: 'all', due: 'all' }
    };
    const viewTasks = Cadence.stats.filterTasks(state.tasks, state.categories, viewOnlyUI);
    const filtered = Cadence.stats.filterTasks(state.tasks, state.categories, state.ui);
    const sorted = Cadence.stats.sortTasks(filtered, state.preferences.sortBy);

    renderSidebar(state, summary);
    renderTopbar(state, sorted.length);

    if (!mainEl) return;

    if (state.ui.activeView === 'overview') {
      mainEl.innerHTML = renderOverview(state, summary);
      return;
    }

    const useBoard = state.preferences.layout === 'board' && state.ui.activeView !== 'completed';
    const quickAddPlaceholder =
      state.ui.activeView === 'today'
        ? 'Add a task due today and press Enter…'
        : state.ui.activeView === 'upcoming'
          ? 'Add a task for tomorrow and press Enter…'
          : 'Add a task and press Enter…';

    const quickAddHTML =
      state.ui.activeView === 'completed'
        ? ''
        : renderQuickAddBar(state, quickAddPlaceholder);

    const contentHTML = useBoard
      ? sorted.length === 0 && Cadence.store.hasActiveFilters()
        ? renderEmptyState(state)
        : renderBoardView(sorted, state)
      : renderListView(sorted, state);

    mainEl.innerHTML = quickAddHTML + renderToolbar(state, summary, viewTasks) + contentHTML;
  };
})(window);
