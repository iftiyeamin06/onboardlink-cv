import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import app from '../src/app.js';
import { toPublicPage } from '../src/dto/pageDTO.js';

test('DTO normalises snippet-style step aliases to canonical types', () => {
  const dto = toPublicPage({
    client_name: 'A', status: 'sent', deposit_url: 'https://pay.example/x',
    steps_json: [
      { title: 't', type: 'text' }, { title: 't', type: 'textarea' },
      { title: 't', type: 'checkbox' }, { title: 't', type: 'acknowledgment' },
      { title: 'Pay', type: 'button' },
    ],
  }, { name: 'Studio' });
  assert.deepEqual(dto.steps.map((s) => s.type),
    ['short_text', 'long_text', 'task', 'acknowledge', 'deposit']);
  assert.equal(dto.steps[4].url, 'https://pay.example/x'); // deposit falls back to page link
  assert.deepEqual(dto.steps.map((s) => s.id), [0, 1, 2, 3, 4]);
});

let server, base;
before(async () => {
  server = app.listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

test('client form renders every step type as a fillable field', async () => {
  const html = await (await fetch(`${base}/w/bloom-and-co-onboarding`)).text();
  assert.match(html, /cdn\.tailwindcss\.com/);
  assert.match(html, /<textarea[^>]*name="step_1"/);                 // long_text
  assert.match(html, /<input type="url"[^>]*name="step_2"/);        // paste-a-link (Drive)
  assert.match(html, /type="checkbox"[^>]*name="step_5"/);          // acknowledge
  assert.match(html, /href="https:\/\/example\.com\/deposit"/);     // deposit button
  assert.match(html, /href="https:\/\/example\.com\/welcome-video"/); // preset link
  assert.match(html, /id="progress-bar"/);
  assert.match(html, /action="\/api\/submit\/bloom-and-co-onboarding"/);  // Session 3 endpoint
  assert.doesNotMatch(html, /sarah@bloomandco\.com/);                   // DTO privacy still holds
});
