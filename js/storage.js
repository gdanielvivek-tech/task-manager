/* ==========================================================================
   Cadence — Versioned LocalStorage Adapter, Recovery & Export/Import
   ========================================================================== */

(function (global) {
  'use strict';

  const Cadence = (global.Cadence = global.Cadence || {});
  const storage = (Cadence.storage = {});

  storage.isAvailable = function () {
    try {
      const testKey = '__cadence_test__';
      global.localStorage.setItem(testKey, '1');
      global.localStorage.removeItem(testKey);
      return true;
    } catch (err) {
      return false;
    }
  };

  /**
   * Loads workspace state from localStorage with graceful corruption recovery.
   * Returns { data, notice, isSeeded }.
   */
  storage.load = function () {
    if (!storage.isAvailable()) {
      return {
        data: Cadence.createSeedData(),
        notice: 'Browser storage is unavailable. Changes will only last for this session.',
        isSeeded: true
      };
    }

    let raw = null;
    try {
      raw = global.localStorage.getItem(Cadence.STORAGE_KEY);
    } catch (err) {
      return {
        data: Cadence.createSeedData(),
        notice: 'Could not read saved tasks. Loaded starter workspace instead.',
        isSeeded: true
      };
    }

    if (!raw) {
      const seed = Cadence.createSeedData();
      storage.save(seed);
      return { data: seed, notice: null, isSeeded: true };
    }

    try {
      const parsed = JSON.parse(raw);
      const checked = Cadence.validation.validateImportPayload(parsed);
      if (!checked.valid) {
        const recovered = Cadence.createSeedData();
        storage.save(recovered);
        return {
          data: recovered,
          notice: 'Saved data was corrupted and has been reset to defaults.',
          isSeeded: true
        };
      }
      return {
        data: {
          version: Cadence.SCHEMA_VERSION,
          tasks: checked.data.tasks,
          categories: checked.data.categories,
          preferences: checked.data.preferences || Cadence.getDefaultPreferences(),
          updatedAt: checked.data.updatedAt
        },
        notice: null,
        isSeeded: false
      };
    } catch (err) {
      const recovered = Cadence.createSeedData();
      storage.save(recovered);
      return {
        data: recovered,
        notice: 'Could not parse saved data. Workspace was restored to starter tasks.',
        isSeeded: true
      };
    }
  };

  /**
   * Persists workspace envelope to localStorage.
   * Returns { ok: boolean, error?: string }.
   */
  storage.save = function (envelope) {
    if (!storage.isAvailable()) {
      return { ok: false, error: 'Local storage is unavailable.' };
    }
    try {
      const payload = {
        version: Cadence.SCHEMA_VERSION,
        tasks: envelope.tasks,
        categories: envelope.categories,
        preferences: envelope.preferences,
        updatedAt: new Date().toISOString()
      };
      global.localStorage.setItem(Cadence.STORAGE_KEY, JSON.stringify(payload));
      return { ok: true };
    } catch (err) {
      const isQuota =
        err && (err.name === 'QuotaExceededError' || err.code === 22);
      return {
        ok: false,
        error: isQuota
          ? 'Storage limit reached. Export a backup and clear old completed tasks.'
          : 'Failed to save changes to browser storage.'
      };
    }
  };

  /**
   * Triggers download of a formatted JSON backup file.
   */
  storage.exportJSON = function (envelope) {
    const payload = {
      app: 'Cadence Task Manager',
      version: Cadence.SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      tasks: envelope.tasks,
      categories: envelope.categories,
      preferences: envelope.preferences
    };
    const json = JSON.stringify(payload, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'cadence-backup-' + Cadence.utils.getTodayISO() + '.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 500);
  };
})(window);
