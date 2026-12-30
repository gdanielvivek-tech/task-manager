/* ==========================================================================
   Cadence — Pure SVG Charts (Completion Ring & Breakdown Bars)
   ========================================================================== */

(function (global) {
  'use strict';

  const Cadence = (global.Cadence = global.Cadence || {});
  const charts = (Cadence.charts = {});
  const esc = Cadence.utils.escapeHTML;

  /**
   * Renders the Overview completion rate card with an SVG donut ring.
   */
  charts.renderCompletionCard = function (summary) {
    const radius = 45;
    const circumference = 2 * Math.PI * radius;
    const clamped = Math.max(0, Math.min(100, summary.completionRate || 0));
    const offset = circumference - (clamped / 100) * circumference;

    return (
      '<section class="card" aria-label="Completion progress">' +
      '  <div class="card-header">' +
      '    <div>' +
      '      <h2 class="card-title">Completion rate</h2>' +
      '      <p class="card-subtitle">' + summary.done + ' of ' + summary.total + ' total tasks completed</p>' +
      '    </div>' +
      '    <button type="button" class="btn btn-ghost btn-sm" data-action="nav-view" data-view="completed">' +
      '      View archive ' + Cadence.icons.get('arrowRight', 13, 2.2) +
      '    </button>' +
      '  </div>' +
      '  <div class="card-body">' +
      '    <div class="completion-summary">' +
      '      <div class="ring-wrap" role="img" aria-label="' + clamped + ' percent of tasks completed">' +
      '        <svg class="ring-svg" viewBox="0 0 112 112">' +
      '          <circle class="ring-track" cx="56" cy="56" r="' + radius + '" />' +
      '          <circle class="ring-progress" cx="56" cy="56" r="' + radius + '" ' +
      '            stroke-dasharray="' + circumference.toFixed(2) + '" ' +
      '            stroke-dashoffset="' + offset.toFixed(2) + '" />' +
      '        </svg>' +
      '        <div class="ring-center">' +
      '          <span class="ring-percent">' + clamped + '%</span>' +
      '          <span class="ring-caption">done</span>' +
      '        </div>' +
      '      </div>' +
      '      <div class="completion-stats">' +
      '        <div class="mini-stat">' +
      '          <span class="mini-stat-label"><span class="status-dot" style="background: var(--status-todo);"></span>To Do</span>' +
      '          <span class="mini-stat-val">' + summary.todo + '</span>' +
      '        </div>' +
      '        <div class="mini-stat">' +
      '          <span class="mini-stat-label"><span class="status-dot" style="background: var(--status-progress);"></span>In Progress</span>' +
      '          <span class="mini-stat-val">' + summary.inProgress + '</span>' +
      '        </div>' +
      '        <div class="mini-stat">' +
      '          <span class="mini-stat-label"><span class="status-dot" style="background: var(--status-review);"></span>In Review</span>' +
      '          <span class="mini-stat-val">' + summary.inReview + '</span>' +
      '        </div>' +
      '        <div class="mini-stat">' +
      '          <span class="mini-stat-label"><span class="status-dot" style="background: var(--status-done);"></span>Last 7 days</span>' +
      '          <span class="mini-stat-val">' + summary.completedThisWeek + '</span>' +
      '        </div>' +
      '      </div>' +
      '    </div>' +
      '  </div>' +
      '</section>'
    );
  };

  /**
   * Renders active task distribution by priority.
   */
  charts.renderPriorityBreakdown = function (summary) {
    const activeTotal = summary.active;
    const rows = Cadence.PRIORITIES.map(function (p) {
      const count = summary.byPriority[p.id] || 0;
      const pct = activeTotal > 0 ? Math.round((count / activeTotal) * 100) : 0;
      return (
        '<div class="breakdown-row">' +
        '  <div class="breakdown-meta">' +
        '    <span class="breakdown-label">' +
        '      <span class="status-dot" style="background:' + esc(p.color) + ';"></span>' +
        '      ' + esc(p.label) +
        '    </span>' +
        '    <span class="breakdown-value">' + count + ' (' + pct + '%)</span>' +
        '  </div>' +
        '  <div class="progress-track">' +
        '    <div class="progress-fill" style="width:' + pct + '%; background:' + esc(p.color) + ';"></div>' +
        '  </div>' +
        '</div>'
      );
    }).join('');

    return (
      '<section class="card" aria-label="Active tasks by priority">' +
      '  <div class="card-header">' +
      '    <div>' +
      '      <h2 class="card-title">Priority mix</h2>' +
      '      <p class="card-subtitle">' + activeTotal + ' open ' + (activeTotal === 1 ? 'task' : 'tasks') + '</p>' +
      '    </div>' +
      '  </div>' +
      '  <div class="card-body">' +
      '    <div class="breakdown-list">' + rows + '</div>' +
      '  </div>' +
      '</section>'
    );
  };

  /**
   * Renders completion progress breakdown by category.
   */
  charts.renderCategoryBreakdown = function (summary) {
    const cats = summary.categories || [];
    const maxTotal = cats.reduce(function (m, c) { return Math.max(m, c.total); }, 0);

    const body =
      cats.length === 0
        ? '<p style="font-size: var(--text-xs); color: var(--text-muted);">No categories yet.</p>'
        : '<div class="breakdown-list">' +
          cats
            .map(function (c) {
              const widthPct = maxTotal > 0 ? Math.round((c.total / maxTotal) * 100) : 0;
              const safeColor = Cadence.utils.sanitizeColor(c.color);
              return (
                '<div class="breakdown-row">' +
                '  <div class="breakdown-meta">' +
                '    <button type="button" class="breakdown-label" data-action="nav-category" data-category-id="' + esc(c.id) + '" style="text-align:left;">' +
                '      <span class="status-dot" style="background:' + safeColor + ';"></span>' +
                '      ' + esc(c.name) +
                '    </button>' +
                '    <span class="breakdown-value">' + c.done + '/' + c.total + ' done</span>' +
                '  </div>' +
                '  <div class="progress-track">' +
                '    <div class="progress-fill" style="width:' + widthPct + '%; background:' + safeColor + ';"></div>' +
                '  </div>' +
                '</div>'
              );
            })
            .join('') +
          '</div>';

    return (
      '<section class="card" aria-label="Tasks by category">' +
      '  <div class="card-header">' +
      '    <div>' +
      '      <h2 class="card-title">By category</h2>' +
      '      <p class="card-subtitle">Completion across lists</p>' +
      '    </div>' +
      '    <button type="button" class="btn btn-ghost btn-sm" data-action="open-categories">Manage</button>' +
      '  </div>' +
      '  <div class="card-body">' + body + '</div>' +
      '</section>'
    );
  };
})(window);
