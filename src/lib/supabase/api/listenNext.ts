import { supabase } from "@/lib/supabaseClient";
import { addItemToPlaylist, removeItemFromPlaylist } from "./playlists";

export type ListenNextType = "song" | "album";

const LISTEN_NEXT_NAME = "Listen next";
const LISTEN_NEXT_DESCRIPTION = "Songs and albums to listen to next.";
const LISTEN_NEXT_COVER = "/assets/icons/listen-next.svg";
const OLD_COVER_PLACEHOLDER = "/assets/icons/music-placeholder.png";

// One list per user: the playlist id is the user's id, so no lookup is needed and a second one can never be created.
export const listenNextPlaylistId = (userId: string) => userId;

async function ensureListenNextPlaylist(userId: string) {
    const playlistId = listenNextPlaylistId(userId);

    const { data: existing, error: lookupError } = await supabase
        .from("playlists")
        .select("playlist_id, cover_url")
        .eq("playlist_id", playlistId)
        .maybeSingle();
    if (lookupError) throw lookupError;

    if (!existing) {
        const { error: createError } = await supabase.from("playlists").insert({
            playlist_id: playlistId,
            name: LISTEN_NEXT_NAME,
            description: LISTEN_NEXT_DESCRIPTION,
            created_at: new Date().toISOString(),
            cover_url: LISTEN_NEXT_COVER,
        });
        if (createError && createError.code !== "23505") throw createError;
    } else if (!existing.cover_url || existing.cover_url === OLD_COVER_PLACEHOLDER) {
        // Lists created before the dedicated cover existed. A cover the user chose themselves is left alone.
        const { error: coverError } = await supabase.from("playlists").update({ cover_url: LISTEN_NEXT_COVER }).eq("playlist_id", playlistId);
        if (coverError) console.error("Failed to set the Listen next cover:", coverError);
    }

    // playlist_creators has no unique key, so an upsert would add a duplicate row on every call. Insert only when missing.
    const { count: creatorRows, error: creatorLookupError } = await supabase
        .from("playlist_creators")
        .select("*", { count: "exact", head: true })
        .eq("playlist_id", playlistId)
        .eq("user_id", userId);
    if (creatorLookupError) throw creatorLookupError;

    if (!creatorRows) {
        const { error: creatorError } = await supabase.from("playlist_creators").insert({ playlist_id: playlistId, user_id: userId });
        if (creatorError && creatorError.code !== "23505") throw creatorError;
    }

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

// Which of these items are already in the person's Listen next list. One request, for pages that show many items.
export async function getListenNextIds(userId: string, itemIds: string[]): Promise<Set<string>> {
    const ids = Array.from(new Set(itemIds.filter(Boolean)));
    const found = new Set<string>();
    if (!userId || ids.length === 0) return found;

    try {
        for (let i = 0; i < ids.length; i += 100) {
            const { data, error } = await supabase
                .from("playlist_items")
                .select("id")
                .eq("playlist_id", listenNextPlaylistId(userId))
                .in("id", ids.slice(i, i + 100));
            if (error) throw error;
            (data ?? []).forEach((row) => found.add(row.id));
        }
    } catch (error) {
        console.error("Failed to check Listen next:", error);
        return new Set();
    }
    return found;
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
