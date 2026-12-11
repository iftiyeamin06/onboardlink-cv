# OnboardLink — 90-Second Loom Script

**Spoken text: 177 words** (~75s at a natural pace; pauses/transitions fill 90s).
Bracketed lines are screen directions — don't read them aloud. Record at 1080p, mouse movements slow.

Before recording: `RUN_WORKER=true`, server running, demo form + login tabs open, `/admin/submissions` open in a third tab.

---

## 0:00–0:15 — The Hook

[On screen: a messy desktop — scattered Docs, Drive tabs, chat threads. Cut to the OnboardLink home page.]

> Freelancers lose days to client onboarding chaos: a Drive folder here, a Google Doc there, fourteen DM threads everywhere. OnboardLink replaces all of it with one link. Let me show you.

## 0:15–0:45 — The Client Experience

[On screen: navigate to `/w/bloom-and-co-onboarding`. Slowly fill the form — business text, Drive link, check the acknowledgment — progress bar climbing. Click Submit.]

> This is a client's onboarding page. One unguessable link, the agency's branding, and every step rendered dynamically from a JSON template — no hardcoded forms. Watch the progress bar as I fill it in: business details, a Drive link, the acknowledgment. Submit once, and they've confirmed everything, including the deposit button.

[On screen: success page. Pause on the green check.]

## 0:45–1:15 — Admin & Technical Depth

[On screen: `/login` → sign in with the demo admin → `/admin/submissions`. Hover the new row; point at the Email Status badge once it flips to Sent.]

> Now the admin side, protected by JWT authentication with http-only cookies and role checks. Here's the submission, answers mapped to readable questions. Notice the Email Status badge: Sent. That email wasn't fired inline — it was queued through the Database Outbox pattern, then delivered by a background worker with automatic retries. Underneath: strict MVC, services, repositories, and DTOs sanitizing every public response. Pure modern JavaScript, ESM throughout.

[On screen: briefly open the repo — `src/` tree, then `workers/emailWorker.js`.]

## 1:15–1:30 — Call to Action

[On screen: GitHub repo page, README architecture diagram visible. Cursor rests on the repo link.]

> The full code, tests, and deployment checklist are on GitHub — link below. If you're building tools for agencies and freelancers, I'd love to talk. Thanks for watching.

---

**Recording tips**

- Fill the form *slower* than feels natural; viewers are reading while you type.
- If the Email Status is still "Pending" when you reach the admin tab, narrate the outbox explanation a few seconds longer — it flips to Sent within ~10s.
- End on the repo README: architecture diagram + senior-decisions section is the last frame they see.
