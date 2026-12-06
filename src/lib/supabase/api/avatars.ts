import { supabase } from "@/lib/supabaseClient";
import { getProfileUrl } from "./users";

// Photo for each user id. A user's saved avatar_url (Google sign-ins, for one) wins over the guessed storage path,
// so every part of the app shows the same picture. A failed lookup falls back to the storage path rather than throwing.
export async function getProfileUrls(userIds: string[]): Promise<Record<string, string>> {
    const ids = Array.from(new Set(userIds.filter(Boolean)));
    const saved = new Map<string, string | null>();

    if (ids.length > 0) {
        const { data, error } = await supabase.from("users").select("user_id, avatar_url").in("user_id", ids);
        if (error) console.error("Failed to load avatars:", error);
        for (const row of data ?? []) saved.set(row.user_id, row.avatar_url);
    }

    return Object.fromEntries(ids.map((id) => [id, getProfileUrl(id, saved.get(id))]));
}
