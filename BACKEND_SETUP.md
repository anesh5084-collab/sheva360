# Seva360 backend setup

The backend is being added on the `backend-development` branch. The existing `master` branch is not changed.

## Requirements
- Node.js 20 or newer
- MongoDB (local or managed)

## Run locally
1. Install Node.js and MongoDB.
2. Copy `.env.example` to `.env`.
3. Set `MONGODB_URI` and a long random `SESSION_SECRET`.
4. Run `npm install`.
5. Run `npm start`.
6. Open `http://localhost:3000`.

## User accounts
There is deliberately no default username/password in the repository. User documents must be provisioned by a trusted administrator using a bcrypt password hash. Never commit real passwords, database credentials, session secrets, or police-station personal data.

User roles are `sho`, `admin`, `hcm`, and `user`.

## Security notes
- Login uses bcrypt password verification, session ID regeneration, MongoDB-backed sessions, HTTP-only cookies, and login rate limiting.
- Protected HTML pages are served through role-checked routes. The repository root is not exposed as a public static directory.
- User location sharing is disabled by default (`allowedForMap: false`). Location updates are rejected until an authorized process enables sharing for that user.
- Use HTTPS in production and set `NODE_ENV=production`.
- This is the first backend foundation, not a completed security audit. Contact-directory APIs and the remaining frontend integrations still need implementation and testing before real operational use.
