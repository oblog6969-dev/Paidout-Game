-- Neon schema applied to project "Paid Out" (flat-fire-11928819), branch production.
-- Minimal and stat-agnostic: game state lives in jsonb until Phase 1 fixes the stats.
-- Not used by the app yet (no backend).

CREATE TABLE IF NOT EXISTS runs (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  city_id     text NOT NULL,
  started_at  timestamptz NOT NULL DEFAULT now(),
  ended_at    timestamptz,
  final_day   integer,
  ending_id   text,
  final_state jsonb NOT NULL DEFAULT '{}'::jsonb
);

CREATE TABLE IF NOT EXISTS run_events (
  id         bigserial PRIMARY KEY,
  run_id     uuid NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
  day        integer NOT NULL,
  event_id   text,
  choice     text,
  effects    jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS run_events_run_id_day_idx ON run_events (run_id, day);
