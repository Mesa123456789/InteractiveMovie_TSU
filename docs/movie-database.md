# Interactive Movie database

This guide documents the original gameplay baseline and the interaction IDs reused by the research extension. The [research audit and rollout guide](research-database-audit.md) supersedes the baseline raw-response delivery and release instructions after the `20261129090300` migration.

The Next.js App Router protects `/`, `/watch`, `/journey`, and `/ending` with Supabase Auth and the completed profile check. `MoviePlayer` presents sequences and freezes the last shot of the source sequence at each interaction. `advance` applies the narrative graph, and Zustand keeps the current scene, shot, playback time, choices, minigame state, episode unlocks, and separate replay state. The database records submitted answers and completed episodes independently of playback. It does not stream player state or video to Supabase.

The source of truth is [scenes.ts](../src/data/scenes.ts), [shots.ts](../src/data/shots.ts), [episodes.ts](../src/data/episodes.ts), and [useMovieStore.ts](../src/stores/useMovieStore.ts). Six presentation episodes contain seven principal screenplay scenes plus branch cuts. The project notes describe recording progress in one browser and one approved traditional breakfast combination. The current implementation retains browser playback progress, records responses in Supabase, and uses the same breakfast rule. Opening media or clicking a Journey card does not itself submit an answer. No numerical score exists. Only the sentence game has a right or wrong answer.

## Interaction inventory

All rows below route through the versioned registry and `player_responses`. The first deployed registry identifier is `muay-v2.1` and each current payload starts at schema version `1`.

| ID | Episode and frozen shot | Type and player prompt | Available inputs and outcome | Source and mapping |
| --- | --- | --- | --- | --- |
| `c1` | 1 · `s1/SC02/4A` | `single_choice` · หมวยจะทำยังไงดี? | `enter-dumpling-shop` → `s2`, `return-to-dorm` → `s1b` then `s2` | [ChoiceOverlay](../src/components/interaction/Interaction.tsx) · `selected_option_id` and `result_data.next_scene_id` |
| `g1` | 2 · `s2/SC03/6A` | `matching` · จับคู่อาหารมื้อนี้ให้หมวย | Choose one from each category. `side` has `youtiao`, `jiaoquan`, `cucumber`. `soup-drink` has `tofu`, `soy`, `chaogan`. `main` has `jianbing`, `noodles`, `luzhu`. Only `youtiao` + `tofu` + `jianbing` takes `s3a`. All other combinations take `s3b`. Both reach `temple`. | [BreakfastGame](../src/features/breakfast-game/BreakfastGame.tsx) · `response_data.matches`, `submission`, `result_data.breakfast` and final `next_scene_id` |
| `g2` | 3 · `temple/SC04/5A` | `single_choice` · ขอพรที่วัด | `study`, `work`, `finances`, `love`, `family`, `health`, `travel`, `personal-growth`, `peace-of-mind`. Each ID reveals its corresponding blessing and the film continues to `s4`. | [PrayerGame](../src/features/prayer-game/PrayerGame.tsx) · `selected_option_id` and `result_data.blessing_id` |
| `c2` | 4 · `s4/SC04/7A` | `single_choice` · หลังออกจากวัดลามะ หมวยจะไปไหนต่อ? | `wangfujing` → `s5a`, `summer-palace` → `s5b`. Both lead to `c3`. | [ChoiceOverlay](../src/components/interaction/Interaction.tsx) · `selected_option_id` and `result_data.next_scene_id` |
| `c3` | 5 · `s5a/SC04/3B` or `s5b/SC04/5B` | `single_choice` · หมวยจะไปสัมผัสจีนในมุมไหนต่อ? | `nanluoguxiang` → `s6a`, `tsinghua` → `s6b`. Both converge at `shared`. | [ChoiceOverlay](../src/components/interaction/Interaction.tsx) · `selected_option_id` and `result_data.next_scene_id` |
| `g3` | 6 · `shared/SC06/3A` | `sentence_arrangement` · ช่วยหมวยสั่งเกี๊ยว | Four distinct tokens from `dumplings`, `i`, `portion`, `want`, `noodles`, `no`. Correct order is `i`, `want`, `portion`, `dumplings`. The board keeps correctly placed tokens on an incorrect attempt. Success lets the player proceed to `s7` and the ending. | [SentenceGame](../src/features/sentence-game/SentenceGame.tsx) · `response_data.submitted_order`, `result_data.kept_slots`, `is_correct` |

The breakfast preview button submits a trial. Confirming the menu commits the branch as a separate `final` event. Prayer records when the player presses ขอพร. The blessing card's continue button does not submit a second answer. Sentence arrangement records all valid checks before incorrect slots are cleared. Choice animations retain their original commit boundary. No response timing was measured, so current `response_time_ms` and `playback_position_seconds` remain null.

## Tables and ownership

```mermaid
erDiagram
    authUsers ||--o| profiles : has
    authUsers ||--o{ playSessions : owns
    playSessions ||--o{ playerResponses : receives
    playSessions ||--o{ episodeProgress : completes
    authUsers {
        uuid id PK
    }
    profiles {
        uuid id PK, FK
        text display_name
        integer age
        boolean onboarding_completed
    }
    playSessions {
        uuid id PK
        uuid user_id FK
        text content_version
        text mode
        text status
    }
    playerResponses {
        uuid id PK
        uuid session_id FK
        text interaction_id
        smallint response_schema_version
        jsonb response_data
        jsonb result_data
    }
    episodeProgress {
        uuid session_id PK, FK
        text episode_id PK
        timestamptz completed_at
    }
```

| Table | Data and integrity |
| --- | --- |
| `profiles` | The existing auth code uses `id`, a UUID foreign key to `auth.users.id`. The profile also stores display name, gender, age, prior China experience, onboarding status, and server-maintained audit timestamps. The migration builds on the earlier profile policies and does not overwrite existing profile rows. |
| `play_sessions` | One row per main playthrough, episode replay, or checkpoint replay. `content_version`, `mode`, `entry_id`, `status`, `started_at`, `completed_at`, `last_activity_at`, and `created_at` support session reporting. `user_id` is derived from `auth.uid()`, and the player role lacks permission to update ownership or session identity. |
| `player_responses` | Dedicated columns hold session and content version, interaction and location, type, payload schema version, selected option, correctness, attempt, timestamps, and nullable measurements. Interaction-specific values live in the bounded JSONB objects. A composite foreign key keeps response content version equal to its session version. `(session_id, client_event_id)` deduplicates retries, and `(session_id, interaction_id, attempt_number)` prevents duplicate attempt numbers. |
| `episode_progress` | One completed episode per session and episode ID. This makes completion rates queryable without scanning response JSON or treating retries as completions. |

The migrations use RLS on all four tables. Owners can read their own data. Only players with completed onboarding can start a session. Responses and episode completions are append-only for the authenticated role. The `SECURITY INVOKER` recording function runs inside the owner's RLS policies and locks the session row while assigning the next attempt number. The restricted table grants protect other owners and history even for clients using PostgREST directly. Because owners can submit their own rows directly, treat all data as player-reported. The normal app route recomputes outcomes from the registry, but that does not attest that a person actually played the film. Research-grade verification would need a separate trusted ingestion boundary. [Supabase database functions](https://supabase.com/docs/guides/database/functions) · [PostgreSQL row security](https://www.postgresql.org/docs/current/ddl-rowsecurity.html)

Session, interaction, option, schema-version, time, and episode queries use B-tree indexes and relational columns. Static interaction definitions live in the application registry. Add a targeted expression or GIN index only after measuring a recurring JSON query. [PostgreSQL JSON types and indexing](https://www.postgresql.org/docs/18/datatype-json.html)

## Capture, delivery, and replay

The store queues an event only at an accepted gameplay action. A main session UUID is stored alongside local playback state, so refreshes and Resume keep the same session. Start Again allocates a new UUID. Episode and checkpoint replays get their own session and do not overwrite the main run. Ending the configured run marks a session completed. Closing the browser or leaving an unfinished replay keeps it `in_progress`. Existing local snapshots are not backfilled into historical responses. A resumed older snapshot starts recording at its current entry node.

Each event is queued under the authenticated player's ID with its own durable UUID. The browser sends queued events in order through `POST /api/movie-events`, using the existing cookie-backed Supabase session. The route compares the queue owner to the current authenticated user and validates the envelope and content registry before calling the Supabase RPC. Temporary failures retry with a capped delay. A rejected event remains available for manual retry while later events can continue. If browser storage is unavailable, unsent events can only be held in memory until the tab closes. The service does not store credentials. Playback is not delayed by the response request.

## Applying and verifying

1. Review [the authentication setup](authentication.md). Players must accept the inline explanation of profile and response collection before saving their profile. Set `PLAYER_PRIVACY_URL` if the project has a full privacy notice to link to.
2. Inspect the intended project's existing tables and migrations. Confirm `profiles.id` is the UUID user key and that the expected onboarding columns exist if a profiles table was already created. The two migrations assume a new `play_sessions`, `player_responses`, and `episode_progress` namespace. If any are already deployed, compare their schema and prepare an additive reconciliation migration before running these files. Do not reset or replace the hosted database.
3. Run `supabase init` if the checkout has no `supabase/config.toml`. Link the CLI to the verified project with `supabase link --project-ref <project-ref>`, review `supabase db push --dry-run`, then apply the pending migrations with `supabase db push`. For a development instance, apply the migrations to local Supabase and run the [transactional SQL assertions](../supabase/tests/movie_data_rls.sql) with `psql` on the development database.
4. Run `npm run build`, `npm run lint`, `npm test`, and `npm run test:e2e -- --workers=1`. The browser tests use a Supabase HTTP double by default. Also verify real login, email delivery, recording, ownership, and replay against the configured Supabase project before launch.

Authorized operators can run [analysis examples](movie-analysis.sql). They cover account counts, demographics and travel history, playthroughs, choice proportions, paths, correctness, timings, completion, and retries. Keep player identities out of shared exports and keep any cross-query pseudonym mapping in the authorized analysis environment.

See [Adding movie interactions](adding-movie-interactions.md) for the extension workflow.
