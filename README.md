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
  (a unit test checks both languages have the same keys and placeholders). The toggle moves at once (`useOptimistic`),
  the page dims slightly while the server action saves the cookie and returns the page in the new language in the same
  round trip (no full reload), and the cookie set in the action clears the browser's cached pages so no other page shows
  the old language ([`src/components/lang-provider.tsx`](src/components/lang-provider.tsx)).
- **English data, not only English labels.** In English mode names, village, taluk, district and purpose are shown in
  English: `Application.parentNameEn` and `Application.purposeEn` (nullable columns), the existing `applicantName` and
  `villageEn`, and a small dictionary for the taluk / district (one office) and common purposes
  ([`src/lib/data-en.ts`](src/lib/data-en.ts), unit-tested). Names keep the Tamil spelling as a muted second value,
  because officers match them against Tamil documents. Notes typed by officers and AI output stay Tamil (they go to
  citizens and officers); English mode labels them "In Tamil". Tamil mode is unchanged.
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
- **A few focused interactions from React Bits.** Taken from the free [React Bits](https://reactbits.dev) registry
  (`npx shadcn@latest add @react-bits/<Name>-TS-TW`) and adapted to the app's flat style, all in
  [`src/components/react-bits/`](src/components/react-bits/):
  - _Hold Button_: the Tahsildar's final Approve / Reject is press-and-hold for one second (mouse, touch, or holding
    Enter / Space). "Can't hold? Confirm with one press" swaps in an ordinary button for people who cannot hold.
  - _Rewrite Diff_: History shows a word-level diff "AI suggestion → final" when an officer edited a suggestion, and the
    Tahsildar's confirm dialog shows their changes to the AI letter. Rendered on the server (no client code in History).
  - _Voice Pill_: Tamil dictation (`ta-IN`, Web Speech API) under the VAO's field notes with a recording timer. Hidden
    where the browser has no speech recognition.
  - _Lattice Loader_: the "writing suggestion" row with a live stopwatch while the AI runs.
  - _Status Mark_: stepper marks (dashed ring, progress arc, check).
  - _Rubber Segment_: the language toggle's sliding thumb.

  The originals use `motion` and Hugeicons; the adapted versions use CSS and lucide instead, so no animation library is
  shipped. Everything respects `prefers-reduced-motion`. The diff, hold button, dictation and command palette are loaded
  only when used.

- **Public landing page.** Signed-out visitors to `/` see a landing page ([`src/app/welcome`](src/app/welcome)); a
  small [`src/proxy.ts`](src/proxy.ts) checks only the session cookie's signature (no database) and rewrites `/` to it,
  so signed-in officers still get their queue and all role checks stay on the server. Its texts live in
  [`src/lib/i18n-landing.ts`](src/lib/i18n-landing.ts) (server-only, so the app's client bundle does not grow). The
  motion uses free React Bits components (see Credits) with `motion` and `gsap`, loaded only on that page; the Dark
  Veil WebGL background (also on the login page) loads lazily on wide screens only and shows a still picture on
  phones, with Save-Data and under `prefers-reduced-motion`. The demo role buttons post to the same login action.
- **Privacy.** Only the last 4 digits of Aadhaar and phone are stored. The model receives only what each step needs.
- **Database access.** Prisma with the node-postgres driver adapter ([`src/lib/db.ts`](src/lib/db.ts)); it works with
  local Postgres and with Neon's pooled URL. `connection_limit` in `DATABASE_URL` sets the pool size (3 locally,
  default 5). Indexes match the list queries (status + due date, village + due date, due date, event action).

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
    data-en.ts           English versions of Tamil data (taluk, purpose, names)
    word-diff.ts         Word diff for AI suggestion vs final text (pure, tested)
    lru.ts               Small LRU cache for repeated AI prompts (pure, tested)
  components/react-bits/ Adapted React Bits components (see above)
scripts/                 Local performance measurement and a latency proxy
tests/                   Vitest unit tests
```

### Performance

Production runs on Vercel with the Neon database in Singapore (`ap-southeast-1`). Functions ran in Washington (`iad1`),
so every query crossed the Pacific. Changes:

- **Region.** [`vercel.json`](vercel.json) sets `"regions": ["sin1"]`, next to the database.
- **Fewer round trips per page.** The user lookup and the page's data run at the same time: the role in the signed
  session cookie is used as a hint to start role-scoped queries early, and the database role is still checked (a
  mismatch re-runs the query) ([`withUserRole`](src/lib/auth.ts)). Independent queries use `Promise.all`; one grouped
  status count serves both the navigation count and the Returned tab; history reads events and officer names together
  instead of an `include` that runs them one after the other. React `cache()` makes the session and user lookup run once
  per request.
- **No duplicate queries.** With Partial Prefetching, Next.js also renders a per-session App Shell for each page request,
  and that render started every database query a second time. Uncached reads now call `connection()` first, so they run
  only in the real render ([`src/lib/queries.ts`](src/lib/queries.ts)). Measured: 6 queries per queue request before,
  3 after.
- **Streaming.** The app frame renders before the user lookup; navigation, user name, history and the office metrics
  stream in their own `<Suspense>` boundaries with skeletons.
- **Caching.** Office metrics use `'use cache'` with the `metrics` tag (`cacheLife('minutes')`), refreshed by `updateTag`
  in every workflow action; revalidation is scoped to the queue, the changed file and the All list. AI answers are kept
  in an in-memory LRU (100 entries, 10 minutes) keyed by a hash of model + mode + prompt, so the same step with the same
  input does not call Gemini twice on one server; the 10 s timeout and one retry stay.
- **Less JavaScript.** Command palette, Sonner toasts, hold button, diff and dictation load on first use; the tooltip
  provider is not on the login page; the Tamil heading font is not preloaded (all three fonts are variable files split by
  script, `display: swap`).
- **Driver.** Prisma's node-postgres adapter roughly halved connect + first queries in the latency tests below.
  (`@prisma/adapter-neon` was considered, but it needs a WebSocket proxy for local Postgres; node-postgres works for
  both.)

Measured locally with a production build (`next start`, local Postgres, the same seed data). `scripts/latency-proxy.mjs`
adds a fixed delay to every database packet to imitate the old cross-region setup; `scripts/measure.mjs` mints a session
cookie and times full responses (including streamed parts) and sums the JavaScript files each page loads.

| Local, 230 ms database round trip, pool of 3 | Before (median) | After (median) |
| -------------------------------------------- | --------------- | -------------- |
| `/` queue (clerk)                            | 1207 ms         | 266 ms         |
| `/` queue (Tahsildar)                        | 1212 ms         | 264 ms         |
| `/applications/[id]`                         | 1213 ms         | 499 ms         |
| `/applications`                              | 1221 ms         | 505 ms         |
| `/login`                                     | 11 ms           | 10 ms          |

The detail and All pages make 4 to 5 queries at once, so with a pool of 3 some wait for a free connection (production
uses a pool of 5). With the database on the same machine (no added delay) all pages answer in 10 to 24 ms before and after; after is a few
milliseconds slower there (for example 14 → 18 ms for the queue), which is within noise at that scale.

| JavaScript loaded on first visit (gzip) | Before | After  |
| --------------------------------------- | ------ | ------ |
| `/login`                                | 226 kB | 197 kB |
| `/` queue                               | 243 kB | 222 kB |
| `/applications/[id]`                    | 258 kB | 249 kB |
| `/applications`                         | 258 kB | 252 kB |

Driver test (Prisma alone through the same proxy, a one-off script not kept in the repo; connect + one page's three
queries): at 230 ms round trip 1438 / 1451 ms with the built-in engine vs 765 / 737 ms with node-postgres; at about 2 ms round trip 64 to 200 ms vs
37 to 48 ms. Warm queries took the same time with both.

Language toggle in the local production build: the toggle shows the new choice 1 to 20 ms after the click and the page
text changes 13 to 59 ms after it. On the server it is one request either way. Production numbers have not been
measured yet.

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

| Name             | Required | Notes                                                                            |
| ---------------- | -------- | -------------------------------------------------------------------------------- |
| `DATABASE_URL`   | yes      | PostgreSQL URL (Neon: the pooled URL). `?connection_limit=3` sets the pool size. |
| `SESSION_SECRET` | yes      | At least 32 random characters. Signs the session cookie.                         |
| `GEMINI_API_KEY` | no       | Without it, rule-based suggestions are used and clearly labelled.                |
| `GEMINI_MODEL`   | no       | Defaults to `gemini-3.5-flash-lite`.                                             |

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

| | |
|-|-|
| ![Landing page](docs/screenshots/01-landing.jpg) Landing page | ![Landing page in Tamil](docs/screenshots/02-landing-tamil.jpg) Landing page in Tamil |
| ![Clerk queue](docs/screenshots/03-queue.jpg) Queue sorted by days left (15-day limit) | ![Application page](docs/screenshots/04-application.jpg) Application page with the action panel |
| ![AI suggestion](docs/screenshots/05-ai-suggestion.jpg) AI suggestion: use, edit or dismiss | ![VAO voice notes](docs/screenshots/06-vao-voice-notes.jpg) VAO field notes with Tamil dictation |
| ![Hold to confirm](docs/screenshots/07-hold-to-confirm.jpg) Tahsildar confirms by holding the button | ![History diff](docs/screenshots/08-history-diff.jpg) History: AI suggestion vs the officer's final text |
| ![All applications](docs/screenshots/09-all-applications.jpg) Tahsildar view with impact numbers | ![Mobile queue in Tamil](docs/screenshots/10-mobile-queue-tamil.jpg) Phone view in Tamil |

## Known limits

- Documents are a checklist of what was uploaded on e-Sevai; the app does not store or show the files themselves.
- No integration with e-Sevai; demo data is seeded.
- One taluk, one office. Access control across taluks would be the next step.

## Credits and licences

- [shadcn/ui](https://ui.shadcn.com) and [Radix UI](https://www.radix-ui.com): MIT.
- [React Bits](https://reactbits.dev) by David Haz ([github.com/DavidHDev/react-bits](https://github.com/DavidHDev/react-bits)):
  MIT + Commons Clause. Free to use inside an application, including commercially; the components themselves may not be
  sold or redistributed on their own. Adapted here: Hold Button, Rewrite Diff, Voice Pill, Lattice Loader, Status Mark,
  Rubber Segment. Used as published (small fixes noted in the files): Dark Veil, Blur Text, Rotating Text, Star Border,
  Click Spark, Tilted Card, Gradual Blur, Scroll Reveal, Counter, Scroll Stack, Spotlight Card, Animated Content,
  Logo Loop, Pill Nav, Shiny Text, Glare Hover. Only the free registry is used (no React Bits Pro).
- [Lucide](https://lucide.dev) icons: ISC. [Sonner](https://sonner.emilkowal.ski): MIT.

## How this was built

Built with AI coding agents under my direction; I designed the workflow and reviewed and tested all code.
