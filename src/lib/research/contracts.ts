import { z } from "zod";
import { stableId } from "@/lib/movie-data/contracts";

export const ageGroups = ["under_15", "15_17", "18_22", "23_30", "31_plus"] as const;
export const chinaVisits = ["0", "1", "2_3", "4_plus"] as const;
export const chineseStudy = ["none", "under_1", "1_3", "over_3"] as const;
export const demographics = z.strictObject({ age_group: z.enum(ageGroups), china_visits: z.enum(chinaVisits),
  chinese_study: z.enum(chineseStudy), gender: z.enum(["female", "male", "other", "undisclosed"]).optional() });

export const researchStatus = z.object({ available: z.boolean(), eligible: z.boolean(),
  participant_id: z.uuid().nullable(), form_order: z.enum(["AB", "BA"]).nullable(),
  status: z.enum(["active", "completed", "withdrawn"]).nullable(), started_at: z.string().nullable(),
  completed_at: z.string().nullable(),
  instrument_version: z.string().nullable(), content_version: z.string().nullable(),
  consent_version: z.string().nullable(), consent_text: z.string().nullable(),
  journey_started_after: z.string().nullable(),
  legacy_defaults: z.object({ age_group: z.enum(ageGroups).nullable(), china_visits: z.enum(chinaVisits).nullable() }).nullable(),
});
export type ResearchStatus = z.infer<typeof researchStatus>;

export const assessmentState = z.object({ id: z.uuid(), kind: z.enum(["pre", "post", "review"]), form: z.enum(["A", "B"]),
  status: z.enum(["in_progress", "submitted"]), items: z.array(z.object({
    item_id: z.string(), prompt: z.string(), options: z.record(z.string(), z.string()),
    answer_key: z.string().optional(), explanation: z.string().optional(),
  })), responses: z.array(z.object({ item_id: z.string(), answer_state: z.enum(["answered", "unknown", "skipped"]),
    response_data: z.object({ value: z.union([z.string(), z.number()]).optional() }), score: z.number().optional(),
  })),
});

const ms = z.number().int().min(0).max(99_999_999);
export const eventKinds = ["branch", "food_selection", "hint", "card_open", "card_close", "audio_replay", "incorrect_pair", "retry", "distractor",
  "badge", "activity_complete", "play", "pause", "seek", "skip", "replay", "watched_span", "wish", "travel_expectation", "visit"] as const;
export const researchEvent = z.strictObject({ id: z.uuid(), kind: z.enum(eventKinds), target_id: stableId,
  data: z.strictObject({ value_id: stableId.optional(), other_id: stableId.optional(), reason_id: stableId.optional(),
    from_ms: ms.optional(), to_ms: ms.optional(), duration_ms: ms.optional(), media_duration_ms: ms.optional() }),
});

export const researchRequest = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("begin"), kind: z.enum(["pre", "post", "review"]), attempt: z.uuid() }),
  z.strictObject({ action: z.literal("answer"), assessment: z.uuid(), item: z.string().regex(/^(K[1-4]|[CP][1-3]|A[1-4])$/),
    event: z.uuid(), state: z.enum(["answered", "unknown", "skipped"]), answer: z.union([stableId, z.number().int().min(1).max(5)]).nullish() }),
  z.strictObject({ action: z.literal("submit"), assessment: z.uuid() }),
  z.strictObject({ action: z.literal("events"), playerId: z.uuid(), session: z.uuid(), items: z.array(researchEvent).min(1).max(32) }),
]);
