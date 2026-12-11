import { randomUUID } from 'node:crypto';
import { hasDb, query } from '../config/db.js';
import { defaultTemplate } from '../templates/defaultTemplate.js';

// shortcut: with no DATABASE_URL (local dev, no Postgres installed) we serve the
// seeded demo fixture in memory; with DATABASE_URL we hit real Postgres.
// Upgrade/remove the fixture once the Render database is provisioned — seed.sql
// is the same fixture, so behaviour should match.
const fixtureAgency = {
  id: 1, name: 'Northbeam Studio', contact_email: 'hello@northbeamstudio.com',
  logo_url: null, accent_color: '#2563eb',
  read_token: 'northbeam-read-token',
};
const fixturePages = [{
  id: 1, agency_id: 1, client_name: 'Sarah Mitchell', client_email: 'sarah@bloomandco.com',
  token: 'bloom-and-co-onboarding', status: 'submitted', steps_json: defaultTemplate,
  deposit_url: 'https://example.com/deposit', drive_url: null,
}];
// One historical submission so the local admin page looks lived-in, mirroring seed.sql.
const fixtureSubmissions = [{
  id: 1, page_id: 1, submitted_at: new Date(Date.now() - 3 * 864e5).toISOString(),
  answers_json: {
    'Tell us about your business': 'Bloom & Co. is a neighborhood bakery and café in Portland. We sell cakes, catering and weekend brunch boxes — mostly through Instagram and our website. We\'re hiring Northbeam to redesign the site and online ordering.',
    'Paste your Google Drive brand folder': 'https://drive.google.com/drive/folders/1bloombrandassets',
    'Social accounts & access': 'Instagram @bloomandco, Pinterest /bloomandco',
    'Content access (Docs / Drive / Notion)': '',
    'I approve the project scope and timeline': 'Yes',
  },
}];
const fixtureEmailJobs = [{
  id: randomUUID(), type: 'new_submission', status: 'sent', attempts: 1, last_error: null,
  created_at: new Date(Date.now() - 3 * 864e5).toISOString(),
  payload: { to: 'hello@northbeamstudio.com', clientName: 'Sarah Mitchell', pageId: 1 },
}];
// Pre-seeded demo admin. Hash = bcrypt('password123', 10) — regenerate with:
// node --input-type=module -e "import bcrypt from 'bcrypt'; console.log(await bcrypt.hash('password123', 10))"
const fixtureUsers = [{
  id: 1, email: 'admin@demo.com',
  password_hash: '$2b$10$8UqsXSSHikS/jdwEvIEzMugRRISN4AlEcI/Zk7TEWpa9lmcQ1jta2',
  role: 'admin', agency_id: null,
}];

export async function getPageByToken(token) {
  if (!hasDb()) return fixturePages.find((p) => p.token === token) || null;
  const { rows } = await query('SELECT * FROM onboarding_pages WHERE token = $1', [token]);
  return rows[0] || null;
}

export async function getAgencyById(id) {
  if (!hasDb()) return fixtureAgency.id === id ? fixtureAgency : null;
  const { rows } = await query('SELECT * FROM agencies WHERE id = $1', [id]);
  return rows[0] || null;
}

export async function getUserByEmail(email) {
  if (!hasDb()) return fixtureUsers.find((u) => u.email === email) || null;
  const { rows } = await query('SELECT * FROM users WHERE email = $1', [email]);
  return rows[0] || null;
}

export async function createSubmission(pageId, answersJson) {
  if (!hasDb()) {
    const submission = {
      id: fixtureSubmissions.length + 1, page_id: pageId,
      answers_json: answersJson, submitted_at: new Date().toISOString(),
    };
    fixtureSubmissions.push(submission);
    console.log('[fixture] submission saved:', submission);
    return submission;
  }
  const { rows } = await query(
    'INSERT INTO submissions (page_id, answers_json) VALUES ($1, $2::jsonb) RETURNING *',
    [pageId, JSON.stringify(answersJson)],
  );
  return rows[0];
}

export async function updatePageStatus(pageId, status) {
  if (!hasDb()) {
    const page = fixturePages.find((p) => p.id === pageId);
    if (page) page.status = status;
    return page || null;
  }
  const { rows } = await query(
    'UPDATE onboarding_pages SET status = $1 WHERE id = $2 RETURNING *', [status, pageId],
  );
  return rows[0] || null;
}

// Flat, display-ready rows for the admin table (page/agency names + latest email job joined in).
export async function getAllSubmissions() {
  if (!hasDb()) {
    return fixtureSubmissions.map((s) => {
      const page = fixturePages.find((p) => p.id === s.page_id);
      const job = [...fixtureEmailJobs].reverse()
        .find((j) => j.type === 'new_submission' && j.payload.pageId === s.page_id);
      return {
        id: s.id, submitted_at: s.submitted_at, answers_json: s.answers_json,
        client_name: page?.client_name || '(deleted page)',
        agency_name: fixtureAgency.name, status: page?.status || null,
        email_status: job?.status || null,
      };
    }).reverse(); // newest first, matching the SQL ORDER BY
  }
  const { rows } = await query(
    `SELECT s.id, s.submitted_at, s.answers_json, p.client_name, p.status,
            a.name AS agency_name, ej.status AS email_status
     FROM submissions s
     JOIN onboarding_pages p ON p.id = s.page_id
     JOIN agencies a ON a.id = p.agency_id
     LEFT JOIN LATERAL (
       SELECT e.status FROM email_jobs e
       WHERE e.type = 'new_submission' AND (e.payload->>'pageId')::int = s.page_id
       ORDER BY e.created_at DESC LIMIT 1
     ) ej ON true
     ORDER BY s.submitted_at DESC`,
  );
  return rows;
}

// --- Outbox (email_jobs). Raw pg in DB mode; fixture array otherwise. ---
export async function createEmailJob(type, payload) {
  if (!hasDb()) {
    const job = {
      id: randomUUID(), type, payload, status: 'pending',
      attempts: 0, last_error: null, created_at: new Date().toISOString(),
    };
    fixtureEmailJobs.push(job);
    return job;
  }
  const { rows } = await query(
    'INSERT INTO email_jobs (type, payload) VALUES ($1, $2::jsonb) RETURNING *',
    [type, JSON.stringify(payload)],
  );
  return rows[0];
}

// Oldest pending jobs first, capped at 3 attempts (after that a job turns 'failed').
export async function getPendingEmailJobs(limit = 5) {
  if (!hasDb()) {
    return fixtureEmailJobs.filter((j) => j.status === 'pending' && j.attempts < 3).slice(0, limit);
  }
  const { rows } = await query(
    `SELECT * FROM email_jobs WHERE status = 'pending' AND attempts < 3
     ORDER BY created_at ASC LIMIT $1`, [limit],
  );
  return rows;
}

export async function markEmailJobSent(id) {
  if (!hasDb()) {
    const job = fixtureEmailJobs.find((j) => j.id === id);
    if (job) { job.status = 'sent'; job.attempts += 1; job.last_error = null; }
    return job || null;
  }
  const { rows } = await query(
    `UPDATE email_jobs SET status = 'sent', attempts = attempts + 1, last_error = NULL
     WHERE id = $1 RETURNING *`, [id],
  );
  return rows[0] || null;
}

// Failed attempt: stays 'pending' for the next poll until attempts hit 3, then 'failed'.
export async function markEmailJobFailed(id, error) {
  if (!hasDb()) {
    const job = fixtureEmailJobs.find((j) => j.id === id);
    if (job) {
      job.attempts += 1;
      job.last_error = String(error);
      if (job.attempts >= 3) job.status = 'failed';
    }
    return job || null;
  }
  const { rows } = await query(
    `UPDATE email_jobs
     SET attempts = attempts + 1, last_error = $2,
         status = CASE WHEN attempts + 1 >= 3 THEN 'failed' ELSE 'pending' END
     WHERE id = $1 RETURNING *`, [id, String(error)],
  );
  return rows[0] || null;
}
