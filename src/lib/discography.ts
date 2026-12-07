import { getArtistDiscographyFromSpotify, getSpotifyToken } from "@/lib/integrations/spotify";
import type { DiscographyAlbum } from "@/lib/integrations/spotifyApi";

// An artist's full release list from Spotify, newest first. Kept in session storage under the same key the
// discography page uses, so whichever page loads it first saves the other a trip to Spotify.
export async function loadDiscography(artistId: string): Promise<DiscographyAlbum[]> {
    const key = `discog_${artistId}`;
    try {
        const cached = sessionStorage.getItem(key);
        if (cached) return JSON.parse(cached) as DiscographyAlbum[];
    } catch {
        // Storage can be blocked. Carry on without it.
    }

    const discography = await getArtistDiscographyFromSpotify(artistId, await getSpotifyToken());
    const sorted = [...discography].sort((a, b) => new Date(b.release_date).getTime() - new Date(a.release_date).getTime());
    try {
        // An empty list usually means Spotify failed, so it isn't kept.
        if (sorted.length > 0) sessionStorage.setItem(key, JSON.stringify(sorted));
    } catch {
        // Storage full or blocked: not worth failing over.
    }
    return sorted;
}
