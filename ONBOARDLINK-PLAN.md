# OnboardLink — Fast-Money Execution Plan (1 hr/day)

**One-line offer:** "One link replaces the Drive folder, the Google Doc, and 14 DM threads your new clients get lost in."
**Customer:** Solo agencies / web & design freelancers (online, global, USD). Their *clients* are the end users filling the form.
**Price:** $149 done-for-you setup (import their actual onboarding steps) + $29/mo freelancer / $79/mo agency (multi-brand, more active clients).
**Goal:** First paid setup within ~40 agency conversations at 3 quality touches/day. No contracts, no e-sign, no invoicing, no CRM.
**Stack:** Node + Express + PostgreSQL + EJS SSR + vanilla JS. Render + Resend. <$25/mo. No file storage in V1 (clients paste Drive links).

**Core principle:** One checklist link per client: welcome → questions → asset links → acknowledgments → deposit button. You set up each agency's template by importing the doc/link they already send. Zero effort for the agency; checklist discipline for their client.

---

## 1. V1 Scope

### Build
- Public onboarding page `GET /w/:token` (unguessable per-client token, no account for the client): agency branding header, welcome video link, step list, progress save-as-you-go (localStorage + submit), final Submit
- Step types only: checkbox task, short text, long text, paste-a-link (Drive folder/socials), acknowledge checkbox, big external **"Pay deposit"** button (agency's own Stripe/Lemon link)
- Agency view without accounts: magic read-only link per agency (`/a/:agency_token`) listing their clients' submissions, statuses; plus instant email notification per submission
- Admin (Basic auth, you only): create agency, define template `steps_json`, create client pages, view all submissions, mark page complete
- Status flow per page: `sent -> in_progress -> submitted -> complete` (you/agency advance it)

### Explicitly skip in V1
Contracts/e-signatures, invoicing, calendars/booking, native file uploads (Drive-link paste instead), drag-and-drop step builder (templates edited by you in admin), client accounts, team seats, integrations/Zapier, payments processing.

## 2. Schema

```sql
agencies (id, name, logo_url, accent_color, read_token UNIQUE, created_at)
onboarding_pages (id, agency_id FK, client_name, client_email, token UNIQUE,
                  status, steps_json JSONB, deposit_url, drive_url, created_at)
submissions (id, page_id FK, answers_json JSONB, submitted_at)
```
Step shape: `{ "title": "Paste your Google Drive brand folder", "type": "link", "required": true, "help": "Share > Anyone with link, Viewer" }`

Default starter template (then customized per agency): welcome video, business basics, brand assets link, social/access links, content access, approvals/acknowledgments, deposit button, kickoff call link.

## 3. Build Sessions (1 hr each, ~9 sessions)

1. Scaffold: agencies/pages/submissions schema, one fake agency + default template; deploy.
2. Public `/w/:token` page: steps renderer (all 6 types), mobile-first, progress bar.
3. Autosave answers to localStorage; Submit -> store submission + email agency notification.
4. Admin: agency CRUD, template editor (textarea JSON), create client page (generates token link), submissions list.
5. Agency magic-link view: read-only submissions index.
6. Polish: agency logo/accent per page, print-friendly summary, rate limit public POST.
7. Deploy test end-to-end with a fake client; fix.
8–9. Buffer + build mock #1 from a real agency's current onboarding doc; Loom #1.

## 4. Validation + Outreach (Weeks 2–5, 1 hr/day)

Schedule: Mon/Wed/Fri outreach (3 touches), Tue/Thu follow-ups, Sat setups/delivery, Sun funnel review.

The qualifying move: **ask to see what they currently send.** "Can you share the exact doc/link you send new clients?" Their real doc becomes your mock template — zero guessing, instant wow.

Find buyers: solo agencies/freelancers on X/LinkedIn posting client work, "no new projects until [date]" scarcity posts, agencies with a contact form but Drive-link chaos in reviews/testimonials. Qualify: ≥2 new clients/month (below that, onboarding pain is too rare to pay for).

**DM script:**
> Hi [Name] — noticed you're onboarding clients right now. Mind sharing the doc/link you send them? I'll rebuild it as one clean checklist page (questions, asset links, deposit button, progress tracking) so clients stop losing the thread in DMs. Mockup from your doc in 48h if useful — $149 setup + $29/mo, done-for-you. Want me to take a look?

On yes: payment link in-thread, then import their steps. Money before template work.

## 5. Delivery (48h, concierge)

- [ ] Import their steps into `steps_json` (match their wording/process exactly)
- [ ] Agency logo/accent, deposit payment link, Drive folder request link per client
- [ ] Test full flow as a fake client; agency gets test submission email + magic-link check
- [ ] Handover: bookmarked agency view link + "New client? Tell me the name/email, I create their page in minutes" — actually create page #1 for a real upcoming client together
- [ ] One-page cheat sheet (screenshot) for creating pages via you

## 6. Retention System

Trigger = every new client (agencies onboard monthly). Your job: make creating a page effortless and visible.

| When | Action |
|------|--------|
| Per submission | Instant email to agency (their win moment) |
| 3 days after page sent, no submit | Nudge template you send the agency to forward to THEIR client |
| Monthly | "This month: 3 clients onboarded, 2 completed end-to-end, avg completion 2.1 days (vs your old doc)" |
| Quarterly | Template tune-up: add/remove steps based on what clients actually fill; seasonal (e.g., rush-launch variant) |
| Month 2 | Annual $290 (freelancer) / $790 (agency) offer |

Churn save: agency quiet month (no new clients) -> "pause at $9/mo, templates stay live" beats cancellation. Low completion rate -> step audit call, shorten template.

## 7. Gates

| Checkpoint | Pass | Fail action |
|------------|------|-------------|
| 15 "show me your doc" asks | ≥5 share a doc/link | Wrong segment — target solo web shops, not consultants |
| ~40 conversations | ≥1 paid setup | Their chaos is tolerable to them — sharpen pain (late assets/delayed starts) or park |
| 3 clients, 90 days | ≥2 still onboarding monthly | Template too long? Cut steps until completion >70% |

## 8. Phase 2 (after 5 paying)

Native file uploads via token drop-zone (reuse pattern) only when Drive-link friction is the #1 complaint; agency self-serve page creation (still no full accounts — magic links); calendar/kickoff link step types as plain embeds. Never contracts/invoicing/CRM.

## Immediate next sessions

1. Session 1: list 15 solo agencies/freelancers; send the "share your onboarding doc" DM to the first 3.
2. Sessions 2–7: build slices above.
3. Session 8: rebuild respondent #1's doc as a live mock; Loom walkthrough same day.
