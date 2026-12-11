import type { RecommendedAlbum } from "@/lib/supabase/api/recommendations";

// The line under a recommended album: why it is here. Says only what we know.
export function recommendationNote(item: Pick<RecommendedAlbum, "reason" | "fans" | "genre">, seedTitle: string): string {
    if (item.reason === "fans") {
        const fans = item.fans ?? 0;
        if (fans > 0) return `${fans === 1 ? "1 fan" : `${fans} fans`} of ${seedTitle} loved this`;
    }
    return item.genre ? `${item.genre}, like ${seedTitle}` : `Like ${seedTitle}`;
}
