import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import app from '../src/app.js';
import { processSubmission } from '../src/services/pageService.js';
import * as store from '../src/repositories/store.js';

test('service maps step_N fields to titles; absent checkbox is No; deposit/video skipped', async () => {
  const result = await processSubmission('bloom-and-co-onboarding', {
    step_1: 'We sell widgets',
    step_2: 'https://drive.google.com/drive/folders/abc',
    // step_5 (acknowledge) deliberately omitted
  });
  assert.deepEqual(result, { clientName: 'Sarah Mitchell', agencyName: 'Northbeam Studio' });

  const [latest] = await store.getAllSubmissions();
  assert.equal(latest.answers_json['Tell us about your business'], 'We sell widgets');
  assert.equal(latest.answers_json['Paste your Google Drive brand folder'], 'https://drive.google.com/drive/folders/abc');
  assert.equal(latest.answers_json['I approve the project scope and timeline'], 'No');
  assert.equal(latest.answers_json['Social accounts & access'], ''); // optional, left blank
  assert.ok(!('Pay the deposit to reserve your start date' in latest.answers_json));
  assert.ok(!('Watch our 2-minute welcome video' in latest.answers_json));
  assert.equal(latest.status, 'submitted');
  assert.equal(await processSubmission('nope', {}), null);
});

let server, base;
before(async () => {
  server = app.listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

test('POST /api/submit/:token renders success; bad token 404; admin lists it', async () => {
  const body = new URLSearchParams({
    step_1: 'Business number two',
    step_2: 'https://drive.google.com/drive/folders/http-test',
    step_5: 'acknowledged',
  });
  const res = await fetch(`${base}/api/submit/bloom-and-co-onboarding`, { method: 'POST', body });
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.match(html, /Thank You, Sarah Mitchell!/);
  assert.match(html, /Northbeam Studio will be in touch shortly/);

  const bad = await fetch(`${base}/api/submit/nope`, { method: 'POST', body: new URLSearchParams() });
  assert.equal(bad.status, 404);

  // /admin is JWT-protected since Session 4 — log in as the seeded admin first.
  const { token } = await (await fetch(`${base}/api/auth/login`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: 'admin@demo.com', password: 'password123' }),
  })).json();
  const adminRes = await fetch(`${base}/admin/submissions`, { headers: { authorization: `Bearer ${token}` } });
  assert.equal(adminRes.status, 200);
  const admin = await adminRes.text();
  assert.match(admin, /Sarah Mitchell/);
  assert.match(admin, /Business number two/);
  assert.match(admin, /I approve the project scope and timeline/);
});
