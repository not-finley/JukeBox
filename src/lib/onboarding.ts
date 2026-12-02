const NEW_ACCOUNT_WINDOW_MS = 10 * 60 * 1000;

export const welcomeDoneKey = (userId: string) => `jukebox_welcome_done_${userId}`;

// An account made in the last few minutes is new; older accounts signing in via Google are returning users.
export function isNewAccount(createdAt: string | null | undefined, now: number = Date.now()): boolean {
    if (!createdAt) return false;
    const created = new Date(createdAt).getTime();
    return Number.isFinite(created) && now - created >= 0 && now - created < NEW_ACCOUNT_WINDOW_MS;
}

export function hasCompletedWelcome(userId: string): boolean {
    try {
        return localStorage.getItem(welcomeDoneKey(userId)) === "1";
    } catch {
        return false;
    }
}

export function markWelcomeDone(userId: string): void {
    try {
        localStorage.setItem(welcomeDoneKey(userId), "1");
    } catch {
        // Storage can be blocked (private mode); the step is skippable, so nothing else to do.
    }
}

export function shouldShowWelcome(user: { id: string; createdAt: string | null | undefined }, now: number = Date.now()): boolean {
    return isNewAccount(user.createdAt, now) && !hasCompletedWelcome(user.id);
}
