"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "./api";

/** Fetch an API path, optionally re-polling every `intervalMs` while the tab is visible. */
export function useApi<T>(path: string | null, intervalMs?: number) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    if (!path) return;
    try {
      setData(await api<T>(path));
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [path]);

  useEffect(() => {
    let cancelled = false;
    const run = () => {
      if (!cancelled && document.visibilityState === "visible") void reload();
    };
    const first = setTimeout(run, 0);
    const id = intervalMs ? setInterval(run, intervalMs) : undefined;
    return () => {
      cancelled = true;
      clearTimeout(first);
      if (id) clearInterval(id);
    };
  }, [reload, intervalMs]);

  return { data, setData, error, loading, reload };
}
