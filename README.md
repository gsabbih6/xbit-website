# Xbit Innovations

Use Node 24 (`nvm use`) and install dependencies with `npm ci`. Start the website with `npm run dev`.

## Lead inbox

[Open the production inbox](https://www.xbitinnovations.com/admin/leads). The production service runs on the Xbit homelab in Kubernetes, in namespace `xbit-website`, deployment `site`. Its operator key comes from the `inbox-auth` Secret. Keep the key private and sign out on shared devices. Rotating it and restarting the service invalidates existing sessions.

Both forms write to SQLite. Search by contact, project or notes and filter by form or status. Open a lead to reply from your mail app, change its status or save a private note. Archived leads are available under the status filter.

## SendGrid alerts

Set the following server-side environment variables at runtime.

- `SENDGRID_API_KEY` comes from field `key` of the `lead-sendgrid` Secret. The key requires only Mail Send permission.
- `LEAD_ALERT_FROM` must be an address on a verified SendGrid domain.
- `LEAD_ALERT_TO` is the single operator address for both forms. Leave this unset for local development.

Each new lead queues two emails in the same SQLite transaction. Existing records are not backfilled. The operator receives the full submitted contact and project details, attribution, timestamp, and a link to manage the lead. Reply in your email client to contact the visitor directly. Private notes stay in the lead inbox.

Visitors receive a separate confirmation for their form with the one-business-day response commitment. It uses fixed text and directs replies to `info@xbitinnovations.com`. It excludes form contents, internal links, and the operator address.

The server sends after the response and checks pending work on startup and every ten seconds. Failed attempts retry independently after 30 seconds with exponential backoff up to one hour. Inspect `lead_alerts` and `lead_confirmations` for pending rows where `sentAt IS NULL`. A timestamp indicates SendGrid accepted the request. Delivery can repeat if the server loses the response after acceptance.

## Deployment

- Keep one long-lived Node 24 instance. The homelab mounts the `inbox-data` claim at `/data` and sets `LEADS_DATA_DIR=/data`. Keep the volume attached across releases. The service refuses submissions when storage is missing.
- Serve the inbox over HTTPS. Generate a private `LEADS_ADMIN_KEY` with `openssl rand -hex 32`. Never expose this key in a public environment variable. Use a separate key in `.env.local` for development, which stores submissions in `.data/leads.sqlite`.
- Build with `XBIT_STANDALONE=1 npm run build` for the homelab. Copy `public` and `.next/static` into the corresponding paths under `.next/standalone` and run `node server.js` there.
- Verify the `inbox-snapshot` CronJob before replacing storage. Use a volume snapshot or SQLite's backup command to include committed changes in the write-ahead log.

## Checks

Run `npm run lint`, `npm run build` and `npm run test:leads`. The integration tests start local production servers with temporary databases and a simulated SendGrid receiver. They cover both forms, duplicate retries, restart persistence, access control, status changes, stale edits, sign-out, storage failure and alert recovery.
