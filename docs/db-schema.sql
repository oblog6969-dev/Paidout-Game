-- Neon schema applied to project "Paid Out" (flat-fire-11928819), branch production.
-- Applied 2026-12-19. Replaced the empty runs/run_events tables.
-- Stat-agnostic: game state lives in jsonb until Phase 1 fixes the stats.
-- Used by the /api functions (api/*.ts). Branch `preview` is a copy for Vercel Preview.

CREATE TABLE runs (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id    uuid NOT NULL,              -- anonymous id from the browser
  game_version text NOT NULL,              -- e.g. 'v0.3'
  city_id      text NOT NULL,
  started_at   timestamptz NOT NULL DEFAULT now(),
  ended_at     timestamptz,
  final_day    integer CHECK (final_day >= 0),
  ending_id    text,
  final_state  jsonb NOT NULL DEFAULT '{}'::jsonb
);
CREATE INDEX runs_player_id_idx ON runs (player_id);

CREATE TABLE events (
  id         bigserial PRIMARY KEY,
  run_id     uuid NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
  seq        integer NOT NULL,             -- order in the run; stops double sends
  day        integer NOT NULL CHECK (day >= 0),
  event_id   text,
  choice     text,
  effects    jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (run_id, seq)
);

CREATE TABLE feedback (
  id         bigserial PRIMARY KEY,
  run_id     uuid REFERENCES runs(id) ON DELETE SET NULL,
  player_id  uuid NOT NULL,
  rating     smallint CHECK (rating BETWEEN 1 AND 5),
  message    text CHECK (char_length(message) <= 2000),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Added 2026-12-21: indexes on run_id and created_at (spec Phase 3, step 3).
-- events.run_id is covered by UNIQUE (run_id, seq).
CREATE INDEX runs_started_at_idx     ON runs (started_at);
CREATE INDEX events_created_at_idx   ON events (created_at);
CREATE INDEX feedback_run_id_idx     ON feedback (run_id);
CREATE INDEX feedback_created_at_idx ON feedback (created_at);

-- Messages from the public /support form. Holds names and emails: admin only.
CREATE TABLE support_messages (
  id         bigserial PRIMARY KEY,
  name       text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 100),
  email      text NOT NULL CHECK (char_length(email) BETWEEN 3 AND 254),
  message    text NOT NULL CHECK (char_length(message) BETWEEN 1 AND 2000),
  created_at timestamptz NOT NULL DEFAULT now(),
  read_at    timestamptz                -- null = unread
);
CREATE INDEX support_messages_created_at_idx ON support_messages (created_at);
