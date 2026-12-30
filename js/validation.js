/* ==========================================================================
   Cadence — Input Validation & Schema Verification
   ========================================================================== */

(function (global) {
  'use strict';

  const Cadence = (global.Cadence = global.Cadence || {});
  const validation = (Cadence.validation = {});

  /**
   * Validates a task create/update payload.
   * Returns { valid: boolean, errors: Record<string, string>, value: object }.
   */
  validation.validateTask = function (input, categories) {
    const errors = {};
    const limits = Cadence.LIMITS;
    const rawTitle = typeof input.title === 'string' ? input.title.trim() : '';
    const rawDesc = typeof input.description === 'string' ? input.description.trim() : '';
    const status = Cadence.STATUS_MAP[input.status] ? input.status : null;
    const priority = Cadence.PRIORITY_MAP[input.priority] ? input.priority : null;
    const dueDate = input.dueDate ? String(input.dueDate).trim() : '';

    if (!rawTitle) {
      errors.title = 'Task title is required.';
    } else if (rawTitle.length > limits.TITLE_MAX) {
      errors.title = 'Title must be ' + limits.TITLE_MAX + ' characters or fewer.';
    }

    if (rawDesc.length > limits.DESC_MAX) {
      errors.description = 'Description must be ' + limits.DESC_MAX + ' characters or fewer.';
    }

    if (!status) {
      errors.status = 'Select a valid task status.';
    }

    if (!priority) {
      errors.priority = 'Select a valid priority level.';
    }

    if (dueDate && !Cadence.utils.isValidDateISO(dueDate)) {
      errors.dueDate = 'Enter a valid due date.';
    }

    const catIds = Array.isArray(categories)
      ? categories.map(function (c) { return c.id; })
      : [];
    const categoryId = catIds.includes(input.categoryId)
      ? input.categoryId
      : catIds[0] || '';

    if (!categoryId) {
      errors.categoryId = 'Select a category.';
    }

    const tags = Array.isArray(input.tags)
      ? input.tags
          .map(function (t) { return String(t).trim().toLowerCase().slice(0, limits.TAG_MAX); })
          .filter(Boolean)
          .slice(0, limits.TAGS_COUNT_MAX)
      : Cadence.utils.parseTags(input.tags || '').map(function (t) {
          return t.slice(0, limits.TAG_MAX);
        });

    const subtasks = Array.isArray(input.subtasks)
      ? input.subtasks
          .map(function (s) {
            const st = typeof s.title === 'string' ? s.title.trim() : '';
            if (!st) return null;
            return {
              id: typeof s.id === 'string' && s.id ? s.id : Cadence.utils.uid('sub'),
              title: st.slice(0, limits.SUBTASK_MAX),
              completed: Boolean(s.completed)
            };
          })
          .filter(Boolean)
          .slice(0, limits.SUBTASKS_COUNT_MAX)
      : [];

    return {
      valid: Object.keys(errors).length === 0,
      errors: errors,
      value: {
        title: rawTitle,
        description: rawDesc,
        status: status || 'todo',
        priority: priority || 'medium',
        categoryId: categoryId,
        dueDate: dueDate || null,
        tags: Array.from(new Set(tags)),
        subtasks: subtasks
      }
    };
  };

  /**
   * Validates a category create/edit payload.
   */
  validation.validateCategory = function (input, existingCategories, ignoreId) {
    const errors = {};
    const rawName = typeof input.name === 'string' ? input.name.trim() : '';
    const color = Cadence.utils.sanitizeColor(input.color, Cadence.CATEGORY_PALETTE[0]);

    if (!rawName) {
      errors.name = 'Category name is required.';
    } else if (rawName.length > Cadence.LIMITS.CATEGORY_NAME_MAX) {
      errors.name = 'Keep category names under ' + Cadence.LIMITS.CATEGORY_NAME_MAX + ' characters.';
    } else {
      const lower = rawName.toLowerCase();
      const duplicate = (existingCategories || []).some(function (c) {
        return c.id !== ignoreId && c.name.toLowerCase() === lower;
      });
      if (duplicate) {
        errors.name = 'A category with that name already exists.';
      }
    }

    return {
      valid: Object.keys(errors).length === 0,
      errors: errors,
      value: { name: rawName, color: color }
    };
  };

  /**
   * Validates and sanitizes an imported JSON backup payload.
   */
  validation.validateImportPayload = function (parsed) {
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { valid: false, error: 'Backup file must contain a JSON object.' };
    }
    if (!Array.isArray(parsed.tasks)) {
      return { valid: false, error: 'Backup file is missing a valid "tasks" array.' };
    }
    if (!Array.isArray(parsed.categories) || parsed.categories.length === 0) {
      return { valid: false, error: 'Backup file must include at least one category.' };
    }

    const categories = [];
    const seenCatIds = new Set();
    for (let i = 0; i < parsed.categories.length; i++) {
      const c = parsed.categories[i];
      if (!c || typeof c !== 'object') continue;
      const name = typeof c.name === 'string' ? c.name.trim().slice(0, Cadence.LIMITS.CATEGORY_NAME_MAX) : '';
      if (!name) continue;
      let id = typeof c.id === 'string' && c.id.trim() ? c.id.trim() : Cadence.utils.uid('cat');
      if (seenCatIds.has(id)) id = Cadence.utils.uid('cat');
      seenCatIds.add(id);
      categories.push({
        id: id,
        name: name,
        color: Cadence.utils.sanitizeColor(c.color, Cadence.CATEGORY_PALETTE[i % Cadence.CATEGORY_PALETTE.length])
      });
    }

    if (categories.length === 0) {
      return { valid: false, error: 'No valid categories found in backup file.' };
    }

    const fallbackCatId = categories[0].id;
    const tasks = [];
    const seenTaskIds = new Set();
    for (let j = 0; j < parsed.tasks.length; j++) {
      const t = parsed.tasks[j];
      if (!t || typeof t !== 'object') continue;
      const title = typeof t.title === 'string' ? t.title.trim().slice(0, Cadence.LIMITS.TITLE_MAX) : '';
      if (!title) continue;

      let id = typeof t.id === 'string' && t.id.trim() ? t.id.trim() : Cadence.utils.uid('tsk');
      if (seenTaskIds.has(id)) id = Cadence.utils.uid('tsk');
      seenTaskIds.add(id);

      const status = Cadence.STATUS_MAP[t.status] ? t.status : 'todo';
      const priority = Cadence.PRIORITY_MAP[t.priority] ? t.priority : 'medium';
      const categoryId = seenCatIds.has(t.categoryId) ? t.categoryId : fallbackCatId;
      const dueDate = t.dueDate && Cadence.utils.isValidDateISO(t.dueDate) ? t.dueDate : null;
      const nowISO = new Date().toISOString();

      tasks.push({
        id: id,
        title: title,
        description: typeof t.description === 'string' ? t.description.trim().slice(0, Cadence.LIMITS.DESC_MAX) : '',
        status: status,
        priority: priority,
        categoryId: categoryId,
        dueDate: dueDate,
        tags: Array.isArray(t.tags)
          ? Array.from(
              new Set(
                t.tags
                  .map(function (tag) { return String(tag).trim().toLowerCase().slice(0, Cadence.LIMITS.TAG_MAX); })
                  .filter(Boolean)
              )
            ).slice(0, Cadence.LIMITS.TAGS_COUNT_MAX)
          : [],
        subtasks: Array.isArray(t.subtasks)
          ? t.subtasks
              .map(function (s) {
                if (!s || typeof s.title !== 'string' || !s.title.trim()) return null;
                return {
                  id: typeof s.id === 'string' && s.id ? s.id : Cadence.utils.uid('sub'),
                  title: s.title.trim().slice(0, Cadence.LIMITS.SUBTASK_MAX),
                  completed: Boolean(s.completed)
                };
              })
              .filter(Boolean)
              .slice(0, Cadence.LIMITS.SUBTASKS_COUNT_MAX)
          : [],
        createdAt: typeof t.createdAt === 'string' && !isNaN(Date.parse(t.createdAt)) ? t.createdAt : nowISO,
        updatedAt: typeof t.updatedAt === 'string' && !isNaN(Date.parse(t.updatedAt)) ? t.updatedAt : nowISO,
        completedAt:
          status === 'done'
            ? typeof t.completedAt === 'string' && !isNaN(Date.parse(t.completedAt))
              ? t.completedAt
              : nowISO
            : null
      });
    }

    const prefs = parsed.preferences && typeof parsed.preferences === 'object'
      ? {
          theme: parsed.preferences.theme === 'dark' || parsed.preferences.theme === 'light'
            ? parsed.preferences.theme
            : Cadence.getDefaultPreferences().theme,
          layout: parsed.preferences.layout === 'board' ? 'board' : 'list',
          sortBy: Cadence.SORT_OPTIONS.some(function (s) { return s.id === parsed.preferences.sortBy; })
            ? parsed.preferences.sortBy
            : 'smart'
        }
      : null;

    return {
      valid: true,
      data: {
        version: Cadence.SCHEMA_VERSION,
        tasks: tasks,
        categories: categories,
        preferences: prefs,
        updatedAt: new Date().toISOString()
      }
    };
  };
})(window);
