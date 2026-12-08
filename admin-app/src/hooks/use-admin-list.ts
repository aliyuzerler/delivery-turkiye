import { useCallback, useEffect, useRef, useState } from 'react';

import type { Paginated } from '@/services/admin-api';

type UseAdminListOptions = {
  /** How many rows each page asks for; the backend caps at 100. */
  limit?: number;
};

/**
 * A paged admin list: every admin endpoint paginates the same way (#214). `key` carries the active
 * filters; when it changes the list resets to page one and loads it, `loadMore` appends the next
 * page, `refresh` reloads the first page (after an action), and `error` carries the screen's state.
 */
export function useAdminList<T>(key: string, fetchPage: (page: number, limit: number) => Promise<Paginated<T>>, options: UseAdminListOptions = {}) {
  const limit = options.limit ?? 20;
  const fetcherRef = useRef(fetchPage);
  useEffect(() => {
    fetcherRef.current = fetchPage;
  });

  const [items, setItems] = useState<T[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<unknown>(undefined);

  const load = useCallback(
    async (nextPage: number, append: boolean) => {
      if (append) setLoadingMore(true);
      else setLoading(true);
      setError(undefined);
      try {
        const result = await fetcherRef.current(nextPage, limit);
        setItems((current) => (append ? [...current, ...result.items] : result.items));
        setTotal(result.total);
        setPage(result.page);
        setHasMore(result.page < result.totalPages);
      } catch (caught) {
        if (!append) setItems([]);
        setError(caught);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [limit],
  );

  useEffect(() => {
    void load(1, false);
  }, [key, load]);

  const loadMore = useCallback(() => {
    if (!loadingMore && !loading) void load(page + 1, true);
  }, [load, loading, loadingMore, page]);

  const refresh = useCallback(() => {
    void load(1, false);
  }, [load]);

  return { items, total, page, hasMore, loading, loadingMore, error, loadMore, refresh };
}
