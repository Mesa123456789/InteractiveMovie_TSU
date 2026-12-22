import type { screens } from "@/features/final/content";

/**
 * Art exported from Figma "Final UI" (section 894:3739). Node ids per file: docs/figma/ASSET_MANIFEST.json.
 * Line drawings have a black matte, so they are always shown with a "screen" blend (see app/figma-kit.css).
 */
type Screen = (typeof screens)[number];
export type SceneArt = { src: string; opacity: number; /** Drawn over the whole stage, or only inside the panel. */ on: "stage" | "panel" };

const art = (name: string, opacity: number, on: SceneArt["on"]): SceneArt => ({ src: `/figma/art/${name}.webp`, opacity, on });
const placeArt: Record<string, string> = {
  WANG: "wangfujing", SUMMER: "summer-palace", NANLUO: "hutong", TSINGHUA: "tsinghua", SHICHAHAI: "shichahai",
};

/** Which drawing sits behind each screen, with the opacity measured in Figma ("Decor / …" layers). */
export function sceneArt(id: Screen): SceneArt | undefined {
  const [head, tail] = id.split("_");
  if (placeArt[head]) return tail === "TICKET" ? art(placeArt[head], 0.32, "stage") : tail === "K" ? art(placeArt[head], 0.13, "stage") : undefined;
  if (/^(PRE\d|POST\d|REVIEW)/.test(id) || id === "F03") return art("cloud-scroll", 0.16, "panel");
  switch (id) {
    case "S3": return art("journey-memory", 0.14, "stage");
    case "S5": case "S6": case "RESULT": case "POST_START": case "X2": return art("journey-memory", 0.34, "stage");
    case "C1": case "ST1": case "K_LANG": return art("breakfast", 0.14, "stage");
    case "T01": case "D1": case "L01": case "L02": case "L03": return art("breakfast", 0.14, "panel");
    case "T02": return art("language-scroll", 0.14, "panel");
    case "D5": return art("language-scroll", 0.22, "stage");
    case "K5": case "K_SOC": case "ST2": case "V01": case "V02": return art("lama-temple", 0.14, "stage");
    case "T03": case "E1": case "E2": return art("lama-temple", 0.14, "panel");
    case "E5": return art("lama-temple", 0.22, "stage");
    case "C2": return art("summer-palace", 0.14, "stage");
    case "C3": return art("hutong", 0.14, "stage");
    case "ST3": case "G1": return art("dumpling-kitchen", 0.14, "stage");
    case "G6": return art("dumpling-kitchen", 0.22, "stage");
    case "R5": return art("shichahai", 0.34, "stage");
    case "T04": case "L04": case "L05": case "F01": case "F02": case "G2_FREE": case "G4":
    case "WRAP1": case "WRAP2": case "WRAP3": case "WRAP4": case "WRAP5":
      return art("dumpling-kitchen", 0.14, "panel");
  }
}

export const icon = (name: "tap" | "drag" | "hold" | "fold" | "pinch" | "rotate" | "listen" | "hint" | "speaker-gold" | "speaker-jade") =>
  `/figma/icon/${name}.svg`;

/** Prepared (minced / chopped) ingredients. Order = the food indexes used by trip.filling (0–8). */
export const chopped = [
  "pork-chopped", "cabbage-chopped", "chicken-chopped", "beef-chopped", "shiitake-chopped",
  "chocolate-chopped", "gummy-chopped", "strawberry-chopped", "corn",
].map((name) => `/figma/ingredient/${name}.webp`);

const recipes: Record<string, string> = {
  "0,1": "pork-cabbage", "2,8": "chicken-corn", "3,4": "beef-shiitake",
  "2,5": "chicken-chocolate", "0,6": "pork-gummy", "3,7": "beef-strawberry",
};
/** The recipe Figma has a full picture set for, or undefined for any other mix the player invents. */
export const recipeOf = (filling: readonly number[]) => recipes[[...filling].sort((a, b) => a - b).join(",")];

export type DumplingStage = "filled" | "folded" | "pleated" | "sealed" | "cut";
const stages: DumplingStage[] = ["filled", "folded", "pleated", "sealed", "cut"];
// Closed dough looks the same for these pairs: Figma uses one picture for both.
const sealed: Record<string, string> = {
  "chicken-chocolate": "chicken-corn", "pork-gummy": "pork-cabbage", "beef-strawberry": "beef-shiitake",
};
/** Undefined when the mix has no picture of its own that shows the filling. */
export function dumpling(filling: readonly number[], stage: DumplingStage) {
  const recipe = recipeOf(filling);
  if (stage === "sealed") return `/figma/dumpling/${sealed[recipe] ?? recipe ?? "pork-cabbage"}-4-sealed.webp`;
  return recipe && `/figma/dumpling/${recipe}-${stages.indexOf(stage) + 1}-${stage}.webp`;
}
export const emptyWrapper = "/figma/dumpling/wrapper-empty.webp";
