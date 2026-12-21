import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { mkdtemp, rm } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import { setTimeout as delay } from 'node:timers/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

const key = randomBytes(32).toString('hex');
const contact = {
  name: 'Delivery Test', email: 'test+contact@example.com', service: 'Other',
  source: 'contact-project-brief', message: 'Test brief\n<em>Untrusted</em> & more', budget: 'Not Sure',
  phone: '+1 (501) 555-0100', company: 'Example & Co',
  pageUrl: 'https://www.xbitinnovations.com/contact', referrer: 'https://example.org/',
  utmSource: 'newsletter', utmMedium: 'email', utmCampaign: 'winter',
};
const plan = {
  name: 'Build Plan Test', email: 'plan@example.org', source: 'homepage-build-plan',
  service: 'Build a new product', message: '', pageUrl: 'https://www.xbitinnovations.com/',
};

// Use the production router and a temporary volume. Never contact the live site.
async function runServer(directory, check, mail = {}) {
  // Intercept SendGrid in the child process. No test can use real credentials.
  const stub = `
    const original = globalThis.fetch;
    globalThis.fetch = (input, init) => {
      const url = typeof input === 'string' ? input : input.url;
      if (url !== 'https://api.sendgrid.com/v3/mail/send') return original(input, init);
      return original(process.env.LOCAL_RECEIVER, init);
    };
  `;
  const child = spawn(process.execPath, [
    '--import', 'data:text/javascript,' + encodeURIComponent(stub),
    'node_modules/next/dist/bin/next', 'start', '--hostname', '127.0.0.1', '--port', '0',
  ], {
    env: {
      ...process.env, NODE_ENV: 'production', LEADS_ADMIN_KEY: key,
      RAILWAY_ENVIRONMENT_ID: 'test', RAILWAY_VOLUME_MOUNT_PATH: directory,
      LEAD_ALERT_TO: '', LEAD_ALERT_FROM: '', SENDGRID_API_KEY: 'local-only', ...mail,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const closed = once(child, 'exit');
  try {
    let output = '';
    for await (const chunk of child.stdout.iterator({ destroyOnReturn: false })) {
      output += chunk;
      if (output.includes('Ready in')) break;
    }
    const base = output.match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];
    assert.ok(base, 'Build the app with npm run build before running tests');
    const origin = base.replace('http:', 'https:');
    const send = (path, data, cookie = '', method = 'POST', from = origin) =>
      fetch(base + '/api/' + path, {
        method,
        headers: { 'Content-Type': 'application/json', Origin: from, Cookie: cookie },
        body: JSON.stringify(data),
      });
    await check(send);
  } finally {
    child.kill();
    await closed;
  }
}

async function signIn(send) {
  const response = await send('admin/session', { key });
  assert.equal(response.status, 200);
  const cookie = response.headers.get('set-cookie');
  assert.match(cookie, /HttpOnly/i);
  assert.match(cookie, /Secure/i);
  assert.match(cookie, /SameSite=strict/i);
  return cookie.split(';')[0];
}

test('both forms persist through a restart, respect access controls and support follow-up', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'xbit-leads-'));
  try {
    await runServer(directory, async send => {
      assert.equal((await send('admin/leads', {})).status, 401);
      assert.equal((await send('admin/session', { key: 'wrong' })).status, 401);
      assert.equal((await send('leads', null)).status, 400);
      assert.equal((await send('leads', { ...contact, budget: '' })).status, 400);
      assert.equal((await send('leads', { ...plan, email: 'invalid' })).status, 400);
      for (const email of ['a@example.org\r\nBcc:b@example.org', 'a,b@example.org', 'a@example.org;other', 'a@example.org?bcc=other']) {
        assert.equal((await send('leads', { ...plan, email })).status, 400);
      }
      assert.equal((await send('leads', { ...plan, message: 'a'.repeat(50000) })).status, 400);
      assert.equal((await send('leads', { ...plan, name: 'Bot', website: 'bot' })).status, 200);
      for (const body of [contact, plan, contact]) {
        assert.deepEqual(await (await send('leads', body)).json(), { ok: true });
      }
    });
    await runServer(directory, async send => {
      const cookie = await signIn(send);
      const inbox = (filters = {}) => send('admin/leads', filters, cookie);
      const response = await inbox();
      assert.match(response.headers.get('cache-control'), /no-store/);
      const { leads, total, unread } = await response.json();
      assert.equal(total, 2);
      assert.equal(unread, 2);
      assert.deepEqual(leads.map(l => l.source), [plan.source, contact.source]);
      assert.equal((await (await inbox({ source: plan.source })).json()).total, 1);
      const change = { id: leads[0].id, revision: 0, stage: 'Archived', notes: 'Follow up' };
      assert.equal((await send('admin/leads', change, '', 'PATCH')).status, 401);
      assert.equal((await send('admin/leads', change, cookie, 'PATCH', 'https://example.com')).status, 403);
      assert.equal((await send('admin/leads', change, cookie, 'PATCH')).status, 200);
      assert.equal((await send('admin/leads', change, cookie, 'PATCH')).status, 409);
      assert.equal((await (await inbox()).json()).unread, 1);
      assert.equal((await (await inbox({ stage: 'Archived', search: 'follow up' })).json()).total, 1);
      assert.equal((await send('admin/session', {}, cookie, 'DELETE')).status, 200);
      assert.equal((await inbox()).status, 401);
    });
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test('a missing volume cannot produce a false confirmation', async () => {
  await runServer('', async send => {
    assert.equal((await send('leads', plan)).status, 503);
    assert.equal((await send('admin/session', { key })).status, 503);
  });
});

test('alerts and confirmations queue once, retry independently and keep visitor mail private', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'xbit-alerts-'));
  const requests = [];
  const mail = createServer(async (request, response) => {
    let body = '';
    for await (const chunk of request) body += chunk;
    assert.equal(request.headers.authorization, 'Bearer local-only');
    const item = JSON.parse(body);
    const firstAttempt = !requests.some(r => r.subject === item.subject);
    requests.push(item);
    // Fail one operator alert and the other form's visitor receipt.
    const fail = item.subject === 'New Xbit contact request #1' ||
      item.subject === 'We received your build plan request | Xbit Innovations';
    response.writeHead(firstAttempt && fail ? 503 : 202);
    response.end();
  });
  mail.listen(0, '127.0.0.1');
  await once(mail, 'listening');
  const env = {
    LOCAL_RECEIVER: 'http://127.0.0.1:' + mail.address().port,
    LEAD_ALERT_FROM: 'sender@example.com', LEAD_ALERT_TO: 'owner@example.com',
  };
  const db = new DatabaseSync(join(directory, 'leads.sqlite'));
  const waitFor = async (condition) => {
    for (let i = 0; i < 100; i++) {
      if (condition()) return;
      await delay(100);
    }
    assert.fail('Timed out waiting for alert worker');
  };
  try {
    await runServer(directory, async send => {
      for (const body of [contact, contact, { ...plan, website: 'spam' }, plan]) {
        assert.deepEqual(await (await send('leads', body)).json(), { ok: true });
      }
      await waitFor(() => requests.length === 4 &&
        db.prepare('SELECT sentAt FROM lead_alerts WHERE leadId = 2').get()?.sentAt &&
        db.prepare('SELECT sentAt FROM lead_confirmations WHERE leadId = 1').get()?.sentAt);
      assert.equal(requests.length, 4);
      assert.equal(db.prepare('SELECT count(*) AS n FROM lead_alerts').get().n, 2);
      assert.equal(db.prepare('SELECT count(*) AS n FROM lead_confirmations').get().n, 2);
      assert.equal((await send('admin/leads', { id: 1 })).status, 401);
      const cookie = await signIn(send);
      assert.equal((await (await send('admin/leads', { id: 1 }, cookie)).json()).email, contact.email);
    }, env);
    // Advance retry eligibility before starting a new process with no new form activity.
    db.exec("UPDATE leads SET notes = 'Private operator note'");
    db.exec('UPDATE lead_alerts SET nextAttempt = 0 WHERE sentAt IS NULL');
    db.exec('UPDATE lead_confirmations SET nextAttempt = 0 WHERE sentAt IS NULL');
    await runServer(directory, async () => {
      await waitFor(() => db.prepare('SELECT count(*) AS n FROM lead_alerts WHERE sentAt IS NOT NULL').get().n === 2 &&
        db.prepare('SELECT count(*) AS n FROM lead_confirmations WHERE sentAt IS NOT NULL').get().n === 2);
    }, env);
    assert.equal(requests.length, 6);
    const alerts = requests.filter(item => item.subject.startsWith('New Xbit'));
    assert.equal(alerts.length, 3);
    assert.deepEqual(alerts[2], alerts[0]);
    assert.deepEqual(new Set(alerts.map(r => r.subject)), new Set([
      'New Xbit contact request #1', 'New Xbit build plan request #2',
    ]));
    for (const item of alerts) {
      assert.equal(item.from.email, 'sender@example.com');
      assert.deepEqual(item.personalizations, [{ to: [{ email: 'owner@example.com' }] }]);
      const id = item.subject.split('#')[1];
      const expected = id === '1' ? contact : plan;
      assert.deepEqual(item.reply_to, { email: expected.email });
      assert.deepEqual(item.content.map(part => part.type), ['text/plain', 'text/html']);
      const [plain, html] = item.content.map(part => part.value);
      for (const body of [plain, html]) {
        assert.ok(body.includes('https://www.xbitinnovations.com/admin/leads?lead=' + id));
        assert.ok(body.includes(expected.email));
        assert.ok(!body.includes('Private operator note'));
      }
      for (const [key, value] of Object.entries(expected)) {
        if (key !== 'source') assert.ok(plain.includes(value), 'Missing ' + key);
      }
      if (expected === contact) {
        assert.ok(html.includes('Example &amp; Co'));
        assert.ok(html.includes('Test brief<br>&lt;em&gt;Untrusted&lt;/em&gt; &amp; more'));
      } else {
        assert.ok(!plain.includes('Budget:'));
        assert.ok(plain.includes('No additional project details provided.'));
      }
    }
    const receipts = requests.filter(item => item.subject.startsWith('We received'));
    assert.equal(receipts.length, 3);
    assert.deepEqual(receipts[2], receipts[1]);
    for (const [index, item] of receipts.entries()) {
      const recipient = index === 0 ? contact : plan;
      const request = index === 0 ? 'project request' : 'build plan request';
      assert.equal(item.from.email, 'sender@example.com');
      assert.deepEqual(item.personalizations, [{ to: [{ email: recipient.email }] }]);
      assert.deepEqual(item.reply_to, { email: 'info@xbitinnovations.com' });
      assert.equal(item.subject, 'We received your ' + request + ' | Xbit Innovations');
      assert.deepEqual(item.content.map(p => p.type), ['text/plain', 'text/html']);
      for (const part of item.content) {
        assert.ok(part.value.includes('We received your ' + request));
        assert.ok(part.value.includes('get back to you within one business day'));
        for (const value of ['owner@example.com', '/admin/', 'Private operator note', 'Test brief', recipient.name, recipient.email, recipient.pageUrl]) {
          assert.ok(!part.value.includes(value), 'Visitor confirmation exposed ' + value);
        }
      }
    }
  } finally {
    mail.close();
    db.close();
    await rm(directory, { recursive: true, force: true });
  }
});
