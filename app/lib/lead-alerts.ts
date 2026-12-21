import 'server-only';
import { database, findLead } from './lead-store';
import { sendAlert } from './send-alert';

type Pending = { leadId: number; attempts: number };

// Claim one row atomically. A crashed process can hold it for at most two minutes.
function claim(): Pending | undefined {
  const now = Date.now();
  return database().prepare(`
    UPDATE lead_alerts SET nextAttempt = ?, attempts = attempts + 1
    WHERE leadId = (
      SELECT leadId FROM lead_alerts WHERE sentAt IS NULL AND nextAttempt <= ?
      ORDER BY nextAttempt, leadId LIMIT 1
    )
    RETURNING leadId, attempts
  `).get(now + 120_000, now) as Pending | undefined;
}

let running = false;

export async function deliverAlerts() {
  if (running) return;
  running = true;
  try {
    for (let count = 0; count < 20; count++) {
      const job = claim();
      if (!job) break;
      const { leadId, attempts } = job;
      try {
        const lead = findLead(leadId);
        if (!lead) continue;
        await sendAlert(lead);
        database().prepare('UPDATE lead_alerts SET sentAt = ? WHERE leadId = ?').run(Date.now(), leadId);
      } catch {
        const wait = Math.min(3600, 30 * 2 ** Math.min(attempts - 1, 7));
        database().prepare('UPDATE lead_alerts SET nextAttempt = ? WHERE leadId = ?')
          .run(Date.now() + wait * 1000, leadId);
        console.error(`Lead alert #${leadId} failed on attempt ${attempts}. Retrying in ${wait}s.`);
      }
    }
  } catch {
    console.error('Cannot process lead alerts. Check the persistent database.');
  } finally {
    running = false;
  }
}
