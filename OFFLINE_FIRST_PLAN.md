# Seva360 Offline-First Foundation

This branch adds the first PWA/offline foundation. It does not yet make all Seva360 modules fully offline.

## Added
- `manifest.webmanifest`: install metadata for supported mobile and desktop browsers.
- `sw.js`: caches only the basic app shell and serves a safe offline fallback. It deliberately does not cache API responses, login requests, or user-specific pages/data.
- `offline-db.js`: IndexedDB foundation with local record storage and a pending-sync queue.
- `offline.html`: offline fallback screen.
- `index.html`: PWA manifest and service-worker registration.
- `server.js`: explicit routes for the PWA shell files.

## Important current limitations
- The existing backend still requires MongoDB for login and sessions. This branch has not yet been migrated to Google Sheets / Apps Script.
- Offline login and offline access to role-specific pages are not enabled. Do not bypass server-side authorization to make those pages appear offline.
- The IndexedDB helper is not yet connected to Duty Chart, Contact, Pending, Permission, Leave, or other modules.
- The IndexedDB browser store is not encrypted by this foundation. Do not store real sensitive police records in it until device security, encryption, backup, and departmental approval have been addressed.
- No Google Apps Script endpoint is configured. The sync queue is only a local foundation; no data is uploaded yet.
- No advertising code has been added.

## Next implementation phases
1. Review and map the existing modules and their data fields.
2. Define an approved, minimal data model and per-role access rules.
3. Implement device authorization and secure offline access with an expiry/revocation strategy.
4. Implement conflict-safe synchronization through a private Google Apps Script endpoint, after validating Google account quotas and security suitability.
5. Connect one low-risk module first, test offline/online sync, then migrate remaining modules.
6. Add a small optional dashboard advertisement only after departmental approval and privacy review.

## Branch safety
All work is on `backend-development`. The `master` branch is unchanged.
