# How the system works

Vite compiles separate React entries for login and the authenticated workspace. `app/api.js` sends authenticated
requests to Express; it never connects directly to PostgreSQL. `app/store.js` keeps
the current view in memory and refreshes it from the server. PostgreSQL is the only
inventory authority. Three staff computers see the same records after refreshing.

Express authenticates the shared Admin with bcrypt and stores sessions in PostgreSQL.
Cookies are HttpOnly/SameSite, and HTTPS configuration enables Secure. Mutations
need the current CSRF token. Queries use parameters, and the static file allowlist
excludes `.env`, database code, tests, tools and archived sources.

Stock uses one `POST /api/stock-operations` for a single material or batch. The server
locks material rows in a consistent order, checks exact decimal amounts, updates
balances and inserts history in one transaction. Operation UUIDs prevent duplicate
effects. Metadata uses version checks to reject stale edits. No JavaScript/localStorage
stock system runs alongside the database.

`app/stock-input.js` translates keyboard numerals to exact ASCII decimal strings for
the API and calculates the preview using BigInt. The preview is not a reservation.
The final server balance wins when another client changes stock.

The optional archive column is introduced only by manually reviewed migration 004.
Without it the old schema works and archiving is unavailable. With it, the separate
versioned archive endpoint permits only zero-stock records. No relationships or
history are deleted. Active dashboard/search/report views omit archived records;
the Materials archive filter and global movement history retain access.

The service worker stores only six explicitly public offline resources. It does
not cache inventory HTML, API responses, credentials, CSRF tokens, reports or
transactions. Unfinished POST requests use the existing tab-scoped retry journal;
that is not an offline mutation queue. PWA updates do not force another tab to reload.

Files to start with: `frontend/src/App.jsx` (screens), `app/i18n.js` (English/Pashto),
`server/app.js` (security/serving), `server/inventory.js` (reads),
`server/inventory-writes.js` (metadata), `server/stock.js` (stock),
`server/material-archive.js` (optional archive), `tools/backup-database.mjs` (backup).

## React and Express

- `frontend/src/login.jsx` handles sign-in and language selection. `main.jsx` mounts one workspace. `App.jsx` uses hash routes, browser history, React state for the screen and dialogs, and a small context for shared actions. `useInventory.js` subscribes to the existing store with `useSyncExternalStore`. Dialog state survives background renders.
- `components/` supplies keyboard-accessible dialogs, tables, buttons, search, navigation and update handling. `pages/` covers dashboards, reports, printing, exports, settings and directories. `forms/metadata.js` whitelists editable fields. `forms/Stock.jsx` handles single operations and batches. `app/dashboard.js` and `app/search.js` contain pure selectors. CSS bars and SVG arcs share their values with the visible labels.
- `frontend/vite.config.js` uses a dedicated root and disables environment-file loading and public directory copying. `server/frontend.js` follows the manifest from the login and inventory HTML entries. Shared React and translation code is public with login. The inventory entry and private dependencies require the Admin session.
- Root `index.html` is a file-origin export utility. Express serves the generated homepage. `app/data.js` retains legacy serialization and test models. The workspace uses its UUID generator and export keys only. The bilingual offline document works without a private app bundle.

## Branding and typography

The supplied 1254 × 1254 `assets/IT_Logo.png` appears on sign-in, navigation and printed reports. `favicon.png` is a 48 px downsample. The 192 and 512 px manifest icons preserve the aspect ratio with white padding of roughly 11% per side.

English uses Segoe UI with Tahoma and Arial fallbacks. No licensed Bahij Badr file was found. Pashto uses locally installed Noto Naskh Arabic, Segoe UI, Tahoma or system fallback. There is no external font service. Supply **Bahij Badr Regular** in WOFF2 with permission for local web embedding (for example `BahijBadr-Regular.woff2`) and any separately licensed bold face. Place approved files under `frontend/src/assets/fonts/`. Add the actual weights via `@font-face` in `tokens.css`, put the family first in `:lang(ps)` and include emitted font assets in the manifest allowlist. Recheck connected letters, numerals, forms, charts, PDF and paper output with fluent staff.
