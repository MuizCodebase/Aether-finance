import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "./prefersReducedMotion";

// Animate a number toward its target with an ease-out curve: it moves fast at
// first, then settles, which reads as "arriving" rather than "spinning".
// If the target changes mid-flight (a new transaction), it eases from wherever
// the figure currently is, so the number never jumps.
export function useCountUp(target, { duration = 900 } = {}) {
  const [display, setDisplay] = useState(prefersReducedMotion() ? Number(target) || 0 : 0);
  const currentRef = useRef(prefersReducedMotion() ? Number(target) || 0 : 0);
  const frameRef = useRef(0);

  useEffect(() => {
    const to = Number(target) || 0;

    if (prefersReducedMotion()) {
      currentRef.current = to;
      setDisplay(to);
      return;
    }

    const from = currentRef.current;
    if (from === to) return;

    const startedAt = performance.now();

    function tick(now) {
      const progress = Math.min((now - startedAt) / duration, 1);
      // easeOutExpo: 1 - 2^(-10t)
      const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      const next = from + (to - from) * eased;

      currentRef.current = next;
      setDisplay(next);

      if (progress < 1) {
        frameRef.current = requestAnimationFrame(tick);
      } else {
        currentRef.current = to;
        setDisplay(to);
      }
    }

    frameRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameRef.current);
  }, [target, duration]);

  return display;
}