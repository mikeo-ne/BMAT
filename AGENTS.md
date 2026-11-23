# AGENTS.md — East Sound Technologies

Guidance for AI coding agents (Codex, Cursor, Copilot, Claude Code, etc.) working in this repository.
Humans should read `README.md`, `DEPLOY.md` and `RUNBOOK.md` first; this file captures what an agent must
know to change the code safely. Last reviewed against the repo: 2026-11-23.

---

## 1. What this project is

**East Sound Technologies** is a music copyright and airplay-tracking SaaS for **Uganda** (a 7H Music Group Ltd
product). It listens to radio (and, in future, TV) streams 24/7, recognises songs by audio fingerprint, and turns
plays into evidence-backed airplay data, charts, cue sheets and royalty inputs for five kinds of customer.

| Piece | Folder | Stack | Runs on |
|---|---|---|---|
| Website + role dashboards | repo root (`app/`, `components/`, `lib/`) | Next.js 15.5 (App Router), React 19, TypeScript (strict), Tailwind 3 | **Vercel** (region `fra1`) |
| Database, auth, storage, realtime | `supabase/` | PostgreSQL + RLS, Supabase Auth/Storage/Realtime | **Supabase** |
| Stream-ingest worker | `workers/ingest/` | Python 3.12, numpy/scipy, ffmpeg, SQLite fingerprint index | **Always-on host** (Railway / Fly / VPS / Oracle ARM) — *never Vercel* |

Roles (the only five, everywhere): `cmo`, `label`, `artist`, `broadcaster`, `venue`.

Domain context you will need: **UPRS** is Uganda's collecting society (CMO); **ISRC/UPC** identify recordings and
releases; **cue sheets** are broadcaster reports of music aired; **splits** are royalty shares that must total
100%; **AQH** is average quarter-hour listeners (used for reach estimates). Currency is **UGX**; timezone is
**Africa/Kampala (EAT, UTC+3, no DST)**; phone numbers are Ugandan mobiles in E.164 (`+2567XXXXXXXX`).

---

## 2. Repository map

```
app/                      Next.js routes (server components are thin shells)
  page.tsx                landing: hero, live Top 10 chart, solutions, partners
  dashboard/<role>/       one page per role (cmo | label | artist | broadcaster | venue) + error.tsx
  api/                    cron/alerts (RETIRED), feed/airplay, health, push/send, pwa-icon,
                          songs/from-links, songs/musicbrainz
  auth/{callback,reset}   email confirmation + password recovery
  pricing coverage blog legal/* partners proof/[token] setup pending offline  public + utility pages
  manifest.ts robots.ts sitemap.ts opengraph-image.tsx
middleware.ts             server-side role router for /dashboard/** (isolation layer 1)
components/
  dashboard/              shared dashboard plumbing: DashboardShell, RoleGuard, ui.tsx (DataTable, LoadGate, charts…)
  dashboards/<role>/      each role's UI. May import ONLY that role's data modules (see §4.3)
  site/                   marketing/public components (Header, Hero, AirplayChart, AuthModal, EvidencePlayer…)
  legal/ setup/           legal pages + copyright-report form; /setup readiness board
lib/
  roles.ts                SINGLE SOURCE for roles, routes, per-role nav
  auth-context.tsx        AuthProvider/useAuth (Supabase session or demo session)
  supabase/{config,client}.ts   env → isSupabaseConfigured; browser client (null in demo mode)
  data/<role>.ts          DEMO/seeded data per role (+ guides, public)
  db/<role>.ts            LIVE data loaders/mutations per role (fall back to lib/data in demo mode)
  db/{core,shared,live,masters}.ts   role-agnostic plumbing (see §4.3)
  alerts/                 compose / deliver / outbox / auth (web-side alert code — route is retired)
  catalog/ links/         MusicBrainz + Audiomack clients; music-link resolver (allow-listed hosts)
  audio.ts                Web Audio helpers, client fingerprint, reference-WAV builder
  plans.ts splits.ts reach.ts cue-sheet.ts cmo-report.ts coverage.ts mentions.ts playout.ts …  pure domain logic
  health.ts               readiness probe used by /api/health and /setup
  i18n.tsx safe.ts seo.ts legal.ts pwa.ts export/csv.ts
public/sw.js              service worker (shell cache, offline page, web push)
supabase/migrations/      0001…0029, applied in order
supabase/setup.sql        GENERATED concatenation of all migrations (never hand-edit)
supabase/seed/            demo_data.sql, uganda_stream_stations.csv (panel of record)
supabase/tests/           test_rls.py, data-layer.test.mjs, supabase_shim.sql
workers/ingest/           eastsound_ingest/ package, stations.csv, keywords.csv, Dockerfile, fly.toml, railway.json, tests/
scripts/                  build-setup-sql.mjs, setup-sql.mjs (migration list), health.mjs
tests/                    Vitest suite for the web app (*.test.ts / *.test.tsx)
docs/                     design notes (see §11 for which are current)
archive/                  RETIRED earlier architecture — excluded from tsconfig, not run by Vitest. Do not extend.
```

Path alias: `@/*` → repo root (`tsconfig.json`, mirrored in `vitest.config.mts`).

---

## 3. Commands

### Web app (Node 22.x — `engines` is pinned)
```bash
npm install
cp .env.example .env.local      # leave Supabase vars empty for DEMO MODE
npm run dev                     # http://localhost:3000
npm run typecheck               # tsc --noEmit
npm test                        # vitest run  (tests/**/*.test.ts[x])
npm run test:watch
npx vitest run tests/splits.test.ts          # one file
npm run build                   # next build (CI builds in demo mode, no secrets)
npm run check                   # typecheck + tests + build — run before declaring work done
npm run setup:sql               # regenerate supabase/setup.sql from migrations
npm run health [url]            # query /api/health of a deployment (exit 0 only if ready)
```

### Database tests (need local PostgreSQL 16 with `psql`/`createdb`, Python 3; data-layer also needs PostgREST)
```bash
python3 supabase/tests/test_rls.py          # every table × every role; refused writes; evidence access; setup.sql applies cleanly
node supabase/tests/data-layer.test.mjs     # runs the real lib/db/* against PostgREST as each role
npm run test:db                             # both (see .github/workflows/ci.yml "database" job for the exact env/bootstrap)
```

### Ingest worker (Python 3.11+ / 3.12 in Docker, `ffmpeg` required)
```bash
cd workers/ingest && pip install -r requirements.txt
python -m eastsound_ingest --stations stations.csv doctor     # pre-flight: ffmpeg, panel, sink, key, DB, bucket, index
python -m eastsound_ingest enroll-dir ~/masters               # files named "Artist - Title.ext"
python -m eastsound_ingest enroll-list masters.txt            # URLs/paths, one per line (optional TAB + "Artist - Title")
python -m eastsound_ingest enroll file.wav --title T --artist A [--recording-id UUID --isrc …]
python -m eastsound_ingest identify clip.mp3
python -m eastsound_ingest scan rec.mp3 --station slug [--mentions] [--started-at ISO]
python -m eastsound_ingest --stations stations.csv run        # monitor live (dry-run if Supabase vars unset)
python -m eastsound_ingest sync-masters                       # learn dashboard uploads now (run does it every 2 min)
python -m eastsound_ingest transcribe rec.mp3                 # calibrate brand-mention ASR
python -m eastsound_ingest resolve "Station Name"             # look up a stream URL via Radio Browser
# Worker tests are plain modules, NOT pytest. Run from workers/ingest:
python -m tests.test_broadcast        # also: test_false_matches test_panel test_tv test_stream_command_integration
                                      #       test_stream_errors test_doctor test_retention test_enroll_list
                                      #       test_mentions test_masters test_alerts
docker build -t eastsound-ingest workers/ingest
```

### CI (`.github/workflows/ci.yml`)
Jobs: **web** (typecheck + build), **unit** (`npm test`), **ingest** (all worker test modules above),
**worker-image** (Docker build, ffmpeg HTTP/HLS decode test, linux/arm64 build, `shellcheck` on `oracle-setup.sh`),
**database** (RLS suite + data-layer vs PostgREST). A change is not done until all of these would pass.

---

## 4. Architecture

### 4.1 Demo mode vs live mode
`lib/supabase/config.ts` sets `isSupabaseConfigured = Boolean(NEXT_PUBLIC_SUPABASE_URL && …_ANON_KEY)`.

* **Demo mode** (vars empty): `getSupabaseBrowser()` returns `null`; sign-in is a local session
  (`est_demo_session` in localStorage + `est_demo_role` cookie); every `lib/db/*` loader returns seeded data from
  `lib/data/*`; mutations touch in-memory state only; nothing is sent anywhere.
* **Live mode**: real Supabase Auth, RLS-protected reads/writes, realtime subscriptions.

Every new loader/mutation in `lib/db/*` MUST handle `db() === null` by returning/mutating demo data. CI builds and
most Vitest tests run in demo mode, so a loader that throws without Supabase breaks the build.

### 4.2 Auth and roles
* Role is chosen at sign-up (`requested_role` metadata) and **validated by the `handle_new_user` DB trigger**; the
  `lock_profile_fields` trigger stops users changing role/org/approval later.
* `signIn(email, password, role)` refuses (does not switch) if the selected role ≠ the registered role.
* **CMO accounts start `approved = false`** (universal read access) and land on `/pending` until staff set
  `approved = true`. `my_role()` returns NULL for unapproved profiles, so RLS denies them everything.
* Password recovery returns the same message whether or not the email exists (no account enumeration).
* Sign-up records consent (`terms_version`, offshore consent) from the form via metadata; `TERMS_VERSION` in
  `lib/legal.ts` must be bumped when Terms/Privacy materially change.
* Adding a role means touching: `lib/roles.ts`, the SQL enum `app_role` + `handle_new_user` list + RLS policies,
  `ROLE_META/ROLE_NAV`, a `lib/data/<role>.ts`, `lib/db/<role>.ts`, `components/dashboards/<role>/`,
  `app/dashboard/<role>/page.tsx`, and the lists in `tests/role-isolation.test.ts` and `supabase/tests/test_rls.py`.

### 4.3 Role isolation — four layers (never weaken one because another exists)
1. **`middleware.ts`** — matches `/dashboard` and `/dashboard/:path*`; verifies the user with
   `supabase.auth.getUser()` (not just a decoded cookie), reads `profiles.role/approved`, redirects any
   `/dashboard/<x>` where `x ≠ role`; unapproved → `/pending`; anonymous → `/?auth=signin`.
2. **`RoleGuard`** (client) — dashboard tree renders only when `session.role` matches. Each route imports *only*
   its own `components/dashboards/<role>` so other roles' code isn't in that bundle.
3. **Postgres RLS** — every table enforces role + organisation ownership; helpers `my_role()` / `my_org()` are
   `SECURITY DEFINER` to avoid policy recursion.
4. **Import-boundary test** (`tests/role-isolation.test.ts`) — a role's dashboard components and its
   `lib/db/<role>.ts` may import only their own `lib/data|db/<role>` plus the role-agnostic modules
   `core`, `shared`, `live`, `masters`. `lib/db/masters.ts` may import only `./core`.
   **Do not import one role's data module from another role's code.**

### 4.4 Data layer conventions
* `lib/data/<role>.ts` — seeded demo data (uses `seeded()` PRNG so server and client render identically).
* `lib/db/<role>.ts` — `"use client"`; `db()` returns the Supabase client or null; `must(res, what)` throws a
  readable error; loaders usually fan out with `Promise.all` and use RPCs (`top_chart`, `detection_heatmap`,
  `station_month_report`, …). Embedded joins may return an object **or** an array — normalise both.
* Screens load via `useLoad` (once + reload) or `useLiveLoad` (`lib/db/live.tsx`: 20 s poll that pauses while the
  tab is hidden, Supabase Realtime on named tables, debounced 250 ms, keeps last good data on a failed refresh).
  Wrap UI in `LoadGate` and tables in `DataTable` (both render empty/error/loading states).
* Evidence audio: `evidenceUrl(path)` → 300-second signed URL from the private `evidence` bucket; storage RLS
  decides access. Song reference audio goes to the private `masters` bucket at `<recording_id>/reference.wav`.
* Shared account settings (`alert_prefs`, `alert_outbox` log) and public RPC readers (`public_top_chart`,
  `public_coverage`, `public_platform_stats`) live in `lib/db/shared.ts`.

### 4.5 API routes (`app/api/**`)
| Route | Auth | Notes |
|---|---|---|
| `GET /api/health` | none | `buildReadiness()` using anon key only; 200 if no failing check, else 503. Never returns row contents. |
| `GET /api/feed/airplay` | `Authorization: Bearer <Supabase access token>` | Read-only JSON/CSV airplay feed. Forwards the caller's token so **RLS decides rows**; no service key. `month`, `format`, `station`, `limit` (≤ 50 000). |
| `POST /api/songs/from-links` | user bearer; role artist/label | ≤ 25 links; host allow-list in `lib/links/resolve.ts`; fetches *details only*, never audio. Optional official Spotify API (`SPOTIFY_*`) and Audiomack API. |
| `POST /api/songs/musicbrainz` | user bearer; role artist/label | ISRC lookup; **off by default** (`MUSICBRAINZ_ENABLED`, needs `MUSICBRAINZ_USER_AGENT` + migration 0029 rate-gate RPC). Fails closed. |
| `POST /api/push/send` | `Bearer CRON_SECRET` | Web-push transport; 503 unless `CRON_SECRET` + VAPID keys + service-role key exist. Deletes 404/410 subscriptions. |
| `GET/POST /api/cron/alerts` | `Bearer CRON_SECRET` | **RETIRED.** Kept only so old schedulers get a clear answer. Do not schedule it (double messaging). |
| `GET /api/pwa-icon` | none | PNG icons generated with `next/og`. |

Patterns to copy: `export const dynamic = "force-dynamic"`, `cache-control: no-store` on JSON, user-token Supabase
client with `persistSession: false`, auth → role check → input validation → rate-gate RPC → work. Compare secrets
with `secretMatches()` (`lib/alerts/auth.ts`). Routes that spend money or call third parties fail **closed** when
config is missing.

### 4.6 Airplay alerts (who actually sends)
The database decides who should be told (`enqueue_alerts`, `enqueue_daily_alerts`, `enqueue_chart_alerts` write
one `alert_outbox` row per person per event, unique on `(profile_id, dedupe_key)`). **The ingest worker
(`workers/ingest/eastsound_ingest/alerts.py`) is the sender**: it runs every minute, delivers on each channel the
person enabled — email (Brevo HTTPS API), SMS (Africa's Talking), WhatsApp (Meta Cloud API, approved template
`airplay_alert`) — and records per-channel results in `alert_outbox.delivered`. "Every play" alerts are
email-only. Max 5 attempts. With no provider configured nothing is queued. Daily summary at 08:00 EAT.
`lib/alerts/*` and `/api/cron/alerts` are the retired web-side sender (WhatsApp text + Resend).

### 4.7 Ingest worker pipeline
```
ffmpeg → 11.025 kHz mono PCM → 10 s window every 4 s → landmark fingerprint → SQLite index match
      → Detector (play tracker) → Sink (Supabase | JSONL dry-run | legacy East Sound playout) → evidence MP3 (64 kbps)
```
* **`fingerprint.py`** — STFT (`N_FFT=1024`, `HOP=256`), band 250 Hz–5 kHz, local-max peaks, hash
  `(anchor_freq, target_freq, Δt)` → `uint32`.
* **`index.py`** — SQLite `tracks` + `hashes`; match = votes on `(track, offset)` with ±1-frame tolerance;
  needs `max(MIN_ALIGNED=18, 2.0×background, 0.012×query_hashes)`. `enroll` replaces an existing `recording_id`.
* **`detector.py`** — a play counts only if the song keeps matching **on its own timeline** (±`DRIFT_SEC=2`) for
  `confirm_hits=4` windows and ≥ `min_detection_sec=30` s of air; closes after `end_gap_sec=32` s without a
  consistent match; a position jump backwards = new play. Tuned from real radio (0 false plays on 3.4 h); changing
  thresholds requires re-running `test_broadcast`, `test_false_matches`, and ideally `tests/real_radio_eval.py`.
* **`monitor.py`** — one thread per station; reconnect backoff 5 s→5 min; heartbeat every 60 s
  (`stream_status`, `now_playing`, `stream_error`, `worker_build`). Error strings are scrubbed of stream URLs
  (they can carry tokens and are shown in dashboards / `/api/health`).
* **`sinks.py`** — all writes go through `AsyncSink` (background thread, 3 retries, failures logged to
  `data/out/failed-events.log`, not replayed). Sink mode is chosen in `config.py`:
  `EAST_SOUND_PLAYOUT_URL`+`EAST_SOUND_INGEST_TOKEN` (legacy) **wins over** `SUPABASE_*`, else Supabase, else dry-run.
* **`masters.py`** — every 2 min learns recordings that have `master_path` but no `enrolled_at`; sets
  `enrolled_at` or a plain-language `enroll_error`; on a fresh index it re-learns songs the DB says are learned.
* **`retention.py`** — unmatched clips 2 days, play/mention evidence 730 days (`EST_*_RETENTION_DAYS`, 0 = keep).
* **`mentions.py`/`scanner.py`/`speech.py`** — optional (`EST_MENTIONS=1`): Whisper (sherpa-onnx) on talk segments,
  fuzzy + phonetic brand match against `tracked_keywords`; hits are saved **unreviewed** for CMO review.
* **TV** is a station with `kind = 'tv'` (HLS URL gets live-edge ffmpeg flags). Never invent stream URLs.
* **Stations**: `workers/ingest/stations.csv` must be a **byte-identical copy** of
  `supabase/seed/uganda_stream_stations.csv` (`test_panel` fails on drift). Edit the seed, then `cp` it.
* **Coupling:** the browser builds reference WAVs at `REFERENCE_RATE = 11025` (`lib/audio.ts`); the worker's
  `SAMPLE_RATE = 11025`. Change both or neither.

### 4.8 Database & migrations
* 29 numbered files in `supabase/migrations/`; `supabase/setup.sql` is generated from them inside one
  `begin; … commit;`. Key tables: `organizations`, `profiles`, `stations`, `venues`, `recordings` (+
  `recording_credits`), `detections`, `unmatched_clips`, `split_shares`, `disputes`, `alert_prefs`, `alert_outbox`,
  `tracked_keywords`, `mentions`, `push_subscriptions`, `plan_requests`, `station_requests`, `copyright_reports`.
* Detections need exactly one of `station_id` / `venue_id`; `source` is `stream`/`tv`/…; evidence lives at
  `evidence_path` in the private `evidence` bucket.
* Public (anonymous) surfaces go **only** through `SECURITY DEFINER` RPCs that return aggregates — never station
  names, stream URLs, or tenant fields.
* Realtime publication covers detections, stations and unmatched clips (migration 0004).

### 4.9 Other subsystems
* **PWA**: `app/manifest.ts`, `public/sw.js` (registered in production only; never caches `/api/*` or
  `/dashboard*`), `components/Pwa*.tsx`, push toggle in the dashboard sidebar.
* **i18n**: `lib/i18n.tsx` — EN/LG/SW dictionary; always renders `en` first, applies saved choice in an effect;
  missing keys fall back to English. Luganda/Kiswahili are drafts pending native-speaker sign-off.
* **Plans/billing**: `lib/plans.ts`. `NEXT_PUBLIC_PAYMENTS_ENABLED=false` (default) → everything free, `amount_ugx = 0`.
  Money never moves in code; it produces a request a human bills. Annual = 10 months.
* **Reach**: impressions ≈ `AQH × (music seconds ÷ 900)`, only for stations with a declared AQH
  (`docs/reach-methodology.md`). Stations without AQH are excluded, never estimated.
* **Exports**: `lib/export/csv.ts` (UTF-8 BOM, CRLF, formula-injection guard); PDF via `jspdf`/`jspdf-autotable`,
  XLSX via `exceljs` (cue sheets, CMO distribution pack).
* **Security headers** are set in `next.config.mjs` (HSTS, `X-Frame-Options: DENY` in prod, CSP frame-ancestors,
  Permissions-Policy); `/dashboard/*` is `private, no-store` + `noindex`. Pinned by `tests/protection.test.ts`.

---

## 5. Features by audience

| Route | What it does |
|---|---|
| `/` | Landing: live badge (honest — see §6), EN/LG/SW, Top 10 chart with regional filters and a 10 s evidence player |
| `/pricing` | Plans in UGX, free during early access; requests stored in `plan_requests` |
| `/coverage` | Per-region radio/TV station counts, evidence and compliance claims |
| `/blog`, `/partners`, `/legal/*`, `/proof/[token]` | Content, partnership pilots, terms/privacy/copyright-report, shareable proof-of-play |
| `/setup`, `/api/health` | Readiness console/JSON: which env var, migration or worker is missing |
| `/dashboard/cmo` | Distribution pack (PDF/CSV), reach, master registry, split calculator, Top 100, regional heatmap, disputes, unmatched-audio queue, brand mentions, station requests, early-access requests |
| `/dashboard/label` | Roster, batch song upload + fingerprint, ISRC/UPC catalogue, revenue, airplay alerts |
| `/dashboard/artist` | My songs (upload/edit, multiple writers + featured artists), discography, spin velocity, split summary, alerts |
| `/dashboard/broadcaster` | Playout timeline, **UPRS cue sheet** (PDF/XLSX), ad-control auditor, station brand mentions, station claim/add flow |
| `/dashboard/venue` | UPRS compliance badge, listener nodes, DJ set logs |

---

## 6. Coding rules

### Product-honesty rules (these are deliberate and tested — do not "improve" them away)
* **Never present unmeasured numbers as measured.** The header badge shows "monitored live" only with a heartbeat
  < 10 min old, otherwise panel size — never a proud zero (`badgeLine`, migrations 0009/0013/0021).
* **Never invent** stream URLs, ISRCs, audience figures, station coverage or detections. Unknown stays `null`/"—".
* Reach/impressions only where a broadcaster-declared AQH exists; always show the estimate caveat from `lib/reach.ts`.
* Evidence clips are private; public pages never expose them. Signed URLs only.
* Demo data must be visibly labelled as sample data in the UI/PDFs.

### TypeScript / React / Next
* `strict` TS; no `any` unless interfacing an untyped Supabase join (and then narrow immediately).
* `"use client"` on every interactive file, every `lib/db/*`, `lib/auth-context`, `lib/audio`, `lib/legal`.
  App route files stay server components that only compose a shell + one dashboard component.
* Touch `window`, `document`, `localStorage` **only** in `useEffect`/event handlers. Use `safeStorage` from
  `lib/safe.ts` (never throws in private mode/SSR/quota). Note: the README mentions a `usePersistentState` helper,
  but it does not exist in `lib/safe.ts`.
* Create `AudioContext` **only** inside a user-gesture handler via `getAudioContext()` (iOS Safari rule).
* Wrap list data in `safeArray()` and `safeNumber()`; render empty states for null/empty rows.
* No non-deterministic values in first render (hydration): use `seeded(n)` for demo data; `I18nProvider` and the
  auth hydration deliberately render the default first.
* Format via `fmtInt`, `fmtUGX`, `fmtTime`, `kampalaDate`, `formatUgx`; store timestamps as UTC ISO, **display and
  bucket by Africa/Kampala** (month boundaries for reports are Kampala dates).
* Normalise phones with `toE164` / `normaliseMsisdn`; the DB check is `^\+2567\d{8}$`.
* Surface friendly errors (see `friendlyAuthError`, `friendly()` in `lib/db/masters.ts`); never leak raw SQL errors
  for expected cases (23505 duplicate, 23503 FK, 42501 RLS).
* Styling: Tailwind with the dark slate/emerald palette and the component classes in `app/globals.css`
  (`.glass`, `.btn-primary`, `.btn-ghost`, `.input`, `.label`, `.pill`, `.th`, `.td`). Tailwind scans only
  `app/`, `components/`, `lib/` — don't put class names anywhere else. Respect `prefers-reduced-motion`.
* Every dashboard section needs an `id` matching its entry in `ROLE_NAV[role]` (sidebar scroll-spy depends on it).
* Every table that can be shown should be exportable to CSV (`ExportCsv`, `lib/export/csv.ts`).
* Add route-level `error.tsx` for new top-level route groups; no white screens.

### Data / SQL
* **Migrations are append-only.** Never edit an applied migration; add `00NN_name.sql`. Then:
  1) add it to `MIGRATIONS` in `scripts/setup-sql.mjs`, 2) add it to the expected list in `tests/setup-sql.test.ts`,
  3) run `npm run setup:sql` and commit `supabase/setup.sql`, 4) extend `supabase/tests/test_rls.py` for new
  tables/policies/functions.
* Every new table: `enable row level security` + explicit policies for each role; default deny.
* `SECURITY DEFINER` functions: `set search_path = public`, `revoke all … from public, anon`, then grant only what
  is needed. Aggregates for anonymous use go through such functions only.
* Mutations of privileged columns (role, org, approval, consent) happen only through trigger-guarded paths/RPCs.
* Don't put business rules only in the browser — enforce in RLS/functions as well.
* Keep user-facing error text plain-language; the worker writes `enroll_error`/`stream_error` for humans to read.

### Python worker
* Standard library `urllib` for HTTP (no `requests`); keep dependencies in `requirements.txt` minimal and pinned
  where behaviour matters (`sherpa-onnx==2.0.1`).
* Threads must never be stalled by network: go through `AsyncSink`. One bad row/file must not stop a batch
  (catch, log, continue) — follow the existing pattern in `masters.py`/`alerts.py`.
* Never log stream URLs, keys or contact details; scrub ffmpeg error text (`_short_error`).
* Container runs as unprivileged `ingest` after the entrypoint fixes volume ownership; don't add a Dockerfile
  `VOLUME` (Railway rejects it).

### Secrets and safety
* **Never commit secrets.** `.env*` is git-ignored except `.env.example`. Keys belong in Vercel/Railway/Fly/GitHub
  secrets only; never paste keys into chat/issues.
* `SUPABASE_SERVICE_ROLE_KEY` bypasses RLS: allowed only in the worker and in server-only routes
  (`/api/push/send`; the retired cron route). Never `NEXT_PUBLIC_`, never in client code, never in `lib/db/*`.
* Anything that fetches user-supplied URLs must be allow-listed (see `lib/links/resolve.ts`); stream URLs handed
  to ffmpeg must be http(s) only — never `file:`/`pipe:`/loopback (`lib/station-request.ts`).
* Third-party catalogue APIs stay **off** until commercial terms are confirmed (`docs/catalog-integrations.md`).

---

## 7. Testing conventions

* Vitest, Node environment by default; opt into jsdom per file with `// @vitest-environment jsdom` as the first line.
  Call `cleanup()` in `afterEach` for RTL tests. Tests live in `tests/` only (include glob is `tests/**/*.test.ts[x]`).
* Prefer pure, extracted logic (`lib/splits.ts`, `lib/plans.ts`, `lib/reach.ts`, `lib/cmo-report.ts`) so money,
  date and share maths is testable without rendering. New domain logic should land with tests beside it.
* Route handlers are tested by calling the exported `GET/POST` with a `Request` and mocked Supabase/fetch.
* UI primitives must be tested for empty/null/error states.
* Suites that pin invariants — don't loosen them to make a change pass: `role-isolation`, `protection`,
  `setup-sql`, `role-routing`, `safe`, `health`, `panel` (worker).
* Worker tests synthesise audio (`tests/synth.py`); no network or real stations needed in CI.
* The `archive/tests/` suites are **not** run and are not a template for new work.

---

## 8. Common tasks

**Add a dashboard section** — add `{id,label}` to `ROLE_NAV[role]` in `lib/roles.ts`; render a section with that
`id` inside `components/dashboards/<role>/…`; add loader + demo fallback in `lib/db/<role>.ts` and `lib/data/<role>.ts`;
use `useLiveLoad` with `tables:[…]` if it should update on new detections; add a CSV export; add/adjust tests.

**Add a DB-backed feature** — migration (RLS first) → `setup-sql.mjs` + `setup-sql.test.ts` → `npm run setup:sql` →
`test_rls.py` assertions → loader in `lib/db/<role>.ts` with demo fallback → UI → `data-layer.test.mjs` case if it
reads/writes through the app's data layer.

**Add an API route** — follow §4.5 patterns; test auth failure, validation, config-missing (503) and success paths.

**Add/pause a station** — edit `supabase/seed/uganda_stream_stations.csv` (`directory_status` starting `OK` =
monitored; `listed…` = idle) then `cp` to `workers/ingest/stations.csv`; run `python -m tests.test_panel`;
restart the worker. TV rows use `kind=tv` and an official HLS URL.

**Tune detection** — edit `config.py` / `index.py` / `detector.py` constants, then run `test_broadcast`,
`test_false_matches` and compare against real recordings with `tests.real_radio_eval REC_DIR`.

**Deploy / go live** — see `DEPLOY.md` and `RUNBOOK.md` (worker host → enrol masters → merge → SMTP → alerts), then
`npm run health https://<site>` and the worker's `doctor`.

---

## 9. Environment variables

### Web (Vercel / `.env.local`)
| Variable | Scope | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | public | Enables live mode (empty = demo mode). Changes need a rebuild. |
| `NEXT_PUBLIC_SITE_URL` | public | Redirect/SEO base (default `https://eastsound.vercel.app`) |
| `NEXT_PUBLIC_PAYMENTS_ENABLED` | public | `true` switches plan requests to paid flow (default off) |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | public / server | Web push |
| `CRON_SECRET` | server | Bearer for `/api/push/send` (and the retired cron route) |
| `SUPABASE_SERVICE_ROLE_KEY` | server only | Used by `/api/push/send`; **omit unless push sending is wanted** |
| `SPOTIFY_CLIENT_ID/SECRET` | server | Optional official Spotify lookup for "Add songs from links" |
| `MUSICBRAINZ_ENABLED`, `MUSICBRAINZ_USER_AGENT`; `AUDIOMACK_API_ENABLED`, `AUDIOMACK_CONSUMER_KEY/SECRET` | server | Off by default; see catalog docs |
| `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `RESEND_API_KEY`, `ALERT_FROM_EMAIL` | server | Only for the **retired** `/api/cron/alerts` |
| `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION`, `NEXT_PUBLIC_BING_SITE_VERIFICATION` | public | Override built-in webmaster tags |

### Worker (`workers/ingest/.env`; Railway/Fly secrets)
`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (both empty ⇒ dry run to `data/out/`), `EST_INDEX_PATH`, `EST_OUT_DIR`,
`EST_EVIDENCE_BUCKET`, `EST_WINDOW_SEC`, `EST_STEP_SEC`, `EST_END_GAP_SEC`, `EST_MIN_DETECTION_SEC`,
`EST_UNMATCHED_EVERY_SEC`, `EST_EVIDENCE_RETENTION_DAYS`, `EST_UNMATCHED_RETENTION_DAYS`, `EST_RETENTION_EVERY_HOURS`;
mentions: `EST_MENTIONS`, `EST_ASR_ENGINE/MODEL/THREADS/BACKLOG/WORKERS/LANGUAGE`, `EST_MODEL_DIR`, `EST_KEYWORDS_FILE`;
alerts: `BREVO_API_KEY`, `ALERT_FROM_EMAIL`, `ALERT_FROM_NAME`, `AT_USERNAME`, `AT_API_KEY`, `AT_SENDER_ID`, `AT_SANDBOX`,
`WHATSAPP_TOKEN`, `WHATSAPP_PHONE_ID`, `WHATSAPP_TEMPLATE`, `WHATSAPP_LANG`, `SITE_URL`;
legacy sink: `EAST_SOUND_PLAYOUT_URL`, `EAST_SOUND_INGEST_TOKEN` (overrides Supabase if both set — avoid).

---

## 10. Known inconsistencies and traps (verified while writing this file)

* **Docs describing the old architecture.** `docs/postgres-and-worker.md`, `docs/fullstack-operations.md` and
  `docs/notifications-and-capture.md` describe a file/Postgres + scrypt-account stack (`POST /api/playout`,
  `npm run db:migrate`, `worker:notifications`, `account:create`, `build:static`, `test:browser`, `EAST_SOUND_*`
  tokens). **None of those scripts/routes exist in the current `package.json` or `app/`**; that code lives in
  `archive/`. Treat those docs (and likely `cloud-*` / `fullstack-verification.md`) as historical.
* **Alert docs drift.** `DEPLOY.md` §5 and `RUNBOOK.md` §5 describe the Vercel cron / Resend / GitHub-Action sender.
  That path is retired (no `crons` in `vercel.json`, no `alerts.yml` in the repo); `docs/alerts-whatsapp-sms.md`
  and the worker README are correct. `.env.example`'s alert block is for the retired route.
* **Migration count drift.** `DEPLOY.md` says `setup.sql` applies three migrations and `lib/health.ts` fix text
  mentions 0001–0003; there are 29.
* **WhatsApp variable names differ:** worker `WHATSAPP_PHONE_ID` vs retired web route `WHATSAPP_PHONE_NUMBER_ID`.
* **`EST_END_GAP_SEC`** is commented as `16` in `workers/ingest/.env.example` but the code default is `32`.
* **Service-role key in Vercel:** `DEPLOY.md` says never; `/api/push/send` (and the retired cron) read it.
  Keep it server-only and prefer not to set it on Vercel unless push sending is deliberately enabled.
* **`lib/i18n.tsx`** hardcodes `"32 Streams & 150+ Venues Active"` as the demo-mode badge — acceptable only because
  live mode replaces it with real counts.
* `RUNBOOK.md` contains real project identifiers (Supabase ref, Vercel team, GitHub repo/PR). Don't copy keys or
  invent new identifiers; if you update it, keep secrets out.
* Numeric claims in README/docs (test counts, "29 stations", "26 monitored") drift — verify against code/CSV.
* Luganda/Kiswahili strings and alert wording await native-speaker review; legal review of stream monitoring and
  10 s clip storage is pending. Don't describe either as final.

---

## 11. Documentation index

Current: `README.md`, `DEPLOY.md` (except §5), `RUNBOOK.md` (except §5), `workers/ingest/README.md`,
`docs/alerts-whatsapp-sms.md`, `docs/billing.md`, `docs/catalog-integrations.md`, `docs/cmo-data-feed.md`,
`docs/pwa-and-push.md`, `docs/reach-methodology.md`, `docs/station-onboarding.md`, `docs/tv-ingest.md`.
Background/strategy: `docs/competitive-landscape.md`, `docs/afro-mobile.md`, `docs/partner-alignment.md`,
`docs/artist-research.md`, `docs/api-assessment.md`.
Historical (old stack — see §10): `docs/postgres-and-worker.md`, `docs/fullstack-operations.md`,
`docs/notifications-and-capture.md`, `docs/cloud-*.md`, `docs/fullstack-verification.md`, `archive/`.
