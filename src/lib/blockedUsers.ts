// Who the signed-in user has blocked. Held in one shared store so every review, comment and feed on screen agrees,
// and a block takes effect everywhere at once without refetching.
import { useCallback, useEffect, useSyncExternalStore } from "react";
import { useUserContext } from "@/lib/AuthContext";
import { blockUser, getBlockedIds, unblockUser } from "@/lib/supabase/api";

type State = { userId: string | null; ids: ReadonlySet<string>; loaded: boolean };

const EMPTY: ReadonlySet<string> = new Set();
let state: State = { userId: null, ids: EMPTY, loaded: false };
let loading: string | null = null;
const listeners = new Set<() => void>();

const set = (next: State) => {
    state = next;
    listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
    listeners.add(l);
    return () => listeners.delete(l);
};

async function load(userId: string) {
    if (loading === userId) return;
    loading = userId;
    const ids = await getBlockedIds(userId);
    if (loading !== userId) return; // signed out or switched account meanwhile
    set({ userId, ids: new Set(ids), loaded: true });
}

export function resetBlockedUsers() {
    loading = null;
    set({ userId: null, ids: EMPTY, loaded: false });
}

/** Test hook: put the store in a known state. */
export function setBlockedUsersForTest(userId: string | null, ids: string[]) {
    loading = userId;
    set({ userId, ids: new Set(ids), loaded: true });
}

export function filterBlocked<T>(items: T[], blocked: ReadonlySet<string>, authorOf: (item: T) => string | undefined): T[] {
    if (blocked.size === 0) return items;
    return items.filter((item) => {
        const author = authorOf(item);
        return !author || !blocked.has(author);
    });
}

export function useBlockedUsers() {
    const { user, isAuthenticated } = useUserContext();
    const snapshot = useSyncExternalStore(subscribe, () => state);
    const me = isAuthenticated ? user.accountId : null;

    useEffect(() => {
        if (!me) {
            if (state.userId) resetBlockedUsers();
            return;
        }
        if (state.userId !== me) load(me);
    }, [me]);

    const blocked = me && snapshot.userId === me ? snapshot.ids : EMPTY;

    const block = useCallback(async (id: string) => {
        if (!me) return false;
        const ok = await blockUser(me, id);
        if (ok) set({ userId: me, ids: new Set([...state.ids, id]), loaded: true });
        return ok;
    }, [me]);

    const unblock = useCallback(async (id: string) => {
        if (!me) return false;
        const ok = await unblockUser(me, id);
        if (ok) {
            const next = new Set(state.ids);
            next.delete(id);
            set({ userId: me, ids: next, loaded: true });
        }
        return ok;
    }, [me]);

    return { blocked, isBlocked: (id?: string) => !!id && blocked.has(id), block, unblock, loaded: !!me && snapshot.userId === me && snapshot.loaded };
}
