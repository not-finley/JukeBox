// Below this many plays a raw count reads as an empty room, so the UI leaves it out.
export const MIN_VISIBLE_COUNT = 10;

type Count = number | null | undefined;

export const hasEnoughActivity = (count: Count) => (count ?? 0) >= MIN_VISIBLE_COUNT;

export function playsLabel(playCount: Count, recentPlays: Count): string | null {
    if (!hasEnoughActivity(playCount)) return null;
    return recentPlays && recentPlays > 0 ? `${recentPlays} recent · ${playCount} plays` : `${playCount} plays`;
}

export function listenersLabel(count: Count): string | null {
    return hasEnoughActivity(count) ? `${count} listeners` : null;
}

// True while nothing has enough activity to show a count.
export function isEarlyDays(counts: Count[]): boolean {
    return !counts.some(hasEnoughActivity);
}
