import { useCallback, useEffect, useRef, useState } from "react";

/** Returns `value` only after it has stopped changing for `delay` ms (for search boxes). */
export function useDebouncedValue(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

/**
 * Loads data with `fetcher(signal)` and reloads whenever `deps` change (or `reload()` is called).
 * Older in-flight requests are aborted so a slow response can never overwrite a newer one.
 * `isLoading` is true only for the very first load; later reloads set `isRefreshing`
 * so the previous list stays on screen (dimmed) instead of flashing empty.
 */
export function useApiData(fetcher, deps, initial = []) {
  const [reloadKey, setReloadKey] = useState(0);
  const [result, setResult] = useState({ key: null, data: initial, error: "" });
  const fetcherRef = useRef(fetcher);
  const requestKey = `${JSON.stringify(deps)}#${reloadKey}`;

  useEffect(() => {
    fetcherRef.current = fetcher;
  });

  useEffect(() => {
    const controller = new AbortController();
    fetcherRef.current(controller.signal)
      .then((data) => setResult({ key: requestKey, data, error: "" }))
      .catch((error) => {
        if (error.name !== "AbortError") {
          setResult((current) => ({ ...current, key: requestKey, error: error.message }));
        }
      });
    return () => controller.abort();
  }, [requestKey]);

  const setData = useCallback((update) => {
    setResult((current) => ({
      ...current,
      data: typeof update === "function" ? update(current.data) : update,
    }));
  }, []);

  const reload = useCallback(() => setReloadKey((key) => key + 1), []);

  return {
    data: result.data,
    setData,
    error: result.error,
    isLoading: result.key === null,
    isRefreshing: result.key !== null && result.key !== requestKey,
    reload,
  };
}
