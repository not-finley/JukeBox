import { supabase } from "@/lib/supabaseClient";
import type { Json } from "@/types/database";
import { getSpotifyToken, SpotifyAlbumById } from "@/lib/integrations/spotify";
import { addAlbumComplex } from "./catalog/albums";
import { addListenedAlbum, hasListenedAlbum } from "./catalog/songs";
import { getProfileUrl } from "./users";

export const MAX_TASTE_PICKS = 5;

export interface TastePick {
    id: string;
    name: string;
    artist: string;
    album_cover_url: string;
}

export interface SuggestedPerson {
    userId: string;
    username: string;
    name: string;
    avatarUrl: string;
    reason: string;
}

// Same shape as the profile's "Listens" entries, which is what the top-five editor stores.
export const toTopFiveItem = (pick: TastePick, listenDate: string) => ({
    type: "album" as const,
    id: pick.id,
    name: pick.name,
    artist_name: pick.artist,
    album_cover_url: pick.album_cover_url,
    listen_date: listenDate,
});

export async function ensureAlbumInDatabase(albumId: string): Promise<boolean> {
    const { data, error } = await supabase
        .from("albums")
        .select("album_id, fully_loaded")
        .eq("album_id", albumId)
        .maybeSingle();
    if (error) throw error;
    if (data?.fully_loaded) return true;

    const album = await SpotifyAlbumById(albumId, await getSpotifyToken());
    if (!album) return false;
    await addAlbumComplex(album);
    return true;
}

// Picking an album you love means you have listened to it, so each pick is recorded as a listen as well as a favourite.
export async function saveTasteSelections(
    userId: string,
    picks: TastePick[],
    onProgress?: (done: number, total: number) => void
): Promise<{ saved: TastePick[]; failed: TastePick[] }> {
    const saved: TastePick[] = [];
    const failed: TastePick[] = [];
    const listenDate = new Date().toISOString();

    for (const pick of picks.slice(0, MAX_TASTE_PICKS)) {
        try {
            if (!(await ensureAlbumInDatabase(pick.id))) throw new Error("Album not found");
            if (!(await hasListenedAlbum(userId, pick.id))) await addListenedAlbum(pick.id, userId);
            saved.push(pick);
        } catch (error) {
            console.error("Could not save taste pick:", pick.id, error);
            failed.push(pick);
        }
        onProgress?.(saved.length + failed.length, picks.length);
    }

    if (saved.length > 0) {
        const { error } = await supabase
            .from("users")
            .update({ top_five: saved.map((pick) => toTopFiveItem(pick, listenDate)) as unknown as Json })
            .eq("user_id", userId);
        if (error) throw error;
    }

    return { saved, failed };
}

const SUGGESTION_LIMIT = 8;

// People who rated the user's picks highly come first, then whoever was recently active. Nobody already followed, never the user.
export async function getSuggestedPeople(userId: string, albumIds: string[], limit: number = SUGGESTION_LIMIT): Promise<SuggestedPerson[]> {
    const { data: followingRows, error: followingError } = await supabase.from("followers").select("following_id").eq("follower_id", userId);
    if (followingError) throw followingError;
    const excluded = new Set<string>([userId, ...(followingRows ?? []).map((row) => row.following_id)]);

    const reasonByUser = new Map<string, string>();
    const ordered: string[] = [];
    const add = (id: string | null | undefined, reason: string) => {
        if (!id || excluded.has(id) || reasonByUser.has(id)) return;
        reasonByUser.set(id, reason);
        ordered.push(id);
    };

    if (albumIds.length > 0) {
        const { data: ratings } = await supabase.from("album_rating").select("user_id").in("album_id", albumIds).gte("rating", 4).limit(200);
        const overlap = new Map<string, number>();
        for (const row of ratings ?? []) overlap.set(row.user_id, (overlap.get(row.user_id) ?? 0) + 1);
        [...overlap.entries()]
            .sort((a, b) => b[1] - a[1])
            .forEach(([id, count]) => add(id, count > 1 ? `Rated ${count} of your picks highly` : "Rated one of your picks highly"));
    }

    const { data: activity } = await supabase.from("recent_activity").select("user_id").order("created_at", { ascending: false }).limit(60);
    for (const row of activity ?? []) add(row.user_id, "Recently active");

    const chosen = ordered.slice(0, limit);
    if (chosen.length === 0) return [];

    const { data: users, error: usersError } = await supabase.from("users").select("user_id, username, name, avatar_url").in("user_id", chosen);
    if (usersError) throw usersError;
    const byId = new Map((users ?? []).map((u) => [u.user_id, u]));

    return chosen.flatMap((id) => {
        const u = byId.get(id);
        if (!u) return [];
        return [{ userId: id, username: u.username, name: u.name ?? u.username, avatarUrl: getProfileUrl(id, u.avatar_url), reason: reasonByUser.get(id) ?? "" }];
    });
}
