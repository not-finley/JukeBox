import { supabase } from "@/lib/supabaseClient";
import { getArtistGenres, getSpotifyToken } from "@/lib/integrations/spotify";

// Artists already tried this session, so one that Spotify lists no genres for isn't asked about again on every page.
const tried = new Set<string>();

// Saves Spotify's genres for artists that have none. Call it without waiting: it never throws and never holds up what the person is doing.
export async function saveGenresForArtists(artistIds: string[]): Promise<void> {
    try {
        const ids = Array.from(new Set(artistIds.filter(Boolean))).filter((id) => !tried.has(id));
        if (ids.length === 0) return;
        ids.forEach((id) => tried.add(id));

        const { data, error } = await supabase.from("artist_genres").select("artist_id").in("artist_id", ids);
        if (error) throw error;
        const done = new Set((data ?? []).map((row) => row.artist_id));
        const missing = ids.filter((id) => !done.has(id));
        if (missing.length === 0) return;

        const genres = await getArtistGenres(missing, await getSpotifyToken());
        for (const [artistId, names] of genres) {
            if (names.length === 0) continue;
            const { error: saveError } = await supabase.rpc("set_artist_genres", { p_artist_id: artistId, p_genres: names });
            if (saveError) console.error("Could not save genres for", artistId, saveError);
        }
    } catch (error) {
        console.error("Could not save artist genres:", error);
    }
}
