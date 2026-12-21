# Developer Dashboard Research ("Control + Stats")

Goal: a single-developer, browser-only dashboard (e.g. `?dev=1` or dev-only route) built on existing `localStorage` keys (`lsg_runs`, `lsg_events`, `lsg_feedback`, `lsg_prefs`, `lsg_v4_save`) and the pure engine in `src/versions/v0.4/Game.tsx` — zero backend until Phase 5.

## 1. Stats & Analytics to Show

| Metric / Panel | What to show | Data source we have | One field to add |
|---|---|---|---|
| **Run funnel** | Start → Day 1 (`BEGIN`) → Days 5/10/15/20/25 → Finish → Share / Feedback | `lsg_events` (`run_start`, `BEGIN`, `NEXT_DAY`, `run_end`, `share`, `feedback`) | `runId` (or `seed`) on every `track()` call to join steps per run |
| **Survival by day** | % of runs alive after each day (Day 1–30 drop-off curve) | `lsg_runs` (`day`, `ending`; `ending === "fallen"` died on `day`) | None for finished runs (optional `abandoned` event on save overwrite) |
| **Death & ending causes** | Share of all 7 endings + why players died (cold, hunger, work injury, event/crime) | `lsg_runs` (`ending`, `quitDay`, `tags`) | `deathCause` on `run_end` (`cold` \| `hunger` \| `work_injury` \| `event` \| `crime`) |
| **Per-city win rate** | Survival %, avg day reached, avg score, avg `quitDay`, ending mix per city | `lsg_runs` (`city`, `ending`, `day`, `score`, `quitDay`, `money`) | `mode` (`story` \| `strategy`) on `lsg_runs` to split play modes |
| **Action & event pick rates / outcomes** | Pick counts + success % for `ACTIONS`, `EVENTS`, `REV`, `SLEEP` (`street`/`shelter`), `PAUSE_ANSWER` | `lsg_events` (`ACT`, `CHOOSE`, `SLEEP`, `QUIT`, `PAUSE_ANSWER`) | `ok` (bool) on `ACT`/`CHOOSE` after dispatch; `answer` on `PAUSE_ANSWER` (currently `id: null`) |
| **Money & stat curves** | Avg/median health, warmth, food, money by day (1–30); peak & job earnings | `lsg_v4_save.history` (`[{ d, h, m, w, f }]`) exists mid-run but is deleted on finish | Persist `history` (30 compact rows) on `lsg_runs` summary |
| **Feedback votes** | Up/down ratio, comment feed filtered by city, ending, day, and linked seed | `lsg_feedback` (`t, seed, city, ending, day, vote, text`, last 200) | None needed (join to `lsg_runs` via `seed`) |
| **Session length** | Median run duration & time per day | `t` timestamps on `lsg_events` (`run_start` → `run_end`) | `durationMs` (active elapsed ms) saved on `lsg_runs` |

Note: `lsg_events` caps at 500 entries (~2–3 full 30-day runs), and `lsg_runs` caps at 100. Keep aggregate metrics driven by `lsg_runs` (not `lsg_events`) for local testing, and exclude runs flagged `dev: true` by default.

## 2. Controls & Dev Tools

Store passive overrides in a single `lsg_dev` key read only when dev mode is active. Any run started or modified with active overrides must stamp `dev: true` on `lsg_runs` / `lsg_events` so test runs never pollute stats.

| Control | Purpose | Safe via `localStorage` override? |
|---|---|---|
| **Force weather** | Lock weather index (`0`–`6`) or next-day `forecast` to test blizzards/FX/audio | **Yes** — `lsg_dev.weather` read inside `rollWeather()` |
| **Start money / stats / gear** | Preset starting `money`, `START_STATS`, `inv` (coat/blanket/spot), `flags`, or `seed` | **Yes** — `lsg_dev.start` read only inside `newRun()` |
| **Difficulty multipliers** | Scale cold (`coldOf`), prices (`scale`), pay (`netPay`/`labor`), or RNG odds | **Yes** — `lsg_dev.mult` read by pure helper functions |
| **Enable / disable events** | Blocklist event IDs or pin `forceEvent` ID to test specific cards & `REV` | **Yes** — `lsg_dev.events` checked inside `pickEvent()` |
| **Sound / tips / mode defaults** | Toggle `sound`, `tips`, `mode` (`story`/`strategy`) | **Yes** — edits existing `lsg_prefs` key directly |
| **Feature flags** | Toggle pause modal (Days 5/15/25), tips, experimental UI flags | **Yes** — `lsg_dev.flags` read at UI/engine boundaries |
| **Reset / export / import data** | Download/upload JSON of all `lsg_*` keys; clear individual queues; load seed | **Yes** — validate JSON + `save.v === 3` before writing |
| **Skip to day N / live edits** | Jump to Day 5/10/15/20/25/30 or tweak mid-run stats/AP/inventory | **No (use reducer)** — raw edits to `lsg_v4_save` desync `rng`, `history`, `dayStart`, `recent`, and `phase`; dispatch a dev action (`DEV_JUMP_DAY` / `DEV_PATCH`) instead |

## 3. Balance-Check Tools (Pure-Engine Bot Simulator)

Because `Game.tsx`'s engine (`newRun`, `startDay`, `reducer`, `makeRng`, `scoreOf`) is pure and deterministic, extracting it to `src/engine/` enables an in-browser Monte Carlo runner (executed in a Web Worker to avoid freezing the UI):

- **Scripted policies** (choosing only legal `actionStatus` / `choice.need` options):
  1. `keep-job`: works job daily, buys coat/blanket early, pays shelter on harsh weather.
  2. `early-quit`: quits on Day 10/15/20, survives via day labor + soup kitchen.
  3. `high-risk`: takes `crime`, risky events (`gamble`, `recruiter`, `register`), fights muggers.
  4. `moral-hero`: prioritizes `help`, `honest`/`compassionate` tags, gathers `evidence` to testify.
  5. `random-legal`: baseline sanity floor to catch crashes, NaNs, or soft-locks.
- **Sweep outputs** (e.g., N seeded runs × 6 cities × policies):
  - **City difficulty check**: survival rate & avg day per city vs. declared `city.difficulty` and `city.winter`.
  - **Ending reachability**: count of each ending in `ENDINGS`; flags unreachable or precedence-shadowed endings (e.g. `criminal` requiring `reputation < 25 && tags.criminal >= 10`, or `billionaire` at `$1e8`).
  - **Dead-content detector**: actions never picked, `when()` events never triggered, or dominant zero-tradeoff choices.
  - **Curve & seed inspector**: mean/p10/p90 health/warmth/food/money by day + one-click **"Play this seed"** to load an outlier run in the game UI.

## 4. Priorities & Phase 5 Boundary

### MUST (build first, browser-only)
- Dev-only dashboard view (`?dev=1`) reading `lsg_runs`, `lsg_events`, `lsg_feedback`, `lsg_prefs`, `lsg_v4_save`.
- Core stats: per-city survival & win rate, ending breakdown, survival-by-day curve, feedback list.
- Data tools: JSON export/import, per-key reset, `lsg_prefs` toggles, `dev: true` run filtering.
- Minimal tracking fixes: add `runId`, `deathCause`, `ok` (roll outcome), `answer` (pause modal), and `durationMs`.

### SHOULD (next, alongside `src/engine/` extraction)
- `lsg_dev` override controls: force weather, start presets, difficulty multipliers, event disable/pin, feature flags, plus reducer-backed Skip to Day N.
- Persist compact `history` (`{ d, h, m, w, f }[]`) in `lsg_runs` for multi-run stat/money curves.
- Web Worker Bot Simulator with 4–5 policies, city survival matrix, ending reachability, and seed replay.

### LATER (pre-launch local polish)
- Balance diff view comparing two bot-sweep snapshots (before vs. after tuning).
- Step-by-step run inspector (replay a seed's event log, choices, and RNG outcomes).
- Optional IndexedDB archive if local playtests outgrow the 100-run / 500-event `localStorage` caps.

### Waits for Phase 5 (Neon Postgres + API)
- **Multi-player analytics & retention cohorts**: `localStorage` only sees one browser and drops old events after 500.
- **Server-side event ingestion**: flushing `lsg_events` batches via API into Neon removes the 500-event cap.
- **Global percentiles & comparisons**: needed for "Record of 30 Days" percentile stats across players.
- **Centralized feedback inbox**: aggregating `lsg_feedback` from external playtesters.
- **Remote feature flags & live balance config**: A/B testing or tuning cities/events without redeploy.
- **Auth-protected admin route**: local `?dev=1` is dev-only; public hosting requires developer authentication.
