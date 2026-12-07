import { supabase } from "@/lib/supabaseClient";

// Which of these albums the person has logged as listened.
export async function getListenedAlbumIds(userId: string, albumIds: string[]): Promise<Set<string>> {
    const ids = Array.from(new Set(albumIds.filter(Boolean)));
    if (!userId || ids.length === 0) return new Set();

    const listened = new Set<string>();
    // In batches, so a long discography doesn't make the request address too long.
    for (let i = 0; i < ids.length; i += 100) {
        const { data, error } = await supabase.from("album_listens").select("album_id").eq("user_id", userId).in("album_id", ids.slice(i, i + 100));
        if (error) {
            console.error("Failed to load listened albums:", error);
            return new Set();
        }
        (data ?? []).forEach((row) => listened.add(row.album_id));
    }
    return listened;
}
