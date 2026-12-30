/* ==========================================================================
   Cadence — Utility Helpers (Dates, Formatting, Escaping, IDs)
   ========================================================================== */

(function (global) {
  'use strict';

  const Cadence = (global.Cadence = global.Cadence || {});
  const utils = (Cadence.utils = {});

  /**
   * Generates a collision-resistant short identifier.
   */
  utils.uid = function (prefix) {
    const p = prefix || 'id';
    const timePart = Date.now().toString(36);
    let randPart = '';
    if (global.crypto && typeof global.crypto.getRandomValues === 'function') {
      const buf = new Uint32Array(1);
      global.crypto.getRandomValues(buf);
      randPart = buf[0].toString(36);
    } else {
      randPart = Math.random().toString(36).slice(2, 9);
    }
    return p + '_' + timePart + '_' + randPart;
  };

  /**
   * Escapes text safely for interpolation into HTML strings.
   */
  utils.escapeHTML = function (value) {
    if (value === null || value === undefined) return '';
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };

  /**
   * Deep-clones plain JSON-compatible data safely.
   */
  utils.clone = function (obj) {
    return JSON.parse(JSON.stringify(obj));
  };

  /**
   * Debounces a callback.
   */
  utils.debounce = function (fn, delay) {
    let timer = null;
    return function () {
      const ctx = this;
      const args = arguments;
      clearTimeout(timer);
      timer = setTimeout(function () {
        fn.apply(ctx, args);
      }, delay);
    };
  };

  /**
   * Returns today's local date as YYYY-MM-DD.
   */
  utils.getTodayISO = function () {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + d;
  };

  /**
   * Returns local date offset by days as YYYY-MM-DD.
   */
  utils.addDaysISO = function (days) {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() + days);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  };

  /**
   * Checks whether a string is a valid YYYY-MM-DD calendar date.
   */
  utils.isValidDateISO = function (str) {
    if (typeof str !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(str)) return false;
    const parts = str.split('-').map(Number);
    const dt = new Date(parts[0], parts[1] - 1, parts[2]);
    return (
      dt.getFullYear() === parts[0] &&
      dt.getMonth() === parts[1] - 1 &&
      dt.getDate() === parts[2]
    );
  };

  /**
   * Computes signed calendar day difference (target - today).
   * Negative => overdue, 0 => today, 1 => tomorrow.
   */
  utils.diffDaysFromToday = function (dateISO) {
    if (!dateISO || !utils.isValidDateISO(dateISO)) return null;
    const todayParts = utils.getTodayISO().split('-').map(Number);
    const targetParts = dateISO.split('-').map(Number);
    const todayUTC = Date.UTC(todayParts[0], todayParts[1] - 1, todayParts[2]);
    const targetUTC = Date.UTC(targetParts[0], targetParts[1] - 1, targetParts[2]);
    return Math.round((targetUTC - todayUTC) / 86400000);
  };

  /**
   * Returns true if task is overdue (past due and not completed).
   */
  utils.isOverdue = function (task) {
    if (!task || !task.dueDate || task.status === 'done') return false;
    const diff = utils.diffDaysFromToday(task.dueDate);
    return diff !== null && diff < 0;
  };

  /**
   * Returns smart display label + semantic tone for a due date.
   */
  utils.formatDueDate = function (dateISO, isDone) {
    if (!dateISO || !utils.isValidDateISO(dateISO)) return null;
    const diff = utils.diffDaysFromToday(dateISO);
    const parts = dateISO.split('-').map(Number);
    const dt = new Date(parts[0], parts[1] - 1, parts[2]);
    const sameYear = dt.getFullYear() === new Date().getFullYear();

    const shortDate = dt.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: sameYear ? undefined : 'numeric'
    });

    if (isDone) {
      return { label: shortDate, tone: 'neutral', diff: diff };
    }
    if (diff < -1) {
      return { label: 'Overdue · ' + Math.abs(diff) + 'd ago', tone: 'overdue', diff: diff };
    }
    if (diff === -1) {
      return { label: 'Overdue · Yesterday', tone: 'overdue', diff: diff };
    }
    if (diff === 0) {
      return { label: 'Today', tone: 'today', diff: diff };
    }
    if (diff === 1) {
      return { label: 'Tomorrow', tone: 'tomorrow', diff: diff };
    }
    if (diff <= 6) {
      const weekday = dt.toLocaleDateString(undefined, { weekday: 'short' });
      return { label: weekday + ', ' + shortDate, tone: 'neutral', diff: diff };
    }
    return { label: shortDate, tone: 'neutral', diff: diff };
  };

  /**
   * Formats an ISO timestamp as a friendly short date.
   */
  utils.formatTimestamp = function (iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: d.getFullYear() === new Date().getFullYear() ? undefined : 'numeric'
    });
  };

  /**
   * Returns contextual greeting based on local hour.
   */
  utils.getGreeting = function () {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  /**
   * Formats today's full readable date for the overview header.
   */
  utils.formatTodayHeading = function () {
    return new Date().toLocaleDateString(undefined, {
      weekday: 'long',
      month: 'long',
      day: 'numeric'
    });
  };

  /**
   * Parses comma-separated tag text into unique, normalized tags.
   */
  utils.parseTags = function (input) {
    if (!input) return [];
    const seen = new Set();
    return String(input)
      .split(',')
      .map(function (t) {
        return t.trim().toLowerCase().replace(/\s+/g, '-');
      })
      .filter(function (t) {
        if (!t || seen.has(t)) return false;
        seen.add(t);
        return true;
      })
      .slice(0, Cadence.LIMITS.TAGS_COUNT_MAX);
  };

  /**
   * Validates safe hex color values before placing them into inline styles.
   */
  utils.sanitizeColor = function (color, fallback) {
    if (typeof color === 'string' && /^#[0-9a-fA-F]{6}$/.test(color.trim())) {
      return color.trim().toLowerCase();
    }
    return fallback || '#4f46e5';
  };
})(window);
