import { useCallback, useEffect, useRef, useState } from "react";

export const PROFILE_PAGE_SIZE = 24;

type Cached<T> = { items: T[]; hasMore: boolean };

// Loads a list one page at a time. `resetKey` identifies what is being listed (the user, the filter, the sort).
//
// Changing the key does not blank the screen: the list that was showing stays (`refreshing` is true, so it can be
// dimmed) until the new one arrives. A key that was already loaded is shown at once without asking again, so flipping
// between filters and back is instant. The cache lives as long as the component, so a fresh visit always loads fresh.
export function usePagedList<T>(fetchPage: (offset: number, limit: number) => Promise<T[]>, resetKey: string, pageSize = PROFILE_PAGE_SIZE) {
    const [items, setItems] = useState<T[]>([]);
    const [loading, setLoading] = useState(true); // nothing to show yet
    const [refreshing, setRefreshing] = useState(false); // showing the previous list while the next one loads
    const [loadingMore, setLoadingMore] = useState(false);
    const [hasMore, setHasMore] = useState(false);

    const generation = useRef(0);
    const fetchRef = useRef(fetchPage);
    fetchRef.current = fetchPage;
    const itemsRef = useRef(items);
    itemsRef.current = items;
    const keyRef = useRef(resetKey);
    const cache = useRef(new Map<string, Cached<T>>());

    useEffect(() => {
        const mine = ++generation.current;
        keyRef.current = resetKey;
        setLoadingMore(false);

        const cached = cache.current.get(resetKey);
        if (cached) {
            setItems(cached.items);
            setHasMore(cached.hasMore);
            setLoading(false);
            setRefreshing(false);
            return;
        }

        if (itemsRef.current.length > 0) setRefreshing(true);
        else setLoading(true);

        let cancelled = false;
        fetchRef.current(0, pageSize)
            .then((page) => {
                if (cancelled) return;
                const more = page.length === pageSize;
                cache.current.set(resetKey, { items: page, hasMore: more });
                setItems(page);
                setHasMore(more);
            })
            .catch((error) => console.error("Failed to load list:", error))
            .finally(() => {
                if (cancelled || generation.current !== mine) return;
                setLoading(false);
                setRefreshing(false);
            });
        return () => {
            cancelled = true;
        };
    }, [resetKey, pageSize]);

    const loadMore = useCallback(async () => {
        if (loading || refreshing || loadingMore || !hasMore) return;
        const mine = generation.current;
        const key = keyRef.current;
        setLoadingMore(true);
        try {
            const page = await fetchRef.current(itemsRef.current.length, pageSize);
            if (generation.current !== mine) return;
            const combined = [...itemsRef.current, ...page];
            const more = page.length === pageSize;
            cache.current.set(key, { items: combined, hasMore: more });
            setItems(combined);
            setHasMore(more);
        } catch (error) {
            console.error("Failed to load more:", error);
        } finally {
            if (generation.current === mine) setLoadingMore(false);
        }
    }, [loading, refreshing, loadingMore, hasMore, pageSize]);

    return { items, loading, refreshing, loadingMore, hasMore, loadMore };
}
