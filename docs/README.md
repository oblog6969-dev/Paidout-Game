# Docs Schema (`docs`)

## Overview
Contains the PostgreSQL database schema DDL (`db-schema.sql`) defining the persistent tables and indexes used by the Paidout backend API (`runs`, `events`, `feedback`, and `support_messages`), alongside project planning and operational Markdown documents.

## Interface
- `runs` table (`id uuid PRIMARY KEY DEFAULT gen_random_uuid()`, `player_id uuid NOT NULL`, `game_version text NOT NULL`, `city_id text NOT NULL`, `started_at timestamptz NOT NULL DEFAULT now()`, `ended_at timestamptz`, `final_day integer CHECK (final_day >= 0)`, `ending_id text`, `final_state jsonb NOT NULL DEFAULT '{}'::jsonb`) with indexes `runs_player_id_idx` and `runs_started_at_idx` `[docs/db-schema.sql:runs]` `[docs/db-schema.sql:runs_player_id_idx]` `[docs/db-schema.sql:runs_started_at_idx]`
- `events` table (`id bigserial PRIMARY KEY`, `run_id uuid NOT NULL REFERENCES runs(id) ON DELETE CASCADE`, `seq integer NOT NULL`, `day integer NOT NULL CHECK (day >= 0)`, `event_id text`, `choice text`, `effects jsonb NOT NULL DEFAULT '{}'::jsonb`, `created_at timestamptz NOT NULL DEFAULT now()`, `UNIQUE (run_id, seq)`) with index `events_created_at_idx` `[docs/db-schema.sql:events]` `[docs/db-schema.sql:events_created_at_idx]`
- `feedback` table (`id bigserial PRIMARY KEY`, `run_id uuid REFERENCES runs(id) ON DELETE SET NULL`, `player_id uuid NOT NULL`, `rating smallint CHECK (rating BETWEEN 1 AND 5)`, `message text CHECK (char_length(message) <= 2000)`, `created_at timestamptz NOT NULL DEFAULT now()`) with indexes `feedback_run_id_idx` and `feedback_created_at_idx` `[docs/db-schema.sql:feedback]` `[docs/db-schema.sql:feedback_run_id_idx]` `[docs/db-schema.sql:feedback_created_at_idx]`
- `support_messages` table (`id bigserial PRIMARY KEY`, `name text NOT NULL`, `email text NOT NULL`, `message text NOT NULL`, `created_at timestamptz NOT NULL DEFAULT now()`, `read_at timestamptz`) with index `support_messages_created_at_idx` `[docs/db-schema.sql:support_messages]` `[docs/db-schema.sql:support_messages_created_at_idx]`

## Invariants
- `runs.final_day` must satisfy `final_day >= 0`, and `runs.player_id`, `runs.game_version`, `runs.city_id`, `runs.started_at`, and `runs.final_state` are `NOT NULL` `[docs/db-schema.sql:runs]`
- `events.(run_id, seq)` is `UNIQUE`, `events.day >= 0`, and `events.run_id` must reference an existing `runs(id)` `[docs/db-schema.sql:events]`
- `feedback.rating` must be between `1` and `5`, `char_length(feedback.message) <= 2000`, and `feedback.player_id` is `NOT NULL` `[docs/db-schema.sql:feedback]`
- `support_messages.name` length is between `1` and `100`, `email` length is between `3` and `254`, `message` length is between `1` and `2000`, and `read_at` is `NULL` while unread `[docs/db-schema.sql:support_messages]`

## Side Effects
- Executing `db-schema.sql` creates tables `runs`, `events`, `feedback`, and `support_messages` along with six indexes in PostgreSQL `[docs/db-schema.sql:runs]`
- Deleting a row from `runs` cascades deletion to referencing rows in `events` (`ON DELETE CASCADE`) and sets `feedback.run_id` to `NULL` (`ON DELETE SET NULL`) `[docs/db-schema.sql:events]` `[docs/db-schema.sql:feedback]`

## Verification
- Run: `npm test`
