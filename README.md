# Cadence — Task Management Workspace

A polished, zero-dependency productivity SaaS task management application built with semantic HTML5, modern CSS3, and modular Vanilla JavaScript. Runs 100% offline with persistent browser storage (`localStorage`), works directly from `file://` or any static host, and supports both light and dark themes.

## Features

- **Full Task CRUD**: Create, edit, duplicate, and delete tasks via an accessible modal dialog with live validation, character counters, tags, and a subtask checklist builder.
- **Workflow & Kanban Board**: Four-stage status workflow (`To Do`, `In Progress`, `In Review`, `Done`) with inline status dropdowns in list views and HTML5 drag-and-drop columns in Kanban board view.
- **Completion & Undo**: One-click completion toggle with `completedAt` timestamps, instant analytics updates, and timed **Undo** toasts for reversible actions (complete, reopen, delete, clear completed).
- **Priorities & Deadlines**: Four priority levels (`Urgent`, `High`, `Medium`, `Low`), due-date quick presets (`Today`, `Tomorrow`, `+3 Days`, `Next Week`), smart relative badges (`Overdue`, `Today`, `Tomorrow`), and chronological grouping.
- **Categories & Tags**: Custom color-coded categories with live counts, safe deletion (reassigns affected tasks to a fallback category), and task tags.
- **Search, Filter & Sort**: Instant full-text search across titles, descriptions, tags, categories, and subtasks; multi-facet filtering by status, priority, category, and due-date window; sorting by smart priority, due date, newest, title, or status.
- **Productivity Dashboard**: Overview greeting, interactive KPI cards, pure SVG completion rate ring, priority mix bars, category progress bars, overdue alerts, and focus agenda.
- **Data Safety**: Versioned `localStorage` persistence with corruption recovery, JSON backup export, validated JSON import, demo data reset, and blank workspace reset.
- **Accessibility & Responsive Design**: WCAG-minded semantics, ARIA live regions, modal focus trapping and restoration, `:focus-visible` outlines, `prefers-reduced-motion` support, and a mobile slide-over drawer.

## Views

- **Overview**: KPI summary cards, completion ring, priority/category breakdowns, today's focus queue, and upcoming preview.
- **All Tasks**: Full workspace with toggleable **List** and **Board (Kanban)** layouts.
- **Today**: Overdue tasks and tasks due today.
- **Upcoming**: Future scheduled tasks grouped chronologically.
- **Completed**: Archive of completed tasks with completion dates and bulk clear action.

## Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `N` | Create a new task |
| `/` or `Ctrl+K` | Focus search bar |
| `1` – `5` | Switch workspace views |
| `V` | Toggle List / Board view |
| `T` | Toggle light / dark theme |
| `?` | Open shortcuts guide |
| `Esc` | Close active modal or mobile drawer |

## Project Structure

```text
index.html                  # Semantic HTML5 shell, landmarks, modal & toast hosts
SPEC.md                     # Detailed product & technical specification
css/
  tokens.css                # Light & dark theme design tokens
  base.css                  # Reset, typography, focus styles, animations
  layout.css                # App shell, sidebar, topbar, responsive breakpoints
  components.css            # Cards, charts, task rows, Kanban board, modals, toasts
js/
  constants.js              # Workflow enums, color palette, defaults, seed factory
  utils.js                  # Date math, IDs, HTML escaping, formatting, debounce
  validation.js             # Task, category, and JSON backup validators
  storage.js                # Versioned localStorage adapter, recovery, export
  stats.js                  # Pure analytics, filtering, sorting, and grouping
  state.js                  # Centralized store, CRUD actions, pub/sub
  ui/
    icons.js                # Inline SVG icon & empty-state illustration registry
    toast.js                # Accessible toast queue with Undo support
    modal.js                # Focus-trapped modal engine & confirm dialogs
    charts.js               # Pure SVG completion ring & breakdown bar charts
    render.js               # Sidebar, topbar, Overview, List, and Board renderers
    forms.js                # Task editor, category manager, shortcuts, data dialogs
  app.js                    # Entry point, event delegation, drag-and-drop, shortcuts
```

## Running Locally

No build step or dependencies required.

- Open `index.html` directly in any modern browser, or
- Serve the folder with any static HTTP server (for example, `npx serve .` or `python -m http.server 8000`).

See [SPEC.md](./SPEC.md) for full product requirements, data model schemas, and acceptance criteria.
