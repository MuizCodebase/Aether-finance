import { useCallback, useEffect, useRef, useState } from "react";

// Every screen that loads data has four states: loading, failed, empty and full.
// Collapsing a failure into "empty" tells the person a lie about their own data
// (the ledger looks clear when the server is simply unreachable), so the two are
// kept apart here and every page gets the same behaviour.
export function useResource(load, deps = []) {
  const [data, setData] = useState(null);
  const [state, setState] = useState("loading");
  const [error, setError] = useState("");

  // Keeps the latest loader without making it a dependency, so callers can pass
  // an inline arrow without the effect re-running on every render.
  const loadRef = useRef(load);
  loadRef.current = load;

  const run = useCallback(() => {
    let cancelled = false;
    setState("loading");

    Promise.resolve(loadRef.current())
      .then((result) => {
        if (cancelled) return;
        setData(result);
        setState("ready");
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err?.response?.data?.message || "The server did not answer.");
        setState("failed");
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(run, deps);

  // Apply a local change without refetching (a row edit, a delete).
  const set = useCallback((next) => {
    setData((current) => (typeof next === "function" ? next(current) : next));
  }, []);

  return { data, state, error, reload: run, set };
}
