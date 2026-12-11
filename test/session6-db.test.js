import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { hasDb, cleanDatabaseUrl } from '../src/config/db.js';

const saved = process.env.DATABASE_URL;
after(() => {
  if (saved === undefined) delete process.env.DATABASE_URL;
  else process.env.DATABASE_URL = saved;
});

test('cleanDatabaseUrl strips Neon sslmode/channel_binding, keeps the rest', () => {
  const cleaned = cleanDatabaseUrl(
    'postgresql://u:p@ep-example.aws.neon.tech/mydb?sslmode=require&channel_binding=require&x=1',
  );
  const url = new URL(cleaned);
  assert.equal(url.searchParams.get('sslmode'), null);
  assert.equal(url.searchParams.get('channel_binding'), null);
  assert.equal(url.searchParams.get('x'), '1');
  assert.equal(url.hostname, 'ep-example.aws.neon.tech');
  assert.equal(url.pathname, '/mydb');
  assert.equal(cleanDatabaseUrl('not a url'), 'not a url'); // passthrough, pg will judge
});

test('hasDb follows DATABASE_URL presence (drives fixture vs Postgres branching)', () => {
  delete process.env.DATABASE_URL;
  assert.equal(hasDb(), false);
  process.env.DATABASE_URL = 'postgresql://u:p@host/db';
  assert.equal(hasDb(), true);
  process.env.DATABASE_URL = '';
  assert.equal(hasDb(), false);
});
