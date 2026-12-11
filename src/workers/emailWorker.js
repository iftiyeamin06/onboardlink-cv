import * as store from '../repositories/store.js';

// Demo delivery: simulated Resend call (console.log). Swap the body for a real
// Resend SDK/fetch call later — the outbox bookkeeping around it stays the same.
async function sendEmail(job) {
  console.log(`[emailWorker] would POST https://api.resend.com/emails to=${job.payload.to} subject="New onboarding submission: ${job.payload.clientName}"`);
}

export async function processEmailQueue() {
  const jobs = await store.getPendingEmailJobs(5);
  for (const job of jobs) {
    try {
      await sendEmail(job);
      await store.markEmailJobSent(job.id);
    } catch (err) {
      console.error(`[emailWorker] job ${job.id} failed:`, err.message);
      await store.markEmailJobFailed(job.id, err.message);
    }
  }
  return jobs;
}

let timer = null;

// Polls every 10s. shortcut: plain setInterval, single process — upgrade to
// SELECT ... FOR UPDATE SKIP LOCKED (or a real queue) before running >1 worker.
export function startEmailWorker(intervalMs = 10000) {
  if (timer) return timer;
  timer = setInterval(() => {
    processEmailQueue().catch((err) => console.error('[emailWorker]', err));
  }, intervalMs);
  timer.unref?.(); // never keep the process alive just for the poller
  console.log(`[emailWorker] polling every ${intervalMs / 1000}s`);
  return timer;
}

export function stopEmailWorker() {
  if (timer) { clearInterval(timer); timer = null; }
}
