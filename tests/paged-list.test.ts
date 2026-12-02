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

    it("keeps the previous list on screen, marked refreshing, while the next key loads", async () => {
        let releaseNew: (value: number[]) => void = () => {};
        const impl = (key: string) => (key === "a" ? Promise.resolve([1, 2]) : new Promise<number[]>((resolve) => (releaseNew = resolve)));
        const { result, rerender } = renderHook(({ k }) => usePagedList(() => impl(k), k, 3), { initialProps: { k: "a" } });
        await waitFor(() => expect(result.current.items).toEqual([1, 2]));

        rerender({ k: "b" });
        await waitFor(() => expect(result.current.refreshing).toBe(true));
        expect(result.current.items).toEqual([1, 2]);
        expect(result.current.loading).toBe(false);

        await act(async () => releaseNew([7]));
        expect(result.current.items).toEqual([7]);
        expect(result.current.refreshing).toBe(false);
    });

    it("shows a key that was already loaded instantly, without asking again", async () => {
        const fetchPage = vi.fn(async (_offset: number, _limit: number) => [1]);
        const { result, rerender } = renderHook(({ k }) => usePagedList((o, l) => fetchPage(o, l), k, 3), { initialProps: { k: "a" } });
        await waitFor(() => expect(result.current.items).toEqual([1]));
        rerender({ k: "b" });
        await waitFor(() => expect(fetchPage).toHaveBeenCalledTimes(2));
        await waitFor(() => expect(result.current.refreshing).toBe(false));

        rerender({ k: "a" });
        await waitFor(() => expect(result.current.items).toEqual([1]));
        expect(fetchPage).toHaveBeenCalledTimes(2);
        expect(result.current.refreshing).toBe(false);
    });

    it("remembers pages loaded with Show more when you come back to a key", async () => {
        const fetchPage = vi.fn(async (offset: number, limit: number) => (offset === 0 ? rows(0, limit) : rows(offset, 1)));
        const { result, rerender } = renderHook(({ k }) => usePagedList(fetchPage, k, 3), { initialProps: { k: "a" } });
        await waitFor(() => expect(result.current.hasMore).toBe(true));
        await act(async () => {
            await result.current.loadMore();
        });
        rerender({ k: "b" });
        await waitFor(() => expect(result.current.refreshing).toBe(false));
        rerender({ k: "a" });
        await waitFor(() => expect(result.current.items).toEqual([0, 1, 2, 3]));
    });
});
