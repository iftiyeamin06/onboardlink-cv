// DTOs decide exactly what leaves the server. The public page never sees
// tokens, emails, or agency internals — only what the client needs to fill in.
// Canonical V1 types are short_text/long_text/task/acknowledge/deposit (see schema).
// Aliases from agency-supplied JSON (text/textarea/checkbox/...) normalise here, once.
const TYPE_ALIASES = {
  text: 'short_text', textarea: 'long_text', checkbox: 'task',
  acknowledgment: 'acknowledge', button: 'deposit',
};

function toPublicStep(step, index) {
  return {
    id: index, // stable form field name step_<id>; steps_json has no ids of its own
    title: step.title || '',
    type: TYPE_ALIASES[step.type] || step.type || 'long_text',
    required: Boolean(step.required),
    help: step.help || '',
    url: step.url || null,
    content: step.content || null,
  };
}

export function toPublicPage(page, agency) {
  return {
    agencyName: agency?.name || 'Agency',
    logoUrl: agency?.logo_url || null,
    accentColor: agency?.accent_color || '#111827',
    clientName: page.client_name,
    status: page.status,
    depositUrl: page.deposit_url || null,
    steps: (page.steps_json || []).map(toPublicStep).map((s) =>
      // Deposit buttons usually carry no url of their own — fall back to the page's link.
      s.type === 'deposit' && !s.url ? { ...s, url: page.deposit_url || null } : s),
  };
}
