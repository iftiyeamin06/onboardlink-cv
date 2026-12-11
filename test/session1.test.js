import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import app from '../src/app.js';
import { toPublicPage } from '../src/dto/pageDTO.js';
import { getPublicPage } from '../src/services/pageService.js';
import { defaultTemplate, STEP_TYPES } from '../src/templates/defaultTemplate.js';

test('DTO strips token and email from the public page', () => {
  const dto = toPublicPage(
    { client_name: 'A', client_email: 'a@b.c', token: 'secret', status: 'sent', deposit_url: null, steps_json: [] },
    { name: 'Studio' },
  );
  assert.deepEqual(Object.keys(dto).sort(), ['accentColor', 'agencyName', 'clientName', 'depositUrl', 'logoUrl', 'status', 'steps']);
});

test('default template only uses V1 step types and includes deposit + acknowledge', () => {
  assert.ok(defaultTemplate.every((s) => STEP_TYPES.includes(s.type) && s.title));
  assert.ok(defaultTemplate.some((s) => s.type === 'deposit'));
  assert.ok(defaultTemplate.some((s) => s.type === 'acknowledge'));
});

test('service resolves the demo token and rejects unknown tokens', async () => {
  const page = await getPublicPage('bloom-and-co-onboarding');
  assert.equal(page.agencyName, 'Northbeam Studio');
  assert.equal(page.steps.length, defaultTemplate.length);
  assert.equal(await getPublicPage('nope'), null);
});

let server, base;
before(async () => {
  server = app.listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

test('GET /health, / and /w/:token render; bad token is 404', async () => {
  const health = await (await fetch(`${base}/health`)).json();
  assert.equal(health.status, 'ok');

  const home = await fetch(`${base}/`);
  assert.equal(home.status, 200);
  assert.match(await home.text(), /bloom-and-co-onboarding/);

  const page = await fetch(`${base}/w/bloom-and-co-onboarding`);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /Northbeam Studio/);

  assert.equal((await fetch(`${base}/w/nope`)).status, 404);
});
