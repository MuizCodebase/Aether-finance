// Motion is an enhancement, never a requirement. If the system asks for less,
// every animated thing in the app renders its final state immediately.
export function prefersReducedMotion() {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
