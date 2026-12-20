import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

const key = randomBytes(32).toString('hex');
const contact = {
  name: 'Delivery Test', email: 'test@example.com', service: 'Other',
  source: 'contact-project-brief', message: 'Test brief', budget: 'Not Sure',
};
const plan = { ...contact, source: 'homepage-build-plan', budget: '', message: '' };

// Use the production router and a temporary volume. Never contact the live site.
async function runServer(directory, check) {
  const child = spawn(process.execPath, [
    'node_modules/next/dist/bin/next', 'start', '--hostname', '127.0.0.1', '--port', '0',
  ], {
    env: {
      ...process.env, NODE_ENV: 'production', LEADS_ADMIN_KEY: key,
      RAILWAY_ENVIRONMENT_ID: 'test', RAILWAY_VOLUME_MOUNT_PATH: directory,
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
