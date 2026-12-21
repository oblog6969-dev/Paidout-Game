# Launch Readiness: Developer and Game Admin Essentials

Status as of 2026-12-20. Sources: a repo audit, developer launch research, and live-ops research.
Legend: **[C]** = can be done client-only now. **[B]** = needs a backend (Neon + Vercel functions, Phase 5).
This is not legal advice. Have a lawyer check the legal items before launch.

---

## 0. Progress (2026-12-20)

The client-only "Now" list in section 4 is done (tasks t14-errors to t24 in `docs/tasks/`):
- ErrorBoundary and global handlers, errors logged to `lsg_errors`.
- Save envelope `{schemaVersion, build, savedAt, state}`, migrations, `.bak` recovery, export/import.
- Dev tools gated (`DEV_TOOLS`), admin chunk dropped from prod builds.
- City data sourced in `docs/city-sources.md` (not wired in). City pay stays a game balance value.
- Favicon, og/meta tags, self-hosted OFL fonts, `CREDITS.md`, `LICENSE` (all rights reserved).
- Privacy, terms and content-note pages, AI badge, footer links (`?page=`).
- Build stamp (`__APP_VERSION__`, `__BUILD_SHA__`) on saves and events.
- Vitest (57 tests), ESLint (0 errors), GitHub Actions CI, Vercel Analytics wired.

Still open:
- Owner: fill `[OWNER NAME]`, `[CONTACT EMAIL]`, `[EFFECTIVE DATE]`, `[SUPPORT LINK]` in `LICENSE` and `src/components/legal/`.
- Owner: legal review of the legal pages. A Codex + Antigravity pre-review is in `docs/legal-review.md` (the 5 high items are fixed; medium and low items remain).
- Vercel: project `paidout` serves https://paidout.vercel.app with Web Analytics on. It is linked to `Paidout-Game`: every push to `main` deploys to production, and other branches get preview URLs. The unused project `paidout-game` can be removed. Set an absolute `og:image` URL (https://paidout.vercel.app/og.png).
- 64 lint warnings (`no-explicit-any`).
- Backend started (2026-12-21): `/api` run, event, feedback and stats endpoints on Neon, with input checks and rate limits, and background sync from the game. Needs `DATABASE_URL` set in Vercel. Other [B] items are still open.

The audit table below is the original snapshot, kept for reference.

## 1. Current state (repo audit)

| Area | Status | Notes |
|---|---|---|
| Save/load | Partial | `lsg_v5_save` with `v: 3`. A mismatched save is silently dropped and there is no migration (`src/versions/v0.5/Game.tsx:579`). |
| Error handling | Partial | Storage is in try/catch. No ErrorBoundary and no `window.onerror`. One render error blanks the game. |
| Tests / lint | Missing | Only `tsc -b`, and `strict: false`. |
| CI | Missing | No `.github/workflows`. |
| Env / .gitignore | OK | `.env.example` is blank, and the ignore rules are correct. |
| Versioning | OK | `src/versions/index.ts` with the `?v=` selector. `package.json` is still `0.0.1`. |
| Analytics | Local only | `track()` writes to localStorage (cap 500) and has no remote sink. |
| Dev/admin tools | **Risk** | `?dev=1` has no auth, and its bundle ships to every player. `lsg_dev` overrides apply without a `?dev` check (`Game.tsx:1562`). |
| Data sourcing | **Violation** | City rent, wage and meal prices in `Game.tsx:18-21` have no source, which breaks the CLAUDE.md rule. |
| Legal / meta | Missing | No privacy policy, terms, LICENSE, credits, favicon or meta/og tags. Google Fonts loads from the CDN, which is a GDPR IP-leak risk. |
| Accessibility | Partial (good) | ARIA, focus trap and keyboard 1-4 are in place. Contrast, reduced motion and screen-reader behaviour are untested. |
| Backend plan | Drafted | `docs/db-schema.sql` defines only `runs` and `run_events`. `docs/dashboard-research.md` covers the local dashboard. |

---

## 2. Developer: what is needed

### MUST before launch
1. **Error boundary and global handlers [C].** A crash should show a "something broke, your save is safe" screen instead of blanking the game.
2. **Crash reporting [C].** Use Sentry free tier (or GlitchTip). Build hidden source maps uploaded in CI, and tag each release with the version and git SHA.
3. **Save migrations [C].** Store `{schemaVersion, savedAt, state}`, run an ordered chain of `migrate(vN→vN+1)` functions, and validate the result.
4. **Corrupt-save recovery [C].** Back up the bad save to `.bak`, start fresh and tell the player. Handle `QuotaExceededError` and disabled storage.
5. **Save export/import [C].** A JSON download and upload. Players can recover saves, and bug reports become reproducible.
6. **Lock down dev tools [C].** In production builds, strip `?dev` and ignore `lsg_dev` (`import.meta.env.DEV` guard). The real admin page lives on the backend.
7. **Source the city data [C].** Each number gets a source and a retrieval date, or it is removed. This is a hard project rule.
8. **Engine unit tests [C].** Vitest on `src/engine` with a seedable RNG. *(New package, needs approval.)*
9. **CI [C].** GitHub Actions runs typecheck, lint, test and build on every PR, and `main` is protected.
10. **Environments and rollback [B].** Vercel preview per PR and production from `main`, env vars scoped per environment, instant rollback, and `v0.x.y` git tags.
11. **LLM key server-side only [B].** Use a Vercel Function proxy and never a `VITE_*` var. Add rate limits per IP and session, token caps and request validation.
12. **LLM output safety [B].** Use JSON schema output and validate it. Never render it as HTML, and fall back to a static event on failure.
13. **Legal pages [C].** Write a privacy policy (controller, data, processors such as Vercel, Neon, Sentry and the LLM provider, retention, contact) and terms (13+ age line). Link both in the footer.
14. **Consent strategy [C].** localStorage saves count as strictly necessary. Use cookieless analytics only, so no banner is needed. Run no ad or tracking scripts.
15. **AI disclosure [C].** Under EU AI Act Art. 50 (applies from 2 Aug 2026), label AI-generated events in the UI and in the privacy policy.
16. **Content note [C].** The game has money-pressure and debt themes.
17. **Assets and licences [C].** Self-host fonts (OFL) and add a `LICENSES`/credits file and a LICENSE for the code.
18. **Meta [C].** Favicon, meta description and og tags in `index.html`.
19. **Mobile and accessibility [C].** Responsive layout and touch targets, WCAG AA contrast, `prefers-reduced-motion`, and no colour-only stats.

### SHOULD at launch
- **Remote analytics [B or hosted].** Plausible, Vercel Analytics or PostHog (EU, cookieless). Events: `session_start`, `new_game`, `city_chosen`, `day_reached`, `choice_made`, `game_over{cause}`, `ending_reached{id}`, `save_corrupt`, `ai_event_fallback`. Send no free text.
- **Playwright smoke test [C].** Start a game, play 3 days, reload, then check the save. It runs against the preview URL.
- **Balance sim [C].** A 10k seeded-bot run reports ending mix, median days and bankruptcy rate. This extends the planned bot simulator.
- **Performance budget [C].** Initial JS under ~200 KB gzipped, Lighthouse at 90 or above, and LCP under 2.5 s on 4G.
- **Release hygiene [C].** Changelog, the version shown in-game, and the version attached to bug reports.
- **Security headers [B].** CSP, HSTS and nosniff in `vercel.json`, plus Dependabot or `npm audit`.

### LATER
- PWA/offline support, cloud saves with accounts (requires GDPR export and delete), localisation, a full screen-reader audit, LLM evals, and an IARC rating if the game goes to itch.io or app stores.

---

## 3. Game admin: what is needed to run it

### MUST at launch
1. **Version stamp everywhere [C].** Saves, events, bug reports and errors all carry the build version.
2. **Server event ingestion [B].** Batch POST to `run_events` with `player_id` (anonymous), `run_id` and `build_version`. Add `deathCause`.
3. **Core KPIs [B].** DAU, D1/D7 retention, completion %, median session, funnel, ending mix, city popularity, and where and why players go broke.
4. **Error feed [hosted].** Sentry plus Vercel runtime logs.
5. **AI kill switch [B].** A config flag forces static events, with automatic fallback on errors or timeouts.
6. **AI spend caps [B].** A per-user daily cap, a global daily budget that auto-trips, and a provider-side limit with alerts. *This is the biggest money risk.*
7. **AI generation log [B].** Record prompt version, output, moderation result, tokens/cost, latency and run_id, with short retention.
8. **Feedback / bug button [C+B].** It attaches the save, version and recent events, and is sent to a `feedback` table.
9. **Admin auth separate from players [B].** An allowlisted login (email OTP or GitHub OAuth) with server-checked access on every admin route. Never rely on `?dev=1`.
10. **Backups [B].** Neon PITR with a set retention window, a branch before every migration, and periodic dumps.
11. **Uptime and maintenance mode [B].** A `/health` endpoint checked by an external pinger, plus a config flag that shows a "back soon" screen.

### SHOULD
- **Remote content [B].** Cities, events and endings live in DB or Edge Config with a bundled fallback, so edits need no redeploy.
- **Content versioning and rollback [B].** Append-only versions with a "published" pointer.
- **Source per number [B].** Each value has `source_url` and `retrieved_on`, and publishing is blocked if either is missing.
- **Prompt versioning and A/B [B].**
- **Feature flags and staged rollout [B].** Percentage rollout by hashed `player_id`.
- **Audit log [B].** Who changed what, with before and after values.
- **Player lookup and save restore [B].** Search by player or feedback ID, and keep the last N save snapshots.
- **In-game announcements and patch notes [B].**
- **Alerts [B].** Error spike, AI spend over 80% of cap, or a failed `/health` check sends to Slack or email.
- **Incident runbook [C].** `docs/runbook.md` covers killing AI, maintenance mode, deploy rollback, Neon restore, key rotation, and who to notify.

### LATER
- Leaderboards with server-side replay validation and name moderation, accounts, admin roles (editor, viewer, support), a run replay inspector, and an experiments framework.

### Minimal admin pages (all [B], behind admin auth)
| Page | Shows |
|---|---|
| Overview | DAU, new players, D1/D7, median session, completion %, AI spend vs cap, open errors, AI and maintenance toggles |
| Game stats | Funnel, survival-by-day, endings, per-city win rate, broke-by-day/cause, event pick rates, all filtered by build |
| AI ops | Spend and usage, generation browser (flagged, failed, fallback), prompt versions, caps, kill switch |
| Content | City, event and ending editor with a source per number, draft vs published, history and rollback |
| Players and support | Lookup, run history, save snapshots and restore, feedback inbox with triage |
| Releases and flags | Flags with rollout %, announcements and patch notes, maintenance toggle, deploy links |
| Audit | Audit log, backup and branch status, runbook link |

### Schema additions to `docs/db-schema.sql`
`players`, `sessions`, `save_snapshots`, `content_versions`, `config`/`flags`, `ai_generations`, `announcements`, `admin_audit`. Already live (2026-12-19): `runs` (with `player_id`, `game_version`), `events`, `feedback`.

---

## 4. Suggested build order

**Now (client-only, no backend needed):**
1. Error boundary and global handlers
2. Save migration, recovery and export/import
3. Gate the dev tools in production
4. Source or remove the city numbers
5. Meta, favicon, self-hosted fonts and LICENSE
6. Privacy and terms pages, AI label and content note
7. Version stamping
8. Vitest and CI *(need package approval)*

**Phase 5 (backend):**
1. Event ingestion and KPIs
2. Sentry
3. Admin auth and the Overview page
4. Feedback inbox
5. Backups, health check and maintenance mode

**Before any AI event ships (Phase 3):**
1. Server proxy
2. Rate limits and spend caps
3. Kill switch
4. Output validation
5. Generation log
6. AI disclosure

### Packages that would need approval
`vitest`, `@playwright/test`, `eslint`, `@sentry/react`, `zod` (optional), and an analytics SDK if it is not script-tag based.

### Legal references
- CNIL audience-measurement exemption: https://www.cnil.fr/en/sheet-ndeg16-use-audience-measurement-cookies
- EU AI Act Art. 50: https://datenschutzgesetze.eu/ai-act-50/
- COPPA rule: https://www.ftc.gov/legal-library/browse/rules/childrens-online-privacy-protection-rule-coppa
