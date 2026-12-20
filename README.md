# Xbit Innovations

Use Node 24 (`nvm use`) and install dependencies with `npm ci`. Start the website with `npm run dev`.

## Lead inbox

Open [the production inbox](https://www.xbitinnovations.com/admin/leads) and use the `LEADS_ADMIN_KEY` variable from the production website service in Railway. Keep it in a password manager. Sign out on shared devices. Rotating the key and redeploying invalidates existing sessions.

Both forms write directly to SQLite. The inbox refreshes every minute while open. Search by contact, project or notes and filter by form or status. Open a lead to reply from your mail app, change its status or save a private note. Archived leads are available under the status filter. Follow-up is manual.

### Deployment

- Keep a single Node 24 website instance with a persistent volume mounted at `/data`. Railway supplies `RAILWAY_VOLUME_MOUNT_PATH`. Keep the volume attached across releases. The service refuses submissions when storage is missing.
- Generate the private `LEADS_ADMIN_KEY` with `openssl rand -hex 32`. Never use a public variable for this key. Serve the inbox over HTTPS.
- Back up the volume before replacing it. Use a volume snapshot or SQLite's backup command to include committed changes in the write-ahead log.
- In development, use a separate key in `.env.local`. Local submissions default to `.data/leads.sqlite`. Outside Railway, a production build requires `LEADS_DATA_DIR` set to an existing absolute directory outside the web root.

### Checks

Run `npm run lint`, `npm run build` and `npm run test:leads`. The integration tests start local production servers with temporary databases and keys. They cover both forms, duplicate retries, restart persistence, access control, status updates, stale edits, sign-out and storage failure.
