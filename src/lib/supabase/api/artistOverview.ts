import { supabase } from "@/lib/supabaseClient";
import { getProfileUrl } from "./users";

export interface ArtistOverview {
    stats: { listeners: number; listens: number; ratings: number; average_rating: number | null; reviews: number };
    topSongs: { songId: string; title: string; albumId: string | null; coverUrl: string | null; listens: number }[];
    reviews: {
        reviewId: string;
        title: string | null;
        text: string;
        createdAt: string;
        userId: string;
        username: string;
        avatarUrl: string;
        kind: "album" | "song";
        itemTitle: string;
        albumId: string | null;
        coverUrl: string | null;
        likes: number;
        rating: number | null;
    }[];
    similar: { artistId: string; name: string; imageUrl: string | null; shared: number }[];
}

interface RawOverview {
    stats: ArtistOverview["stats"];
    top_songs: { song_id: string; title: string; album_id: string | null; album_cover_url: string | null; listens: number }[];
    reviews: {
        review_id: string; title: string | null; text: string; created_at: string; user_id: string; username: string;
        avatar_url: string | null; kind: "album" | "song"; item_title: string; album_id: string | null; cover: string | null;
        likes: number; rating: number | null;
    }[];
    similar: { artist_id: string; name: string; image_url: string | null; shared: number }[];
}

// What Jukeboxd itself knows about an artist. Null when it can't be loaded, so the page shows what it has.
export async function getArtistOverview(artistId: string): Promise<ArtistOverview | null> {
    const { data, error } = await supabase.rpc("get_artist_overview", { p_artist_id: artistId });
    if (error || !data) {
        if (error) console.error("Failed to load artist overview:", error);
        return null;
    }
    const raw = data as unknown as RawOverview;
    return {
        stats: raw.stats,
        topSongs: (raw.top_songs ?? []).map((s) => ({ songId: s.song_id, title: s.title, albumId: s.album_id, coverUrl: s.album_cover_url, listens: s.listens })),
        reviews: (raw.reviews ?? []).map((r) => ({
            reviewId: r.review_id, title: r.title, text: r.text, createdAt: r.created_at, userId: r.user_id, username: r.username,
            avatarUrl: getProfileUrl(r.user_id, r.avatar_url), kind: r.kind, itemTitle: r.item_title, albumId: r.album_id,
            coverUrl: r.cover, likes: Number(r.likes), rating: r.rating === null ? null : Number(r.rating),
        })),
        similar: (raw.similar ?? []).map((a) => ({ artistId: a.artist_id, name: a.name, imageUrl: a.image_url, shared: a.shared })),
    };
}
