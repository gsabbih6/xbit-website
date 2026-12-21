import 'server-only';
import { database, findLead } from './lead-store';
import { sendAlert, sendConfirmation } from './send-alert';

type Queue = 'lead_alerts' | 'lead_confirmations';
type Pending = { leadId: number; attempts: number };

// Claim one row atomically. A crashed process can hold it for at most two minutes.
function claim(queue: Queue): Pending | undefined {
  const now = Date.now();
  return database().prepare(`
    UPDATE ${queue} SET nextAttempt = ?, attempts = attempts + 1
    WHERE leadId = (
      SELECT leadId FROM ${queue} WHERE sentAt IS NULL AND nextAttempt <= ?
      ORDER BY nextAttempt, leadId LIMIT 1
    )
    RETURNING leadId, attempts
  `).get(now + 120_000, now) as Pending | undefined;
}

const running = new Set<Queue>();

async function drain(queue: Queue) {
  if (running.has(queue)) return;
  running.add(queue);
  try {
    for (let count = 0; count < 20; count++) {
      const job = claim(queue);
      if (!job) break;
      const { leadId, attempts } = job;
      try {
        const lead = findLead(leadId);
        if (!lead) continue;
        if (queue === 'lead_alerts') await sendAlert(lead);
        else await sendConfirmation(lead);
        database().prepare(`UPDATE ${queue} SET sentAt = ? WHERE leadId = ?`).run(Date.now(), leadId);
      } catch {
        const wait = Math.min(3600, 30 * 2 ** Math.min(attempts - 1, 7));
        database().prepare(`UPDATE ${queue} SET nextAttempt = ? WHERE leadId = ?`)
          .run(Date.now() + wait * 1000, leadId);
        console.error(`${queue} #${leadId} failed on attempt ${attempts}. Retrying in ${wait}s.`);
      }
    }
  } catch {
    console.error(`Cannot process ${queue}. Check the persistent database.`);
  } finally {
    running.delete(queue);
  }
}

export async function deliverAlerts() {
  await Promise.all([drain('lead_alerts'), drain('lead_confirmations')]);
}
