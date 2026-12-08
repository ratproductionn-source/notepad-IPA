# Mochi Notes

A local-first React notes workspace for a desktop browser or an iPhone. The iOS build uses Capacitor to bundle the same editor, fonts, and application assets inside the app. See **[Build and install on iPhone](docs/ios.md)** for the GitHub Actions setup.

## Run the web app

Use Node.js 24 and the pnpm version pinned in `package.json`.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open the URL printed by Vite. `pnpm build` type-checks the application and writes the production bundle to `dist/`; `pnpm preview` serves that bundle locally.

## Editing and navigation

- Select words and press **Bold** or **Italic**, or toggle a style and type at the caret. Heading, list, checklist, and quote buttons apply to the current block. The editor supports undo and redo.
- **Text color** applies to selected words or the text you type next. Choose a swatch, use the full color picker, or enter a hex code. **Default color** restores the theme's text color.
- Create, rename, duplicate, pin, favorite, archive, restore, or delete a note. Permanent deletion asks for confirmation.
- Search within a list or press **Ctrl/Cmd+K** for global note search. Use the arrow keys and Enter to open a result. **Ctrl/Cmd+N** creates a note.
- On a phone, tap a note to edit, **‹ Notes** to go back, or the menu button to open folders, tasks, and settings.
- Choose from six appearance palettes. Animations respect the system's Reduce Motion preference.

## Data

Notes, tasks, and theme are saved in `localStorage` for the current app or browser origin. The TipTap document stores formatting; a plain-text copy supports search. Legacy Markdown is rendered when opened. Opening an old note does not rewrite its body; on its first rich edit, the original string is retained in the note's `originalBody` field.

The iPhone app has **its own storage**. Installing it will not transfer notes from your desktop browser. Clearing site data or deleting the app can remove notes. This version has no sync, backups, SQLite, AI provider, or Windows installer. Fonts are bundled, with licenses in `public/licenses/`.

## Regression tests

```sh
pnpm build
pnpm exec playwright install chromium webkit
pnpm test
```

The tests exercise the production bundle using isolated browser storage. Set `PLAYWRIGHT_BROWSER=webkit` to use WebKit. To use an existing Microsoft Edge installation on Windows, run `$env:PLAYWRIGHT_CHANNEL='msedge'; pnpm test` in PowerShell. Browser tests at phone dimensions do not replace testing a signed build on an iPhone.
