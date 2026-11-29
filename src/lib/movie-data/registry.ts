import { z } from "zod";
import { breakfastContract, breakfastTargets, responseContracts, type InteractionType } from "./contracts";

type Outcome = { resultData?: Record<string, unknown>; selectedOptionId?: string; isCorrect?: boolean };
type Location = { episodeId: string; shots: Readonly<Record<string, string>> };

export function defineInteraction<T extends z.ZodType<Record<string, unknown>>>(
  type: InteractionType, location: Location, schema: T, resolve: (value: z.infer<T>) => Outcome | null,
) {
  return {
    type, schema, episodeId: location.episodeId,
    validate(sceneId: string, input: unknown) {
      if (!Object.hasOwn(location.shots, sceneId)) return null;
      const parsed = schema.safeParse(input);
      if (!parsed.success) return null;
      const outcome = resolve(parsed.data);
      return outcome && { type, episodeId: location.episodeId, shotId: location.shots[sceneId], data: parsed.data, ...outcome };
    },
  };
}

function choice(location: Location, options: readonly { id: string; next: string }[]) {
  return defineInteraction("single_choice", location, responseContracts.single_choice, ({ selected_option_id }) => {
    const option = options.find(({ id }) => id === selected_option_id);
    return option ? { selectedOptionId: option.id, resultData: { next_scene_id: option.next } } : null;
  });
}

// Archived identifiers and rules for muay-v2.1, checked against the live game in tests.
const breakfastOptions = [["youtiao", "jiaoquan", "cucumber"], ["tofu", "soy", "chaogan"], ["jianbing", "noodles", "luzhu"]];
const traditionalMeal = ["youtiao", "tofu", "jianbing"];
const prayerOptions = new Set(["study", "work", "finances", "love", "family", "health", "travel", "personal-growth", "peace-of-mind"]);
const sentenceAnswer = ["i", "want", "portion", "dumplings"];
const sentenceTokens = new Set([...sentenceAnswer, "noodles", "no"]);

const muayV21 = {
  c1: { 1: choice({ episodeId: "1", shots: { s1: "s1/SC02/4A" } }, [
    { id: "enter-dumpling-shop", next: "s2" }, { id: "return-to-dorm", next: "s1b" },
  ]) },
  c2: { 1: choice({ episodeId: "4", shots: { s4: "s4/SC04/7A" } }, [
    { id: "wangfujing", next: "s5a" }, { id: "summer-palace", next: "s5b" },
  ]) },
  c3: { 1: choice({ episodeId: "5", shots: { s5a: "s5a/SC04/3B", s5b: "s5b/SC04/5B" } }, [
    { id: "nanluoguxiang", next: "s6a" }, { id: "tsinghua", next: "s6b" },
  ]) },
  g1: { 1: defineInteraction("matching", { episodeId: "2", shots: { s2: "s2/SC03/6A" } }, breakfastContract, ({ matches, submission }) => {
    if (matches.length !== breakfastTargets.length) return null;
    const food = breakfastTargets.map((target) => matches.find(({ target_id }) => target_id === target)?.item_id);
    if (!breakfastOptions.every((options, i) => options.some((id) => id === food[i]))) return null;
    const traditional = traditionalMeal.every((id, i) => id === food[i]);
    return { resultData: { breakfast: traditional ? "traditional" : "alternative",
      ...(submission === "final" ? { next_scene_id: traditional ? "s3a" : "s3b" } : {}) } };
  }) },
  g2: { 1: defineInteraction("single_choice", { episodeId: "3", shots: { temple: "temple/SC04/5A" } }, responseContracts.single_choice,
    ({ selected_option_id }) => prayerOptions.has(selected_option_id)
      ? { selectedOptionId: selected_option_id, resultData: { blessing_id: selected_option_id } } : null) },
  g3: { 1: defineInteraction("sentence_arrangement", { episodeId: "6", shots: { shared: "shared/SC06/3A" } }, responseContracts.sentence_arrangement,
    ({ submitted_order }) => {
      if (submitted_order.length !== sentenceAnswer.length || !submitted_order.every((id) => sentenceTokens.has(id))) return null;
      const kept = submitted_order.map((id, index) => id === sentenceAnswer[index] ? id : null);
      return { isCorrect: kept.every(Boolean), resultData: { kept_slots: kept } };
    }) },
};

type ActiveInteractions = typeof muayV21;
export type ResponseVersions = {
  [Id in keyof ActiveInteractions]: {
    [Version in keyof ActiveInteractions[Id]]: ActiveInteractions[Id][Version] extends { schema: infer Schema extends z.ZodType }
      ? z.infer<Schema> & Record<string, unknown> : never;
  };
};

type Definition = ReturnType<typeof defineInteraction>;
type Content = { interactions: Record<string, Record<number, Definition>>; episodes: readonly string[]; entries: ReadonlySet<string> };
const registry: Readonly<Record<string, Content>> = {
  "muay-v2.1": { interactions: muayV21, episodes: ["1", "2", "3", "4", "5", "6"],
    entries: new Set(["s1", "s1b", "s2", "s3a", "s3b", "temple", "s4", "s5a", "s5b", "s6a", "s6b", "shared", "s7", "ending", ...Object.keys(muayV21)]) },
};

export function registeredContent(version: string) {
  return Object.hasOwn(registry, version) ? registry[version] : undefined;
}

export function registeredResponse(version: string, id: string, schemaVersion: number, sceneId: string, data: unknown) {
  const content = registeredContent(version);
  if (!content || !Object.hasOwn(content.interactions, id)) return null;
  return content.interactions[id][schemaVersion]?.validate(sceneId, data) ?? null;
}
