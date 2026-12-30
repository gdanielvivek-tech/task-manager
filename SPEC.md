# Cadence — Product & Technical Specification

> A polished, zero-dependency productivity SaaS task management application built with semantic HTML5, modern CSS3, and modular Vanilla JavaScript.

---

## 1. Product Requirements

### Core Functional Capabilities
- **Full Task CRUD**: Create, read, update, duplicate, and delete tasks via an accessible modal dialog with live validation and subtask checklist management.
- **Status Management**: Four-stage workflow (`To Do`, `In Progress`, `In Review`, `Done`) with inline quick-status switching in list rows and drag-and-drop transitions in Kanban board view.
- **Completion & Undo**: One-click toggle completion that synchronizes status, records `completedAt` timestamp, updates statistics immediately, and provides a timed **Undo** toast for reversible actions (complete, reopen, delete, clear completed).
- **Prioritization**: Four semantic priority levels (`Urgent`, `High`, `Medium`, `Low`) with visual indicators, segmented modal selector, sorting, and filtering.
- **Deadlines**: Due dates with quick-pick presets (`Today`, `Tomorrow`, `+3 Days`, `Next Week`), smart relative badges (`Overdue`, `Today`, `Tomorrow`, formatted date), and automatic grouping in list views.
- **Categories & Tags**: Default and user-managed custom categories (name + color swatch) with live counts and optional task tags. Safe category deletion reassigns affected tasks to a fallback category.
- **Search, Filter & Sort**:
  - Instant full-text search across title, description, tags, category name, and subtasks (`/` or `Ctrl+K`).
  - Multi-facet filtering by status, priority, category, and due-date window (`All`, `Overdue`, `Today`, `Next 7 Days`, `No Date`).
  - Sorting by smart priority, due date, created date, title (A–Z), or status.
- **Views & Productivity Dashboard**:
  - **Overview**: Personalized greeting, interactive KPI cards, completion rate SVG ring, category breakdown chart, priority distribution chart, and focus agenda (Overdue & Due Today).
  - **All Tasks**: Full workspace view with toggleable **List** and **Board (Kanban)** layouts.
  - **Today**: Overdue items and tasks due today.
  - **Upcoming**: Scheduled tasks grouped chronologically.
  - **Completed**: Completed archive with completion dates and bulk clear action.
- **Persistence & Data Safety**:
  - Versioned `localStorage` persistence with `try/catch` error handling, quota alerts, and schema sanitization.
  - JSON backup export and validated JSON import (with replace/merge confirmation).
  - Realistic relative-date seed data on first run, plus "Reset demo data" and "Clear all data" controls.
- **Keyboard Shortcuts**: `N` new task, `/` or `Ctrl+K` focus search, `1–5` switch views, `V` toggle List/Board, `T` toggle theme, `Esc` close dialog/drawer, `?` view shortcut guide.

### Non-Functional Requirements
- **Zero External Dependencies**: Runs 100% offline with crisp inline SVG icons and system UI typography. Works seamlessly both from a local HTTP server and when opened directly via `file://`.
- **Accessibility (WCAG 2.1 AA)**: Semantic landmarks, `aria-live` notifications, modal focus trapping and focus restoration, `aria-invalid`/`aria-describedby` form errors, keyboard-accessible controls, visible `:focus-visible` outlines, and `prefers-reduced-motion` support.
- **Responsive Design**: Desktop (`>=1024px`) persistent sidebar; tablet/mobile (`<1024px`) slide-over drawer with backdrop, adaptive KPI grids, touch-friendly controls, and horizontal-scrolling Kanban board.

---

## 2. UI/UX Specifications & Design System

### Visual Direction
Calm, high-clarity modern SaaS workspace inspired by Linear and Sunsama — warm neutral surfaces, hairline borders, generous whitespace, tabular numerals, and a disciplined indigo accent paired with semantic status and priority tokens.

### Color System (Light & Dark Themes)
- **Surfaces**: Canvas `#F7F7F5` / `#0F1115`, Surface `#FFFFFF` / `#171A21`, Subtle `#F1F2EE` / `#1E222B`, Border `#E4E5E0` / `#2A2F3A`.
- **Primary Accent**: Indigo `#4F46E5` (hover `#4338CA`) in light mode; `#6366F1` (hover `#818CF8`) in dark mode.
- **Semantic Priority**: Urgent `#DC2626`, High `#EA580C`, Medium `#D97706`, Low `#64748B`.
- **Semantic Status**: To Do `#64748B`, In Progress `#2563EB`, In Review `#7C3AED`, Done `#16A34A`.

### Typography & Spacing
- Font stack: `"Inter", ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`.
- Scale: `12px` (meta/badges), `13px` (controls), `14px` (body/rows), `16px` (card titles), `20px–24px` (view headings), `28px` (KPI numerals with `font-variant-numeric: tabular-nums`).
- Spacing grid: `4px` base unit (`4, 8, 12, 16, 20, 24, 32, 40`).
- Radii: `6px` badges/inputs, `10px` cards/buttons, `14px` modals.

### Empty States & Micro-interactions
- Tailored inline SVG empty states distinguish between an empty workspace, a completed Today queue, filtered-out results, and an empty archive.
- Subtle CSS transitions (`140ms–220ms`) for checkbox completion, modal entry, drawer slide, drag-over highlights, and toast stack entry.

---

## 3. Application Architecture

Classic deferred scripts under a single clean namespace (`window.Cadence`) ensure modular organization while avoiding CORS restrictions on `file://` URLs:

```
index.html                  # Semantic HTML5 shell, landmarks, modal hosts, theme boot script
css/
  tokens.css                # Design tokens for light and dark themes
  base.css                  # Reset, typography, focus-visible, utilities, animations
  layout.css                # App shell, sidebar, topbar, responsive breakpoints
  components.css            # KPI cards, charts, task rows, Kanban board, modals, toasts
js/
  constants.js              # Workflow enums, palette, defaults, relative-date seed factory
  utils.js                  # Date math, IDs, escaping, formatting, debounce
  storage.js                # Versioned localStorage adapter, sanitization, export/import
  validation.js             # Task, category, and JSON backup validators
  stats.js                  # Pure analytics selectors (KPIs, breakdowns, completion rate)
  state.js                  # Centralized store, CRUD/filter actions, undo stack, pub/sub
  ui/
    icons.js                # Inline SVG icon & empty-state illustration registry
    toast.js                # Accessible toast queue with undo button support
    modal.js                # Accessible modal engine (focus trap, Esc, confirm dialog)
    charts.js               # Pure SVG completion ring and breakdown bar charts
    render.js               # View & chrome renderers (Overview, List, Board, Sidebar)
    forms.js                # Task editor, category manager, shortcuts, and data dialogs
  app.js                    # Entry point, delegated events, drag-and-drop, keyboard shortcuts
```

---

## 4. Data Model

### Task Entity
```json
{
  "id": "tsk_m1a2b3_x9y8z7",
  "title": "Finalize Q1 product roadmap",
  "description": "Align engineering capacity with priority milestones.",
  "status": "in_progress",
  "priority": "high",
  "categoryId": "cat_work",
  "dueDate": "2026-12-30",
  "tags": ["planning", "q1"],
  "subtasks": [
    { "id": "sub_1", "title": "Gather stakeholder notes", "completed": true },
    { "id": "sub_2", "title": "Sequence milestones", "completed": false }
  ],
  "createdAt": "2026-12-27T09:00:00.000Z",
  "updatedAt": "2026-12-29T14:30:00.000Z",
  "completedAt": null
}
```

### Category Entity
```json
{
  "id": "cat_work",
  "name": "Work",
  "color": "#4F46E5"
}
```

### Persisted State Envelope (`localStorage["cadence.workspace.v1"]`)
```json
{
  "version": 1,
  "tasks": [],
  "categories": [],
  "preferences": {
    "theme": "light",
    "layout": "list",
    "sortBy": "smart",
    "sidebarCollapsed": false
  },
  "updatedAt": "2026-12-30T07:30:00.000Z"
}
```

---

## 5. Component Structure

- **Sidebar**: Brand header, Quick Add button, primary navigation views with live badge counts, custom category filter list + manager button, theme switch, and workspace utilities.
- **Topbar**: Mobile drawer toggle, active view title/count, live search bar with shortcut chip, List/Board view switcher, sort selector, and primary `+ New task` button.
- **KPI Grid**: Four interactive summary cards (Total Tasks, In Progress, Completed w/ %, Overdue).
- **Overview Dashboard**: Completion rate ring, category distribution bars, priority breakdown bars, overdue alert strip, and today's agenda.
- **Filter Toolbar**: Status filter chips, priority dropdown, category dropdown, due-date window selector, active filter reset button.
- **TaskList / TaskRow**: Grouped task sections with completion checkbox, priority bar, title/notes preview, subtask progress chip, category pill, inline status dropdown, relative due date badge, and edit/duplicate/delete actions.
- **KanbanBoard / BoardColumn / BoardCard**: Four status columns with HTML5 drag-and-drop reordering, live counts, and per-column quick-create triggers.
- **Modals**: Task Create/Edit Modal (with subtask builder & due presets), Category Manager Modal, Confirm Dialog, Keyboard Shortcuts Guide, Data Backup/Restore Modal.
- **Toast Stack**: Transient status notifications with optional Undo action.

---

## 6. Acceptance Criteria

1. **Task Lifecycle**: Creating, editing, duplicating, completing, reopening, and deleting tasks all work seamlessly, validate inputs with inline errors, and persist across page reloads.
2. **Undo Support**: Completing/reopening and deleting tasks present an Undo action that restores the exact prior state.
3. **Filtering & Search**: Combining search text, view selection, status, priority, category, and due-date filters returns accurate, live-updated task sets and shows a clear-filters empty state when nothing matches.
4. **Board Drag-and-Drop**: Dragging a task between `To Do`, `In Progress`, `In Review`, and `Done` columns updates its status, completion flag, KPI counts, and stored state immediately.
5. **Categories**: Users can add, edit, and delete categories; deleting a category safely reassigns tasks without orphan references.
6. **Statistics Accuracy**: KPI totals, overdue count, completion percentage, category bars, and priority bars match the underlying task collection in real time.
7. **Storage Resilience**: Corrupted `localStorage` data recovers gracefully with a notification; JSON export downloads a valid backup and JSON import rejects invalid payloads with actionable errors.
8. **Accessibility & Responsiveness**: Full keyboard navigation (`Tab`, `Enter`, `Space`, `Esc`, shortcuts), modal focus trapping, proper ARIA labels, light/dark theme persistence, and clean mobile layout without horizontal overflow.
9. **Zero Runtime Errors**: Loads cleanly with zero console errors or warnings and zero external network dependencies.
