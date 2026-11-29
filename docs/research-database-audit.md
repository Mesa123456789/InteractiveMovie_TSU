# Supabase audit and research foundation

Source: the GDD draft *แผนการเดินทางไปกับหมวย*, pp. 2–9 and 12–15. Section 6 was excluded as a database design. The GDD asks for paired pre/post knowledge and attitudes, a learning journey in between, and anonymous research reporting. It calls for a participant code without email. Development still uses the existing Supabase email/password flow. The research code is pseudonymous and separate from Auth. The authentication policy conflict is an approval blocker for production research.

The connected project's PostgREST contract confirmed the deployed columns for `profiles`, `play_sessions`, `player_responses`, `episode_progress`, and the `record_movie_event` RPC. The existing migrations define the foreign keys, unique event and attempt constraints, indexes, RLS predicates, and invoker RPC. OpenAPI does not expose the underlying live policy catalog. Run the [read-only catalog audit](../supabase/research_preflight.sql) in the verified dashboard before deployment to reconcile the live FK, index, RLS and function metadata. No application data was queried during the live structural audit.

## Before and after

```mermaid
erDiagram
    authUsers ||--o| profiles : has
    authUsers ||--o{ playSessions : owns
    playSessions ||--o{ playerResponses : contains
    playSessions ||--o{ episodeProgress : completes
```

```mermaid
erDiagram
    authUsers ||--o| profiles : has
    authUsers ||--o{ playSessions : owns
    authUsers ||--o| gameplayResume : resumes
    playSessions ||--o{ episodeProgress : completes
    playSessions o|--o{ playerResponses : contextualizes
    authUsers ||--o| participants : mapsPrivately
    authUsers ||--o{ consentDecisions : decides
    authUsers ||--o{ guardianApprovals : verifies
    instruments ||--o{ participants : versions
    instruments ||--o{ items : defines
    participants ||--|| demographics : supplies
    participants ||--o{ assessments : takes
    assessments o|--o{ playerResponses : scores
    participants o|--o{ playerResponses : attributes
    participants ||--o{ gameplayEvents : produces
    playSessions ||--o{ gameplayEvents : contextualizes
```

The four existing public application tables and `auth.users` are preserved. `profiles` adds `avatar_id` and `profile_version`; the revised completion check accepts existing v1 rows and nickname/avatar v2 rows. New gameplay onboarding saves nickname and a stable avatar ID. Research demographics are separate and only saved on accepted enrollment. Historical integer ages are bucketed when offered as a prefill. `never` and `once` prefill `0` and `1`. `multiple`, `long_term`, and `current` have no safe visits bucket and remain blank. Chinese study duration stays blank. Nothing copies old personal data into research, and the legacy fields remain in place.

`player_responses` keeps its existing columns and adds `research_participant_id`, `phase`, `assessment_id`, `assessment_item_id`, `assessment_form`, `answer_state`, and `item_score`. An assessment can precede the first gameplay run, so its session FK may be null. Legacy and journey rows still require a session. Partial unique indexes identify assessment retry IDs and one first substantive response per item. Previously recorded gameplay rows have no research participant or phase and are excluded from exports.

New tables are `public.gameplay_resume` and the following tables in `research_private`: `instruments`, `participants`, `guardian_approvals`, `consent_decisions`, `demographics`, `items`, `assessments`, and `gameplay_events`. Each participant keeps their original AB/BA assignment. An instrument row lock serializes least-filled assignment. Only a verified guardian approval for the same consent version can qualify a minor under an approved guardian policy. The browser never self-attests guardian authorization. Decline creates a decision without a participant or a research response. Withdrawal stops subsequent collection and removes the participant from export views while preserving stored rows.

## Requirements and coverage

| Area | Implementation and boundary |
| --- | --- |
| Consent and identity | `/research` opens from the account menu. It shows consent text only from an approved, open instrument. No live instrument, question, answer key, or consent text is seeded. Versions and timing are recorded by the database. Gameplay still works when research is closed or declined. |
| Ordinary gameplay | `record_movie_event` still handles playthrough lifecycle and episode completion. `/api/gameplay-resume` stores the current restorative snapshot under owner RLS, independent of consent. Existing local progress remains usable; a newer cloud snapshot can restore it. Pending historical raw browser submissions are left unsent. New research answers and telemetry use separate in-memory buffers and are not placed in the ordinary outbox. |
| Assessments | The generic interface renders only published database items. Pre/post runs resume using a persistent participant and attempt, and reviews remain separate. Knowledge items K1–K4, C1–C3 and P1–P3 are scored in SQL, while A1–A4 accept ratings 1–5. A skip can later become an answer, an explicit unknown is zero, and unanswered work remains incomplete. Original pre keys are withheld. Post or review keys are shown only upon submission. The original pre and post additionally require all 14 items before finalization. |
| Research journey | Collection starts on a new research journey after the pre-test is submitted. The post-test requires a completed main run that started after pre submission. The app validates existing response payloads through the centralized registry. Only the server can invoke the resulting journey-write RPC. Telemetry is batched in memory and checks active consent again on the server and database. |
| Player behavior | The first measured interaction in a browser document gets a consented visit event. Sequence playback records explicit play/pause/seek/skip/replay and continuous visible playback spans where measurement is enabled. Coverage uses a union of watched time ranges by sequence and playthrough. Actual time may include rewatching. A seek over a portion of the movie does not mark it watched. Unseen branch sequences have no denominator in the per-sequence reports. The export does not infer a whole-movie coverage percentage across alternate routes. |
| Future content | The shared event and versioned response contracts admit incorrect pairs, badges, further card events, study wishes/reasons, and travel expectations. There are no existing matching-pair or badge mechanics to instrument yet. New minigames use the same table and recorder. The badge and completed-activity resume fields are available for those features. Forms and draft GDD game content still require approval. |

## Interaction inventory

The gameplay registry is unchanged for the six implemented interactions. This table distinguishes actual telemetry hooks from draft requirements. Full scene, shot, option and payload mappings are in the [movie database guide](movie-database.md). See the [integration guide](adding-movie-interactions.md) for extending the registry and event contracts.

| IDs | Existing game and research hooks | Draft work that remains |
| --- | --- | --- |
| `c1`, `c2`, `c3` | Committed stable branch options and branch events | Approved Pack/Guide instruments remain separate from these story choices |
| `g1` | Food selection order, explicit trials and final matching of dish to meal category | GDD table-clue and incorrect-pair activities require their designed mechanics |
| `g2` | Wish category, blessing card open/close, foreground card viewing time | GDD reason, travel expectation and badge steps do not yet exist |
| `g3` | Submitted token arrangements, correctness, distractors, retry, retry hint, audio playback | GDD vocabulary matching and approved assessment sentences/options remain separate |
| Playback | Playback control events, continuous watched intervals and distinct replays | Additional educational card, badge and satisfaction UI requires the approved content |

## Deployment and exports

1. Run the [read-only catalog audit](../supabase/research_preflight.sql) in the correct project and confirm the existing structure matches the baseline. If the first two migrations were previously run through the SQL Editor, do not reapply them via an unreconciled migration history.
2. Apply [903 foundation](../supabase/migrations/20261129090300_research_foundation.sql), [904 consent and assessments](../supabase/migrations/20261129090400_research_services.sql), [905 collection and resume](../supabase/migrations/20261129090500_research_collection.sql), and [906 exports](../supabase/migrations/20261129090600_research_exports.sql) in order. Deploy the updated app with these migrations. The old response RPC stops accepting new detailed answers after the foundation change, while lifecycle writes continue. The current app against an older schema keeps existing gameplay available and falls back to browser progress; new v2 profiles require the migration.
3. Keep research closed until the account policy, versioned consent text, instrument/key, and minor participation rules are explicitly approved. Load approved content under a closed instrument, verify both 14-item forms, and only then set approval fields/open enrollment. For approved journey ingestion supply `SUPABASE_RESEARCH_SERVER_KEY` in the server runtime only. No browser code reads it. Verify the guardian workflow and approved retention and researcher access before enabling collection. The [public database types](../src/lib/database.types.ts) were generated from locally migrated PostgreSQL. Regenerate from the verified Supabase project after applying the migrations to check for drift.
4. Authorized researchers with access to the restricted views can use [CSV examples](research-exports.sql). If granting a reviewer access, grant `USAGE` on `research_private` and `SELECT` on the specific `export_*` views only. The mapping, keys, consent ledger, and underlying tables remain inaccessible to reviewers by default. Normal app roles cannot query the export schema. Normalized gain is null at a pre-test score of 10 and for incomplete pairs. Review responses are excluded from original scores.

See the [disposable SQL test](../supabase/tests/research_schema.sql) for authorization, consent, assignment, resume, assessment and coverage checks. The [baseline SQL test](../supabase/tests/movie_data_rls.sql) describes the original contract and is run after the two baseline migrations, before the new restriction on raw gameplay responses.
