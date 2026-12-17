# சான்று மேசை · Saandru Desk

A Tamil-first workflow app for **income certificates (வருமானச் சான்றிதழ், service REV-103)** in a Tamil Nadu taluk office.
It helps the four people who handle each application (clerk, VAO, Revenue Inspector, Tahsildar) see what needs attention
first, move each file through the real steps, get AI help where it is useful, and keep a clear history of every decision.

- **Live demo:** _add link here_
- **Demo logins:** see [Demo logins](#demo-logins) (password `Demo@1234` for all)

---

## 1. The problem and who it affects

An income certificate is one of the most requested certificates in Tamil Nadu. Students need it for scholarships and
college admission, families need it for the Chief Minister's health insurance scheme, housing schemes and bank loans.
Citizens apply on TN e-Sevai, but the work after that happens inside the taluk office:

| Who                                   | What they do today                             | Pain                                                                                      |
| ------------------------------------- | ---------------------------------------------- | ----------------------------------------------------------------------------------------- |
| **Clerk** (இளநிலை உதவியாளர்)           | Checks the uploaded documents                  | Has to remember which documents each income type needs. Name mismatches are easy to miss. |
| **VAO** (கிராம நிர்வாக அலுவலர்)         | Visits the family, checks income on the ground | Writes notes on paper or WhatsApp. Works mostly on a phone.                               |
| **Revenue Inspector** (வருவாய் ஆய்வாளர்) | Reviews the file, recommends a decision        | Has to read the whole file to find the few facts that matter.                             |
| **Tahsildar** (வட்டாட்சியர்)             | Signs, rejects or returns                      | Cannot easily see which files are close to the deadline.                                  |
| **Citizen**                           | Waits                                          | Gets a vague "returned" with no clear reason, and has to come back again.                 |

Key facts that shaped the design:

- The official time limit is **15 days**. Files that sit at one desk quietly go past the limit.
- The **most common reason for delay is a name mismatch** between the application, Aadhaar and the family (ration) card.
- **Missing documents** cause returns. The required list depends on the income type (salaried, farmer, daily wage, small business).
- **Field verification by the VAO** is where understated income is caught.
- Files still move on paper, so nobody can easily see where a file is or why it was held up.

## 2. What the app does and the workflow steps

Each officer logs in and sees **only their own queue, sorted by days left** of the 15-day limit:
red (overdue), amber (3 days or less), green. Counts at the top show: in my queue, overdue, due soon and returned.

The file moves through four steps. Every move is checked on the server.

| Step | Tamil (English)                | Who       | What happens                                                                                                                                                                        |
| ---- | ------------------------------ | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1    | ஆவண சரிபார்ப்பு (Document check) | Clerk     | Automatic checklist of required documents for the income type, plus a name check across Aadhaar and ration card. Forward to the VAO, or **return** with a message for the citizen.  |
| 2    | கள ஆய்வு (Field verification)   | VAO       | Writes field notes in Tamil (phone voice typing works), enters the observed yearly income. The app flags a difference of more than 20% from the declared income. Forward to the RI. |
| 3    | பரிசீலனை (Review)               | RI        | Sees the whole file in one place. Records a recommendation (approve / return / reject), the income to certify and remarks. Forward to the Tahsildar.                                |
| 4    | முடிவு (Decision)              | Tahsildar | **Approve, reject or return**, with a short Tamil letter to the applicant that they can edit. Only the Tahsildar can close a file.                                                  |

**Returns:** a returned file goes to the clerk's "waiting for documents" list. When the citizen brings the documents, the
clerk ticks what was received and the file restarts at step 1 with a fresh 15-day clock.

**History:** every application has a timeline: who did what, their role, the note, the AI suggestion next to the officer's
final text (and whether it was changed), and the time in IST.

**Office view (Tahsildar):** all applications with filters (status, urgency, village, search) and simple numbers from the
history log: open files, average days to decision, % decided within 15 days, returns, and how often AI text was used as is.

## 3. Where AI helps, and why

AI is used only where it saves real effort, and **never makes the decision**. Every suggestion is labelled
**"AI பரிந்துரை" (suggestion)**, sits next to an editable field, and does nothing until the officer copies it in and
clicks the action button themselves.

| Step         | AI help                                                                                                  | Why it helps                                                       |
| ------------ | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| 1. Clerk     | Writes a short, polite Tamil message telling the citizen exactly what is missing and where to submit it. | Clear return messages mean fewer repeat visits.                    |
| 2. VAO       | Turns free-form Tamil field notes into a short summary: family members, income sources, observed income. | The RI and Tahsildar read a 3-line summary instead of a paragraph. |
| 3. RI        | Summarises the file and suggests a recommendation with reasons.                                          | One place to see every red flag. The RI still chooses.             |
| 4. Tahsildar | Drafts the letter to the applicant (approval, or the reason for return / rejection).                     | Saves typing on every file; the officer edits and signs off.       |

Where AI is **deliberately not used**:

- **Checks that must be right are plain code, not AI.** The document checklist, the name match (ignores initials, spacing
  and word order; flags common Tamil-English spelling differences like "Saravanan / Sharavanan" as "minor") and the 20%
  income flag are deterministic and unit tested.
- **No final decisions.** Only the officer who owns the step can move the file, and only the Tahsildar can approve or reject.
- **No personal data the model does not need.** Aadhaar numbers are never stored (only the last 4 digits) and never sent.
  Names are not sent: the letter is drafted with a placeholder that is filled in on the server. Field notes are scrubbed of
  anything that looks like an Aadhaar or phone number before sending.

**Works without AI.** Gemini is called from the server only (`GEMINI_API_KEY`, 10 second timeout). If there is no key or
the call fails, the same box shows a rule-based suggestion labelled "விதி அடிப்படை · Rule-based", so the app is fully usable
without AI. Both the suggestion and the officer's final text are saved in the history.

## 4. How to measure impact, and why it will work

**Pilot:** one taluk uses Saandru Desk for 4 weeks; a similar nearby taluk continues as today and is the comparison.
Collect the same numbers in both, for 4 weeks before and 4 weeks during the pilot.

| Measure                                     | How it is collected                                                 | What good looks like                             |
| ------------------------------------------- | ------------------------------------------------------------------- | ------------------------------------------------ |
| Days from application to decision           | `submittedAt` to `decidedAt`, from the history log                  | Median goes down                                 |
| % decided within 15 days                    | `decidedAt <= dueAt`                                                | Goes up, towards 100%                            |
| Returns caused by missing documents / names | `RETURN` events and their reason                                    | Fewer returns at step 4 (caught at step 1)       |
| Repeat returns for the same file            | Files with more than one `RETURN`                                   | Goes down (clearer messages)                     |
| Clerk time per file                         | Time between opening and acting, plus a short time-and-motion check | Goes down                                        |
| AI suggestion accept / edit rate            | `aiSuggestion` vs `finalText` in each event                         | High use, with edits, shows trust and real value |

Several of these already show on the Tahsildar's office view, computed live from the event log.

**Why it should work:**

1. **Urgency is visible.** Today a file can sit quietly at one desk. A queue sorted by days left, with red and amber,
   turns the 15-day limit into everyone's daily list.
2. **Problems are caught at step 1, not step 4.** The automatic checklist and name check stop the most common causes of
   delay before the VAO travels to the village.
3. **Less writing.** Officers already know what to decide; AI drafts the message, summary and letter so their time goes
   to judgement.
4. **Accountability without extra work.** The history is created automatically from the actions officers already take.

## 5. Main technical decisions

- **Next.js 16 (App Router) + TypeScript + Tailwind + Prisma + PostgreSQL.** One codebase for UI and server, easy to host.
  Pages read data on the server inside `<Suspense>` boundaries (Cache Components), so each page shows a skeleton while loading.
- **Server-side state machine.** All allowed moves live in one table in [`src/lib/workflow.ts`](src/lib/workflow.ts).
  The single server action [`src/app/actions/workflow.ts`](src/app/actions/workflow.ts) checks the logged-in user's role
  (read from the database, not trusted from the browser), the current status, the action and the required fields. The
  update only succeeds if the status has not changed since it was read, so double clicks or two officers acting at once
  cannot corrupt a file. Hiding buttons in the UI is a convenience, not the security.
- **Event log as the audit trail.** Every action writes an `Event` row (who, role, from status, to status, note, AI
  suggestion, AI source, final text). The timeline and the impact numbers are both read from it.
- **AI behind a fallback.** [`src/lib/ai/assist.ts`](src/lib/ai/assist.ts) wraps each step: Gemini first if configured,
  rule-based output otherwise, always reporting which source was used. Unit tests cover the fallback and the failure path.
- **Simple, safe login.** Email and password with bcrypt, and a signed (HS256 JWT via `jose`), httpOnly, SameSite cookie.
  No third-party auth needed for a closed staff tool.
- **Tamil-first UI, one language at a time.** Tamil is the default; a தமிழ் / English toggle (sidebar, phone top bar
  and login page) stores the choice in a `saandru_lang` cookie, so the server renders the right language on the first
  request and the setting survives logout. Labels come from one dictionary, [`src/lib/i18n.ts`](src/lib/i18n.ts)
  (a unit test checks both languages have the same keys and placeholders). Data such as names and villages stays as
  entered, and AI output is always Tamil because it goes to citizens and officers. `lang` attributes follow the chosen
  language, with `lang="ta"` kept on Tamil data.
- **Calm, dense, tool-like layout.** Left sidebar on desktop, top bar and bottom tabs on phones (44px+ targets). Queues are
  dense lists with hairline dividers, a 15-segment meter for the 15-day limit, and `?view=` filters (All, Overdue, Due
  soon, Returned) applied on the server. The application page is the file on the left and one sticky action panel on the
  right. Neutral greys, one accent colour (deep petrol) for primary actions, focus and the active nav item; red, amber and
  green only carry meaning. Inter for Latin text, Noto Sans Tamil for Tamil body text and Anek Tamil for headings, all via
  `next/font`.
- **Command palette.** Ctrl/Cmd+K (or Search in the sidebar / bottom tabs) opens a shadcn `Command` dialog to find an
  application by name or reference number and jump to it. The list comes from a server action that applies the role's
  scope on the server: the Tahsildar can search every file, other roles only their own queue. In lists, j / k (or arrow
  keys) move between rows and Enter opens one.
- **shadcn/ui on Radix for the interactive parts.** Select, combobox (Popover + Command), RadioGroup, AlertDialog,
  Tabs, Tooltip and Sonner toasts come from [shadcn/ui](https://ui.shadcn.com) (MIT, built on Radix primitives), so
  keyboard use, focus trapping and screen-reader roles are handled by tested components instead of hand-written ones.
  The files live in `src/components/ui/` and are owned by the project; their theme tokens in `globals.css` map onto the
  single accent colour, with no dark mode, gradients or heavy effects. Final actions (Tahsildar decision, clerk return)
  ask for confirmation in a dialog that repeats the decision, reason and letter, and warns when the Tahsildar differs from
  the RI's recommendation. AI suggestions look like a code-review suggestion (Use / Edit / Dismiss) and never submit
  anything themselves. On phones the application page uses underline tabs (Action, Details, Documents, History).
- **Privacy.** Only the last 4 digits of Aadhaar and phone are stored. The model receives only what each step needs.
- **Small database pool.** `connection_limit=3` in the local `DATABASE_URL`, and one Prisma client per process.

### Project structure

```
prisma/
  schema.prisma          User, Application, Event
  seed.ts                4 demo users + 15 applications (Palayamkottai taluk, Tirunelveli)
src/
  app/
    login/               Login page with demo-role helper
    (app)/page.tsx       My queue (dashboard)
    (app)/applications/  All applications (Tahsildar) and the application detail page
    actions/             Server actions: auth, workflow (state changes), ai (suggestions), lang, search
  components/            App shell, command palette, action panel per step, AI suggestion, timeline, filters
  components/ui/         shadcn/ui components (Radix), restyled flat (hairline borders, 6px radius)
  lib/
    workflow.ts          Roles, statuses, allowed transitions (pure, tested)
    documents.ts         Required documents and name matching (pure, tested)
    income.ts            20% income difference flag (pure, tested)
    sla.ts               15-day limit and urgency
    ai/                  Gemini client and per-step helpers with rule fallback
    auth.ts, session.ts  Login session and current user
    queries.ts           Database reads
    i18n.ts              Tamil / English UI dictionary
tests/                   Vitest unit tests
```

## 6. How to run locally

Requirements: Node 20+ and PostgreSQL.

```bash
git clone <repo-url> saandru-desk && cd saandru-desk
npm install
cp .env.example .env          # then set DATABASE_URL and SESSION_SECRET
createdb saandru              # or create the database any way you like
npx prisma migrate deploy     # create the tables
npm run db:seed               # demo users and applications (re-running resets the demo data)
npm run dev                   # http://localhost:3000
```

Other commands:

```bash
npm test             # unit tests (vitest)
npm run typecheck    # TypeScript
npm run lint         # ESLint
npm run build        # production build
```

Environment variables:

| Name             | Required | Notes                                                             |
| ---------------- | -------- | ----------------------------------------------------------------- |
| `DATABASE_URL`   | yes      | PostgreSQL URL. Add `?connection_limit=3` for local Postgres.     |
| `SESSION_SECRET` | yes      | At least 32 random characters. Signs the session cookie.          |
| `GEMINI_API_KEY` | no       | Without it, rule-based suggestions are used and clearly labelled. |
| `GEMINI_MODEL`   | no       | Defaults to `gemini-3.5-flash-lite`.                              |

## Demo logins

All passwords: **`Demo@1234`**. On the login page you can tap a role to fill the form.

| Role                              | Email               |
| --------------------------------- | ------------------- |
| Clerk (இளநிலை உதவியாளர்)           | `clerk@demo.in`     |
| VAO (கிராம நிர்வாக அலுவலர்)         | `vao@demo.in`       |
| Revenue Inspector (வருவாய் ஆய்வாளர்) | `ri@demo.in`        |
| Tahsildar (வட்டாட்சியர்)             | `tahsildar@demo.in` |

A quick walk-through: log in as the clerk, open **முத்துலட்சுமி** (complete file) and forward it; log in as the VAO,
write field notes and forward; as the RI, ask for the AI summary and forward; as the Tahsildar, draft the letter and
approve. Then open the file to see the full history. Try **பொன்னம்மாள்** (name mismatch on the ration card) or
**செல்வராஜ்** (missing land record) to see a return.

All people and data in the demo are fictional.

## Screenshots

_Placeholders: add images to `docs/screenshots/`._

- Login with demo roles
- Clerk queue sorted by urgency
- Step 1: document check and AI message to the citizen
- Step 2: VAO field notes on a phone, with the income difference flag
- Step 3: RI review with AI recommendation
- Step 4: Tahsildar decision and letter
- History timeline with AI suggestion vs final text
- Tahsildar office view with filters and impact numbers

## Known limits

- Documents are a checklist of what was uploaded on e-Sevai; the app does not store or show the files themselves.
- No integration with e-Sevai; demo data is seeded.
- One taluk, one office. Access control across taluks would be the next step.

## How this was built

Built with AI coding agents under my direction; I designed the workflow and reviewed and tested all code.
