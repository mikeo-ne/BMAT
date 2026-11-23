# CLAUDE.md — East Sound Technologies

@AGENTS.md

The full architecture, feature map, commands, environment variables and coding rules are in `AGENTS.md`
(imported above). This file is the short, Claude Code–specific layer on top. If the two ever conflict, fix
`AGENTS.md` first — it is the source of truth.

## 30-second orientation

East Sound = Ugandan radio/TV airplay monitoring SaaS. **Three deployables**: Next.js 15 site (Vercel) ·
Supabase (Postgres + RLS + Auth + Storage) · Python ingest worker (always-on host, never Vercel).
Five roles only: `cmo`, `label`, `artist`, `broadcaster`, `venue`. With no Supabase env vars the app runs in
**demo mode** with seeded data — that is what CI and most tests use.

## Commands you will use most

```bash
npm run dev            # demo mode at http://localhost:3000 (leave Supabase vars empty)
npm run typecheck
npx vitest run tests/<file>.test.ts     # one test file
npm run check          # typecheck + all tests + build  ← run before saying "done"
npm run setup:sql      # after ANY change under supabase/migrations/

# worker (from workers/ingest) — tests are modules, not pytest
python -m tests.test_broadcast
python -m eastsound_ingest --stations stations.csv doctor
```

## Workflow for Claude Code

1. **Read before editing.** For any dashboard/data change, open the role's trio first:
   `components/dashboards/<role>/`, `lib/db/<role>.ts`, `lib/data/<role>.ts`, and `lib/roles.ts`.
2. **Make the smallest change that satisfies the request**, then run the narrowest relevant check
   (single Vitest file, `npm run typecheck`, or one worker test module). Run `npm run check` once at the end.
3. **State what you could not run.** DB suites need local PostgreSQL (+ PostgREST for the data-layer test); worker
   suites need `ffmpeg`. If you can't run them, say so and name the exact command the user should run.
4. **Don't touch `archive/`**, and don't follow `docs/postgres-and-worker.md`, `docs/fullstack-operations.md` or
   `docs/notifications-and-capture.md` — they describe a retired stack (`AGENTS.md` §10).
5. **Ask before** destructive or irreversible actions: editing/deleting applied migrations, changing RLS policies in
   a way that widens access, rotating or printing keys, running anything against a real Supabase project, enabling
   MusicBrainz/Audiomack/payments, or scheduling `/api/cron/alerts`.
6. When you change behaviour that docs describe, update the doc in the same change (and note when you spot stale
   docs rather than silently "fixing" unrelated ones).

## Rules that are easy to break (details in `AGENTS.md` §6)

- **Isolation:** never import one role's `lib/data|db/<role>` from another role's code. Only `core`, `shared`,
  `live`, `masters` are shared. `tests/role-isolation.test.ts` enforces it; don't loosen the test.
- **Demo-mode parity:** every `lib/db/*` loader/mutation must work when `db()` is `null`.
- **Client-only APIs:** `window`/`document`/`localStorage` only in effects/handlers; `AudioContext` only in a user
  gesture; first render must be deterministic (use `seeded()`, no `Date.now()`/`Math.random()` in render).
- **Defensive data:** `safeArray`/`safeNumber`, empty states via `DataTable`/`LoadGate`, friendly error strings.
- **Kampala + UGX:** store UTC, display/bucket in `Africa/Kampala`, money via `fmtUGX`/`formatUgx`, phones as E.164
  `+2567XXXXXXXX`.
- **Migrations are append-only:** new file → update `scripts/setup-sql.mjs` **and** `tests/setup-sql.test.ts` →
  `npm run setup:sql` → extend `supabase/tests/test_rls.py`. New tables get RLS + explicit policies; definer
  functions set `search_path` and revoke from `public, anon`.
- **Honesty rules:** never invent stream URLs, ISRCs, audience figures or detections; never show a "live" claim
  without a recent heartbeat; evidence clips stay private (signed URLs only).
- **Secrets:** service-role key is worker/server-only; nothing sensitive in `NEXT_PUBLIC_*`; never echo `.env*`
  contents or keys from `RUNBOOK.md`/dashboards into responses or commits.
- **Worker coupling:** browser `REFERENCE_RATE` (`lib/audio.ts`) = worker `SAMPLE_RATE` = 11025. `stations.csv` is a
  byte-identical copy of `supabase/seed/uganda_stream_stations.csv`. Detector thresholds are tuned on real radio —
  re-run `test_broadcast` + `test_false_matches` after any change.
- **Alerts:** the *worker* sends them. Don't re-enable the web cron path or add a second sender.

## Where things live (cheat sheet)

| I need to… | Look at |
|---|---|
| change a role's menu/sections | `lib/roles.ts` → `ROLE_NAV` |
| change who can see what | `supabase/migrations/*` (RLS) + `middleware.ts` + `tests/role-isolation.test.ts` |
| add a loader / mutation | `lib/db/<role>.ts` (+ demo data in `lib/data/<role>.ts`) |
| auto-refresh a screen | `useLiveLoad` in `lib/db/live.tsx` |
| tweak split / plan / reach maths | `lib/splits.ts`, `lib/plans.ts`, `lib/reach.ts` (pure, tested) |
| cue sheet / CMO pack / CSV | `lib/cue-sheet.ts`, `lib/cmo-report.ts`, `lib/export/csv.ts` |
| add an API route | `app/api/**/route.ts` — copy `feed/airplay` (RLS-forwarded) or `push/send` (secret-gated) |
| readiness / `/setup` checks | `lib/health.ts`, `components/setup/ReadinessBoard.tsx` |
| alerts delivery | `workers/ingest/eastsound_ingest/alerts.py` |
| matching accuracy | `fingerprint.py`, `index.py`, `detector.py`, `config.py` |
| song upload → recognition | `lib/db/masters.ts`, `lib/audio.ts` (`makeReference`), `workers/.../masters.py` |
| deploy / go-live | `DEPLOY.md`, `RUNBOOK.md`, `workers/ingest/deploy/ORACLE.md` |

## Definition of done

- [ ] `npm run check` passes (typecheck, Vitest, production build in demo mode)
- [ ] If SQL changed: migration added, `setup.sql` regenerated, `setup-sql` test list updated, RLS test extended
- [ ] If worker changed: relevant `python -m tests.test_*` modules pass; `doctor` still sensible
- [ ] Empty/null/error states handled; demo mode still works
- [ ] No secrets, keys, or real identifiers added; no cross-role imports
- [ ] Docs touched by the change are updated (or stale ones are called out in the summary)
