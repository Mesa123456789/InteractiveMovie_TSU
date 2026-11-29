import { describe, expect, it } from "vitest";
import { choices } from "@/data/choices";
import { foodCategories } from "@/data/foods";
import { prayers } from "@/data/prayers";
import { answer, words } from "@/data/sentences";
import { taste, checkSentence } from "@/engine/minigames";
import { lastShot } from "@/engine/scene-resolver";
import { breakfastTargets, contentVersion, movieEventContract, responseContracts } from "@/lib/movie-data/contracts";
import { registeredResponse } from "@/lib/movie-data/registry";
import { databaseEvent } from "@/lib/movie-data/server";

describe("versioned movie response registry", () => {
  it("preserves every choice route, including both Choice 3 freeze frames", () => {
    for (const [id, scene] of [["c1", "s1"], ["c2", "s4"], ["c3", "s5a"], ["c3", "s5b"]] as const) {
      for (const option of choices[id].options) {
        expect(registeredResponse(contentVersion, id, 1, scene, { selected_option_id: option.id })).toMatchObject({
          shotId: lastShot(scene).id, selectedOptionId: option.id, resultData: { next_scene_id: option.next },
        });
      }
    }
  });

  it("matches breakfast outcomes across all 27 combinations and identifies final branches", () => {
    for (const side of foodCategories[0].foods) for (const soup of foodCategories[1].foods) for (const main of foodCategories[2].foods) {
      const food = [side.id, soup.id, main.id];
      const matches = food.map((item_id, index) => ({ item_id, target_id: breakfastTargets[index] }));
      const breakfast = taste(food);
      const trial = registeredResponse(contentVersion, "g1", 1, "s2", { matches, submission: "trial" });
      const final = registeredResponse(contentVersion, "g1", 1, "s2", { matches, submission: "final" });
      expect(trial?.resultData).toEqual({ breakfast });
      expect(final?.resultData).toEqual({ breakfast, next_scene_id: breakfast === "traditional" ? "s3a" : "s3b" });
      expect(final?.isCorrect).toBeUndefined();
    }
  });

  it("stores a blessing without correctness and preserves both sentence outcomes", () => {
    for (const prayer of prayers) {
      const response = registeredResponse(contentVersion, "g2", 1, "temple", { selected_option_id: prayer.id });
      expect(response?.resultData).toEqual({ blessing_id: prayer.id });
      expect(response?.isCorrect).toBeUndefined();
    }
    for (const submitted_order of [[...answer], words.slice(0, 4).map((word) => word.id)]) {
      const result = checkSentence(submitted_order);
      expect(registeredResponse(contentVersion, "g3", 1, "shared", { submitted_order })).toMatchObject({
        isCorrect: result?.correct, resultData: { kept_slots: result?.slots }, data: { submitted_order },
      });
    }
  });

  it("rejects wrong versions, scenes, unknown identifiers, and injected result fields", () => {
    const payload = { selected_option_id: choices.c1.options[0].id };
    expect(registeredResponse("future", "c1", 1, "s1", payload)).toBeNull();
    expect(registeredResponse(contentVersion, "c1", 2, "s1", payload)).toBeNull();
    expect(registeredResponse(contentVersion, "c1", 1, "s4", payload)).toBeNull();
    expect(registeredResponse(contentVersion, "c1", 1, "s1", { selected_option_id: "invalid" })).toBeNull();
    expect(registeredResponse(contentVersion, "c1", 1, "s1", { ...payload, is_correct: true })).toBeNull();
    expect(registeredResponse(contentVersion, "g3", 1, "shared", { submitted_order: ["i", "i", "portion", "dumplings"] })).toBeNull();
  });

  it("validates extensible contracts without registering fictional movie interactions", () => {
    expect(responseContracts.multiple_choice.safeParse({ selected_option_ids: ["option-a", "option-b"] }).success).toBe(true);
    expect(responseContracts.multiple_choice.safeParse({ selected_option_ids: ["option-a", "option-a"] }).success).toBe(false);
    expect(responseContracts.ordering.safeParse({ submitted_order: ["step-b", "step-a"] }).success).toBe(true);
    expect(responseContracts.free_text.safeParse({ text: "   " }).success).toBe(false);
  });

  it("derives query fields from the registry and rejects invalid completion IDs", () => {
    const event = movieEventContract.parse({ kind: "response", interactionId: "c3", sceneId: "s5b", responseSchemaVersion: 1,
      responseData: { selected_option_id: "tsinghua" }, clientEventId: "b4209c9e-c86e-465a-9dc4-e480e6b05ccd",
      occurredAt: "2026-11-29T02:30:00.000Z", session: { id: "45ede66d-3cb7-438c-961c-93c9d28d51fd",
        contentVersion, mode: "main", entryId: "s1", startedAt: "2026-11-29T02:00:00.000Z" } });
    expect(databaseEvent(event)).toMatchObject({ episode_id: "5", shot_id: "s5b/SC04/5B", interaction_type: "single_choice" });
    expect(databaseEvent({ kind: "complete", session: event.session, clientEventId: event.clientEventId,
      occurredAt: event.occurredAt, episodeIds: ["7"] })).toBeNull();
  });
});
