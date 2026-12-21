import 'server-only';
import { isLeadEmail, sources, type Lead, type Submission } from './leads';

type AlertLead = Submission & Pick<Lead, 'id' | 'createdAt'>;

function escapeText(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&#39;').replace(/\r\n?|\n/g, '<br>');
}

function content(lead: AlertLead) {
  const title = `${sources[lead.source]} request #${lead.id}`;
  const link = 'https://www.xbitinnovations.com/admin/leads?lead=' + lead.id;
  const details = [
    ['Name', lead.name], ['Email', lead.email], ['Phone', lead.phone], ['Company', lead.company],
    ['Project', lead.service], ['Budget', lead.budget],
  ].filter(([, value]) => value);
  const attribution = [
    ['Received', new Date(lead.createdAt).toUTCString()], ['Page', lead.pageUrl],
    ['Referrer', lead.referrer], ['UTM source', lead.utmSource], ['UTM medium', lead.utmMedium],
    ['UTM campaign', lead.utmCampaign],
  ].filter(([, value]) => value);
  const message = lead.message || 'No additional project details provided.';
  const hint = 'Reply to this email to reach the person who submitted the form.';
  const lines = (fields: string[][]) => fields.map(([key, value]) => key + ': ' + value).join('\n');
  const text = [title, lines(details), 'Project details\n' + message, hint, lines(attribution),
    'Manage this lead\n' + link].join('\n\n');

  const rows = (fields: string[][]) => fields.map(([key, value]) =>
    `<tr><th align="left" valign="top" style="padding:4px 16px 4px 0;white-space:nowrap">${key}</th>
    <td style="padding:4px 0;overflow-wrap:anywhere;word-break:break-word">${escapeText(value)}</td></tr>`
  ).join('');
  const html = `<!doctype html><html lang="en"><body style="margin:0;color:#142326;background:#fff">
    <div style="max-width:600px;margin:auto;padding:24px;font:16px/1.55 Arial,sans-serif">
      <p style="margin:0;color:#086b5c;font-weight:bold">Xbit Innovations</p>
      <h1 style="margin:4px 0 20px;font-size:24px">${title}</h1>
      <table style="font:inherit">${rows(details)}</table>
      <h2 style="font-size:17px;margin:24px 0 6px">Project details</h2>
      <div style="overflow-wrap:anywhere;word-break:break-word">${escapeText(message)}</div>
      <p style="margin:24px 0;padding:12px 16px;background:#e8faf5;color:#08554a">${hint}</p>
      <table style="font:13px/1.5 Arial,sans-serif;color:#465b5d">${rows(attribution)}</table>
      <p><a href="${link}" style="color:#086b5c">Manage this lead in Xbit</a></p>
    </div></body></html>`;
  return [{ type: 'text/plain', value: text }, { type: 'text/html', value: html }];
}

export async function sendAlert(lead: AlertLead) {
  const { SENDGRID_API_KEY: token, LEAD_ALERT_FROM: from, LEAD_ALERT_TO: to } = process.env;
  if (!token || !from || !to) throw new Error('Missing SendGrid configuration');

  const type = lead.source === 'homepage-build-plan' ? 'build plan' : 'contact';
  const response = await fetch('https://api.sendgrid.com/v3/mail/send', {
    method: 'POST', redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(12_000),
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: { email: from, name: 'Xbit Innovations' },
      // A malformed address on an older queued lead must not block the notification.
      reply_to: isLeadEmail(lead.email) ? { email: lead.email } : undefined,
      personalizations: [{ to: [{ email: to }] }],
      subject: `New Xbit ${type} request #${lead.id}`,
      content: content(lead),
      tracking_settings: {
        click_tracking: { enable: false, enable_text: false },
        open_tracking: { enable: false },
      },
    }),
  });
  if (response.status !== 202) {
    console.error(`SendGrid returned HTTP ${response.status} for lead #${lead.id}.`);
    throw new Error('SendGrid did not accept the alert');
  }
}
