import * as store from '../repositories/store.js';
import * as emailService from './emailService.js';
import { toPublicPage } from '../dto/pageDTO.js';

// Business rule: a token resolves to one public page; unknown token -> null (404 upstream).
export async function getPublicPage(token) {
  const page = await store.getPageByToken(token);
  if (!page) return null;
  const agency = await store.getAgencyById(page.agency_id);
  return toPublicPage(page, agency);
}

const CHECKBOX_TYPES = ['task', 'acknowledge', 'checkbox', 'acknowledgment']; // incl. aliases

// Map posted step_<index> fields back to human-readable step titles, save, mark submitted.
// Returns null for an unknown token. Duplicate step titles would overwrite each other —
// acceptable for V1 templates, which use unique titles.
export async function processSubmission(token, formData = {}) {
  const page = await store.getPageByToken(token);
  if (!page) return null;

  const answers = {};
  (page.steps_json || []).forEach((step, index) => {
    if (step.type === 'deposit' || step.type === 'button') return; // button, nothing posted
    if (step.type === 'link' && step.url) return;                  // preset link, nothing to type
    const raw = formData[`step_${index}`];
    answers[step.title] = CHECKBOX_TYPES.includes(step.type)
      ? (raw !== undefined ? 'Yes' : 'No') // unchecked boxes are simply absent from POST body
      : (Array.isArray(raw) ? raw[raw.length - 1] : raw) ?? '';
  });

  await store.createSubmission(page.id, answers);
  await store.updatePageStatus(page.id, 'submitted');

  const agency = await store.getAgencyById(page.agency_id);
  // Outbox: queue the notification instead of sending inline (worker delivers it).
  // shortcut: sequential awaits, not one DB transaction — wrap all three writes
  // in a single transaction before this matters commercially.
  await emailService.queueSubmissionEmail(page.id, page.client_name, agency?.contact_email);
  return { clientName: page.client_name, agencyName: agency?.name || 'Agency' };
}
