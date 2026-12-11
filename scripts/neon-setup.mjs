// One-off Neon bootstrap: reuses/creates the "onboardlink" project, applies
// src/db/schema.sql + seed.sql, and writes a local .env. Re-runnable (both SQL
// files are idempotent). The API key is read from NEON_API_KEY and never stored.
//
// Usage:
//   $env:NEON_API_KEY = '<your key>'; node scripts/neon-setup.mjs
import { randomBytes } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const API = 'https://console.neon.tech/api/v2';
const PROJECT_NAME = 'onboardlink';

const key = process.env.NEON_API_KEY;
if (!key) throw new Error('Set NEON_API_KEY first:  $env:NEON_API_KEY = \'<your key>\'  (PowerShell)');

async function neon(pathname, opts = {}) {
  const res = await fetch(`${API}${pathname}`, {
    ...opts,
    headers: { Authorization: `Bearer ${key}`, Accept: 'application/json', 'Content-Type': 'application/json' },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Neon API ${opts.method || 'GET'} ${pathname} -> ${res.status}: ${JSON.stringify(body).slice(0, 300)}`);
  return body;
}

// Same cleanup as src/config/db.js: DATABASE_SSL (below) is the TLS source of truth.
function clean(url) {
  const u = new URL(url);
  u.searchParams.delete('sslmode');
  u.searchParams.delete('channel_binding');
  return u.toString();
}

const { projects } = await neon('/projects?limit=100');
let project = projects.find((p) => p.name === PROJECT_NAME);
if (!project) {
  project = (await neon('/projects', { method: 'POST', body: JSON.stringify({ project: { name: PROJECT_NAME } }) })).project;
  console.log(`Created Neon project ${project.name} (${project.id}, ${project.region_id})`);
} else {
  console.log(`Reusing existing Neon project ${project.name} (${project.id}, ${project.region_id})`);
}

// connection_uri requires database_name + role_name — look up the branch defaults.
let databaseName = 'neondb';
let roleName;
let branchId = project.default_branch_id;
if (!branchId) { // newer API responses omit default_branch_id — list branches instead
  const { branches } = await neon(`/projects/${project.id}/branches?limit=100`);
  branchId = (branches.find((b) => b.primary || b.name === 'main') || branches[0])?.id;
}
if (branchId) {
  const [{ databases }, { roles }] = await Promise.all([
    neon(`/projects/${project.id}/branches/${branchId}/databases`),
    neon(`/projects/${project.id}/branches/${branchId}/roles`),
  ]);
  databaseName = databases?.[0]?.name || databaseName;
  roleName = roles?.find((r) => r.is_default || r.default)?.name || roles?.[0]?.name;
  console.log(`Branch ${branchId}, database ${databaseName}, role ${roleName}`);
}
const qs = new URLSearchParams({ database_name: databaseName });
if (branchId) qs.set('branch_id', branchId);
if (roleName) qs.set('role_name', roleName);
const { uri } = await neon(`/projects/${project.id}/connection_uri?${qs}`);
const connectionString = clean(uri);
console.log(`Direct connection host: ${new URL(connectionString).hostname}`);

const client = new pg.Client({ connectionString, ssl: { rejectUnauthorized: false } });
await client.connect();
try {
  for (const file of ['schema.sql', 'seed.sql']) {
    await client.query(fs.readFileSync(path.join(root, 'src/db', file), 'utf8'));
    console.log(`Applied src/db/${file}`);
  }
  const tables = await client.query(
    "SELECT count(*)::int AS n FROM information_schema.tables WHERE table_schema = 'public'",
  );
  const admin = await client.query("SELECT email, role FROM users WHERE email = 'admin@demo.com'");
  const page = await client.query("SELECT token, client_name FROM onboarding_pages WHERE token = 'bloom-and-co-onboarding'");
  console.log(`Tables in public schema: ${tables.rows[0].n}`);
  console.log(`Seeded admin: ${admin.rows[0]?.email} (${admin.rows[0]?.role})`);
  console.log(`Seeded demo page: ${page.rows[0]?.token} for ${page.rows[0]?.client_name}`);
  if (tables.rows[0].n < 5 || !admin.rows[0] || !page.rows[0]) throw new Error('Verification failed — seed data missing');
} finally {
  await client.end();
}

// Merge into .env, preserving any values already there. Secrets stay local (.env is git-ignored).
const envPath = path.join(root, '.env');
const env = {};
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const eq = line.indexOf('=');
    if (eq > 0 && !line.startsWith('#')) env[line.slice(0, eq)] = line.slice(eq + 1);
  }
}
env.DATABASE_URL = connectionString;
env.DATABASE_SSL = 'true';
env.RUN_WORKER = 'true';
env.NODE_ENV = env.NODE_ENV || 'development';
env.ADMIN_EMAIL = env.ADMIN_EMAIL || 'admin@demo.com';
env.JWT_SECRET = env.JWT_SECRET || randomBytes(32).toString('hex');
fs.writeFileSync(envPath, Object.entries(env).map(([k, v]) => `${k}=${v}`).join('\n') + '\n');
console.log('.env written (DATABASE_URL, DATABASE_SSL, JWT_SECRET, RUN_WORKER). Not committed: .env is git-ignored.');
console.log('NEON_SETUP_OK');
