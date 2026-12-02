import { useCallback, useEffect, useRef, useState } from "react";

export const PROFILE_PAGE_SIZE = 24;

// Loads a list one page at a time. `resetKey` identifies what is being listed (the user, the filter, the sort):
// when it changes the list starts over, and a slow answer for the old key is ignored.
export function usePagedList<T>(fetchPage: (offset: number, limit: number) => Promise<T[]>, resetKey: string, pageSize = PROFILE_PAGE_SIZE) {
    const [items, setItems] = useState<T[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [hasMore, setHasMore] = useState(false);

    const generation = useRef(0);
    const fetchRef = useRef(fetchPage);
    fetchRef.current = fetchPage;

    useEffect(() => {
        const mine = ++generation.current;
        let cancelled = false;
        setItems([]);
        setHasMore(false);
        setLoading(true);
        fetchRef.current(0, pageSize)
            .then((page) => {
                if (cancelled) return;
                setItems(page);
                setHasMore(page.length === pageSize);
            })
            .catch((error) => console.error("Failed to load list:", error))
            .finally(() => {
                if (!cancelled && generation.current === mine) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [resetKey, pageSize]);

    const loadMore = useCallback(async () => {
        if (loading || loadingMore || !hasMore) return;
        const mine = generation.current;
        setLoadingMore(true);
        try {
            const page = await fetchRef.current(items.length, pageSize);
            if (generation.current !== mine) return;
            setItems((current) => [...current, ...page]);
            setHasMore(page.length === pageSize);
        } catch (error) {
            console.error("Failed to load more:", error);
        } finally {
            if (generation.current === mine) setLoadingMore(false);
        }
    }, [loading, loadingMore, hasMore, items.length, pageSize]);

    return { items, loading, loadingMore, hasMore, loadMore };
}
