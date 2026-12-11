-- Sample workspace seed: 3 agencies, 6 client pages, 4 submissions + email jobs.
-- Relative timestamps (now() - interval ...) keep the demo looking current whenever
-- it runs. Submission/job inserts are guarded with NOT EXISTS so re-running this
-- file never duplicates history. The public sample page keeps a readable token so
-- recruiters can reach it; real client pages should use unguessable tokens.
-- Steps mirror src/templates/defaultTemplate.js and answers are keyed by step title,
-- exactly as pageService.processSubmission stores them.

INSERT INTO agencies (name, contact_email, logo_url, accent_color, read_token) VALUES
  ('Northbeam Studio', 'hello@northbeamstudio.com', NULL, '#2563eb', 'northbeam-read-token'),
  ('Craftline Media', 'hello@craftlinemedia.com', NULL, '#7c3aed', 'craftline-read-token'),
  ('Hartley Bookkeeping', 'contact@hartleybookkeeping.com', NULL, '#0f766e', 'hartley-read-token')
ON CONFLICT (read_token) DO NOTHING;

-- Flagship sample page (linked from the landing page).
INSERT INTO onboarding_pages (agency_id, client_name, client_email, token, status, steps_json, deposit_url, created_at)
SELECT id, 'Sarah Mitchell', 'sarah@bloomandco.com', 'bloom-and-co-onboarding', 'submitted', '[
  { "title": "Watch our 2-minute welcome video", "type": "link", "required": true, "help": "So you know how the next two weeks work", "url": "https://example.com/welcome-video" },
  { "title": "Tell us about your business", "type": "long_text", "required": true, "help": "What you sell, who buys it, and what success looks like" },
  { "title": "Paste your Google Drive brand folder", "type": "link", "required": true, "help": "Share > Anyone with link, Viewer" },
  { "title": "Social accounts & access", "type": "link", "required": false, "help": "Paste links to your Instagram, LinkedIn, etc." },
  { "title": "Content access (Docs / Drive / Notion)", "type": "link", "required": false },
  { "title": "I approve the project scope and timeline", "type": "acknowledge", "required": true },
  { "title": "Pay the deposit to reserve your start date", "type": "deposit", "required": true },
  { "title": "Book your kickoff call", "type": "link", "required": false, "url": "https://example.com/kickoff" }
]'::jsonb, 'https://example.com/deposit', now() - interval '6 days'
FROM agencies WHERE read_token = 'northbeam-read-token'
ON CONFLICT (token) DO NOTHING;

-- Remaining pages reuse the flagship page's steps. Statuses span the lifecycle.
INSERT INTO onboarding_pages (agency_id, client_name, client_email, token, status, steps_json, deposit_url, created_at)
SELECT a.id, 'James Wright', 'james@wrightwoodbuilders.com', 'wrightwood-builders', 'complete', p.steps_json, 'https://example.com/deposit', now() - interval '14 days'
FROM agencies a JOIN onboarding_pages p ON p.token = 'bloom-and-co-onboarding'
WHERE a.read_token = 'northbeam-read-token'
ON CONFLICT (token) DO NOTHING;

INSERT INTO onboarding_pages (agency_id, client_name, client_email, token, status, steps_json, deposit_url, created_at)
SELECT a.id, 'Amara Chen', 'amara@lumenskincare.com', 'lumen-skincare', 'submitted', p.steps_json, 'https://example.com/deposit', now() - interval '5 days'
FROM agencies a JOIN onboarding_pages p ON p.token = 'bloom-and-co-onboarding'
WHERE a.read_token = 'craftline-read-token'
ON CONFLICT (token) DO NOTHING;

INSERT INTO onboarding_pages (agency_id, client_name, client_email, token, status, steps_json, deposit_url, created_at)
SELECT a.id, 'David Okafor', 'david@fitlifecoaching.com', 'fitlife-coaching', 'in_progress', p.steps_json, 'https://example.com/deposit', now() - interval '2 days'
FROM agencies a JOIN onboarding_pages p ON p.token = 'bloom-and-co-onboarding'
WHERE a.read_token = 'craftline-read-token'
ON CONFLICT (token) DO NOTHING;

INSERT INTO onboarding_pages (agency_id, client_name, client_email, token, status, steps_json, deposit_url, created_at)
SELECT a.id, 'Maya Patel', 'maya@patelinteriors.com', 'patel-interiors', 'complete', p.steps_json, 'https://example.com/deposit', now() - interval '20 days'
FROM agencies a JOIN onboarding_pages p ON p.token = 'bloom-and-co-onboarding'
WHERE a.read_token = 'hartley-read-token'
ON CONFLICT (token) DO NOTHING;

INSERT INTO onboarding_pages (agency_id, client_name, client_email, token, status, steps_json, deposit_url, created_at)
SELECT a.id, 'Tom Becker', 'tom@beckerroofing.com', 'becker-roofing', 'sent', p.steps_json, 'https://example.com/deposit', now() - interval '5 hours'
FROM agencies a JOIN onboarding_pages p ON p.token = 'bloom-and-co-onboarding'
WHERE a.read_token = 'hartley-read-token'
ON CONFLICT (token) DO NOTHING;

-- Historical submissions (guarded so re-runs don't duplicate).
INSERT INTO submissions (page_id, answers_json, submitted_at)
SELECT p.id, '{
  "Tell us about your business": "Bloom & Co. is a neighborhood bakery and café in Portland. We sell cakes, catering and weekend brunch boxes — mostly through Instagram and our website. We''re hiring Northbeam to redesign the site and online ordering.",
  "Paste your Google Drive brand folder": "https://drive.google.com/drive/folders/1bloombrandassets",
  "Social accounts & access": "Instagram @bloomandco, Pinterest /bloomandco",
  "Content access (Docs / Drive / Notion)": "",
  "I approve the project scope and timeline": "Yes"
}'::jsonb, now() - interval '3 days' - interval '5 hours'
FROM onboarding_pages p WHERE p.token = 'bloom-and-co-onboarding'
AND NOT EXISTS (SELECT 1 FROM submissions s WHERE s.page_id = p.id);

INSERT INTO submissions (page_id, answers_json, submitted_at)
SELECT p.id, '{
  "Tell us about your business": "Family-run remodeling company doing kitchens and bathrooms in the Denver area. Most leads come from referrals and our Google Business profile. We need a proper website with project galleries and a quote request form.",
  "Paste your Google Drive brand folder": "https://drive.google.com/drive/folders/1wrightwoodprojects",
  "Social accounts & access": "Facebook fb.com/wrightwoodbuilders",
  "Content access (Docs / Drive / Notion)": "https://docs.google.com/spreadsheets/d/1wrightwoodleads",
  "I approve the project scope and timeline": "Yes"
}'::jsonb, now() - interval '9 days' - interval '2 hours'
FROM onboarding_pages p WHERE p.token = 'wrightwood-builders'
AND NOT EXISTS (SELECT 1 FROM submissions s WHERE s.page_id = p.id);

INSERT INTO submissions (page_id, answers_json, submitted_at)
SELECT p.id, '{
  "Tell us about your business": "Lumen is a small skincare brand selling organic facial oils online. We''re launching a new serum next month and need product pages, before/after galleries and email capture. Customers are mostly women 28-45.",
  "Paste your Google Drive brand folder": "https://drive.google.com/drive/folders/1lumenproductshots",
  "Social accounts & access": "Instagram @lumenskincare, TikTok @lumenskincare",
  "Content access (Docs / Drive / Notion)": "",
  "I approve the project scope and timeline": "Yes"
}'::jsonb, now() - interval '1 day' - interval '3 hours'
FROM onboarding_pages p WHERE p.token = 'lumen-skincare'
AND NOT EXISTS (SELECT 1 FROM submissions s WHERE s.page_id = p.id);

INSERT INTO submissions (page_id, answers_json, submitted_at)
SELECT p.id, '{
  "Tell us about your business": "Boutique interior design studio for residential clients. We sell design packages and furniture sourcing. The site needs to show our portfolio and let people book a consultation.",
  "Paste your Google Drive brand folder": "https://drive.google.com/drive/folders/1patelinteriors",
  "Social accounts & access": "Instagram @patelinteriors, Houzz patel-interiors",
  "Content access (Docs / Drive / Notion)": "https://www.notion.so/patel-interiors/brand-notes",
  "I approve the project scope and timeline": "Yes"
}'::jsonb, now() - interval '12 days' - interval '6 hours'
FROM onboarding_pages p WHERE p.token = 'patel-interiors'
AND NOT EXISTS (SELECT 1 FROM submissions s WHERE s.page_id = p.id);

-- Matching delivered email jobs (the worker's sent history for the rows above).
INSERT INTO email_jobs (type, payload, status, attempts, created_at)
SELECT 'new_submission', jsonb_build_object('to', a.contact_email, 'clientName', p.client_name, 'pageId', p.id), 'sent', 1, s.submitted_at + interval '30 seconds'
FROM onboarding_pages p
JOIN agencies a ON a.id = p.agency_id
JOIN submissions s ON s.page_id = p.id
WHERE p.token IN ('bloom-and-co-onboarding', 'wrightwood-builders', 'lumen-skincare', 'patel-interiors')
AND NOT EXISTS (
  SELECT 1 FROM email_jobs e WHERE e.type = 'new_submission' AND (e.payload->>'pageId')::int = p.id
);

-- Pre-seeded demo admin: email admin@demo.com / password password123 (bcrypt, cost 10).
-- Regenerate: node --input-type=module -e "import bcrypt from 'bcrypt'; console.log(await bcrypt.hash('password123', 10))"
-- Demo only — change this password before any real deployment.
INSERT INTO users (email, password_hash, role, agency_id) VALUES
  ('admin@demo.com', '$2b$10$8UqsXSSHikS/jdwEvIEzMugRRISN4AlEcI/Zk7TEWpa9lmcQ1jta2', 'admin', NULL)
ON CONFLICT (email) DO NOTHING;
