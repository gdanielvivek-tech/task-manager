/* ==========================================================================
   Cadence — Inline SVG Icon & Empty-State Illustration Registry
   ========================================================================== */

(function (global) {
  'use strict';

  const Cadence = (global.Cadence = global.Cadence || {});
  const icons = (Cadence.icons = {});

  const PATHS = {
    dashboard: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/>',
    inbox: '<polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
    moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
    checkCircle: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    edit: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>',
    trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    alert: '<path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
    tag: '<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/>',
    layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
    listChecks: '<path d="m3 17 2 2 4-4"/><path d="m3 7 2 2 4-4"/><path d="M13 6h8M13 12h8M13 18h8"/>',
    keyboard: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M6 8h.01M10 8h.01M14 8h.01M18 8h.01M8 12h.01M12 12h.01M16 12h.01M7 16h10"/>',
    database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
    rotateCcw: '<polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/>',
    arrowRight: '<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>',
    zap: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    folder: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>'
  };

  icons.get = function (name, size, strokeWidth) {
    const body = PATHS[name] || '';
    const sz = size || 16;
    const sw = strokeWidth || 2;
    return (
      '<svg width="' + sz + '" height="' + sz + '" viewBox="0 0 24 24" fill="none" ' +
      'stroke="currentColor" stroke-width="' + sw + '" stroke-linecap="round" ' +
      'stroke-linejoin="round" aria-hidden="true">' + body + '</svg>'
    );
  };

  icons.emptyState = function (kind) {
    if (kind === 'today_clear') {
      return (
        '<svg class="empty-illustration" viewBox="0 0 80 80" fill="none" aria-hidden="true">' +
        '<circle cx="40" cy="40" r="30" fill="currentColor" opacity="0.1"/>' +
        '<circle cx="40" cy="40" r="18" fill="currentColor" opacity="0.16"/>' +
        '<path d="M31 40.5l6.2 6.2L50 34" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>' +
        '</svg>'
      );
    }
    if (kind === 'filtered') {
      return (
        '<svg class="empty-illustration" viewBox="0 0 80 80" fill="none" aria-hidden="true">' +
        '<circle cx="40" cy="40" r="30" fill="currentColor" opacity="0.09"/>' +
        '<circle cx="36" cy="36" r="14" stroke="currentColor" stroke-width="3.2"/>' +
        '<path d="M46.5 46.5L56 56" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/>' +
        '<path d="M31 36h10" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" opacity="0.6"/>' +
        '</svg>'
      );
    }
    if (kind === 'completed') {
      return (
        '<svg class="empty-illustration" viewBox="0 0 80 80" fill="none" aria-hidden="true">' +
        '<rect x="16" y="18" width="48" height="44" rx="10" fill="currentColor" opacity="0.1"/>' +
        '<rect x="24" y="28" width="32" height="5" rx="2.5" fill="currentColor" opacity="0.35"/>' +
        '<rect x="24" y="39" width="22" height="5" rx="2.5" fill="currentColor" opacity="0.25"/>' +
        '<circle cx="52" cy="50" r="11" fill="currentColor" opacity="0.22"/>' +
        '<path d="M47 50l3.2 3.2L57 46.5" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>' +
        '</svg>'
      );
    }
    return (
      '<svg class="empty-illustration" viewBox="0 0 80 80" fill="none" aria-hidden="true">' +
      '<rect x="14" y="18" width="52" height="44" rx="10" fill="currentColor" opacity="0.1"/>' +
      '<rect x="24" y="30" width="32" height="4.5" rx="2.25" fill="currentColor" opacity="0.45"/>' +
      '<rect x="24" y="40" width="24" height="4.5" rx="2.25" fill="currentColor" opacity="0.3"/>' +
      '<rect x="24" y="50" width="16" height="4.5" rx="2.25" fill="currentColor" opacity="0.2"/>' +
      '<circle cx="56" cy="24" r="9" fill="currentColor" opacity="0.2"/>' +
      '<path d="M56 20v8M52 24h8" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>' +
      '</svg>'
    );
  };
})(window);
