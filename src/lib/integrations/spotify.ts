import {SpotifyAlbumWithTracks, SpotifyTrack, SuggestedAlbum } from '@/types';
import { Capacitor } from '@capacitor/core';
import type { ApiAlbum, ApiArtist, ApiPaging, ApiPlaylistItem, ApiSearchResponse, ApiTrack, DiscographyAlbum, PlaylistTrack, SearchResult } from './spotifyApi';

const SPOTIFY_API_BASE_URL = "https://api.spotify.com/v1";

export async function getSpotifyToken(): Promise<string> {
    const now = Date.now();
    const cachedToken = localStorage.getItem("spotify_token");
    const expiry = localStorage.getItem("spotify_token_expiry");
    if (cachedToken && expiry && now < parseInt(expiry) - 300000) {
        return cachedToken;
    }

    // Native webviews have no same-origin /api route; web uses its own origin (works for dev and previews).
    const apiBase = Capacitor.isNativePlatform() ? "https://www.jukeboxd.ca" : "";

    try {
        const response = await fetch(`${apiBase}/api/spotify-token`);
        
        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Server error: ${response.status} - ${errorText}`);
        }

        const data = await response.json();

        if (data && data.access_token) {
            const expiresInMs = (data.expires_in || 3600) * 1000;
            const absoluteExpiry = now + expiresInMs;
            localStorage.setItem("spotify_token", data.access_token);
            localStorage.setItem("spotify_token_expiry", absoluteExpiry.toString());
            return data.access_token;
        }

        throw new Error("Token not found in response");
    } catch (error) {
        console.error("Token Error:", error);
        throw error;
    }
}

function computeMatchScore(query: string, text: string): number {
    if (!text) return 0;

    const q = query.toLowerCase();
    const t = text.toLowerCase();

    // Exact match
    if (q === t) return 1000;

    // Starts with query
    if (t.startsWith(q)) return 600;

    // Contains query
    if (t.includes(q)) return 300;

    // Small similarity bonus for partial overlap
    let score = 0;
    const qWords = q.split(" ");
    qWords.forEach(w => {
        if (w.length > 2 && t.includes(w)) score += 50;
    });

    return score;
}



export async function searchSongInSpotify(query: string, token: string) {
    try {
        const response = await fetch(
            `${SPOTIFY_API_BASE_URL}/search?type=track&q=${encodeURIComponent(query)}`,
            {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );
        const data = await response.json();
        if (data.tracks.items.length > 0) {
            const track = data.tracks.items[0];
            return {
                title: track.name,
                album_cover_url: track.album.images[0]?.url || "",
                songId: track.id,
                spotify_url: track.external_urls.spotify,
                album: track.album.name,
                release_date: track.album.release_date,
                popularity: track.popularity
            };
        }
        return null;
    } catch (error) {
        console.error("Error searching song in Spotify:", error);
        return null;
    }
}

export async function searchSongsInSpotify(query: string, token: string) {
    try {
        const response = await fetch(
            `${SPOTIFY_API_BASE_URL}/search?type=track&q=${encodeURIComponent(query)}`,
            {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );
        const data: ApiSearchResponse = await response.json();
        if (data.tracks?.items?.length) {
            const tracks = data.tracks.items.map((track) => ({
                title: track.name || "",
                album_cover_url: track.album?.images?.[0]?.url || "",
                songId: track.id || "",
                spotify_url: track.external_urls.spotify || "",
                album: track.album?.name || "",
                release_date: track.album?.release_date || "",
                popularity: track.popularity || 0
            }));
            return tracks;
        }
        return [];
    } catch (error) {
        console.error("Error searching song in Spotify:", error);
        return [];
    }
}

export async function searchSpotify(query: string, token: string): Promise<{ sorted: SearchResult[], unsorted: SearchResult[] }> {
    try {
        const response = await fetch(
            `${SPOTIFY_API_BASE_URL}/search?type=track,album,artist&q=${encodeURIComponent(query)}`,
            { headers: { Authorization: `Bearer ${token}` } }
        );

        const data: ApiSearchResponse = await response.json();
        const results: SearchResult[] = [];

        const scoreMatch = (title: string, artistNames: string[] = []) => {
            let score = computeMatchScore(query, title);
            artistNames.forEach(name => {
                score = Math.max(score, computeMatchScore(query, name));
            });
            return score;
        };

        // Tracks
        data.tracks?.items?.forEach((track) => {
            const artists = track.artists?.map((a) => ({ id: a.id, name: a.name })) || [];
            const matchScore = scoreMatch(track.name, artists.map((a) => a.name));

            results.push({
                type: "track",
                id: track.id,
                title: track.name || "",
                album_cover_url: track.album?.images?.[0]?.url || "",
                spotify_url: track.external_urls?.spotify || "",
                album: track.album?.name || "",
                release_date: track.album?.release_date || "",
                popularity: track.popularity || 0,
                explicit: track.explicit || false,
                artists,
                matchScore,
            });
        });

        // Albums
        data.albums?.items?.forEach((album) => {
            const artists = album.artists?.map((a) => ({ id: a.id, name: a.name })) || [];
            const matchScore = scoreMatch(album.name, artists.map((a) => a.name));

            results.push({
                type: "album",
                id: album.id,
                title: album.name || "",
                album_cover_url: album.images?.[0]?.url || "",
                spotify_url: album.external_urls?.spotify || "",
                release_date: album.release_date || "",
                total_tracks: album.total_tracks || 0,
                artists,
                popularity: album.popularity || 0,
                explicit: album.explicit || false,
                matchScore,
            });
        });

        // Artists
        data.artists?.items?.forEach((artist) => {
            const matchScore = scoreMatch(artist.name);

            results.push({
                type: "artist",
                id: artist.id,
                name: artist.name || "",
                image_url: artist.images?.[0]?.url || "",
                spotify_url: artist.external_urls?.spotify || "",
                followers: artist.followers?.total || 0,
                genres: artist.genres || [],
                popularity: artist.popularity || 0,
                matchScore,
            });
        });

        const unsorted = [...results];

        results.sort(
            (a, b) =>
                ((b.matchScore ?? 0) * 0.9 + (b.popularity || 0) * 0.1) -
                ((a.matchScore ?? 0) * 0.9 + (a.popularity || 0) * 0.1)
        );

        return { sorted: results, unsorted: unsorted };
    } catch (err) {
        console.error("Error searching Spotify:", err);
        return { sorted: [], unsorted: [] };
    }
}

export async function searchSpotifyByType(query: string, type: string, token: string): Promise<SearchResult[]> {
    try {
        const response = await fetch(
            `${SPOTIFY_API_BASE_URL}/search?type=${type}&q=${encodeURIComponent(query)}&limit=20`,
            { headers: { Authorization: `Bearer ${token}` } }
        );

        const data: ApiSearchResponse = await response.json();
        const itemsKey = `${type}s` as keyof ApiSearchResponse;
        const rawItems = (data[itemsKey]?.items || []) as (Partial<ApiTrack> & Partial<ApiAlbum> & Partial<ApiArtist> & { id: string })[];

        return rawItems.map((item) => {
            const artists = item.artists?.map((a) => ({ id: a.id, name: a.name })) || [];
            return {
                type: type,
                id: item.id,
                title: item.name || "",
                name: item.name || "",
                album_cover_url: item.images?.[0]?.url || item.album?.images?.[0]?.url || "",
                image_url: item.images?.[0]?.url || item.album?.images?.[0]?.url || "",
                spotify_url: item.external_urls?.spotify || "",
                artists,
                artist: artists[0]?.name || "",
                popularity: item.popularity || 0,
            };
        });
    } catch (err) {
        console.error("Error searching Spotify by type:", err);
        return [];
    }
}


export async function spotifySuggestions(query: string, token: string, type: string = "track"): Promise<{ sorted: SearchResult[], unsorted: SearchResult[] }> {
    try {
        if (!query) return { sorted: [], unsorted: [] };

        // Fetch only the specific type requested to save bandwidth and keep suggestions aligned
        const response = await fetch(
            `${SPOTIFY_API_BASE_URL}/search?type=${type}&q=${encodeURIComponent(query)}&limit=10`,
            { headers: { Authorization: `Bearer ${token}` } }
        );

        const data: ApiSearchResponse = await response.json();
        const results: SearchResult[] = [];

        // Helper to score results
        const getBaseScore = (name: string) => {
            return computeMatchScore(query.toLowerCase(), name.toLowerCase());
        };

        if (type === "track") {
            data.tracks?.items?.forEach((track) => {
                results.push({
                    type: "track",
                    id: track.id,
                    title: track.name,
                    name: track.name,
                    image_url: track.album?.images?.[0]?.url || "", 
                    artists: track.artists?.map((a) => ({ id: a.id, name: a.name })),
                    popularity: track.popularity || 0,
                    matchScore: getBaseScore(track.name),
                });
            });
        } else if (type === "album") {
            data.albums?.items?.forEach((album) => {
                results.push({
                    type: "album",
                    id: album.id,
                    title: album.name,
                    name: album.name,
                    image_url: album.images?.[0]?.url || "", 
                    artists: album.artists?.map((a) => ({ id: a.id, name: a.name })),
                    matchScore: getBaseScore(album.name),
                });
            });
        } else if (type === "artist") {
            data.artists?.items?.forEach((artist) => {
                results.push({
                    type: "artist",
                    id: artist.id,
                    name: artist.name,
                    title: artist.name,
                    image_url: artist.images?.[0]?.url || "",
                    popularity: artist.popularity || 0,
                    matchScore: getBaseScore(artist.name),
                });
            });
        }

        const unsorted = [...results];

        // FINAL SORTING LOGIC
        const sorted = results.sort((a, b) => {
            if (Math.abs((b.matchScore ?? 0) - (a.matchScore ?? 0)) > 0.1) {
                return (b.matchScore ?? 0) - (a.matchScore ?? 0);
            }
            return (b.popularity || 0) - (a.popularity || 0);
        });

        return { sorted: sorted.slice(0, 5), unsorted };
    } catch (err) {
        console.error("Error in spotifySuggestions:", err);
        return { sorted: [], unsorted: [] };
    }
}

export async function SpotifyTrackById(songId: string, token: string) {
    try {
        const response = await fetch(
            `${SPOTIFY_API_BASE_URL}/tracks/${songId}`,
            {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );
        const data: ApiTrack = await response.json();
        if (data) {
            const track = data;

            return {
                title: track.name,
                album_cover_url: track.album.images[0]?.url || "",
                songId: track.id,
                spotify_url: track.external_urls.spotify,
                album_name: track.album.name,
                album: track.album,
                release_date: track.album.release_date,
                popularity: track.popularity,
                artists: track.artists,
                isrc: track.external_ids?.isrc || "",
                track_number: track.track_number
            };
        }
        return null
    } catch (error) {
        console.error("Error searching song in Spotify:", error);
        return null
    }
}

export async function SpotifyArtistById(artistId: string, token: string) {
    try {
        // Fetch artist details
        const response = await fetch(
            `${SPOTIFY_API_BASE_URL}/artists/${artistId}`,
            {
                headers: { Authorization: `Bearer ${token}` },
            }
        );

        // Fetch top tracks
        const albumsResponse = await fetch(
            `${SPOTIFY_API_BASE_URL}/artists/${artistId}/albums?include_groups=album&limit=5`,
            {
                headers: { Authorization: `Bearer ${token}` },
            }
        );

        const data: ApiArtist = await response.json();
        const albumsData: ApiPaging<ApiAlbum> = await albumsResponse.json();

        if (data) {
            const artist = data;

            return {
                id: artist.id,
                name: artist.name,
                followers: artist.followers,
                genres: artist.genres,
                external_urls: artist.external_urls,
                images: artist.images,
                albums: albumsData.items
            };
        }

        return null;
    } catch (error) {
        console.error("Error fetching artist from Spotify:", error);
        return null;
    }
}


export async function SpotifyAlbumById(
    albumId: string,
    token: string
): Promise<SpotifyAlbumWithTracks | null> {
    try {
        const response = await fetch(`${SPOTIFY_API_BASE_URL}/albums/${albumId}`, {
            headers: { Authorization: `Bearer ${token}` },
        });

        if (!response.ok) return null;
        const album: ApiAlbum & { tracks: ApiPaging<ApiTrack> & { items: ApiTrack[] } } = await response.json();

        // 1. Accumulate ALL track objects (handling pagination)
        let allTrackItems = [...album.tracks.items];
        let nextUrl: string | null | undefined = album.tracks.next;

        while (nextUrl) {
            const nextResponse = await fetch(nextUrl, {
                headers: { Authorization: `Bearer ${token}` },
            });
            if (!nextResponse.ok) break;
            const nextData: ApiPaging<ApiTrack> & { items: ApiTrack[] } = await nextResponse.json();
            allTrackItems = [...allTrackItems, ...nextData.items];
            nextUrl = nextData.next;
        }

        const allTrackIds = allTrackItems.map((t) => t.id);
        const fullTracks: SpotifyTrack[] = [];

        // 2. Fetch "Full Track Objects" in chunks of 50
        for (let i = 0; i < allTrackIds.length; i += 50) {
            const chunk = allTrackIds.slice(i, i + 50).join(',');
            const tracksResponse = await fetch(`${SPOTIFY_API_BASE_URL}/tracks?ids=${chunk}`, {
                headers: { Authorization: `Bearer ${token}` },
            });

            if (tracksResponse.ok) {
                const fullTracksData: { tracks: ApiTrack[] } = await tracksResponse.json();
                const mappedTracks = fullTracksData.tracks.map((s) => ({
                    id: s.id,
                    name: s.name,
                    external_urls: { spotify: s.external_urls.spotify },
                    popularity: s.popularity ?? 0,
                    external_ids: { isrc: s.external_ids?.isrc || "" },
                    artists: s.artists.map((a) => ({
                        id: a.id,
                        name: a.name,
                        external_urls: a.external_urls,
                    })),
                    track_number: s.track_number
                }));
                fullTracks.push(...mappedTracks);
            }
        }

        // 3. Construct the final result with ALL tracks
        const result: SpotifyAlbumWithTracks = {
            id: album.id,
            name: album.name,
            album_type: album.album_type,
            external_urls: album.external_urls,
            images: album.images ?? [],
            release_date: album.release_date,
            total_tracks: album.total_tracks,
            artists: album.artists.map((a) => ({
                id: a.id,
                name: a.name,
                external_urls: a.external_urls,
            })),
            tracks: {
                ...album.tracks,
                items: fullTracks,
            },
        };

        return result;
    } catch (error) {
        console.error("Error fetching album from Spotify:", error);
        return null;
    }
}

export async function getArtistDiscographyFromSpotify(
    artistId: string,
    token: string
): Promise<DiscographyAlbum[]> {
    try {
        const albums: ApiAlbum[] = [];
        let nextUrl: string | null =
            `${SPOTIFY_API_BASE_URL}/artists/${artistId}/albums?include_groups=album,single&limit=50`;

        while (nextUrl) {
            const response = await fetch(nextUrl, {
                headers: { Authorization: `Bearer ${token}` },
            });
            const data: ApiPaging<ApiAlbum> = await response.json();
            if (data.items?.length) albums.push(...data.items);
            nextUrl = data.next ?? null;
        }

        // Deduplicate and return ONLY the basic info
        return Array.from(new Map(albums.map(a => [a.id, a])).values()).map(full => ({
            albumId: full.id,
            title: full.name,
            spotify_url: full.external_urls?.spotify ?? "",
            album_cover_url: full.images?.[0]?.url ?? "",
            release_date: full.release_date,
            artists: full.artists,
            album_type: full.album_type,
            tracks: [], 
            isLoaded: false 
        }));
    } catch (error) {
        console.error("Error:", error);
        return [];
    }
}

export async function getArtistDiscographySuggestions(
    artistId: string, 
    currentAlbumId: string, 
    limit: number = 4
): Promise<SuggestedAlbum[]> {
    try {
        const token = await getSpotifyToken();
        const resp = await fetch(`https://api.spotify.com/v1/artists/${artistId}/albums?include_groups=album&limit=20`, {
            headers: { Authorization: `Bearer ${token}` }
        });
        const data: ApiPaging<ApiAlbum> = await resp.json();

        const albums: SuggestedAlbum[] = (data.items || [])
            .filter((a) => a.id !== currentAlbumId)
            .map((a) => ({
                id: a.id,
                title: a.name,
                artist_name: a.artists[0]?.name || "",
                album_cover_url: a.images[0]?.url || ""
            }));

        return albums.sort(() => Math.random() - 0.5).slice(0, limit);
    } catch {
        return [];
    }
}

export const getSpotifyPlaylistTracks = async (playlistId: string, token: string): Promise<PlaylistTrack[]> => {
    let allTracks: PlaylistTrack[] = [];
    // Start with the initial URL
    let nextUrl: string | null = `https://api.spotify.com/v1/playlists/${playlistId}/tracks`;

    while (nextUrl) {
        const response = await fetch(nextUrl, {
            headers: { Authorization: `Bearer ${token}` }
        });

        if (!response.ok) throw new Error("Failed to fetch Spotify playlist page");
        
        const data: { items: ApiPlaylistItem[]; next: string | null } = await response.json();
        
        const tracks = data.items
            .filter((item): item is { track: ApiTrack } => !!item.track)
            .map((item) => ({
                ...item.track,
                title: item.track.name,
                songId: item.track.id, 
                album_cover_url: item.track.album?.images[0]?.url,
                spotify_url: item.track.external_urls?.spotify,
            }));

        allTracks = [...allTracks, ...tracks];

        nextUrl = data.next;
    }

    return allTracks;
};
// Genres for artists: Map(artist id -> genres). An artist Spotify doesn't answer for is left out, so it can be tried again later.
export async function getArtistGenres(artistIds: string[], token: string): Promise<Map<string, string[]>> {
    const found = new Map<string, string[]>();
    const headers = { Authorization: `Bearer ${token}` };

    for (let i = 0; i < artistIds.length; i += 50) {
        const ids = artistIds.slice(i, i + 50);
        const batch = await fetch(`${SPOTIFY_API_BASE_URL}/artists?ids=${ids.join(",")}`, { headers });
        if (batch.ok) {
            const { artists } = (await batch.json()) as { artists?: (ApiArtist | null)[] };
            (artists ?? []).forEach((artist) => {
                if (artist && Array.isArray(artist.genres)) found.set(artist.id, artist.genres);
            });
            continue;
        }
        // The batch endpoint isn't open to every Spotify app, so ask one at a time instead.
        for (const id of ids) {
            const single = await fetch(`${SPOTIFY_API_BASE_URL}/artists/${id}`, { headers });
            if (!single.ok) continue;
            const artist = (await single.json()) as ApiArtist;
            if (Array.isArray(artist.genres)) found.set(id, artist.genres);
        }
    }
    return found;
}
