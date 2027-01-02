# Nudge

Learn how technology works by moving the parts. Every subject is a **domain** of its own, with courses, a knowledge map, labs, projects, challenges and progress. Three domains so far: AI and machine learning (202 lessons), Wi-Fi and networking (51) and Linux essentials (5). Every lesson has a working model that you can change, break and understand.

The site is a Next.js app in `apps/web`. All of its pages are static, visitor accounts are optional and off by default, all simulations run in the visitor's browser, and progress is kept in the browser's own storage. The only parts with a server are the counting of visits and the private dashboard below `/admin`. Without a database they are switched off and the site works the same.

## Run it

```sh
cd apps/web
npm install
npm run dev        # http://localhost:3000
npm test           # the maths, and checks on the course data
npm run lint
npm run build
```

Needs Node 22 or later. Vercel builds and publishes `main`, with `apps/web` as the root directory.

## How it is put together

The engine knows no domain by name. It reads the definitions in `domains` and makes the pages, menus, search, maps, recommendations and progress from them.

| Folder in `apps/web/src` | What it holds |
| --- | --- |
| `domains/types.ts` | The shape of a domain, a course, a lesson, a lab, a project and an exercise |
| `domains/index.ts`, `domains/client.tsx` | The list of domains: one line each for the content, and one for what runs in the browser |
| `domains/compile.ts` | Turns the definitions into maps, paths and addresses. Stops the build if something points nowhere or builds on itself |
| `domains/<id>/` | One domain: `index.ts`, `lessons`, `connections.ts`, `exercises.ts`, `challenges.ts`, its benches in `labs` and the maths behind them in `lib` |
| `lib/guide.ts`, `lib/graph.ts` | The learning engine: mastery, next step, missing knowledge, the starting check, and the layout of the map |
| `lib/tally.ts` | How much of a course, a domain or the whole site is done |
| `lib/progress.ts`, `lib/backup.ts` | What the learner has shown, kept in local storage, and the progress file |
| `labs/kit` | Shared by all benches: charts, controls, settings, the training loop, and programs that can be edited and run |
| `app`, `components` | Pages and layout. Everything below `app/[domain]` works for every domain |

## The dashboard

`/admin` shows how many people use the site, which courses and lessons they open and which countries they come from. It needs two things in the Vercel project:

1. **A Postgres database.** Storage, Create Database, Neon, connected to this project for Production. This sets `DATABASE_URL`. The tables are made on first use.
2. **`ADMIN_SETUP_CODE`**, an environment variable with at least 16 characters, for Production.

Deploy again, open `/admin/setup`, and choose the password there with the setup code. The code works once. If the password is lost, change the code, deploy again and go back to `/admin/setup`.

| Folder in `apps/web/src` | What it holds |
| --- | --- |
| `components/visits.tsx`, `app/api/visit` | Reports which page is open. The address only takes reports and gives no numbers out |
| `server/visits.ts`, `server/pages.ts`, `server/schema.ts` | Turns a report into a visitor, a visit and a view of a course and lesson |
| `server/stats.ts` | Every number on the dashboard |
| `server/auth.ts`, `server/admin.ts` | Password, sessions, and `requireAdmin`, which every admin page and action calls first |

**What counts.** A visitor is a browser, known by a random number in a cookie. Pages opened less than 30 minutes apart are one visit, and loading the same page again is not another view. A returning visitor made at least one visit in the period that was not their first ever. A lesson shared by two subjects counts for the course that it comes from. Bots, Vercel previews, and visitors who switched counting off on `/privacy` or in their browser (Global Privacy Control) are not counted. No network address, browser or name is stored with a visit.

To try it on your own computer: `DATABASE_URL=postgres://… ADMIN_SETUP_CODE=… npm run dev`.

## Learner accounts (optional, off by default)

Roadmap month 1, stage 1. **Sign-up is optional, always.** Every lesson, the tutor, session planning, generated practice and goal routing work without an account, and progress kept only in the browser is a permanent first-class option that is never degraded. An account is offered only as a benefit — sync across devices now, a credential later — with a dismissible prompt on the progress page and a quiet header link. There is no sign-up wall anywhere.

Accounts are **off unless configured**, like the tutor. To switch them on, set in the Vercel project (Production), then redeploy:

| Variable | What it is |
| --- | --- |
| `DATABASE_URL` (or `POSTGRES_URL`) | Postgres, the same database the dashboard uses (Vercel Storage → Neon, connected for Production). Tables are made on first use; `db/accounts.sql` plus `node scripts/setup-accounts.mjs` apply the same schema explicitly and idempotently. |
| `LEARNER_SESSION_SECRET` | 32+ characters; this is the switch. Generate with `openssl rand -base64 48`. Rotating it invalidates analytics learner hashes, not sessions. |
| `RESEND_API_KEY` + `EMAIL_FROM` | Optional, for password-reset email via Resend. Without both, reset fails plainly and says so — no message is ever faked. |

How it behaves:

- **Auth.** Email + password, scrypt-hashed (shared with admin auth, never plaintext), random session tokens stored hashed in a `__Host-` httpOnly cookie (30 days), same-origin checks on every POST, rate-limited sign-up/sign-in/reset. Sign-in answers identically for unknown emails.
- **Younger learners.** Sign-up asks an age band; under-18 needs a guardian email (different from the learner's) and recorded guardian consent. **Legal review is still needed** before marketing to minors: consent wording, data-retention, safeguarding and jurisdiction rules (e.g. India's DPDP Act, COPPA/GDPR-K where relevant) must be checked by a qualified reviewer. The flags are recorded so that review has something concrete to audit.
- **Sync.** Progress, events, guided state, active route and consent choices sync per account. Merging is merge-never-loses (union of events, marks never regress), so two devices converge instead of overwriting. Sync runs on sign-in, on change (debounced), on tab-hide, on reconnect and every minute; offline changes queue with a visible status. Export and password-confirmed account deletion (erasure, cascading to sessions/state/resets) live on `/account`.
- **Analytics harness.** Aggregated counters only, counted solely when the learner switched analytics on (account consent and payload consent must both say yes; opt-out honoured immediately; under-18 accounts excluded unless guardian analytics consent was recorded). The browser sends counted deltas — item attempts/first-try/hints, misconception tags, lesson funnel, retention by gap, placement, AI feature × cache outcome — never free text or per-learner rows. Daily counters plus a day-scoped HMAC for active-learner counts; no third-party trackers. `/admin/analytics` shows estimates with sample sizes and suppresses cells under n=10. Method, denominators and limitations: `docs/analytics-outcomes-methodology.md`. AI guardrail eval: `npm run eval` in `apps/web` (fixtures by default, live only with provider env; never auto-published).
- **Disable instantly:** remove `LEARNER_SESSION_SECRET` and redeploy. Sign-in disappears, local progress is untouched, and the site is exactly as before.

## Recorded results, portfolio and credential

Roadmap month 2. Mastery exams (sampled, interleaved, no hints; pass 70% with a chapter floor) and capstones (weighted rubric, deterministic gates then automated rubric assessment, revise-and-resubmit) produce **server-recorded results** bound to the account. The browser sends answers or a submission, never a score: recorded exam sittings are issued and marked by the server, capstone results are persisted at assessment time before they reach the browser, and synced client state cannot create or overwrite a recorded pass. Signed-out practice exams and self-assessment stay available and are labelled not recorded.

`/portfolio` shows recorded results, mastery and credentials. It is private by default; publishing is explicit and revocable (guardian agreement for under-18s) and shows display name, passed results, credentials and counts only. A course credential — Open Badges-shaped signed JSON — is issued only when a recorded exam pass and a recorded capstone pass for that course both exist, and says plainly that assessment is automated and not proctored. Signing is off until `CREDENTIAL_SIGNING_KEY` (Ed25519, base64-of-PEM) is set in Production; recorded results work without it. Verification is public at `/verify/<id>` and `/api/credential/verify?id=…`; revocation lives at `/admin/credentials`. Setup, rotation, validity and limitations: `apps/web/docs/credential-validity.md`.

## The conversational tutor (optional, off by default)

Lessons have a scripted guided tutor that works offline. On top of it there is an optional AI tutor learners can talk through the lesson with, beat by beat: multi-turn, aware of the guided step and the bench as it stands, suggesting experiments through the bench manifest whitelist and proposing beat moves the learner confirms. It is **off unless configured**, and even then it is opt-in per learner: before consent, nothing leaves the browser.

To switch it on, set these in the Vercel project (Production), then redeploy:

| Variable | What it is |
| --- | --- |
| `TUTOR_API_KEY` | API key for an OpenAI-compatible chat-completions provider |
| `TUTOR_MODEL` | Model name at that provider, e.g. a small fast model |
| `TUTOR_API_BASE` | Optional. Defaults to `https://api.openai.com/v1`; point it at any OpenAI-compatible endpoint (other hosted providers, a gateway, a local model server with an https address) |

How it behaves:

- **Grounded.** The server builds the context from the lesson's authored material, its picture description, bench controls/readouts and prerequisite reasons. The client sends only the question, which lesson, consent, and a misconception tag if the learner just slipped. No progress history, answers or identity are sent, and questions are not logged or stored (only tutor replies are cached, under hashed keys; see the reply cache below).
- **Socratic.** The prompt requires hints before answers and refuses to complete assessed work outright, matching the scripted tutor's hint ladders.
- **Actions are whitelisted.** The model may suggest one bench setting or picture part as structured JSON; it is validated against the bench manifest and scene ids, and the learner chooses whether to apply it. Invalid suggestions are dropped.
- **Cost controls.** Message length, transcript size (12 turns / 8,000 characters, client-held), context size, output tokens and a per-address rate limit (40 messages per 10 minutes, in-memory per instance) are capped in `src/lib/llm-tutor.ts` / `src/server/tutor.ts`. Set a spend cap at the provider as the hard ceiling.
- **Reply cache (exact + semantic).** Asking the same thing again — same lesson, guided beat, bench state, transcript and question (case/whitespace/trailing punctuation ignored) — is answered from cache with **no provider call**. The exact tier is always on: an in-memory LRU per instance (2-hour TTL, 500 entries), plus shared Redis when configured (7-day TTL) so repeats survive across instances and deploys. On top of that, an optional **semantic tier** catches reworded questions: the question is embedded with Google's cheapest embedding model and compared only against cached questions in the identical scope (same lesson, beat, bench state, prompt and model; first-turn asks only), and a reply is reused only above a conservative similarity threshold (default 0.94). An embedding call happens only on an exact miss and costs a tiny fraction of an LLM turn (`gemini-embedding-001`: $0.15 per million input tokens, free tier available, checked 2027-01-01). Keys are hashes — question text is never stored; semantic entries store the question's embedding vector and the tutor reply. Consent and the rate limit gate hits exactly like misses; hits just cost no credits. Every response carries an `x-tutor-cache` header (`miss`, `memory`, `redis`, `semantic`, `off`) so savings are verifiable without logging content. Failures are never cached, and any cache/embedding failure falls through to the provider.

  To enable the shared and semantic tiers, set in Vercel (Production) and redeploy:

  | Variable | What it is |
  | --- | --- |
  | `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` | Shared exact+semantic cache. Create a free Redis database at upstash.com (or add Vercel KV/Upstash from the Vercel dashboard, which sets the equivalent `KV_REST_API_URL` + `KV_REST_API_TOKEN` — both name pairs are accepted). Copy the REST URL and token, never the redis:// password URL. |
  | `TUTOR_EMBED_API_KEY` | Google AI Studio API key for embeddings (aistudio.google.com → Get API key). Setting this alone turns the semantic tier on. Note Google's free tier may use submitted content to improve its products; the paid tier does not — only the learner's short question is sent, never progress or identity. |
  | `TUTOR_EMBED_MODEL` | Optional. Defaults to `gemini-embedding-001`, Google's cheapest embedding model. |
  | `TUTOR_SEMANTIC_THRESHOLD` | Optional, default `0.94`. Raise toward `0.97` if a reused answer ever fits the question poorly; lower toward `0.90` only if hit rate matters more than the small wrong-reuse risk. Clamped to 0.5–0.999. |
  | `TUTOR_CACHE_TTL` | Optional shared-cache TTL in seconds, default 7 days. `TUTOR_CACHE=off` disables all caching. Changing the prompt, lesson text or tutor model invalidates entries automatically (they are part of the cache key). |
- **Session planning.** Subject homes and progress pages show “Today’s session” — repair, review, finish, learn, practise — planned deterministically in the browser from the learner model and prerequisite graph, inside a 15/30/60-minute budget, with a reason per step. It works with the tutor off. With the same opt-in, the model may resequence and explain those exact candidates (`POST /api/plan`, 10 plans per 10 minutes per address): candidates are re-checked server-side against the compiled map, the reply is whitelist-validated (no invented lessons, prerequisites and budget enforced), and plans are cached by a bucketed learner-state signature through the same exact/semantic cache, so a repeat state costs no provider call. Only a compact summary is sent — counts, repeated-slip tags, capped titles — never progress history. Paths pages also show how each fixed path bends for the learner: known steps skipped with reasons, the fixed list kept below.
- **Generated practice.** Under each lesson's authored questions, the same opt-in lets the tutor write fresh practice at the learner's level (`POST /api/practice`, 20 requests per 10 minutes per address): three multiple-choice, one calculation, one explain-in-your-own-words, grounded only in the lesson's authored material and aimed at any repeated-slip tag. Every item is machine-checked before it is shown — exactly one correct option, distinct length-balanced options, an explanation and misconception tag per distractor, no answer leaked in the stem, sane numbers whose worked solution reaches its own answer, plain reading level, and no near-duplicate of an authored item or a sibling. Invalid items are dropped with a plain reason shown to the learner; too few valid items means the authored questions stand. Sets are cached by lesson+difficulty+slip scope through the same exact/semantic cache, so learners in the same scope share one generation. Answering records generated evidence that weighs half an authored attempt in the learner model (free-text, marked against a rubric with structured feedback, weighs a quarter and counts as assisted unless every rubric point is met); generated items never set a mark. A free-text answer is sent only when feedback is asked for, and is never logged or cached. Project feedback is deliberately deferred: projects stay self-ticked until a rubric worth marking against exists.
- **Authoring copilot (admin only).** `/admin/authoring`, behind the dashboard login, drafts a whole lesson in house format — content data, bench code against the kit, experiments, quiz, calculation/prediction/code task, glossary, connections — from a brief (topic, placement, prerequisites, bench idea), grounded in the neighbouring lessons and one exemplar. The draft is machine-checked before it is shown as ready: slug permanence, all eight parts, idea/detail shape, picture scene validity, quiz balance and near-duplicates, experiment/prediction settings against the bench's declared manifest, bench code confined to the kit (no fetch/eval/storage), connection existence and a prerequisite-cycle preview, and a calculation formula that really evaluates for every set. Problems are listed plainly and the draft can be edited as JSON and re-validated; drafts are kept only in the admin's browser, with delete. Export is patch text for a branch — the web app has no path to write content or publish. The human gate stands: review every claim, apply on a branch, run `node scripts/bench-manifests.mjs && npm test`, take the bench picture, add the slug to `tests/published.json`, merge by pull request. Drafting reuses the tutor's provider, cache (identical briefs are free) and rate limits (10 drafts per 10 minutes); no learner data is involved. Without the dashboard database there is no admin session and the copilot does not exist.
- **Fallback.** Any provider error, timeout or rate limit answers with a plain message and the scripted tutor keeps working. Learners can withdraw consent on any lesson page.
- **Goal routing.** Subject homes, the knowledge map and learning paths offer “Say it in your own words”: a goal like “I want to build a chatbot for my shop” becomes a route through the map. Deterministically, with nothing sent, lexical retrieval over the search index finds candidate lessons and the prerequisite closure builds the route — known lessons skipped with reasons, total time estimated. With the same opt-in, the model may interpret the goal (`POST /api/goal`, 10 goals per 10 minutes per address): candidates are rebuilt server-side from the compiled map, it chooses one to four true ends from that whitelist and narrates, or asks one clarifying question when the goal is ambiguous; invented lessons are dropped and any failure leaves the deterministic route standing. Only the goal and a compact summary (known count, a few titles) are sent, never progress history; routings are cached by normalised goal through the same exact/semantic cache, shared across learners, and the route itself is always rebuilt in each browser. Starting a route points Today's session at its end. Existing search is unchanged.
- **Disable instantly:** remove `TUTOR_API_KEY` (or `TUTOR_MODEL`) in Vercel and redeploy. The talking box disappears and the site is exactly as before.

See `apps/web/.env.example` for the variable list without secrets.

## Add a domain

1. Make a folder `domains/<id>` with an `index.ts` that exports a `Domain`. `domains/linux` is the smallest complete example.
2. Write its lessons, and in `connections` what each one needs and why. This is the only place where prerequisites are written.
3. Write its benches in `labs`, and list them in `labs/index.tsx` as `LABS`, with one more called `Hero` for the front page. Exercises go into `exercises.ts`.
4. Add a line to `domains/index.ts` and one to `domains/client.tsx`.
5. With the site running, take the pictures: `node scripts/lab-pictures.mjs http://localhost:3000 <id>` (needs Playwright).
6. Run `node scripts/bench-manifests.mjs` in `apps/web` to derive the new domain's bench manifests, after adding the domain to the list in that script and its loader to `src/labs/kit/manifests-client.ts`. Then run `npm test`. The same checks run for every domain without new test code.

**Shared lessons.** To build on a lesson of another domain, name it with its domain: `"ai:probability"` or `"linux:services"`. It then appears on this domain's map together with everything it needs, opens inside this domain, and what is learned there counts in both. Under `near`, such a name is only a link.

**Saved progress** is kept by domain and lesson, for example `networking:tcp`. The AI domain has `bareKeys`, because its progress is older than domains. No other domain should set it. Do not rename a lesson once it is published. `tests/published.json` lists the names that are in use, and `npm test` fails if one of them disappears. Add new ones to it when they go live.

**Counting.** `lib/tally.ts` works out every number and percentage, for a course, a domain and the whole site. It counts the lessons that exist now, so a new lesson is included by itself. Labs, projects and challenges are extras and do not change the percentage.

## Add a lesson

1. Add an entry to a file in `domains/<id>/lessons`. All eight parts are required. The page shows them in four steps: the idea, try it, how it works, finish. Whoever reaches the end has done the lesson. The exercises are optional and turn "done" into "mastered".
   - `title` is the name that books use. `summary` is one plain line that says what it is, for somebody who does not know the name.
   - One lesson, one idea. Give lessons that belong to one topic the same `chapter`, and give each of them an `idea` (what it is, what problem it solves, an example with numbers, the words) and a `detail` (when to use it, when not, what goes wrong). `domains/ai/lessons/clustering.ts` is the pattern. Older lessons without a chapter are still to be rewritten this way.
2. Add its connections, and a calculation in `exercises.ts`. A prediction and a code task are optional. `node scripts/check-predictions.mjs http://localhost:3000 <id>/<slug>` plays a prediction on the real bench.
3. Write its bench. `useParams` holds the settings, so that the lesson's experiments can set them. `Bench`, `Plot` and `Transport` give it the usual look. Register it under the lesson's slug in `labs/index.tsx`, then run `node scripts/bench-manifests.mjs` in `apps/web`: it derives the bench's manifest (params, ranges, readouts) into `labs/manifests.ts`, and the tests check experiments, predictions, challenges and code programs against it.
4. Take its picture: `node scripts/lab-pictures.mjs http://localhost:3000 <id>/<slug>`.
5. If the calculation fits in a short program, the AI domain shows how to add it: `labs/code`, `with-code.ts`, and the third part in `client.tsx`. `node scripts/check-code.mjs http://localhost:3000 <id>/<slug>` compares its output with the bench.
6. For a challenge, add an entry to `challenges`. `node scripts/check-challenges.mjs http://localhost:3000 <challenge or domain>` checks that the start does not count as solved and the solution does.
7. Run `npm test`.

Addresses from before there were domains, such as `/learn/vectors`, lead to `/ai/learn/vectors`. The list is in `next.config.ts`.
