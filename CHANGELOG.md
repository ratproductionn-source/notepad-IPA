# Changelog

## Unreleased — Rich editing and iPhone builds

- Replaced appended formatting examples with a selection-aware TipTap editor. Legacy note bodies render as Markdown, including bold, italics, and checklists.
- Fixed global search scope, task navigation, focus mode, archive/restore, and the empty editor when the welcome note has been deleted.
- Added phone-sized navigation, bundled fonts, and motion that respects system accessibility settings.
- Added browser regression tests and a manually triggered GitHub Actions workflow for signed Ad Hoc IPAs and unsigned Simulator builds.

## 0.1.0 — Initial workspace

- Added Mochi Notes React + TypeScript + Vite application and visual identity.
- Added editable notes, folders, favorite/pinned filters, basic search, and local browser persistence.
- Added a small persistent task list, progress display, theme picker, and keyboard shortcuts for new note and search.
- Added an example Khmer Unicode note.
- Verified TypeScript and production web build with `pnpm build`.
