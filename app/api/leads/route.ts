import { after } from 'next/server';
import { deliverAlerts } from '@/app/lib/lead-alerts';
import { recordSubmission } from '@/app/lib/lead-store';
import { isLeadEmail } from '@/app/lib/leads';
import { readBody, tooManyRequests } from '@/app/lib/lead-request';

function clean(value: unknown, length: number) {
  return typeof value === 'string' ? value.replaceAll('\0', '').trim().slice(0, length) : '';
}

export async function POST(request: Request) {
  if (tooManyRequests(request, 'submit', 15)) {
    return Response.json({ error: 'Please wait a minute and try again.' }, { status: 429 });
  }

  const body = await readBody(request);
  if (!body || request.headers.get('sec-fetch-site') === 'cross-site') {
    return Response.json({ error: 'Invalid request.' }, { status: 400 });
  }
  if (clean(body.website, 200)) return Response.json({ ok: true });

  const { source } = body;
  const name = clean(body.name, 120);
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const service = clean(body.service, 160);
  const message = clean(body.message, 4000);
  const budget = clean(body.budget, 80);
  if (
    !name || !isLeadEmail(email) || !service ||
    (source !== 'contact-project-brief' && source !== 'homepage-build-plan') ||
    (source === 'contact-project-brief' && (!message || !budget))
  ) {
    return Response.json({ error: 'Please check your contact and project details.' }, { status: 400 });
  }

  try {
    recordSubmission({
      name, email, service, message, budget, source,
      phone: clean(body.phone, 50),
      company: clean(body.company, 160),
      pageUrl: clean(body.pageUrl, 500),
      referrer: clean(body.referrer, 500),
      utmSource: clean(body.utmSource, 160),
      utmMedium: clean(body.utmMedium, 160),
      utmCampaign: clean(body.utmCampaign, 160),
    });
  } catch {
    console.error('Failed to save a website inquiry. Check the lead database and volume.');
    return Response.json(
      { error: 'We could not save your request. Try again or email info@xbitinnovations.com.' },
      { status: 503 },
    );
  }

  if (process.env.LEAD_ALERT_TO) after(deliverAlerts);
  return Response.json({ ok: true });
}
