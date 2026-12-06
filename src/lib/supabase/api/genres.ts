import { supabase } from "@/lib/supabaseClient";

export interface UserTaste {
    total: number;
    with_genre: number;
    genres: { name: string; listens: number }[];
    artists: { artist_id: string; name: string; image_url: string | null; listens: number }[];
}

export interface GenreOverview {
    name: string | null;
    artist_count: number;
    artists: { artist_id: string; name: string; image_url: string | null; listens: number }[];
    albums: { album_id: string; title: string; album_cover_url: string | null; artists: string | null; listens: number }[];
}

export async function getUserTaste(userId: string): Promise<UserTaste | null> {
    const { data, error } = await supabase.rpc("get_user_taste", { p_user_id: userId });
    if (error) {
        console.error("Failed to load taste:", error);
        return null;
    }
    return data as unknown as UserTaste;
}

export async function getGenreOverview(genre: string): Promise<GenreOverview | null> {
    const { data, error } = await supabase.rpc("get_genre_overview", { p_genre: genre });
    if (error) {
        console.error("Failed to load genre:", error);
        return null;
    }
    return data as unknown as GenreOverview;
}

// The genres of some artists, most common first. For the genre chips on album pages.
export async function getGenresForArtists(artistIds: string[], limit = 5): Promise<string[]> {
    const ids = Array.from(new Set(artistIds.filter(Boolean)));
    if (ids.length === 0) return [];

    const { data, error } = await supabase.from("artist_genres").select("genres(name)").in("artist_id", ids);
    if (error) {
        console.error("Failed to load genres:", error);
        return [];
    }

    const counts = new Map<string, number>();
    for (const row of data ?? []) {
        const name = (row.genres as { name: string } | null)?.name;
        if (name) counts.set(name, (counts.get(name) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, limit).map(([name]) => name);
}
