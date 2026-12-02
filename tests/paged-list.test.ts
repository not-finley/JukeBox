// @vitest-environment jsdom
import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { usePagedList } from "@/hooks/usePagedList";

const rows = (from: number, count: number) => Array.from({ length: count }, (_, i) => from + i);

describe("usePagedList", () => {
    it("loads the first page and offers more when the page was full", async () => {
        const fetchPage = vi.fn(async (offset: number, limit: number) => rows(offset, limit));
        const { result } = renderHook(() => usePagedList(fetchPage, "a", 3));

        expect(result.current.loading).toBe(true);
        await waitFor(() => expect(result.current.loading).toBe(false));
        expect(result.current.items).toEqual([0, 1, 2]);
        expect(result.current.hasMore).toBe(true);
        expect(fetchPage).toHaveBeenCalledWith(0, 3);
    });

    it("stops offering more after a short page, and appends with the right offset", async () => {
        const fetchPage = vi.fn(async (offset: number, limit: number) => (offset === 0 ? rows(0, limit) : rows(offset, 1)));
        const { result } = renderHook(() => usePagedList(fetchPage, "a", 3));
        await waitFor(() => expect(result.current.hasMore).toBe(true));

        await act(async () => {
            await result.current.loadMore();
        });
        expect(fetchPage).toHaveBeenLastCalledWith(3, 3);
        expect(result.current.items).toEqual([0, 1, 2, 3]);
        expect(result.current.hasMore).toBe(false);
    });

    it("shows an empty list (not more) when there is nothing", async () => {
        const { result } = renderHook(() => usePagedList(async () => [], "a", 3));
        await waitFor(() => expect(result.current.loading).toBe(false));
        expect(result.current.items).toEqual([]);
        expect(result.current.hasMore).toBe(false);
    });

    it("starts over when the key changes, and ignores a slow answer for the old key", async () => {
        let releaseOld: (value: number[]) => void = () => {};
        const impl = (key: string) =>
            key === "old" ? new Promise<number[]>((resolve) => (releaseOld = resolve)) : Promise.resolve([9]);

        const { result, rerender } = renderHook(({ k }) => usePagedList(() => impl(k), k, 3), { initialProps: { k: "old" } });
        rerender({ k: "new" });
        await waitFor(() => expect(result.current.items).toEqual([9]));

        await act(async () => releaseOld([1, 2, 3]));
        expect(result.current.items).toEqual([9]);
    });
});
