import { z } from "zod";

export const genderOptions = {
  female: "Female",
  male: "Male",
  other: "Other",
  undisclosed: "Prefer not to say",
};

export const maxNameLength = 80;
export const avatarOptions = { gold: "Gold", jade: "Jade", ivory: "Ivory" } as const;
export const gameplayProfileSchema = z.object({
  display_name: z.string().trim().min(1, "Enter a nickname.").max(maxNameLength, "Use 80 characters or fewer."),
  avatar_id: z.enum(Object.keys(avatarOptions) as (keyof typeof avatarOptions)[], { error: "Choose an avatar." }),
});

export function parseProfile(form: FormData) {
  return gameplayProfileSchema.safeParse({ display_name: form.get("display_name"), avatar_id: form.get("avatar_id") });
}
