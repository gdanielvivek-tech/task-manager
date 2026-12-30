/* ==========================================================================
   Cadence — Accessible Modal Engine (Focus Trap, Esc, Focus Restore)
   ========================================================================== */

(function (global) {
  'use strict';

  const Cadence = (global.Cadence = global.Cadence || {});
  const modal = (Cadence.modal = {});

  let activeOverlay = null;
  let lastFocused = null;
  let onCloseCallback = null;

  const FOCUSABLE_SELECTOR = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled]):not([type="hidden"])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])'
  ].join(', ');

  function getRoot() {
    return document.getElementById('modal-root');
  }

  function handleKeydown(e) {
    if (!activeOverlay) return;

    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      modal.close();
      return;
    }

    if (e.key === 'Tab') {
      const dialog = activeOverlay.querySelector('.modal-dialog');
      if (!dialog) return;
      const focusable = Array.prototype.slice
        .call(dialog.querySelectorAll(FOCUSABLE_SELECTOR))
        .filter(function (el) {
          return el.offsetParent !== null || el === document.activeElement;
        });

      if (focusable.length === 0) {
        e.preventDefault();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (e.shiftKey) {
        if (document.activeElement === first || !dialog.contains(document.activeElement)) {
          e.preventDefault();
          last.focus();
        }
      } else if (document.activeElement === last || !dialog.contains(document.activeElement)) {
        e.preventDefault();
        first.focus();
      }
    }
  }

  modal.isOpen = function () {
    return Boolean(activeOverlay);
  };

  modal.close = function () {
    if (!activeOverlay) return;
    document.removeEventListener('keydown', handleKeydown, true);
    const root = getRoot();
    if (root) root.innerHTML = '';
    activeOverlay = null;
    document.body.style.overflow = '';

    const cb = onCloseCallback;
    onCloseCallback = null;
    if (typeof cb === 'function') cb();

    if (lastFocused && typeof lastFocused.focus === 'function' && document.contains(lastFocused)) {
      try {
        lastFocused.focus();
      } catch (err) {
        // Ignore focus errors
      }
    }
    lastFocused = null;
  };

  /**
   * Opens an accessible modal dialog.
   * options: { title, bodyHTML, footerHTML, size: 'md'|'sm', initialFocus, onMount(dialogEl), onClose }
   */
  modal.open = function (options) {
    const root = getRoot();
    if (!root) return null;

    // Close existing modal without losing original trigger if already open
    const preserveFocus = activeOverlay ? lastFocused : document.activeElement;
    if (activeOverlay) {
      document.removeEventListener('keydown', handleKeydown, true);
      root.innerHTML = '';
      activeOverlay = null;
      onCloseCallback = null;
    }

    lastFocused = preserveFocus;
    onCloseCallback = options.onClose || null;

    const titleId = 'modal-title-' + Date.now().toString(36);
    const sizeClass = options.size === 'sm' ? ' is-sm' : '';
    const safeTitle = Cadence.utils.escapeHTML(options.title || 'Dialog');

    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.innerHTML =
      '<div class="modal-dialog' + sizeClass + '" role="dialog" aria-modal="true" aria-labelledby="' + titleId + '">' +
      '  <div class="modal-header">' +
      '    <h2 id="' + titleId + '" class="modal-title">' + safeTitle + '</h2>' +
      '    <button type="button" class="icon-btn" data-modal-close aria-label="Close dialog">' +
      Cadence.icons.get('x', 17, 2.2) +
      '    </button>' +
      '  </div>' +
      '  <div class="modal-body">' + (options.bodyHTML || '') + '</div>' +
      (options.footerHTML ? '<div class="modal-footer">' + options.footerHTML + '</div>' : '') +
      '</div>';

    // Close when clicking backdrop directly
    overlay.addEventListener('mousedown', function (e) {
      if (e.target === overlay) modal.close();
    });

    overlay.addEventListener('click', function (e) {
      const closeBtn = e.target.closest('[data-modal-close]');
      if (closeBtn) modal.close();
    });

    root.appendChild(overlay);
    activeOverlay = overlay;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', handleKeydown, true);

    const dialog = overlay.querySelector('.modal-dialog');
    if (typeof options.onMount === 'function') {
      options.onMount(dialog);
    }

    requestAnimationFrame(function () {
      if (!activeOverlay) return;
      let target = null;
      if (options.initialFocus) {
        target = dialog.querySelector(options.initialFocus);
      }
      if (!target) {
        target = dialog.querySelector(FOCUSABLE_SELECTOR);
      }
      if (target && typeof target.focus === 'function') {
        target.focus();
      }
    });

    return dialog;
  };

  /**
   * Opens a clean confirmation modal.
   * options: { title, message, confirmLabel, cancelLabel, tone: 'danger'|'primary', onConfirm }
   */
  modal.confirm = function (options) {
    const opts = options || {};
    const confirmClass = opts.tone === 'danger' ? 'btn-danger' : 'btn-primary';
    const confirmLabel = Cadence.utils.escapeHTML(opts.confirmLabel || 'Confirm');
    const cancelLabel = Cadence.utils.escapeHTML(opts.cancelLabel || 'Cancel');

    modal.open({
      title: opts.title || 'Confirm action',
      size: 'sm',
      bodyHTML:
        '<p style="font-size: var(--text-sm); color: var(--text-secondary); line-height: 1.55;">' +
        Cadence.utils.escapeHTML(opts.message || 'Are you sure you want to continue?') +
        '</p>',
      footerHTML:
        '<div class="modal-footer-right">' +
        '  <button type="button" class="btn btn-secondary" data-modal-close>' + cancelLabel + '</button>' +
        '  <button type="button" class="btn ' + confirmClass + '" data-confirm-yes>' + confirmLabel + '</button>' +
        '</div>',
      initialFocus: '[data-confirm-yes]',
      onMount: function (dialog) {
        const yesBtn = dialog.querySelector('[data-confirm-yes]');
        if (yesBtn) {
          yesBtn.addEventListener('click', function () {
            modal.close();
            if (typeof opts.onConfirm === 'function') opts.onConfirm();
          });
        }
      }
    });
  };
})(window);
