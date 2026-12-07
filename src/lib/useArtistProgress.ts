import { useEffect, useState } from "react";
import { useUserContext } from "@/lib/AuthContext";
import { loadDiscography } from "@/lib/discography";
import { getListenedAlbumIds } from "@/lib/supabase/api";

export interface ArtistProgress {
    total: number;
    listened: ReadonlySet<string>;
}

// How many of an artist's albums the signed-in person has listened to. Null while loading, signed out, or when it can't be worked out.
export function useArtistProgress(artistId: string | undefined): ArtistProgress | null {
    const { user, isAuthenticated } = useUserContext();
    const [progress, setProgress] = useState<ArtistProgress | null>(null);
    const userId = isAuthenticated ? user.accountId : "";

    useEffect(() => {
        let cancelled = false;
        setProgress(null);
        if (!artistId || !userId) return;

        (async () => {
            try {
                const albums = (await loadDiscography(artistId)).filter((album) => album.album_type === "album");
                if (albums.length === 0) return;
                const listened = await getListenedAlbumIds(userId, albums.map((album) => album.albumId));
                if (!cancelled) setProgress({ total: albums.length, listened });
            } catch (error) {
                console.error("Could not work out album progress:", error);
            }
        })();

        return () => {
            cancelled = true;
        };
    }, [artistId, userId]);

    return progress;
}
