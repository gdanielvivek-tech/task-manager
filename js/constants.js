/* ==========================================================================
   Cadence — Constants, Enums, Palette & Seed Data Factory
   ========================================================================== */

(function (global) {
  'use strict';

  const Cadence = (global.Cadence = global.Cadence || {});

  Cadence.STORAGE_KEY = 'cadence.workspace.v1';
  Cadence.SCHEMA_VERSION = 1;

  Cadence.STATUSES = [
    { id: 'todo', label: 'To Do', dotColor: '#64748b', order: 0 },
    { id: 'in_progress', label: 'In Progress', dotColor: '#2563eb', order: 1 },
    { id: 'in_review', label: 'In Review', dotColor: '#7c3aed', order: 2 },
    { id: 'done', label: 'Done', dotColor: '#16a34a', order: 3 }
  ];

  Cadence.STATUS_MAP = Cadence.STATUSES.reduce(function (acc, item) {
    acc[item.id] = item;
    return acc;
  }, {});

  Cadence.PRIORITIES = [
    { id: 'urgent', label: 'Urgent', rank: 4, color: '#dc2626' },
    { id: 'high', label: 'High', rank: 3, color: '#ea580c' },
    { id: 'medium', label: 'Medium', rank: 2, color: '#d97706' },
    { id: 'low', label: 'Low', rank: 1, color: '#64748b' }
  ];

  Cadence.PRIORITY_MAP = Cadence.PRIORITIES.reduce(function (acc, item) {
    acc[item.id] = item;
    return acc;
  }, {});

  Cadence.SORT_OPTIONS = [
    { id: 'smart', label: 'Priority & Due' },
    { id: 'due_asc', label: 'Due Date (Soonest)' },
    { id: 'due_desc', label: 'Due Date (Latest)' },
    { id: 'priority_desc', label: 'Priority (High → Low)' },
    { id: 'created_desc', label: 'Newest First' },
    { id: 'title_asc', label: 'Title (A → Z)' },
    { id: 'status', label: 'Status' }
  ];

  Cadence.DUE_FILTERS = [
    { id: 'all', label: 'Any due date' },
    { id: 'overdue', label: 'Overdue' },
    { id: 'today', label: 'Due today' },
    { id: 'week', label: 'Next 7 days' },
    { id: 'none', label: 'No due date' }
  ];

  Cadence.VIEWS = [
    { id: 'overview', label: 'Overview', icon: 'dashboard' },
    { id: 'all', label: 'All Tasks', icon: 'inbox' },
    { id: 'today', label: 'Today', icon: 'sun' },
    { id: 'upcoming', label: 'Upcoming', icon: 'calendar' },
    { id: 'completed', label: 'Completed', icon: 'checkCircle' }
  ];

  Cadence.CATEGORY_PALETTE = [
    '#4f46e5',
    '#2563eb',
    '#0891b2',
    '#0d9488',
    '#16a34a',
    '#ca8a04',
    '#ea580c',
    '#e11d48',
    '#7c3aed',
    '#64748b'
  ];

  Cadence.DEFAULT_CATEGORIES = [
    { id: 'cat_work', name: 'Work', color: '#4f46e5' },
    { id: 'cat_product', name: 'Product', color: '#7c3aed' },
    { id: 'cat_eng', name: 'Engineering', color: '#0891b2' },
    { id: 'cat_personal', name: 'Personal', color: '#16a34a' },
    { id: 'cat_finance', name: 'Finance', color: '#ea580c' }
  ];

  Cadence.LIMITS = {
    TITLE_MAX: 120,
    DESC_MAX: 1000,
    TAG_MAX: 24,
    TAGS_COUNT_MAX: 8,
    SUBTASK_MAX: 120,
    SUBTASKS_COUNT_MAX: 25,
    CATEGORY_NAME_MAX: 32
  };

  Cadence.getDefaultPreferences = function () {
    const prefersDark =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches;
    return {
      theme: prefersDark ? 'dark' : 'light',
      layout: 'list',
      sortBy: 'smart'
    };
  };

  /**
   * Relative date helper for realistic seed data regardless of when opened.
   */
  function offsetDateISO(daysOffset) {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() + daysOffset);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return yyyy + '-' + mm + '-' + dd;
  }

  function offsetTimestamp(daysOffset, hourOffset) {
    const d = new Date();
    d.setDate(d.getDate() + daysOffset);
    d.setHours(d.getHours() + (hourOffset || 0));
    return d.toISOString();
  }

  Cadence.createSeedData = function () {
    const categories = Cadence.DEFAULT_CATEGORIES.map(function (c) {
      return { id: c.id, name: c.name, color: c.color };
    });

    const tasks = [
      {
        id: 'tsk_seed_01',
        title: 'Finalize Q1 product roadmap priorities',
        description: 'Align engineering capacity, customer feedback themes, and launch milestones before Friday leadership sync.',
        status: 'in_progress',
        priority: 'urgent',
        categoryId: 'cat_product',
        dueDate: offsetDateISO(-1),
        tags: ['roadmap', 'q1'],
        subtasks: [
          { id: 'sub_s1_1', title: 'Consolidate enterprise feedback notes', completed: true },
          { id: 'sub_s1_2', title: 'Score initiatives by impact vs effort', completed: true },
          { id: 'sub_s1_3', title: 'Share draft deck with stakeholders', completed: false }
        ],
        createdAt: offsetTimestamp(-5, -3),
        updatedAt: offsetTimestamp(-1, -1),
        completedAt: null
      },
      {
        id: 'tsk_seed_02',
        title: 'Review onboarding flow microcopy and empty states',
        description: 'Polish helper copy for first-time workspace setup so new users immediately understand quick actions.',
        status: 'in_review',
        priority: 'high',
        categoryId: 'cat_product',
        dueDate: offsetDateISO(0),
        tags: ['ux', 'copy'],
        subtasks: [
          { id: 'sub_s2_1', title: 'Audit welcome modal text', completed: true },
          { id: 'sub_s2_2', title: 'Verify dark mode contrast on tips', completed: false }
        ],
        createdAt: offsetTimestamp(-4, -2),
        updatedAt: offsetTimestamp(0, -3),
        completedAt: null
      },
      {
        id: 'tsk_seed_03',
        title: 'Prepare monthly revenue & expense reconciliation',
        description: 'Export bank statements, verify SaaS vendor invoices, and send summary packet to accounting.',
        status: 'todo',
        priority: 'high',
        categoryId: 'cat_finance',
        dueDate: offsetDateISO(0),
        tags: ['accounting', 'monthly'],
        subtasks: [
          { id: 'sub_s3_1', title: 'Download cloud infrastructure invoice', completed: true },
          { id: 'sub_s3_2', title: 'Confirm contractor payout amounts', completed: false },
          { id: 'sub_s3_3', title: 'Flag unexpected renewal charges', completed: false }
        ],
        createdAt: offsetTimestamp(-6, -1),
        updatedAt: offsetTimestamp(-2, -4),
        completedAt: null
      },
      {
        id: 'tsk_seed_04',
        title: 'Optimize API caching layer for dashboard endpoints',
        description: 'Introduce stale-while-revalidate caching headers and measure p95 latency improvement in staging.',
        status: 'in_progress',
        priority: 'high',
        categoryId: 'cat_eng',
        dueDate: offsetDateISO(1),
        tags: ['backend', 'perf'],
        subtasks: [
          { id: 'sub_s4_1', title: 'Benchmark current query timings', completed: true },
          { id: 'sub_s4_2', title: 'Add ETag support on summary route', completed: false }
        ],
        createdAt: offsetTimestamp(-3, -5),
        updatedAt: offsetTimestamp(-1, -2),
        completedAt: null
      },
      {
        id: 'tsk_seed_05',
        title: 'Draft weekly team status update',
        description: 'Highlight shipped wins, active blockers, and key decisions needed for next sprint kickoff.',
        status: 'todo',
        priority: 'medium',
        categoryId: 'cat_work',
        dueDate: offsetDateISO(2),
        tags: ['team', 'sync'],
        subtasks: [],
        createdAt: offsetTimestamp(-2, -1),
        updatedAt: offsetTimestamp(-2, -1),
        completedAt: null
      },
      {
        id: 'tsk_seed_06',
        title: 'Schedule annual dental checkup & blood panel',
        description: 'Book morning appointments before work for the second week of January.',
        status: 'todo',
        priority: 'low',
        categoryId: 'cat_personal',
        dueDate: offsetDateISO(5),
        tags: ['health'],
        subtasks: [],
        createdAt: offsetTimestamp(-4, 0),
        updatedAt: offsetTimestamp(-4, 0),
        completedAt: null
      },
      {
        id: 'tsk_seed_07',
        title: 'Write automated regression tests for billing webhook',
        description: 'Cover subscription upgrade, failed payment retry, and immediate cancellation edge cases.',
        status: 'in_review',
        priority: 'medium',
        categoryId: 'cat_eng',
        dueDate: offsetDateISO(3),
        tags: ['testing', 'billing'],
        subtasks: [
          { id: 'sub_s7_1', title: 'Mock invoice.payment_failed payload', completed: true },
          { id: 'sub_s7_2', title: 'Assert idempotent retry handling', completed: true }
        ],
        createdAt: offsetTimestamp(-3, -2),
        updatedAt: offsetTimestamp(0, -1),
        completedAt: null
      },
      {
        id: 'tsk_seed_08',
        title: 'Organize home office desk and cable management',
        description: 'Install under-desk tray, label charger cables, and archive old notebooks.',
        status: 'todo',
        priority: 'low',
        categoryId: 'cat_personal',
        dueDate: null,
        tags: ['home'],
        subtasks: [],
        createdAt: offsetTimestamp(-8, -3),
        updatedAt: offsetTimestamp(-8, -3),
        completedAt: null
      },
      {
        id: 'tsk_seed_09',
        title: 'Approve updated security policy handbook',
        description: 'Confirm remote access standards and password manager guidelines for new hires.',
        status: 'done',
        priority: 'medium',
        categoryId: 'cat_work',
        dueDate: offsetDateISO(-2),
        tags: ['security'],
        subtasks: [
          { id: 'sub_s9_1', title: 'Review SSO requirement clause', completed: true },
          { id: 'sub_s9_2', title: 'Sign off with IT lead', completed: true }
        ],
        createdAt: offsetTimestamp(-9, -4),
        updatedAt: offsetTimestamp(-2, -1),
        completedAt: offsetTimestamp(-2, -1)
      },
      {
        id: 'tsk_seed_10',
        title: 'Ship accessible keyboard shortcuts guide',
        description: 'Document navigation shortcuts and verify focus trapping across dialogs.',
        status: 'done',
        priority: 'high',
        categoryId: 'cat_eng',
        dueDate: offsetDateISO(-1),
        tags: ['a11y', 'release'],
        subtasks: [],
        createdAt: offsetTimestamp(-7, -2),
        updatedAt: offsetTimestamp(-1, -4),
        completedAt: offsetTimestamp(-1, -4)
      }
    ];

    return {
      version: Cadence.SCHEMA_VERSION,
      tasks: tasks,
      categories: categories,
      preferences: Cadence.getDefaultPreferences(),
      updatedAt: new Date().toISOString()
    };
  };
})(window);
