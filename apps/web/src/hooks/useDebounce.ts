import { useEffect, useState } from "react";

/**
 * Returns a debounced value updated `delay` ms after `value` stops changing.
 * Use for search inputs to avoid firing an API on every keystroke (assessment: 300ms).
 *
 * @example
 * const [q, setQ] = useState("");
 * const debouncedQ = useDebounce(q, 300);
 * useEffect(() => { fetch(`/api?q=${debouncedQ}`); }, [debouncedQ]);
 */
export function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const t = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(t);
  }, [value, delay]);

  return debounced;
}
