import { useSyncExternalStore } from "react";

const query = "(prefers-reduced-motion: reduce)";

function subscribe(onChange: () => void) {
  const media = window.matchMedia(query);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

/**
 * Same answer as motion's `useReducedMotion`, except that the first (hydration) render always says `false`,
 * like the server does. Without that, a device with reduced motion on renders different `style`/`tabindex`
 * attributes from the server HTML and React reports a hydration mismatch.
 */
export function useReducedMotion() {
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false);
}
