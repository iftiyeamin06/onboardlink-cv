import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import app from '../src/app.js';
import { requireRole } from '../src/middlewares/authMiddleware.js';

let server, base;
before(async () => {
  server = app.listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

const manual = { redirect: 'manual' };

test('unauthenticated /admin/submissions redirects to /login', async () => {
  const res = await fetch(`${base}/admin/submissions`, manual);
  assert.equal(res.status, 302);
  assert.equal(res.headers.get('location'), '/login');
});

test('login page renders; wrong password is 401 with error', async () => {
  const page = await (await fetch(`${base}/login`)).text();
  assert.match(page, /name="email"/);
  assert.match(page, /name="password"/);

  const bad = await fetch(`${base}/api/auth/login`, {
    ...manual,
    method: 'POST',
    body: new URLSearchParams({ email: 'admin@demo.com', password: 'wrong' }),
  });
  assert.equal(bad.status, 401);
  assert.match(await bad.text(), /Invalid email or password/);
});

test('correct form login sets httpOnly cookie, redirects, and unlocks /admin', async () => {
  const login = await fetch(`${base}/api/auth/login`, {
    ...manual,
    method: 'POST',
    body: new URLSearchParams({ email: 'admin@demo.com', password: 'password123' }),
  });
  assert.equal(login.status, 302);
  assert.equal(login.headers.get('location'), '/admin/submissions');
  const setCookie = login.headers.get('set-cookie');
  assert.match(setCookie, /^token=[^;]+/);
  assert.match(setCookie, /HttpOnly/i);

  const cookie = setCookie.split(';')[0];
  const admin = await fetch(`${base}/admin/submissions`, { headers: { cookie } });
  assert.equal(admin.status, 200);
  assert.match(await admin.text(), /Signed in as admin/);

  const logout = await fetch(`${base}/logout`, { ...manual, method: 'POST', headers: { cookie } });
  assert.equal(logout.status, 302);
  assert.equal(logout.headers.get('location'), '/login');
});

test('JSON login returns { token } usable as a Bearer token', async () => {
  const login = await fetch(`${base}/api/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: 'admin@demo.com', password: 'password123' }),
  });
  assert.equal(login.status, 200);
  const { token } = await login.json();
  assert.ok(token.split('.').length === 3);

  const admin = await fetch(`${base}/admin/submissions`, { headers: { authorization: `Bearer ${token}` } });
  assert.equal(admin.status, 200);

  const garbage = await fetch(`${base}/api/auth/login`, { ...manual, method: 'POST', headers: { authorization: 'Bearer garbage' }, body: new URLSearchParams() });
  assert.equal(garbage.status, 401); // browser form fallback path still rejects
});

test('requireRole blocks non-admin roles with 403', () => {
  let rendered;
  const res = {
    status(code) { this.code = code; return this; },
    render(view, data) { rendered = { view, data }; },
  };
  requireRole('admin')({ user: { role: 'agency_owner' }, originalUrl: '/admin/submissions' }, res, () => assert.fail('next must not be called'));
  assert.equal(res.code, 403);
  assert.equal(rendered.view, 'error');

  let called = false;
  requireRole('admin')({ user: { role: 'admin' } }, {}, () => { called = true; });
  assert.equal(called, true);
});
