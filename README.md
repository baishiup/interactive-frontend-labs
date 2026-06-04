# Interactive Frontend Labs

[中文说明](./README.zh-CN.md)

This repository is a frontend portfolio monorepo built from production work that has been extracted, simplified, and generalized. It focuses on complex UI engineering: native DOM interaction, editor behavior, tree operations, timeline rendering, and Quill extension development.

All demos use mock data only. The repository does not include business APIs, organization data, permission systems, private workflows, or product-specific models.

## Projects

### `@frontend-labs/vanilla-gantt`

A dependency-light Gantt chart module implemented with TypeScript, native DOM, and Canvas/DOM hybrid rendering.

Features:

- Grouped task rendering with date headers, task rows, task bars, progress bars, and collapse state.
- Horizontal and vertical scrolling for timeline-style layouts.
- Date adjustment by dragging task edges.
- Progress adjustment by dragging the progress handle.
- Basic callbacks for date changes, progress changes, and task preview actions.

Technical focus:

- Date range calculation and timeline column positioning.
- Row and cell layout calculation without a heavy UI framework.
- Canvas-based drawing combined with DOM event handling.
- Drag-state management for resizing dates and editing progress.
- A generic mock data model instead of production task, permission, or project fields.

### `@frontend-labs/vanilla-outliner`

A native DOM outliner editor inspired by structured writing tools and mind-map style outline editors.

Features:

- Tree rendering from flat mock outline nodes.
- Editable node titles.
- Node creation, deletion, indent, outdent, expand, and collapse.
- Drag ordering and rectangle-based multi-select.
- Keyboard operations such as Enter, Backspace, Tab, and Shift+Tab.
- Change callbacks for create, delete, and move operations.

Technical focus:

- Preserves the core module structure from the original editor: `Core`, `ViewManager`, `NodeEvent`, `NodeView`, `RectangleSelection`, and related modules.
- Uses a lightweight `TreeNodeManager` to replace the original business `NodeManager`.
- Keeps the native DOM editing model and event-driven node synchronization.
- Removes ShareDB, permissions, templates, organization users, and upload/business dialogs.
- Keeps relevant source comments where they explain core editor behavior.

### `@frontend-labs/quill-extensions`

A set of Quill 2 extensions organized as three independent modules: `highlightKeywords`, `imageResizePreview`, and `inlineReference`.

Features:

- `highlightKeywords`: highlights configured keywords inside the editor content.
- `imageResizePreview`: supports image focus, resize handles, width formatting, and image preview callbacks.
- `inlineReference`: opens a custom reference picker when `#` is typed and inserts a clickable inline reference blot.

Technical focus:

- Quill module and blot registration.
- Custom inline blot data serialization and readback.
- Native popup/dropdown positioning for reference search.
- Mock async search data through `onSearchChange`.
- Image resize behavior that stays independent from business upload or asset services.

## Showcase App

`apps/showcase` is a Vite + React demo app that renders the three modules with mock data:

- Gantt Demo
- Outliner Demo
- Quill Extensions Demo

The showcase is intentionally small. It exists to demonstrate the extracted frontend capabilities rather than to reproduce the original product.

## Repository Layout

```txt
interactive-frontend-labs/
  apps/showcase/
  packages/vanilla-gantt/
  packages/vanilla-outliner/
  packages/quill-extensions/
  packages/shared-demo-data/
  README.md
  README.zh-CN.md
```

## Tech Stack

- TypeScript
- Vite
- React for the showcase app
- Native DOM APIs for Gantt and Outliner interactions
- Canvas/DOM hybrid rendering in the Gantt module
- Quill 2 for editor extensions
- pnpm workspace monorepo
- Vitest for Quill extension tests

## Run Locally

```bash
pnpm install
pnpm dev
```

## Build and Check

```bash
pnpm build
pnpm check
pnpm test
```

You can also check a single package:

```bash
pnpm --filter @frontend-labs/showcase check
pnpm --filter @frontend-labs/vanilla-gantt check
pnpm --filter @frontend-labs/vanilla-outliner check
pnpm --filter @frontend-labs/quill-extensions check
```

## Data and Privacy Boundary

The code in this repository is designed for public portfolio use:

- Uses mock data only.
- Removes real business API calls.
- Removes organization and permission models.
- Removes private product workflows.
- Keeps frontend interaction architecture, state synchronization, rendering logic, and editor behavior.

The goal is to show reusable frontend engineering ability without exposing private business context.
