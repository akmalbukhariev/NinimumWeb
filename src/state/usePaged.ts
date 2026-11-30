import { useCallback, useEffect, useRef, useState } from 'react';
import type { ApiResult } from '../api/client';

/**
 * Pages of 20 from the server; the next page loads when the sentinel comes near the screen
 * (and by the "Yana ko‘rsatish" button). `key` restarts the list when the filters change.
 */
export function usePaged<T>(load: (offset: number) => Promise<ApiResult<T[]>>, key: string, pageSize = 20) {
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const busy = useRef(false);
  const gen = useRef(0);
  const loadRef = useRef(load);
  loadRef.current = load;

  const more = useCallback(async (reset = false) => {
    if (busy.current && !reset) return;
    const g = reset ? ++gen.current : gen.current;
    busy.current = true;
    setLoading(true);
    const offset = reset ? 0 : itemsRef.current.length;
    const r = await loadRef.current(offset);
    if (g !== gen.current) return;
    busy.current = false;
    setLoading(false);
    if (!r.ok) { setError(r.message ?? r.code); return; }
    setError(null);
    const page = r.data ?? [];
    setItems((old) => (reset ? page : [...old, ...page]));
    setDone(page.length < pageSize);
  }, [pageSize]);

  const itemsRef = useRef<T[]>([]);
  itemsRef.current = items;

  useEffect(() => { setItems([]); setDone(false); itemsRef.current = []; more(true); }, [key, more]);

  const sentinel = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver((e) => { if (e[0].isIntersecting && !done && !busy.current) more(); }, { rootMargin: '600px' });
    io.observe(el);
    return () => io.disconnect();
  }, [done, more, items.length]);

  return { items, setItems, loading, done, error, more: () => more(), reload: () => more(true), sentinel };
}
