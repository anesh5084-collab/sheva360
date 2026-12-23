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
- Offline login and offline access after a page reload are not enabled. The current Contact offline workflow requires the user to have opened the page and authenticated while online; do not bypass server-side authorization to make role-specific pages appear offline.
- Contact now uses IndexedDB to cache approved contacts and queue new contact requests while the Contact page is already open. Other modules are not connected yet.
- The IndexedDB browser store is not encrypted by this foundation. Do not store real sensitive police records in it until device security, encryption, backup, and departmental approval have been addressed.
- Contact requests can sync to the authenticated MongoDB backend through `/api/contacts/sync` when connectivity returns. Other record types are not synced.
- No advertising code has been added.

## Next implementation phases
1. Test Contact cache and request sync with dummy records, including duplicate submissions, validation failures, and multiple devices.
2. Define an approved, minimal data model and per-role access rules.
3. Implement device authorization and secure offline access with an expiry/revocation strategy.
4. Add secure offline authentication/device authorization and a conflict-safe sync policy before enabling offline access after reload.
5. Connect one low-risk module at a time, test offline/online sync, then migrate remaining modules.
6. Add a small optional dashboard advertisement only after departmental approval and privacy review.

## Branch safety
All work is on `backend-development`. The `master` branch is unchanged.
