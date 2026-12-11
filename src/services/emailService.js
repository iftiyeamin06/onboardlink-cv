import * as store from '../repositories/store.js';

// Outbox producer: records the intent to email. NEVER sends here — the worker
// (src/workers/emailWorker.js) delivers it, so a crash/API outage can't lose it.
export async function queueSubmissionEmail(pageId, clientName, agencyEmail) {
  const to = agencyEmail || process.env.ADMIN_EMAIL || 'admin@demo.com';
  return store.createEmailJob('new_submission', { to, clientName, pageId });
}
