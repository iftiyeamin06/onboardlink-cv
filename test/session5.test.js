import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import app from '../src/app.js';
import { processSubmission } from '../src/services/pageService.js';
import { processEmailQueue } from '../src/workers/emailWorker.js';
import * as store from '../src/repositories/store.js';

test('submission queues a pending outbox job addressed to the agency', async () => {
  await processSubmission('bloom-and-co-onboarding', { step_1: 'Outbox test business' });
  const pending = await store.getPendingEmailJobs(5);
  assert.equal(pending.length, 1);
  assert.equal(pending[0].type, 'new_submission');
  assert.equal(pending[0].status, 'pending');
  assert.equal(pending[0].attempts, 0);
  assert.equal(pending[0].payload.to, 'hello@northbeamstudio.com');
  assert.equal(pending[0].payload.clientName, 'Sarah Mitchell');
  assert.equal(pending[0].payload.pageId, 1);
});

test('worker sends pending jobs and marks them sent; second run is a no-op', async () => {
  const processed = await processEmailQueue();
  assert.equal(processed.length, 1);
  assert.equal((await store.getPendingEmailJobs(5)).length, 0);

  const [latest] = await store.getAllSubmissions();
  assert.equal(latest.email_status, 'sent');
  assert.equal((await processEmailQueue()).length, 0);
});

test('failed jobs retry as pending, then turn failed at 3 attempts', async () => {
  const job = await store.createEmailJob('new_submission', { to: 'x@y.z', clientName: 'Retry', pageId: 999 });
  let row = await store.markEmailJobFailed(job.id, 'boom');
  assert.deepEqual([row.status, row.attempts, row.last_error], ['pending', 1, 'boom']);
  row = await store.markEmailJobFailed(job.id, 'boom');
  assert.deepEqual([row.status, row.attempts], ['pending', 2]);
  row = await store.markEmailJobFailed(job.id, 'boom');
  assert.deepEqual([row.status, row.attempts], ['failed', 3]);
  assert.ok(!(await store.getPendingEmailJobs(5)).some((j) => j.id === job.id));
});

let server, base;
before(async () => {
  server = app.listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

test('admin submissions table shows the Email Status column', async () => {
  const { token } = await (await fetch(`${base}/api/auth/login`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: 'admin@demo.com', password: 'password123' }),
  })).json();
  const html = await (await fetch(`${base}/admin/submissions`, {
    headers: { authorization: `Bearer ${token}` },
  })).text();
  assert.match(html, /Awaiting delivery/);
  assert.match(html, /Email sent/); // queued + processed by the worker test above
});
