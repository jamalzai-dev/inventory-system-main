# Phase 3B-5 verification and implementation report

13 December 2026 · KDRU Information Technology Directorate · Local review on Windows

## 1. Executive summary

React and Vite now power sign-in and the entire authenticated inventory workspace. Express remains the single web origin. PostgreSQL remains authoritative for inventory, stock movements and sessions. Local verification passed **151 automated tests**, including **43 real PostgreSQL scenarios**, and **105 browser checks**. The browser suites exercised **998 primary layout cases**. These counts overlap as documented below.

The application is built for local review. Bahij Badr requires a licensed webfont. The university database, credentials, deployed applications and network configuration were left alone. No legacy import, live restore, production migration, Git staging, commit, push or deployment was performed.

## 2. Starting point

The starting checkout was `main` at `0bc7fce`. There were no tracked working or staged differences. The supplied untracked `assets/IT_Logo.png` remains intact. Review covered the earlier [verification](PHASE-3B-4-VERIFICATION.md), guides, source and assets, legacy recovery, schema and migrations, archive capability, API contracts, authentication, worker and tests. The original UI combined navigation, DOM replacement, forms, printing and event handling in a roughly 51 KB entry script. Page changes replaced history, branding space was unused and bright surfaces, repeated descriptions and crowded mobile actions competed with the inventory.

Before implementation, the original **148 automated tests**, **43 database scenarios within those tests**, **99 browser checks** and **480 primary layout cases** passed. The original dashboard was also reviewed visually. Baseline logs under `tests/artifacts/phase-3b-5/` are `base-test.log`, `base-browser.log`, `base-integration.log` and `base-pwa.log`.

## 3. React architecture

- Two Vite HTML entries separate sign-in from the authenticated app. Express reads the build manifest at startup. The login graph includes shared React and translations. The private entry and its exclusive dependencies require a server session.
- Functional components use local form state, a small workspace context and `useSyncExternalStore` to subscribe to the existing inventory store. API communication, decimal calculations, validation, selection and translations stay outside page markup. A synchronous submission guard covers the interval before a disabled button renders.
- Hash routes support bookmarks, Back, Forward and refresh. Global search groups matches and supports keyboard selection. Settings retains the language, appearance and sign-out controls. The mobile menu traps focus and returns it to its trigger.
- The root file-origin utility remains available solely for recovery exports. The bilingual offline document remains independently usable when private bundles cannot load. Neither provides a second inventory editor.

## 4. Project structure

| Path | Responsibility |
| --- | --- |
| `frontend/` | Vite configuration and workspace and login HTML |
| `frontend/src/` | Mounts, context, store subscription, global and login styling |
| `frontend/src/components/` | Layout, search, updates, dialogs and reusable controls |
| `frontend/src/forms/` | Metadata whitelist, record forms, single and batch stock |
| `frontend/src/pages/` | Dashboard, directories, settings, exports, reports and printing |
| `app/` | Shared API, store, authentication, business rules, translations and isolated recovery |
| `assets/` | Original university artwork and icon sizes |
| `server/`, `db/`, `tools/` | Express and manifest handling, existing SQL, startup and administrative tools |
| `tests/`, `docs/` | Regression coverage, disposable fixtures and operational guides |

## 5. Interface and workflow

The light canvas is `#F1F5F9` with `#FAFBFC` surfaces. The dark palette uses `#101827` and `#182338`. Shared tokens define borders, focus, text, links and stock states. Compact navigation, aligned numeric columns, labeled mobile records and scoped chart scrolling keep frequent tasks reachable. Dialogs preserve drafts on correctable failures, distinguish destructive actions and restore keyboard focus. Feedback follows server confirmation.

Reports retain values, units and stock information with a high-contrast white print layout in both themes. Full-width printing uses ten columns. Narrow print views stack fields. Data exports stay read-only. The browser cannot restore central inventory from JSON. PostgreSQL backup and restoration procedures remain in the [recovery guide](BACKUP-AND-RECOVERY.md).

## 6. Content cleanup

Removed the central-inventory heading, the university-server promotional line and the translation-review reminder in both languages. Repeated screen descriptions and development guidance were trimmed. Authentication errors, validation, uncertain-outcome instructions, unavailable-server states, deletion restrictions and the difference between an export and a database backup remain visible where relevant.

## 7. University identity

The supplied 1254 × 1254 PNG appears at sign-in, in desktop and mobile navigation and on printed reports. A proportional 48 px favicon and padded 192 and 512 px installation icons use the same artwork and colors. White margins of approximately 11% per side protect the circular mark from mask cropping. No replacement artwork was drawn. There is no separate collapsed desktop rail.

## 8. Typography

**Bahij Badr is pending.** No licensed font file was present. No external font was downloaded or linked. Supply `BahijBadr-Regular.woff2` with local web-embedding permission and any additional licensed weight files. The [system overview](SYSTEM-OVERVIEW.md) describes font placement, weight declarations and the required asset allowlist change.

Pashto currently uses installed Noto Naskh Arabic, Segoe UI, Tahoma or system fallback. English starts with Segoe UI. Screenshot review covered RTL direction, joining, spacing, labels, numbers, inputs, tables, charts, dialogs and print media with the available fonts. Pashto uses localized digits. Staff should sign off on language and glyph quality on the actual computers, especially after a font change.

## 9. Materials, stock and data integrity

1. Search or filter Materials, then choose Adjust Stock on the record. Creation starts at zero. The metadata form excludes quantity from PATCH.
2. Choose Add Stock or Remove Stock, enter the quantity and review the current and expected balances. English, Pashto and Arabic digit input is normalized to decimal strings. BigInt arithmetic avoids floating-point rounding.
3. Confirm once. A batch removal reviews each quantity and resulting balance before one `POST /api/stock-operations`. The server checks availability under row locks and commits balances and history atomically. The preview cannot reserve stock.
4. Review confirmed movements globally or for one material. History is paginated. Version checks protect metadata edits. Zero stock alone does not authorize historical deletion. With archive support, eligible zero-stock records can be archived and reactivated while retaining movements. Without that capability the interface explains the restriction.

If a POST response is lost, keep the same tab open. Reconnect, refresh and use the pending retry with its original UUID. The existing tab-scoped `sessionStorage` journal temporarily retains unresolved POST payloads and keys across reloads. It is cleared on resolution. Reissuing a fresh operation could duplicate a change. If the tab is lost, reconcile with the server and movement history first. There is no background submission.

## 10. Dashboard and charts

The dashboard counts active material records. Status links open the relevant Materials filter. Category bars scale from zero to the largest count. The donut partitions the same records into healthy, low and out-of-stock groups. Labels, numeric legends and tooltips expose the values. Empty categories and empty inventory are handled explicitly. The inventory preview preserves search and filtering. Movement detail is available on demand in Materials and Reports. There are no invented trends or sums across incompatible units. The dashboard reads refreshed collections, which can change between separate API reads.

## 11. Security and PWA verification

- Reviewed retained bcrypt authentication, PostgreSQL session handling, session expiry, HttpOnly/SameSite and HTTPS Secure cookie settings, CSRF validation, origin checks, parameterized queries, version checks, PostgreSQL constraints and transactions. HTTP and browser tests cover login, repeated submits, logout, protected files and APIs, expired sessions, headers, sanitized failures and offline behavior. Live HTTPS and university grants require separate administrative verification.
- Vite has its own root with environment-file loading and public-directory copying disabled. Express serves validated filenames from the build graph. The build tests inspect separation, sensitive content and worker behavior. Credentials, tokens and inventory responses are excluded from web storage. The browser manages the session through the server cookie. Language and theme preferences persist. Existing recovery data is left untouched.
- The manifest keeps KDRU IT Inventory, its existing app identity, start URL and scope. The worker remains at the existing URL and caches only the offline HTML, CSS, script, manifest and two icons. Activation removes earlier `kdru-public-` and `university-it-shell-` caches. Tests cover old cache removal and a waiting update with a draft open in another client. Activation is user-controlled when an update is waiting.
- Chromium reported no installability errors. A temporary headless Edge app-mode profile matched `display-mode: standalone` on launch and reload and navigated via the mobile menu. Offline navigation shows the public fallback. Confirmation is blocked while offline and rechecked on reconnection. No private report, authenticated shell or API response is cached by the worker. There is no Background Sync or offline stock queue. Testing did not install software into a staff profile.

## 12. Automated and browser results

Windows, Node 24.15.0, npm 11.12.1, PostgreSQL 18, Playwright and headless Microsoft Edge 159.0.4402.55. The [administrator guide](ADMINISTRATOR-GUIDE.md) gives the exact environment variables and isolated commands. Logs here are relative to `tests/artifacts/phase-3b-5/`.

`npm test` rebuilt the app and reported **151 passed, 0 failed, 0 cancelled, 0 skipped, 0 todo** in 115.51 seconds. The total includes 78 model, configuration, client and policy tests, 27 Express HTTP tests with synthetic dependencies, 43 real database scenarios and three parent test containers. See `final-automated.log`. Three new automated tests cover metadata payloads, the production build boundary and old cache cleanup.

| Browser suite | Passed | Log |
| --- | ---: | --- |
| Authentication | 8 | `final-core.log` |
| General inventory | 19 | `final-core.log` |
| Redesign | 9 | `final-design.log` |
| Redesign edge cases | 7 | `final-design.log` |
| Stock and print | 9 | `final-core.log` |
| QA | 11 | `final-core.log` |
| UI stabilization | 6 | `final-core.log` |
| PostgreSQL integration | 22 | `final-integration.log` |
| PWA | 8 | `final-pwa.log` |
| React-specific checks | 5 | `final-react.log` |
| Standalone launch and reload | 1 | `final-react.log` |
| **Total** | **105** | **0 failed, 0 skipped** |

Reruns do not inflate these totals. The original behavioral checks were adapted to generated asset names, the supplied logo, concise copy and mounted React dialogs. Contrast tests accept equivalent CSS color serialization at the same thresholds. Defects found during development included a missing search ref, ambiguous batch selection, overlapping archive and delete actions, selected-operation contrast, Pashto digit display, cramped mobile print columns and long search hints. The corrected layouts and actions were exercised again. A disposable cluster sometimes exceeded its original 30-second initialization timeout during disk synchronization. The test helper now permits 120 seconds for initialization. Database checks and production timeouts are unchanged.

## 13. PostgreSQL scope

**43 database scenarios** comprise 17 metadata writes, 21 transactional stock cases, four optional archive cases and one custom-format dump restored into a different disposable database. These cover rollback, concurrency, replay, insufficient stock, full deduction to zero, fractional quantities, stale versions, records with history and preservation of balances, receipts and relationships.

The **22 integration browser checks** are included in the browser table separately. These cover independent clients, CRUD, lost committed responses followed by same-ID retries, conflicting deductions, stale edits, failure recovery, pagination, reporting and view consistency. Ordinary browser fixtures use synthetic authentication with in-memory sessions and disposable inventory storage. The PWA suite used PostgreSQL-backed sessions and three independent browser contexts. A separate clean-start smoke check used a limited database login, bcrypt, CSRF, a real session, private assets and the empty materials endpoint. It is excluded from all three counts. No university records, administrator password or live session were used.

## 14. Responsive and accessibility results

**998 primary layout executions passed** across overlapping suites. They represent repeated views at different sizes, languages and themes. They are included in the browser coverage and do not represent 998 devices.

| Matrix | Executions |
| --- | ---: |
| UI stabilization | 224 |
| Integration | 224 |
| Archive and stock actions in PWA | 32 |
| React login, seven sections and four dialog states × ten sizes × four language/theme pairs | 480 |
| Mobile navigation at seven widths × four pairs | 28 |
| Print at two widths × four pairs | 8 |
| Large inventory at two widths | 2 |

The 518 React executions are recorded in `screens/results.json`. Widths were 320, 375, 390, 428, 640, 720, 768, 1024, 1440 and 1920 CSS pixels. Coverage includes 320 × 400 short screens, 640 × 450 and separate 720 × 450 zoom-equivalent reflow, English LTR, Pashto RTL, light and dark. Large fixtures used 500 materials and 80 long Pashto category names, including five empty categories. Additional breakpoint, authentication, offline and ordinary page loops are excluded from the total.

Checks covered page containment, reachable controls, mobile actions, keyboard search, dialog focus, Escape, return focus, selected contrast ratios, print readability and browser errors. Chart regions may scroll locally. Screenshot review supplemented the automated checks. Physical zoom, assistive speech and a full accessibility audit remain outside this evidence.

## 15. Production build

Vite 8.3.8 transformed **43 modules** and emitted two HTML entries, `frontend/dist/.vite/manifest.json` and hashed CSS and JavaScript. Final build sizes in kB follow.

| Output | Raw | Gzip |
| --- | ---: | ---: |
| Workspace JS | 57.62 | 18.35 |
| Shared React and related code | 252.31 | 79.79 |
| Login JS | 3.47 | 1.55 |
| Workspace CSS | 34.30 | 7.72 |
| Login CSS | 4.30 | 1.76 |

A separate clean directory passed `npm ci --include=dev --prefer-offline --no-audit --no-fund`, `npm run build` and the startup entry `node tools/serve.mjs` against disposable PostgreSQL. See `clean-release.log`. That smoke run preceded the final shortening of two search hints. The final build and browser runs include those text edits. Production deployment and the development watch cycle were not run.

## 16. Visual review evidence

Local, Git-ignored evidence uses synthetic records. Under `tests/artifacts/phase-3b-5/screens/`, the React runner saves **110 individual screenshots**. For each listed view, combine the name with `-{390|1440}-{en|ps}-{light|dark}.png`.

- Main views include `login`, `dashboard`, `materials`, `categories`, `suppliers`, `backup` (exports), `settings` and `reports`.
- Other states include `edit` (record form), `adjust`, `batch`, `history` and `print`. The mobile menu uses `menu-390-` with each language and theme. The two large cases are `large-320-ps-dark.png` and `large-1440-ps-dark.png`.
- Review included desktop and mobile captures of all main pages across the four language/theme combinations, contact sheets, stock dialogs and print media. Example files are `dashboard-1440-en-light.png`, `materials-390-ps-dark.png`, `adjust-390-ps-light.png` and `print-1440-ps-dark.png`. Contact sheets are review aids from development. The individual captures are the rerunnable evidence.
- Additional files in `tests/artifacts/phase-3b-5/` include `archive-materials-320-ps.png`, `adjust-320-ps.png`, `offline.png` and `pwa-results.json`. The PDF is `tests/artifacts/phase-3b-2-1/inventory-print.pdf`. Integration results are in `tests/artifacts/phase-3b-3/results.json`.

## 17. File inventory

Paths below are relative to the project root. Where a directory is given, each listed filename is inside it.

**Created**

- `frontend/` — `index.html`, `login.html`, `vite.config.js`.
- `frontend/src/` — `App.jsx`, `main.jsx`, `login.jsx`, `workspace.js`, `useInventory.js`, `tokens.css`, `styles.css`, `login.css`.
- `frontend/src/components/` — `Layout.jsx`, `Search.jsx`, `Update.jsx`, `ui.jsx`.
- `frontend/src/forms/` — `Record.jsx`, `Stock.jsx`, `metadata.js`.
- `frontend/src/pages/` — `Dashboard.jsx`, `Preferences.jsx`, `Records.jsx`, `Reports.jsx`.
- `server/frontend.js`, `app/recovery.css`, `assets/favicon.png`, `docs/PHASE-3B-5-VERIFICATION.md`.
- `tests/` — `react.test.js`, `react-browser.mjs`, `standalone-browser.mjs`.

**Modified**

- Root — `.gitignore`, `README.md`, `index.html`, `manifest.webmanifest`, `service-worker.js`, `package.json`, `package-lock.json`.
- `app/` — `auth.js`, `dashboard.js`, `decimal.js`, `i18n.js`, `icons.js`, `search.js`, `start.js`, `stock-input.js`, `store.js`.
- `assets/icon-192.png`, `assets/icon-512.png`, `server/app.js`, `tools/serve.mjs`.
- `docs/` — `ADMINISTRATOR-GUIDE.md`, `AUTHENTICATION.md`, `BACKUP-AND-RECOVERY.md`, `DEPLOYMENT.md`, `INVENTORY-INTEGRATION.md`, `LAN-DEPLOYMENT-CHECKLIST.md`, `PWA.md`, `STAFF-GUIDE.md`, `SYSTEM-OVERVIEW.md`, `TESTING.md`.
- `tests/` — `auth-browser.mjs`, `auth.test.js`, `browser.mjs`, `helpers/isolated-postgres.mjs`, `integration-browser.mjs`, `pwa-browser.mjs`, `pwa.test.js`, `qa-browser.mjs`, `redesign-browser.mjs`, `repository.test.js`, `ui-stabilization-browser.mjs`.

**Removed after replacement**

- `app/main.js`, `app/ui.js`, `app/pwa.js`, `app/styles.css`, `login.html`, `login/login.js`, `login/login.css`, `assets/inventory.svg`.

**Preserved** — `assets/IT_Logo.png` was supplied before this work and is still untracked. Include it with the new files in any future approved source release. SQL migrations, inventory endpoints, database backup tool and archived sources are unchanged. Generated `frontend/dist/`, local dependencies and test evidence are ignored.

## 18. Dependency decisions

- `react` and `react-dom` resolve to 19.3.1 in the lockfile. They supply the component runtime, hooks and browser rendering.
- `vite` is a development dependency pinned to 8.3.8. It compiles JSX and CSS, hashes outputs and generates the asset manifest. An initial 8.4.2 attempt lacked the matching Windows native Rolldown package in this environment. The pinned release passed a separate clean install and build.
- Existing browser history, CSS and SVG cover navigation and charts without an additional router, chart suite or global state package. Playwright remains an external test prerequisite.

## 19. Migration status

**No database migration is required for this frontend release** on the existing Phase 3B-4 schema. Keep the existing sessions and creation receipts. Do not reapply previously installed migrations. Migration [004](../db/migrations/004-material-archive.sql) is optional and was exercised only on disposable databases. Enabling archiving on the university database still needs authorization, a tested backup, a maintenance window and DBA review of schema, trigger and permissions. See the [administrator guide](ADMINISTRATOR-GUIDE.md). No action is needed to continue without archiving.

## 20. Remaining limitations and administrator tasks

- Obtain the licensed font and schedule fluent Pashto review. Check keyboards, connected script, screen-reader output, real paper pagination, touch controls and zoom on staff devices.
- Review the production role and grants, protected configuration, shared Admin credential controls, trusted LAN name, Nginx TLS, proxy settings, Secure cookies and firewall. Continue binding Express to loopback. Follow the [deployment instructions](DEPLOYMENT.md) and [LAN checklist](LAN-DEPLOYMENT-CHECKLIST.md) before any release.
- Verify an actual install, launch, previous-version upgrade, update and uninstall on university-managed browsers. Test shared changes from the three staff computers. The current results use separate browser contexts and temporary profiles on one machine.
- Confirm backup destinations, permissions, retention and scheduling. Rehearse a protected production backup in a separate restore environment. The fixture restore proves the tooling with synthetic data only.
- Keep the same tab for pending retries. A stock preview can become stale before confirmation. Refresh to see other clients’ changes. There is no live push or offline editing.

## 21. Start and review

On the configured server computer, use Node 24, the existing PostgreSQL service, reviewed schema, private environment and existing Admin. From the repository root, the current built workspace can start with `npm start`. For a clean checkout or a freshly reviewed release, run the following first two steps before starting Express.

```powershell
npm ci --include=dev
npm run build
npm start
```

1. Open `http://127.0.0.1:8080` and sign in with the existing Admin. Use the URL printed by the server if the configured port differs. Opening the root HTML file directly only opens recovery.
2. Review `/#dashboard`, select a status, then check `/#materials`, global search, history, Categories and Suppliers. Use Back, Forward and reload. Review `/#reports` in print preview and inspect the data export screen.
3. Use `/#settings` to switch English and Pashto and light and dark appearance. Check the narrow navigation. End the session through Settings → Sign out. Stop the server with Ctrl+C.
4. Keep write testing on disposable fixtures. Run the [isolated test commands](ADMINISTRATOR-GUIDE.md) for CRUD, stock, concurrency, PWA and screenshots. The local production-start command uses the configured database.
5. For development on Windows, run `npm run dev`, wait for its initial build and run `npm run dev:server` in another terminal with a development database. Refresh after a rebuild and restart. The [staff guide](STAFF-GUIDE.md) describes day-to-day operations.
