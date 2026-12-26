# Deployment preparation for Phase 3B-5

Use the existing Node, Express and PostgreSQL host. Prepare a separate release directory from reviewed source and the lockfile. Preserve the current application, environment and backup history. No schema change is needed for React.

## Build and start

Use Node 24 LTS. From the project root in a preparation environment run

```powershell
npm ci --include=dev
npm run build
```

Vite generates `frontend/dist/index.html`, `login.html`, `.vite/manifest.json` and hashed `assets/`. Include the hidden manifest when packaging. Keep the matching server, static PWA files, official logo, derived icons, compatibility redirects, production dependencies and database configuration module together. Keep secrets outside version control and frontend files. The [README](../README.md) describes development.

For local inspection using existing loopback configuration run `npm start` and visit `http://127.0.0.1:8080`. Startup does not compile the frontend. For isolated review use the [test commands](ADMINISTRATOR-GUIDE.md).

## Approved HTTPS rollout

1. Complete the [LAN checklist](LAN-DEPLOYMENT-CHECKLIST.md), including a verified [recovery rehearsal](BACKUP-AND-RECOVERY.md). Confirm existing schema, sessions, receipts, shared Admin and grants. Review optional migration 004 separately.
2. Schedule maintenance. Resolve outstanding requests and drafts before switching the complete release. Stop the old process before replacing files. Express reads the manifest at startup.
3. Configure the protected settings for `NODE_ENV=production`, the exact HTTPS `APP_ORIGIN` and `TRUST_PROXY=1` only behind a trusted loopback proxy. Use `npm start` under the approved service account. Keep Express and PostgreSQL on loopback.
4. Proxy every path to Express, including `/login`, `/assets/`, manifest, worker, offline files and `/api/`. Overwrite forwarded headers, disable caching and retain security headers. Never expose the checkout or use a static SPA fallback. See [authentication](AUTHENTICATION.md).
5. Test direct routes, logout, no-store responses, CSRF, cookies, print preview and [worker updates](PWA.md) in a trusted profile. Verify installation and Pashto rendering. Obtain supervisor approval before reopening writes.

## Rollback

Keep the previous reviewed release intact. Stop writes, investigate pending UUIDs and switch the application back as a unit. Restart Express and review worker activation and client reloads. A frontend rollback does not require inventory restoration. Do not erase browser data to force updates. Follow the separately approved recovery procedure for suspected data loss.
