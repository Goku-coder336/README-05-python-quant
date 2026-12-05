# Utsella (event marketplace, Kochi first)

Work only on branch `claude/eventkompany-buyer-marketplace-4jailw`. Root PDFs/docx are unrelated coursework: ignore.
Read only what the task needs: `HANDOVER.md` (status, owner to-dos), `replica/idea-brief.md` (product plan), `replica/build-log.md` (append one row per change). Don't re-read whole files you can grep.

## App (`app/`): Next.js 15, TypeScript, Tailwind, Postgres via `pg` (no ORM)
- Data access: `src/lib/data.ts` (listings, bookings, availability), `planner.ts`, `reviews.ts`, `notify.ts` (email outbox), `auth.ts` (email codes). Server actions: `src/app/actions.ts`. Landing page: `public/landing.html`.
- Migrations: `db/migrations/NNN_name.sql`, applied once each. After adding one run `npm run db:build-setup` (regenerates `db/setup/supabase-setup.sql`).
- Seed data lives in `src/lib/seed.ts`; seed ratings and prices are fake.

## Local run (cloud container)
```bash
service postgresql start
cd app && npm run db:migrate && npm run db:seed   # .env.local uses postgres://ut:ut@localhost/ut, CRON_SECRET=localtest
npm run dev > /tmp/dev.log 2>&1 &                 # sign-in codes print in /tmp/dev.log
npx tsc --noEmit                                  # type check (fast; use before a full build)
```
If the database user is missing: `su postgres -c "psql -c \"create user ut with password 'ut' superuser\" -c 'create database ut owner ut'"`.

## Testing
- Browser tests: `require('/workspace/README-05-python-quant/app/scripts/e2e.cjs')` gives `open` (fake IP per page, avoids the sign-in rate limit) and `signin(page, email, next)`.
- Test users: `owner@example.test` owns vendor `lumen-frames` (service `s1`); `cust@example.test` is a customer. Too many codes: `psql postgres://ut:ut@localhost/ut -c "delete from login_codes"`.
- Notification job: `curl -H 'Authorization: Bearer localtest' localhost:3000/api/jobs/notifications`.
- Screenshots for the owner go in `screenshots/` (git-ignored).

## Saving tokens
- Main session plans, reviews diffs and talks to the owner. Hand work to project agents:
  - `utsella-scout` (Haiku): find code before editing, instead of reading files here.
  - `utsella-builder` (Sonnet): routine, clearly specified changes.
  - `utsella-tester` (Haiku): type check, browser tests, screenshots.
- Run independent agents in parallel. Ask agents for short reports (they are capped in their own instructions).
- Don't re-read files already in context; use `grep -n` and `sed -n 'a,bp'` for slices. Don't load skills unless the task needs their method.
- Keep `replica/build-log.md` rows to 2-3 sentences.

## Rules
- British spelling, no em dashes in user-facing copy. Never put keys in chat or git. Never invent vendor facts; label example prices as examples.
