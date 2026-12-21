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
  const type = lead.source === 'homepage-build-plan' ? 'build plan' : 'contact';
  return sendMail({
    leadId: lead.id,
    to: process.env.LEAD_ALERT_TO,
    // A malformed address on an older queued lead must not block the notification.
    replyTo: isLeadEmail(lead.email) ? lead.email : undefined,
    subject: `New Xbit ${type} request #${lead.id}`,
    parts: content(lead),
  });
}

export async function sendConfirmation(lead: Pick<Lead, 'id' | 'source' | 'email'>) {
  // Use fixed copy. Never forward a visitor's free-form input or private inbox link.
  const request = lead.source === 'homepage-build-plan' ? 'build plan request' : 'project request';
  const title = `We received your ${request}`;
  const thanks = 'Thanks for reaching out to Xbit Innovations.';
  const response = 'Our team will review your request and get back to you within one business day.';
  const followUp = 'If you have anything to add, just reply to this email.';
  const text = [title + '.', thanks, response, followUp, 'The Xbit Innovations team'].join('\n\n');
  const html = `<!doctype html><html lang="en"><body style="margin:0;color:#142326;background:#fff">
    <div style="max-width:560px;margin:auto;padding:32px 24px;font:16px/1.6 Arial,sans-serif">
      <p style="margin:0;color:#086b5c;font-weight:bold">Xbit Innovations</p>
      <h1 style="margin:8px 0 20px;font:700 26px/1.3 Arial,sans-serif">${title}</h1>
      <p>${thanks}</p>
      <p>${response}</p>
      <p>${followUp}</p>
      <p style="margin-top:28px">The Xbit Innovations team</p>
    </div></body></html>`;

  return sendMail({
    leadId: lead.id,
    to: lead.email,
    replyTo: 'info@xbitinnovations.com',
    subject: title + ' | Xbit Innovations',
    parts: [{ type: 'text/plain', value: text }, { type: 'text/html', value: html }],
  });
}

async function sendMail({ leadId, to, replyTo, subject, parts }: {
  leadId: number;
  to: string | undefined;
  replyTo?: string;
  subject: string;
  parts: { type: string; value: string }[];
}) {
  const { SENDGRID_API_KEY: token, LEAD_ALERT_FROM: from } = process.env;
  if (!token || !from || !to || !isLeadEmail(to)) throw new Error('Missing or invalid mail configuration');

  const response = await fetch('https://api.sendgrid.com/v3/mail/send', {
    method: 'POST', redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(12_000),
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: { email: from, name: 'Xbit Innovations' },
      reply_to: replyTo ? { email: replyTo } : undefined,
      personalizations: [{ to: [{ email: to }] }],
      subject,
      content: parts,
      tracking_settings: {
        click_tracking: { enable: false, enable_text: false },
        open_tracking: { enable: false },
      },
    }),
  });
  if (response.status !== 202) {
    console.error(`SendGrid returned HTTP ${response.status} for lead #${leadId}.`);
    throw new Error('SendGrid did not accept the message');
  }
}
