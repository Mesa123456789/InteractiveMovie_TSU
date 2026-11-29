import { z } from "zod";

export const contentVersion = "muay-v2.1";
export const stableId = z.string().min(1).max(128).regex(/^[a-zA-Z0-9][a-zA-Z0-9._/-]*$/);
const uniqueIds = z.array(stableId).min(1).max(64).refine((ids) => new Set(ids).size === ids.length);
const matches = z.array(z.strictObject({ item_id: stableId, target_id: stableId })).min(1).max(64)
  .refine((pairs) => new Set(pairs.map(({ item_id }) => item_id)).size === pairs.length);

export const responseContracts = {
  single_choice: z.strictObject({ selected_option_id: stableId }),
  multiple_choice: z.strictObject({ selected_option_ids: uniqueIds }),
  sentence_arrangement: z.strictObject({ submitted_order: uniqueIds }),
  matching: z.strictObject({ matches }),
  ordering: z.strictObject({ submitted_order: uniqueIds }),
  free_text: z.strictObject({ text: z.string().trim().min(1).max(2000) }),
};

export const breakfastContract = responseContracts.matching.extend({ submission: z.enum(["trial", "final"]) });
export const breakfastTargets = ["side", "soup-drink", "main"] as const;

export type InteractionType = keyof typeof responseContracts;
export type ResponsePayload<K extends InteractionType> = z.infer<(typeof responseContracts)[K]>;

export const playSessionContract = z.strictObject({
  id: z.uuid(), contentVersion: stableId, mode: z.enum(["main", "episode_replay", "checkpoint_replay"]),
  entryId: stableId, startedAt: z.iso.datetime(),
});

const baseEvent = { session: playSessionContract, clientEventId: z.uuid(), occurredAt: z.iso.datetime() };
export const movieEventContract = z.discriminatedUnion("kind", [
  z.strictObject({ ...baseEvent, kind: z.literal("start") }),
  z.strictObject({ ...baseEvent, kind: z.literal("progress"), episodeIds: uniqueIds }),
  z.strictObject({ ...baseEvent, kind: z.literal("complete"), episodeIds: uniqueIds.optional() }),
  z.strictObject({ ...baseEvent, kind: z.literal("response"), interactionId: stableId, sceneId: stableId,
    responseSchemaVersion: z.number().int().min(1).max(32767), responseData: z.record(z.string(), z.unknown()) }),
]);

export type PlaySession = z.infer<typeof playSessionContract>;
type EventFields = keyof typeof baseEvent;
export type MovieEvent = z.infer<typeof movieEventContract>;
type EventOfKind<K> = K extends MovieEvent["kind"] ? Omit<Extract<MovieEvent, { kind: K }>, EventFields> : never;
export type EventInput = EventOfKind<MovieEvent["kind"]>;
