import 'server-only';
import { DatabaseSync } from 'node:sqlite';
import { isAbsolute, join, resolve } from 'node:path';
import { mkdirSync } from 'node:fs';
import type { Inbox, Lead, Submission } from './leads';

let connection: DatabaseSync | undefined;

export function database() {
  if (connection) return connection;

  // Production must use an explicitly configured persistent directory.
  const volume = process.env.RAILWAY_VOLUME_MOUNT_PATH;
  let directory = process.env.RAILWAY_ENVIRONMENT_ID ? volume : process.env.LEADS_DATA_DIR;
  if (!directory && process.env.NODE_ENV === 'development') {
    directory = resolve('.data');
    mkdirSync(directory, { recursive: true, mode: 0o700 });
  }
  if (!directory || !isAbsolute(directory)) throw new Error('Lead storage unavailable');

  const db = new DatabaseSync(join(directory, 'leads.sqlite'));
  db.exec(`
    PRAGMA busy_timeout = 5000;
    PRAGMA journal_mode = WAL;
    PRAGMA synchronous = FULL;
    CREATE TABLE IF NOT EXISTS leads (
      id INTEGER PRIMARY KEY,
      createdAt INTEGER NOT NULL,
      name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT NOT NULL, company TEXT NOT NULL,
      service TEXT NOT NULL, budget TEXT NOT NULL, message TEXT NOT NULL, source TEXT NOT NULL,
      pageUrl TEXT NOT NULL, referrer TEXT NOT NULL,
      utmSource TEXT NOT NULL, utmMedium TEXT NOT NULL, utmCampaign TEXT NOT NULL,
      stage TEXT NOT NULL DEFAULT 'New', notes TEXT NOT NULL DEFAULT '', revision INTEGER NOT NULL DEFAULT 0
    ) STRICT;
    CREATE INDEX IF NOT EXISTS recent_leads ON leads (email, createdAt);
    CREATE INDEX IF NOT EXISTS lead_stage ON leads (stage, id);
    CREATE TABLE IF NOT EXISTS sessions (
      digest TEXT PRIMARY KEY, expiresAt INTEGER NOT NULL
    ) STRICT;
    CREATE TABLE IF NOT EXISTS lead_alerts (
      leadId INTEGER PRIMARY KEY REFERENCES leads(id) ON DELETE CASCADE,
      attempts INTEGER NOT NULL DEFAULT 0,
      nextAttempt INTEGER NOT NULL,
      sentAt INTEGER
    ) STRICT;
    CREATE INDEX IF NOT EXISTS pending_alerts ON lead_alerts (nextAttempt) WHERE sentAt IS NULL;
    -- Insert and enqueue in the same transaction. Retries that insert no lead
    -- generate no alert, and existing leads aren't backfilled on upgrade.
    CREATE TRIGGER IF NOT EXISTS queue_new_lead AFTER INSERT ON leads BEGIN
      INSERT INTO lead_alerts (leadId, nextAttempt) VALUES (NEW.id, NEW.createdAt);
    END;
    -- Keep visitor delivery independent of operator alerts, including on upgrades.
    CREATE TABLE IF NOT EXISTS lead_confirmations (
      leadId INTEGER PRIMARY KEY REFERENCES leads(id) ON DELETE CASCADE,
      attempts INTEGER NOT NULL DEFAULT 0,
      nextAttempt INTEGER NOT NULL,
      sentAt INTEGER
    ) STRICT;
    CREATE INDEX IF NOT EXISTS pending_confirmations ON lead_confirmations (nextAttempt) WHERE sentAt IS NULL;
    CREATE TRIGGER IF NOT EXISTS confirm_new_lead AFTER INSERT ON leads BEGIN
      INSERT INTO lead_confirmations (leadId, nextAttempt) VALUES (NEW.id, NEW.createdAt);
    END;
  `);
  connection = db;
  return db;
}

export function recordSubmission(lead: Submission) {
  const now = Date.now();
  // A retry after a lost response must not create another copy of the same inquiry.
  database().prepare(`
    INSERT INTO leads (createdAt, name, email, phone, company, service, budget, message, source,
      pageUrl, referrer, utmSource, utmMedium, utmCampaign)
    SELECT $now, $name, $email, $phone, $company, $service, $budget, $message, $source,
      $pageUrl, $referrer, $utmSource, $utmMedium, $utmCampaign
    WHERE NOT EXISTS (
      SELECT 1 FROM leads WHERE email = $email AND createdAt > $cutoff AND source = $source
        AND service = $service AND message = $message AND name = $name AND phone = $phone
        AND company = $company AND budget = $budget
    )
  `).run({ ...lead, now, cutoff: now - 5 * 60_000 });
}

export function findLead(id: number) {
  return database().prepare('SELECT * FROM leads WHERE id = ?').get(id) as Lead | undefined;
}

export function listLeads(search: string, source: string, stage: string, requestedPage: number): Inbox {
  const db = database();
  const where = `WHERE ($source = '' OR source = $source)
    AND (CASE WHEN $stage = '' THEN stage != 'Archived' ELSE stage = $stage END)
    AND ($search = '' OR instr(lower(name || ' ' || company || ' ' || email || ' ' || phone ||
      ' ' || service || ' ' || message || ' ' || notes), lower($search)) > 0)`;
  const filters = { source, stage, search };
  const total = Number(db.prepare('SELECT COUNT(*) AS n FROM leads ' + where).get(filters)?.n);
  const unread = Number(db.prepare("SELECT COUNT(*) AS n FROM leads WHERE stage = 'New'").get()?.n);
  const limit = 25;
  const pages = Math.max(1, Math.ceil(total / limit));
  const page = Math.max(1, Math.min(requestedPage, pages));
  const leads = db.prepare('SELECT * FROM leads ' + where + ' ORDER BY id DESC LIMIT $limit OFFSET $offset')
    .all({ ...filters, limit, offset: (page - 1) * limit }) as Lead[];
  return { leads, total, unread, page, pages };
}

export function updateLead(change: Pick<Lead, 'id' | 'stage' | 'notes' | 'revision'>) {
  return database().prepare(`
    UPDATE leads SET stage = $stage, notes = $notes, revision = revision + 1
    WHERE id = $id AND revision = $revision
  `).run(change).changes === 1;
}
