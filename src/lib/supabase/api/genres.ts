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

// The genres of some artists, most common first. For the genre chips on artist and album pages.
export async function getGenresForArtists(artistIds: string[], limit = 5): Promise<string[]> {
    const ids = Array.from(new Set(artistIds.filter(Boolean)));
    if (ids.length === 0) return [];

    const { data, error } = await supabase.rpc("get_genres_for_artists", { p_artist_ids: ids, p_limit: limit });
    if (error) {
        console.error("Failed to load genres:", error);
        return [];
    }
    return data ?? [];
}
