-- One fake agency + one demo client page, mirroring src/templates/defaultTemplate.js.
-- WARNING: demo tokens are deliberately obvious. This seed is for local/Render demos only
-- -- never seed a real client's page with a predictable token (Session 4 generates random ones).

INSERT INTO agencies (name, contact_email, logo_url, accent_color, read_token) VALUES
  ('Demo Studio', 'hello@demo-studio.example', NULL, '#2563eb', 'demo-agency-read-token')
ON CONFLICT (read_token) DO NOTHING;

INSERT INTO onboarding_pages (agency_id, client_name, client_email, token, status, steps_json, deposit_url)
SELECT id, 'Alex Client', 'alex@example.com', 'demo-client-token', 'sent', '[
  { "title": "Watch our 2-minute welcome video", "type": "link", "required": true, "help": "So you know how the next two weeks work", "url": "https://example.com/welcome-video" },
  { "title": "Tell us about your business", "type": "long_text", "required": true, "help": "What you sell, who buys it, and what success looks like" },
  { "title": "Paste your Google Drive brand folder", "type": "link", "required": true, "help": "Share > Anyone with link, Viewer" },
  { "title": "Social accounts & access", "type": "link", "required": false, "help": "Paste links to your Instagram, LinkedIn, etc." },
  { "title": "Content access (Docs / Drive / Notion)", "type": "link", "required": false },
  { "title": "I approve the project scope and timeline", "type": "acknowledge", "required": true },
  { "title": "Pay the deposit to reserve your start date", "type": "deposit", "required": true },
  { "title": "Book your kickoff call", "type": "link", "required": false, "url": "https://example.com/kickoff" }
]'::jsonb, 'https://example.com/deposit'
FROM agencies WHERE read_token = 'demo-agency-read-token'
ON CONFLICT (token) DO NOTHING;

-- Pre-seeded demo admin: email admin@demo.com / password password123 (bcrypt, cost 10).
-- Regenerate: node --input-type=module -e "import bcrypt from 'bcrypt'; console.log(await bcrypt.hash('password123', 10))"
-- Demo only — change this password before any real deployment.
INSERT INTO users (email, password_hash, role, agency_id) VALUES
  ('admin@demo.com', '$2b$10$8UqsXSSHikS/jdwEvIEzMugRRISN4AlEcI/Zk7TEWpa9lmcQ1jta2', 'admin', NULL)
ON CONFLICT (email) DO NOTHING;
