import 'server-only';
import type { Source } from './leads';

export async function sendAlert(job: { leadId: number; source: Source; createdAt: number }) {
  const { SENDGRID_API_KEY: token, LEAD_ALERT_FROM: from, LEAD_ALERT_TO: to } = process.env;
  if (!token || !from || !to) throw new Error('Missing SendGrid configuration');

  // Keep names, messages and contact details in the authenticated inbox.
  const type = job.source === 'homepage-build-plan' ? 'build plan' : 'contact';
  const when = new Date(job.createdAt).toUTCString();
  const link = 'https://www.xbitinnovations.com/admin/leads?lead=' + job.leadId;
  const body = `A new ${type} request arrived on the Xbit website on ${when}.\n\nOpen lead #${job.leadId} in your private inbox to review the request and follow up.\n${link}\n`;
  const response = await fetch('https://api.sendgrid.com/v3/mail/send', {
    method: 'POST', redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(12_000),
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: { email: from, name: 'Xbit Innovations' },
      personalizations: [{ to: [{ email: to }] }],
      subject: `New Xbit ${type} request #${job.leadId}`,
      content: [{ type: 'text/plain', value: body }],
      tracking_settings: {
        click_tracking: { enable: false, enable_text: false },
        open_tracking: { enable: false },
      },
    }),
  });
  if (response.status !== 202) {
    console.error(`SendGrid returned HTTP ${response.status} for lead #${job.leadId}.`);
    throw new Error('SendGrid did not accept the alert');
  }
}
