import { useEffect, useState } from "react";
import { prefersReducedMotion } from "./prefersReducedMotion";

// Returns true one frame after mount. CSS can't stagger on its own without
// knowing when to start, so we flip a flag and let transitions run from there.
// Under reduced motion there is nothing to start: it is true immediately.
export function useMounted() {
  const [mounted, setMounted] = useState(prefersReducedMotion);

  useEffect(() => {
    if (prefersReducedMotion()) return;

    // Two frames: the first paints the "before" state, the second triggers it.
    const frame = requestAnimationFrame(() => requestAnimationFrame(() => setMounted(true)));
    return () => cancelAnimationFrame(frame);
  }, []);

  return mounted;
}