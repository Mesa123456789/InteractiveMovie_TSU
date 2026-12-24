/**
 * Shared motion tokens. Keep in sync with the CSS custom properties in src/app/motion.css.
 * See docs/ANIMATION_GUIDELINES.md for which token belongs to which kind of component.
 */
export const timing = { feedback: 0.15, ui: 0.28, panel: 0.46, cinema: 0.88, ambient: 22 };
/**
 * Motion system (round 2). Seconds. micro 100–200 ms · button/hover 150–250 · card 250–400 · modal/dialogue 300–500
 * · page 400–700 · special reveal 800–1500 · completion 1500–2500 (always skippable by the next action).
 */
export const duration = { micro: timing.feedback, button: 0.2, exit: 0.18, card: 0.32, dialogue: 0.42, page: 0.55, reveal: 1.1, completion: 2 };
export const springs = {
  /** Drag & drop settle, card snaps into a slot. */
  snap: { type: "spring", stiffness: 520, damping: 34, mass: 0.7 },
  /** Panels, dialogue boxes. */
  soft: { type: "spring", stiffness: 260, damping: 30, mass: 0.9 },
  /** Reward pop (badge, sparkle burst). */
  pop: { type: "spring", stiffness: 380, damping: 18, mass: 0.6 },
} as const;
export const staggerStep = { tight: 0.04, normal: 0.06, cinematic: 0.09 };
export const travelSeconds = 0.7;
export const travelEase = [0.35, 0, 0.25, 1] as const;
export const ease = [0.22, 1, 0.36, 1] as const;
export const cinemaEase = [0.35, 0, 0.25, 1] as const;
export const spring = { type: "spring", stiffness: 260, damping: 28, mass: 0.82 } as const;
export const rise = { hidden: { opacity: 0, y: 14 }, visible: { opacity: 1, y: 0 } };
export const stagger = { hidden: {}, visible: { transition: { staggerChildren: 0.055 } } };

/** Subtle scale used by hoverable cards (episode cards, choice cards). */
export const cardHover = { scale: 1.03, y: -2 } as const;

/** True when the browser asks for reduced motion. GSAP timelines use it to jump to their end state. */
export function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
