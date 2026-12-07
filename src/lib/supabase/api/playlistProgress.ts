import { supabase } from "@/lib/supabaseClient";

export interface ListenedItems {
    albums: Set<string>;
    songs: Set<string>;
}

const BATCH = 100; // keeps the request address short for a long playlist

async function fetchListenedAlbums(userId: string, ids: string[]): Promise<Set<string>> {
    const found = new Set<string>();
    for (let i = 0; i < ids.length; i += BATCH) {
        const { data, error } = await supabase.from("album_listens").select("album_id").eq("user_id", userId).in("album_id", ids.slice(i, i + BATCH));
        if (error) throw error;
        (data ?? []).forEach((row) => found.add(row.album_id));
    }
    return found;
}

async function fetchListenedSongs(userId: string, ids: string[]): Promise<Set<string>> {
    const found = new Set<string>();
    for (let i = 0; i < ids.length; i += BATCH) {
        const { data, error } = await supabase.from("song_listens").select("song_id").eq("user_id", userId).in("song_id", ids.slice(i, i + BATCH));
        if (error) throw error;
        (data ?? []).forEach((row) => found.add(row.song_id));
    }
    return found;
}

// Which of a playlist's albums and songs the person has logged as listened. Empty when it can't be loaded: progress is a bonus.
export async function getListenedInPlaylist(userId: string, albumIds: string[], songIds: string[]): Promise<ListenedItems> {
    const albums = Array.from(new Set(albumIds.filter(Boolean)));
    const songs = Array.from(new Set(songIds.filter(Boolean)));
    if (!userId) return { albums: new Set(), songs: new Set() };
    try {
        const [listenedAlbums, listenedSongs] = await Promise.all([fetchListenedAlbums(userId, albums), fetchListenedSongs(userId, songs)]);
        return { albums: listenedAlbums, songs: listenedSongs };
    } catch (error) {
        console.error("Failed to load listened items:", error);
        return { albums: new Set(), songs: new Set() };
    }
}
