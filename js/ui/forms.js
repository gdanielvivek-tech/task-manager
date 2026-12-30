/* ==========================================================================
   Cadence — Modals & Forms (Task Editor, Categories, Shortcuts, Data Backup)
   ========================================================================== */

(function (global) {
  'use strict';

  const Cadence = (global.Cadence = global.Cadence || {});
  const forms = (Cadence.forms = {});
  const esc = Cadence.utils.escapeHTML;

  function renderFieldError(id, msg) {
    return (
      '<p id="' + id + '" class="form-error' + (msg ? '' : ' hidden') + '" role="alert">' +
      esc(msg || '') +
      '</p>'
    );
  }

  /* ---- Task Create / Edit Modal ---- */
  forms.openTaskModal = function (options) {
    const opts = options || {};
    const state = Cadence.store.getState();
    const editingTask = opts.taskId ? Cadence.store.getTaskById(opts.taskId) : null;
    const isEdit = Boolean(editingTask);

    const defaultDue = editingTask
      ? editingTask.dueDate || ''
      : opts.defaultDueDate !== undefined
        ? opts.defaultDueDate
        : state.ui.activeView === 'today'
          ? Cadence.utils.getTodayISO()
          : state.ui.activeView === 'upcoming'
            ? Cadence.utils.addDaysISO(1)
            : '';

    const defaultCategoryId = editingTask
      ? editingTask.categoryId
      : state.ui.activeView === 'category' && state.ui.selectedCategoryId
        ? state.ui.selectedCategoryId
        : state.categories[0]
          ? state.categories[0].id
          : '';

    const defaultStatus = editingTask ? editingTask.status : opts.defaultStatus || 'todo';
    const defaultPriority = editingTask ? editingTask.priority : 'medium';
    const defaultTags = editingTask && editingTask.tags ? editingTask.tags.join(', ') : '';

    // Working copy of subtasks inside the modal
    let subtasks = editingTask && Array.isArray(editingTask.subtasks)
      ? Cadence.utils.clone(editingTask.subtasks)
      : [];

    const priorityRadios = Cadence.PRIORITIES.slice()
      .reverse()
      .map(function (p) {
        const checked = p.id === defaultPriority ? ' checked' : '';
        return (
          '<div class="priority-option">' +
          '  <input type="radio" id="tf-pri-' + p.id + '" name="priority" value="' + p.id + '"' + checked + '>' +
          '  <label for="tf-pri-' + p.id + '" data-level="' + p.id + '">' +
          '    <span class="status-dot" style="background:' + esc(p.color) + ';"></span>' +
          '    <span>' + esc(p.label) + '</span>' +
          '  </label>' +
          '</div>'
        );
      })
      .join('');

    const statusOptions = Cadence.STATUSES.map(function (s) {
      return '<option value="' + esc(s.id) + '"' + (s.id === defaultStatus ? ' selected' : '') + '>' + esc(s.label) + '</option>';
    }).join('');

    const categoryOptions = state.categories
      .map(function (c) {
        return '<option value="' + esc(c.id) + '"' + (c.id === defaultCategoryId ? ' selected' : '') + '>' + esc(c.name) + '</option>';
      })
      .join('');

    const bodyHTML =
      '<form id="task-editor-form" novalidate style="display:flex; flex-direction:column; gap:15px;">' +
      '  <div class="form-field">' +
      '    <div class="form-label-row">' +
      '      <label class="form-label" for="tf-title">Title<span class="form-required">*</span></label>' +
      '      <span id="tf-title-counter" class="form-counter">0/' + Cadence.LIMITS.TITLE_MAX + '</span>' +
      '    </div>' +
      '    <input id="tf-title" name="title" type="text" class="form-input" maxlength="' + Cadence.LIMITS.TITLE_MAX + '" ' +
      '      placeholder="e.g. Finalize Q1 launch checklist" value="' + esc(editingTask ? editingTask.title : '') + '" ' +
      '      aria-describedby="tf-title-err">' +
      renderFieldError('tf-title-err', '') +
      '  </div>' +

      '  <div class="form-field">' +
      '    <div class="form-label-row">' +
      '      <label class="form-label" for="tf-desc">Description</label>' +
      '      <span id="tf-desc-counter" class="form-counter">0/' + Cadence.LIMITS.DESC_MAX + '</span>' +
      '    </div>' +
      '    <textarea id="tf-desc" name="description" class="form-textarea" maxlength="' + Cadence.LIMITS.DESC_MAX + '" ' +
      '      placeholder="Add context, links, or acceptance criteria…" aria-describedby="tf-desc-err">' +
      esc(editingTask ? editingTask.description || '' : '') +
      '</textarea>' +
      renderFieldError('tf-desc-err', '') +
      '  </div>' +

      '  <fieldset class="form-field" style="border:0; padding:0; margin:0;">' +
      '    <legend class="form-label" style="margin-bottom:6px;">Priority</legend>' +
      '    <div class="priority-group">' + priorityRadios + '</div>' +
      '  </fieldset>' +

      '  <div class="form-row">' +
      '    <div class="form-field">' +
      '      <label class="form-label" for="tf-status">Status</label>' +
      '      <select id="tf-status" name="status" class="form-select">' + statusOptions + '</select>' +
      '    </div>' +
      '    <div class="form-field">' +
      '      <label class="form-label" for="tf-category">Category</label>' +
      '      <select id="tf-category" name="categoryId" class="form-select">' + categoryOptions + '</select>' +
      '    </div>' +
      '  </div>' +

      '  <div class="form-field">' +
      '    <div class="form-label-row">' +
      '      <label class="form-label" for="tf-due">Due date</label>' +
      '      <div class="date-presets">' +
      '        <button type="button" class="preset-chip" data-due-offset="0">Today</button>' +
      '        <button type="button" class="preset-chip" data-due-offset="1">Tomorrow</button>' +
      '        <button type="button" class="preset-chip" data-due-offset="3">+3 Days</button>' +
      '        <button type="button" class="preset-chip" data-due-offset="7">Next Week</button>' +
      '        <button type="button" class="preset-chip" data-due-clear>Clear</button>' +
      '      </div>' +
      '    </div>' +
      '    <input id="tf-due" name="dueDate" type="date" class="form-input" value="' + esc(defaultDue) + '" aria-describedby="tf-due-err">' +
      renderFieldError('tf-due-err', '') +
      '  </div>' +

      '  <div class="form-field">' +
      '    <label class="form-label" for="tf-tags">Tags</label>' +
      '    <input id="tf-tags" name="tags" type="text" class="form-input" placeholder="e.g. planning, q1, design" value="' + esc(defaultTags) + '">' +
      '    <span class="form-hint">Comma-separated, up to ' + Cadence.LIMITS.TAGS_COUNT_MAX + ' tags.</span>' +
      '  </div>' +

      '  <div class="form-field">' +
      '    <div class="form-label-row">' +
      '      <label class="form-label" for="tf-subtask-input">Subtasks</label>' +
      '      <span id="tf-subtask-count" class="form-counter">0</span>' +
      '    </div>' +
      '    <div class="subtask-editor">' +
      '      <div id="tf-subtask-list" class="subtask-list"></div>' +
      '      <div class="subtask-add-row">' +
      '        <input id="tf-subtask-input" type="text" class="form-input" maxlength="' + Cadence.LIMITS.SUBTASK_MAX + '" placeholder="Add a checklist item…">' +
      '        <button type="button" id="tf-subtask-add-btn" class="btn btn-secondary">Add</button>' +
      '      </div>' +
      '    </div>' +
      '  </div>' +
      '</form>';

    const footerHTML =
      (isEdit
        ? '<button type="button" class="btn btn-danger-ghost btn-sm" data-task-delete>' +
          Cadence.icons.get('trash', 14, 2) + ' Delete</button>'
        : '<span></span>') +
      '<div class="modal-footer-right">' +
      '  <button type="button" class="btn btn-secondary" data-modal-close>Cancel</button>' +
      '  <button type="submit" form="task-editor-form" class="btn btn-primary">' + (isEdit ? 'Save changes' : 'Create task') + '</button>' +
      '</div>';

    Cadence.modal.open({
      title: isEdit ? 'Edit task' : 'New task',
      bodyHTML: bodyHTML,
      footerHTML: footerHTML,
      initialFocus: '#tf-title',
      onMount: function (dialog) {
        const form = dialog.querySelector('#task-editor-form');
        const titleInput = dialog.querySelector('#tf-title');
        const titleCounter = dialog.querySelector('#tf-title-counter');
        const descInput = dialog.querySelector('#tf-desc');
        const descCounter = dialog.querySelector('#tf-desc-counter');
        const dueInput = dialog.querySelector('#tf-due');
        const subInput = dialog.querySelector('#tf-subtask-input');
        const subAddBtn = dialog.querySelector('#tf-subtask-add-btn');
        const subListEl = dialog.querySelector('#tf-subtask-list');
        const subCountEl = dialog.querySelector('#tf-subtask-count');

        function updateCounters() {
          titleCounter.textContent = titleInput.value.length + '/' + Cadence.LIMITS.TITLE_MAX;
          descCounter.textContent = descInput.value.length + '/' + Cadence.LIMITS.DESC_MAX;
        }

        function setFieldError(inputEl, errId, message) {
          const errEl = dialog.querySelector('#' + errId);
          if (inputEl) {
            if (message) inputEl.setAttribute('aria-invalid', 'true');
            else inputEl.removeAttribute('aria-invalid');
          }
          if (errEl) {
            errEl.textContent = message || '';
            errEl.classList.toggle('hidden', !message);
          }
        }

        function renderSubtasks() {
          const doneCount = subtasks.filter(function (s) { return s.completed; }).length;
          subCountEl.textContent = subtasks.length > 0 ? doneCount + '/' + subtasks.length + ' done' : '0 items';

          if (subtasks.length === 0) {
            subListEl.innerHTML = '';
            return;
          }

          subListEl.innerHTML = subtasks
            .map(function (s, idx) {
              return (
                '<div class="subtask-item' + (s.completed ? ' is-done' : '') + '">' +
                '  <input type="checkbox" data-sub-toggle="' + idx + '"' + (s.completed ? ' checked' : '') + ' aria-label="Toggle subtask ' + esc(s.title) + '">' +
                '  <span class="subtask-item-title">' + esc(s.title) + '</span>' +
                '  <button type="button" class="icon-btn is-danger" data-sub-remove="' + idx + '" aria-label="Remove subtask ' + esc(s.title) + '">' +
                Cadence.icons.get('x', 13, 2.2) +
                '  </button>' +
                '</div>'
              );
            })
            .join('');
        }

        function addSubtaskFromInput() {
          const text = subInput.value.trim();
          if (!text) return;
          if (subtasks.length >= Cadence.LIMITS.SUBTASKS_COUNT_MAX) {
            Cadence.toast.show('Maximum ' + Cadence.LIMITS.SUBTASKS_COUNT_MAX + ' subtasks reached.', { type: 'warning' });
            return;
          }
          subtasks.push({
            id: Cadence.utils.uid('sub'),
            title: text.slice(0, Cadence.LIMITS.SUBTASK_MAX),
            completed: false
          });
          subInput.value = '';
          renderSubtasks();
          subInput.focus();
        }

        updateCounters();
        renderSubtasks();

        titleInput.addEventListener('input', function () {
          updateCounters();
          if (titleInput.value.trim()) setFieldError(titleInput, 'tf-title-err', '');
        });

        descInput.addEventListener('input', updateCounters);

        dialog.querySelectorAll('[data-due-offset]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            const offset = Number(btn.getAttribute('data-due-offset'));
            dueInput.value = Cadence.utils.addDaysISO(offset);
            setFieldError(dueInput, 'tf-due-err', '');
          });
        });

        const clearDueBtn = dialog.querySelector('[data-due-clear]');
        if (clearDueBtn) {
          clearDueBtn.addEventListener('click', function () {
            dueInput.value = '';
            setFieldError(dueInput, 'tf-due-err', '');
          });
        }

        subAddBtn.addEventListener('click', addSubtaskFromInput);
        subInput.addEventListener('keydown', function (e) {
          if (e.key === 'Enter') {
            e.preventDefault();
            addSubtaskFromInput();
          }
        });

        subListEl.addEventListener('change', function (e) {
          const idxStr = e.target.getAttribute('data-sub-toggle');
          if (idxStr !== null) {
            const idx = Number(idxStr);
            if (subtasks[idx]) {
              subtasks[idx].completed = e.target.checked;
              renderSubtasks();
            }
          }
        });

        subListEl.addEventListener('click', function (e) {
          const remBtn = e.target.closest('[data-sub-remove]');
          if (remBtn) {
            const idx = Number(remBtn.getAttribute('data-sub-remove'));
            subtasks.splice(idx, 1);
            renderSubtasks();
          }
        });

        const delBtn = dialog.querySelector('[data-task-delete]');
        if (delBtn && editingTask) {
          delBtn.addEventListener('click', function () {
            Cadence.modal.close();
            const removed = Cadence.store.deleteTask(editingTask.id);
            if (removed) {
              Cadence.toast.show('Task deleted.', {
                type: 'info',
                actionLabel: 'Undo',
                onAction: function () {
                  Cadence.store.restoreTaskSnapshot(removed);
                }
              });
            }
          });
        }

        form.addEventListener('submit', function (e) {
          e.preventDefault();
          const checkedPri = form.querySelector('input[name="priority"]:checked');
          const payload = {
            title: titleInput.value,
            description: descInput.value,
            priority: checkedPri ? checkedPri.value : 'medium',
            status: form.querySelector('#tf-status').value,
            categoryId: form.querySelector('#tf-category').value,
            dueDate: dueInput.value || null,
            tags: form.querySelector('#tf-tags').value,
            subtasks: subtasks
          };

          const result = isEdit
            ? Cadence.store.updateTask(editingTask.id, payload)
            : Cadence.store.addTask(payload);

          if (!result.ok) {
            const errs = result.errors || {};
            setFieldError(titleInput, 'tf-title-err', errs.title || '');
            setFieldError(descInput, 'tf-desc-err', errs.description || '');
            setFieldError(dueInput, 'tf-due-err', errs.dueDate || '');
            if (errs.title) titleInput.focus();
            else if (errs.description) descInput.focus();
            else if (errs.dueDate) dueInput.focus();
            return;
          }

          Cadence.modal.close();
          Cadence.toast.show(isEdit ? 'Task updated.' : 'Task created.', { type: 'success' });
        });
      }
    });
  };

  /* ---- Category Manager Modal ---- */
  forms.openCategoryModal = function () {
    let editingId = null;
    let selectedColor = Cadence.CATEGORY_PALETTE[0];

    function buildBodyHTML() {
      const state = Cadence.store.getState();
      const swatches = Cadence.CATEGORY_PALETTE.map(function (hex) {
        const isSel = hex === selectedColor;
        return (
          '<button type="button" class="swatch-btn' + (isSel ? ' is-selected' : '') + '" ' +
          'data-swatch="' + hex + '" style="background:' + hex + ';" aria-label="Color ' + hex + '" aria-pressed="' + (isSel ? 'true' : 'false') + '"></button>'
        );
      }).join('');

      const listHTML = state.categories
        .map(function (c) {
          const count = state.tasks.filter(function (t) { return t.categoryId === c.id; }).length;
          const safeColor = Cadence.utils.sanitizeColor(c.color);
          return (
            '<div class="category-manage-item">' +
            '  <div class="category-manage-left">' +
            '    <span class="nav-dot" style="background:' + safeColor + ';"></span>' +
            '    <span class="category-manage-name">' + esc(c.name) + '</span>' +
            '    <span class="nav-badge">' + count + '</span>' +
            '  </div>' +
            '  <div style="display:flex; align-items:center; gap:2px;">' +
            '    <button type="button" class="icon-btn" data-cat-edit="' + esc(c.id) + '" aria-label="Edit ' + esc(c.name) + '">' + Cadence.icons.get('edit', 14, 2) + '</button>' +
            '    <button type="button" class="icon-btn is-danger" data-cat-delete="' + esc(c.id) + '" ' +
            (state.categories.length <= 1 ? 'disabled title="At least one category required"' : 'aria-label="Delete ' + esc(c.name) + '"') + '>' +
            Cadence.icons.get('trash', 14, 2) +
            '    </button>' +
            '  </div>' +
            '</div>'
          );
        })
        .join('');

      return (
        '<form id="cat-form" novalidate style="display:flex; flex-direction:column; gap:12px;">' +
        '  <div class="form-field">' +
        '    <label id="cat-form-label" class="form-label" for="cat-name-input">' + (editingId ? 'Edit category' : 'New category') + '</label>' +
        '    <div style="display:flex; gap:8px;">' +
        '      <input id="cat-name-input" type="text" class="form-input" maxlength="' + Cadence.LIMITS.CATEGORY_NAME_MAX + '" placeholder="e.g. Design, Marketing…" aria-describedby="cat-name-err">' +
        '      <button type="submit" id="cat-submit-btn" class="btn btn-primary">' + (editingId ? 'Save' : 'Add') + '</button>' +
        '      <button type="button" id="cat-cancel-edit-btn" class="btn btn-ghost hidden">Cancel</button>' +
        '    </div>' +
        renderFieldError('cat-name-err', '') +
        '  </div>' +
        '  <div class="form-field">' +
        '    <span class="form-label">Color</span>' +
        '    <div id="cat-swatches" class="swatch-grid">' + swatches + '</div>' +
        '  </div>' +
        '</form>' +
        '<div style="height:1px; background: var(--border-subtle); margin: 2px 0;"></div>' +
        '<div class="form-field">' +
        '  <span class="form-label">Existing categories</span>' +
        '  <div id="cat-manage-list" class="category-manage-list">' + listHTML + '</div>' +
        '</div>'
      );
    }

    Cadence.modal.open({
      title: 'Manage categories',
      size: 'sm',
      bodyHTML: buildBodyHTML(),
      footerHTML:
        '<div class="modal-footer-right">' +
        '  <button type="button" class="btn btn-secondary" data-modal-close>Done</button>' +
        '</div>',
      initialFocus: '#cat-name-input',
      onMount: function (dialog) {
        function refresh() {
          const body = dialog.querySelector('.modal-body');
          if (!body) return;
          body.innerHTML = buildBodyHTML();
          wire();
        }

        function wire() {
          const form = dialog.querySelector('#cat-form');
          const nameInput = dialog.querySelector('#cat-name-input');
          const errEl = dialog.querySelector('#cat-name-err');
          const cancelBtn = dialog.querySelector('#cat-cancel-edit-btn');

          if (editingId) {
            const cat = Cadence.store.getCategoryById(editingId);
            if (cat) nameInput.value = cat.name;
            cancelBtn.classList.remove('hidden');
          }

          cancelBtn.addEventListener('click', function () {
            editingId = null;
            selectedColor = Cadence.CATEGORY_PALETTE[0];
            refresh();
          });

          dialog.querySelectorAll('[data-swatch]').forEach(function (btn) {
            btn.addEventListener('click', function () {
              selectedColor = btn.getAttribute('data-swatch');
              dialog.querySelectorAll('[data-swatch]').forEach(function (b) {
                const active = b.getAttribute('data-swatch') === selectedColor;
                b.classList.toggle('is-selected', active);
                b.setAttribute('aria-pressed', active ? 'true' : 'false');
              });
            });
          });

          form.addEventListener('submit', function (e) {
            e.preventDefault();
            const res = editingId
              ? Cadence.store.updateCategory(editingId, { name: nameInput.value, color: selectedColor })
              : Cadence.store.addCategory({ name: nameInput.value, color: selectedColor });

            if (!res.ok) {
              errEl.textContent = res.errors.name || 'Invalid category.';
              errEl.classList.remove('hidden');
              nameInput.setAttribute('aria-invalid', 'true');
              nameInput.focus();
              return;
            }

            Cadence.toast.show(editingId ? 'Category updated.' : 'Category added.', { type: 'success' });
            editingId = null;
            selectedColor = Cadence.CATEGORY_PALETTE[(Cadence.store.getState().categories.length) % Cadence.CATEGORY_PALETTE.length];
            refresh();
          });

          dialog.querySelectorAll('[data-cat-edit]').forEach(function (btn) {
            btn.addEventListener('click', function () {
              const id = btn.getAttribute('data-cat-edit');
              const cat = Cadence.store.getCategoryById(id);
              if (!cat) return;
              editingId = id;
              selectedColor = Cadence.utils.sanitizeColor(cat.color);
              refresh();
              const input = dialog.querySelector('#cat-name-input');
              if (input) input.focus();
            });
          });

          dialog.querySelectorAll('[data-cat-delete]').forEach(function (btn) {
            btn.addEventListener('click', function () {
              const id = btn.getAttribute('data-cat-delete');
              const res = Cadence.store.deleteCategory(id);
              if (!res.ok) {
                Cadence.toast.show(res.error, { type: 'error' });
                return;
              }
              const msg = res.reassigned > 0
                ? 'Deleted "' + res.removed.name + '". Moved ' + res.reassigned + ' task(s) to ' + res.fallbackName + '.'
                : 'Deleted "' + res.removed.name + '".';
              Cadence.toast.show(msg, { type: 'info' });
              if (editingId === id) editingId = null;
              refresh();
            });
          });
        }

        wire();
      }
    });
  };

  /* ---- Keyboard Shortcuts Guide ---- */
  forms.openShortcutsModal = function () {
    const shortcuts = [
      { label: 'Create a new task', keys: ['N'] },
      { label: 'Focus search bar', keys: ['/', 'Ctrl+K'] },
      { label: 'Switch workspace views', keys: ['1', '–', '5'] },
      { label: 'Toggle List / Board view', keys: ['V'] },
      { label: 'Toggle light / dark theme', keys: ['T'] },
      { label: 'Open this shortcuts guide', keys: ['?'] },
      { label: 'Close modal or mobile menu', keys: ['Esc'] }
    ];

    const rows = shortcuts
      .map(function (s) {
        const keyHTML = s.keys
          .map(function (k) {
            return k === '–' ? '<span style="color:var(--text-muted); font-size:12px;">–</span>' : '<kbd class="kbd">' + esc(k) + '</kbd>';
          })
          .join('');
        return '<div class="shortcut-row"><span>' + esc(s.label) + '</span><span class="shortcut-keys">' + keyHTML + '</span></div>';
      })
      .join('');

    Cadence.modal.open({
      title: 'Keyboard shortcuts',
      size: 'sm',
      bodyHTML: '<div class="shortcut-list">' + rows + '</div>',
      footerHTML: '<div class="modal-footer-right"><button type="button" class="btn btn-secondary" data-modal-close>Close</button></div>'
    });
  };

  /* ---- Data & Backup Modal ---- */
  forms.openDataModal = function () {
    const state = Cadence.store.getState();
    const bodyHTML =
      '<div class="data-panel">' +
      '  <div class="data-card">' +
      '    <div>' +
      '      <p class="data-card-title">Export JSON backup</p>' +
      '      <p class="data-card-desc">Download all ' + state.tasks.length + ' tasks and ' + state.categories.length + ' categories as a portable file.</p>' +
      '    </div>' +
      '    <button type="button" class="btn btn-secondary btn-sm" data-data-export>' +
      Cadence.icons.get('download', 14, 2) + ' Export</button>' +
      '  </div>' +
      '  <div class="data-card">' +
      '    <div>' +
      '      <p class="data-card-title">Import JSON backup</p>' +
      '      <p class="data-card-desc">Restore from a previously exported Cadence JSON file.</p>' +
      '    </div>' +
      '    <button type="button" class="btn btn-secondary btn-sm" data-data-import>' +
      Cadence.icons.get('upload', 14, 2) + ' Import</button>' +
      '  </div>' +
      '  <div class="data-card">' +
      '    <div>' +
      '      <p class="data-card-title">Reset demo data</p>' +
      '      <p class="data-card-desc">Replace current workspace with realistic sample tasks.</p>' +
      '    </div>' +
      '    <button type="button" class="btn btn-secondary btn-sm" data-data-reset>' +
      Cadence.icons.get('rotateCcw', 14, 2) + ' Reset</button>' +
      '  </div>' +
      '  <div class="data-card">' +
      '    <div>' +
      '      <p class="data-card-title">Clear all data</p>' +
      '      <p class="data-card-desc">Remove all tasks and start with a blank workspace.</p>' +
      '    </div>' +
      '    <button type="button" class="btn btn-danger-ghost btn-sm" data-data-clear>' +
      Cadence.icons.get('trash', 14, 2) + ' Clear</button>' +
      '  </div>' +
      '</div>';

    Cadence.modal.open({
      title: 'Data & backup',
      size: 'sm',
      bodyHTML: bodyHTML,
      footerHTML: '<div class="modal-footer-right"><button type="button" class="btn btn-secondary" data-modal-close>Close</button></div>',
      onMount: function (dialog) {
        dialog.querySelector('[data-data-export]').addEventListener('click', function () {
          Cadence.storage.exportJSON(Cadence.store.getExportEnvelope());
          Cadence.toast.show('Backup exported.', { type: 'success' });
        });

        dialog.querySelector('[data-data-import]').addEventListener('click', function () {
          const fileInput = document.getElementById('import-file-input');
          if (fileInput) {
            fileInput.value = '';
            fileInput.click();
          }
        });

        dialog.querySelector('[data-data-reset]').addEventListener('click', function () {
          Cadence.modal.confirm({
            title: 'Reset demo data?',
            message: 'This will replace all current tasks and categories with the starter demo workspace.',
            confirmLabel: 'Reset workspace',
            tone: 'danger',
            onConfirm: function () {
              Cadence.store.resetDemoData();
              Cadence.toast.show('Demo workspace restored.', { type: 'success' });
            }
          });
        });

        dialog.querySelector('[data-data-clear]').addEventListener('click', function () {
          Cadence.modal.confirm({
            title: 'Clear all tasks?',
            message: 'This will permanently delete every task in your browser storage. Consider exporting a backup first.',
            confirmLabel: 'Clear all data',
            tone: 'danger',
            onConfirm: function () {
              Cadence.store.startFreshEmpty();
              Cadence.toast.show('All tasks cleared.', { type: 'info' });
            }
          });
        });
      }
    });
  };

  /* ---- JSON Import Handler ---- */
  forms.handleImportFile = function (file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function () {
      let parsed = null;
      try {
        parsed = JSON.parse(String(reader.result || ''));
      } catch (err) {
        Cadence.toast.show('Could not parse JSON file. Make sure it is a valid Cadence backup.', { type: 'error', duration: 5000 });
        return;
      }

      const checked = Cadence.validation.validateImportPayload(parsed);
      if (!checked.valid) {
        Cadence.toast.show(checked.error || 'Invalid backup file format.', { type: 'error', duration: 5000 });
        return;
      }

      const data = checked.data;
      Cadence.modal.confirm({
        title: 'Import backup?',
        message:
          'Found ' + data.tasks.length + ' task(s) and ' + data.categories.length +
          ' category(ies). Importing will replace your current workspace.',
        confirmLabel: 'Replace & import',
        tone: 'primary',
        onConfirm: function () {
          Cadence.store.replaceAllData(data);
          Cadence.toast.show('Imported ' + data.tasks.length + ' task(s).', { type: 'success' });
        }
      });
    };
    reader.onerror = function () {
      Cadence.toast.show('Failed to read the selected file.', { type: 'error' });
    };
    reader.readAsText(file);
  };
})(window);
