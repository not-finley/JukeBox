import { supabase } from "@/lib/supabaseClient";
import { addItemToPlaylist, removeItemFromPlaylist } from "./playlists";

export type ListenNextType = "song" | "album";

const LISTEN_NEXT_NAME = "Listen next";
const LISTEN_NEXT_DESCRIPTION = "Songs and albums to listen to next.";
const COVER_PLACEHOLDER = "/assets/icons/music-placeholder.png";

// One list per user: the playlist id is the user's id, so no lookup is needed and a second one can never be created.
export const listenNextPlaylistId = (userId: string) => userId;

async function ensureListenNextPlaylist(userId: string) {
    const playlistId = listenNextPlaylistId(userId);

    const { data: existing, error: lookupError } = await supabase
        .from("playlists")
        .select("playlist_id")
        .eq("playlist_id", playlistId)
        .maybeSingle();
    if (lookupError) throw lookupError;

    if (!existing) {
        const { error: createError } = await supabase.from("playlists").insert({
            playlist_id: playlistId,
            name: LISTEN_NEXT_NAME,
            description: LISTEN_NEXT_DESCRIPTION,
            created_at: new Date().toISOString(),
            cover_url: COVER_PLACEHOLDER,
        });
        if (createError && createError.code !== "23505") throw createError;
    }

    // Also covers a playlist whose creator row is missing (for example after a partial failure).
    const { error: creatorError } = await supabase
        .from("playlist_creators")
        .upsert({ playlist_id: playlistId, user_id: userId }, { ignoreDuplicates: true });
    if (creatorError && creatorError.code !== "23505") throw creatorError;

    return playlistId;
}

export async function isInListenNext(userId: string, itemId: string): Promise<boolean> {
    try {
        const { data, error } = await supabase
            .from("playlist_items")
            .select("id")
            .eq("playlist_id", listenNextPlaylistId(userId))
            .eq("id", itemId)
            .maybeSingle();
        if (error) throw error;
        return !!data;
    } catch (error) {
        console.error("Failed to check Listen next:", error);
        return false;
    }
}

export async function addToListenNext(
    userId: string,
    itemId: string,
    type: ListenNextType
): Promise<{ status: "added" | "exists" }> {
    const playlistId = await ensureListenNextPlaylist(userId);

    const { count, error: countError } = await supabase
        .from("playlist_items")
        .select("*", { count: "exact", head: true })
        .eq("playlist_id", playlistId);
    if (countError) throw countError;

    const result = await addItemToPlaylist(playlistId, itemId, type, count ?? 0);
    return { status: result.message === "Already in playlist" ? "exists" : "added" };
}

export async function removeFromListenNext(userId: string, itemId: string): Promise<boolean> {
    return removeItemFromPlaylist(listenNextPlaylistId(userId), itemId);
}

// Called whenever a listen is recorded. Never throws: it must not break marking something as listened.
export async function clearFromListenNext(userId: string, itemId: string): Promise<void> {
    try {
        if (await isInListenNext(userId, itemId)) await removeFromListenNext(userId, itemId);
    } catch (error) {
        console.error("Failed to clear Listen next:", error);
    }
}
