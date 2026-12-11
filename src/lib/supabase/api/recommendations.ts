import { supabase } from "@/lib/supabaseClient";

export interface RecommendedAlbum {
    albumId: string;
    title: string;
    coverUrl: string | null;
    artists: string | null;
    // "fans": people who loved the seed album also loved this. "genre": it shares a genre with the seed's artists.
    reason: "fans" | "genre";
    fans: number | null;
    genre: string | null;
}

export interface RecommendationRow {
    seed: { albumId: string; title: string; coverUrl: string | null };
    items: RecommendedAlbum[];
}

interface RawRow {
    seed: { album_id: string; title: string; album_cover_url: string | null };
    items: {
        album_id: string; title: string; album_cover_url: string | null; artists: string | null;
        reason: string; fans: number | null; genre: string | null;
    }[];
}

export function mapRecommendations(data: unknown): RecommendationRow[] {
    if (!Array.isArray(data)) return [];
    return (data as RawRow[])
        .filter((row) => row?.seed && Array.isArray(row.items))
        .map((row) => ({
            seed: { albumId: row.seed.album_id, title: row.seed.title, coverUrl: row.seed.album_cover_url },
            items: row.items.map((item) => ({
                albumId: item.album_id,
                title: item.title,
                coverUrl: item.album_cover_url,
                artists: item.artists,
                reason: (item.reason === "fans" ? "fans" : "genre") as RecommendedAlbum["reason"],
                fans: item.fans === null || item.fans === undefined ? null : Number(item.fans),
                genre: item.genre,
            })),
        }))
        .filter((row) => row.items.length > 0);
}

// "Because you loved ..." albums for one person. An empty list when they have nothing to go on or it can't be loaded.
export async function getAlbumRecommendations(userId: string, perSeed = 8): Promise<RecommendationRow[]> {
    const { data, error } = await supabase.rpc("get_album_recommendations", { p_user_id: userId, p_per_seed: perSeed });
    if (error) {
        console.error("Failed to load recommendations:", error);
        return [];
    }
    return mapRecommendations(data);
}
