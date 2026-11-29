import { describe, expect, it } from "vitest";
import { parseProfile } from "@/lib/auth/profile-schema";
import { demographics } from "@/lib/research/contracts";

function onboarding(avatar: string, displayName = "  หมวย Mei 小梅  ") {
  const form = new FormData();
  form.set("display_name", displayName);
  form.set("avatar_id", avatar);
  return parseProfile(form);
}

describe("player profile validation", () => {
  it("trims nicknames and preserves stable option values", () => {
    expect(onboarding("jade")).toMatchObject({ success: true, data: {
      display_name: "หมวย Mei 小梅", avatar_id: "jade",
    } });
  });

  it("rejects empty names and unknown avatars", () => {
    expect(onboarding("gold", " ").success).toBe(false);
    expect(onboarding("Green").success).toBe(false);
  });

  it("validates exact study codes and permits optional gender", () => {
    expect(demographics.safeParse({ age_group: "15_17", china_visits: "2_3", chinese_study: "under_1" }).success).toBe(true);
    expect(demographics.safeParse({ age_group: "18_22", china_visits: "multiple", chinese_study: "1_3" }).success).toBe(false);
  });
});
