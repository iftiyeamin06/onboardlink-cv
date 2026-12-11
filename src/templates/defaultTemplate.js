// Starter steps_json for a new agency page. Customized per agency in Admin (Session 4).
// Step types (V1 only): task | short_text | long_text | link | acknowledge | deposit
export const STEP_TYPES = ['task', 'short_text', 'long_text', 'link', 'acknowledge', 'deposit'];

export const defaultTemplate = [
  { title: 'Watch our 2-minute welcome video', type: 'link', required: true, help: 'So you know how the next two weeks work', url: 'https://example.com/welcome-video' },
  { title: 'Tell us about your business', type: 'long_text', required: true, help: 'What you sell, who buys it, and what success looks like' },
  { title: 'Paste your Google Drive brand folder', type: 'link', required: true, help: 'Share > Anyone with link, Viewer' },
  { title: 'Social accounts & access', type: 'link', required: false, help: 'Paste links to your Instagram, LinkedIn, etc.' },
  { title: 'Content access (Docs / Drive / Notion)', type: 'link', required: false },
  { title: 'I approve the project scope and timeline', type: 'acknowledge', required: true },
  { title: 'Pay the deposit to reserve your start date', type: 'deposit', required: true },
  { title: 'Book your kickoff call', type: 'link', required: false, url: 'https://example.com/kickoff' },
];
