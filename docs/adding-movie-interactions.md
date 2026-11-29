# Adding movie interactions

The [research extension](research-database-audit.md) leaves the versioned response registry in place. Research responses and learning telemetry go through consent-gated services; ordinary gameplay progress stays on its own path.

Use the current player and its shared response recording path for new interactions. A new ID, a new option, or a new payload shape belongs in the versioned source registry when the existing relational fields still cover its reporting requirements.

## Register the interaction

1. Give the node, options, tokens, and matching targets stable IDs. Use the playable scene and frozen shot IDs from the movie graph. Keep IDs independent of translated labels, presentation order, and asset filenames.
2. Use one of the base contracts in [contracts.ts](../src/lib/movie-data/contracts.ts). These cover `single_choice` (`selected_option_id`), `multiple_choice` (`selected_option_ids`), `sentence_arrangement` and `ordering` (`submitted_order`), `matching` (`matches` with `item_id` and `target_id`), and `free_text` (`text`). Add a bounded strict Zod contract for a genuinely new interaction type. The database stores type names as text.
3. Add a definition through `defineInteraction` in [registry.ts](../src/lib/movie-data/registry.ts). It maps content version, interaction ID, response schema version, episode, and allowed source scenes to validated response data and optional outcomes. Check membership and quantities against the interaction's actual options. Keep `isCorrect` unset for preferences, branching choices, and other subjective outcomes. Derive correctness from the existing game rule when it has one.
4. Publish content under a new `contentVersion` when the story, meaning of options, or outcomes change. Preserve archived registry entries and their rule inputs. Increase `responseSchemaVersion` when a payload format changes and retain the old decoder for deployed clients and unsent queue items. Add episode and entry IDs to the new content definition as needed. Update the active registry type alias so capture code follows the published content.

## Connect the accepted submission

Find the handler that has already validated the player's intent. Capture the original submitted values there, before the game clears, reorders, or advances its UI. In the existing Zustand store, `capture` wraps `recordMovieResponse` with the active session, account, and source scene. For another entry point in the interactive player, reuse that same service in [outbox.ts](../src/lib/movie-data/outbox.ts).

```ts
recordMovieResponse(playerId, session, interactionId, sourceSceneId, schemaVersion, validatedPayload);
```

Derive those variables from the authenticated player and current session. Let the server derive episode, frozen shot, type, relational selected option, and result. An intentional retry calls the recorder again and receives a fresh event ID. Network retries reuse the stored ID and go through the same endpoint. Continue the existing animation and story immediately after queueing. Persist only intentional submissions. For prospective free-text interactions, collect only approved text and revise the privacy disclosure if the data collected changes.

## Test and release

- Exercise the base contract and the archived and new registry versions against valid and invalid inputs. Verify wrong option IDs, wrong scene IDs, and unsupported versions fail validation.
- Verify a submitted answer is stored with the expected typed payload and relationship columns. Exercise an intentional second attempt, a duplicate delivery, and a failed request followed by refresh or retry.
- Verify episode completion, playback and replay boundaries, and owner-only access remain correct. Run the SQL assertions on a development database and check that past versions are still queryable.
- Keep a new property in JSONB when it belongs to the interaction alone. Use an indexed relational column or an additive migration for a new structural relationship, invariant, privacy boundary, or measured high-volume query pattern.
