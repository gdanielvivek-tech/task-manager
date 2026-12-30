/* ==========================================================================
   Cadence — Accessible Toast Queue with Undo Action Support
   ========================================================================== */

(function (global) {
  'use strict';

  const Cadence = (global.Cadence = global.Cadence || {});
  const toast = (Cadence.toast = {});

  const MAX_TOASTS = 4;

  function getContainer() {
    return document.getElementById('toast-container');
  }

  function dismiss(el) {
    if (!el || !el.parentNode) return;
    if (el._timer) {
      clearTimeout(el._timer);
      el._timer = null;
    }
    el.style.opacity = '0';
    el.style.transform = 'translateY(8px) scale(0.97)';
    el.style.transition = 'opacity 140ms ease, transform 140ms ease';
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 150);
  }

  /**
   * Displays a toast notification.
   * options: { type: 'info'|'success'|'warning'|'error', duration: ms, actionLabel: string, onAction: fn }
   */
  toast.show = function (message, options) {
    const container = getContainer();
    if (!container) return;

    const opts = options || {};
    const type = opts.type || 'info';
    const duration = typeof opts.duration === 'number' ? opts.duration : opts.onAction ? 5500 : 3400;

    while (container.children.length >= MAX_TOASTS) {
      container.removeChild(container.firstElementChild);
    }

    const el = document.createElement('div');
    el.className = 'toast is-' + type;
    el.setAttribute('role', type === 'error' ? 'alert' : 'status');

    const msgSpan = document.createElement('span');
    msgSpan.textContent = String(message || '');
    el.appendChild(msgSpan);

    const actions = document.createElement('div');
    actions.className = 'toast-actions';

    if (opts.actionLabel && typeof opts.onAction === 'function') {
      const actionBtn = document.createElement('button');
      actionBtn.type = 'button';
      actionBtn.className = 'toast-undo';
      actionBtn.textContent = opts.actionLabel;
      actionBtn.addEventListener('click', function () {
        try {
          opts.onAction();
        } finally {
          dismiss(el);
        }
      });
      actions.appendChild(actionBtn);
    }

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'toast-close';
    closeBtn.setAttribute('aria-label', 'Dismiss notification');
    closeBtn.innerHTML = Cadence.icons ? Cadence.icons.get('x', 14, 2.2) : '&times;';
    closeBtn.addEventListener('click', function () {
      dismiss(el);
    });
    actions.appendChild(closeBtn);

    el.appendChild(actions);
    container.appendChild(el);

    if (duration > 0) {
      el._timer = setTimeout(function () {
        dismiss(el);
      }, duration);
    }
  };
})(window);
