import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Music } from "lucide-react";
import { ProfileTabContentSkeleton } from "@/components/shared/PageSkeletons";
import { getPlaylists } from "@/lib/supabase/api";
import type { Playlist } from "@/types";
import { EmptyTab, LoadMore } from "./shared";
import { whoPhrase } from "./helpers";

const PAGE = 15;

interface PlaylistsTabProps {
    userId: string;
    username: string;
    isCurrentUser: boolean;
}

const PlaylistsTab = ({ userId, username, isCurrentUser }: PlaylistsTabProps) => {
    const [playlists, setPlaylists] = useState<Playlist[] | null>(null);
    const [visible, setVisible] = useState(PAGE);

    useEffect(() => {
        let cancelled = false;
        setPlaylists(null);
        setVisible(PAGE);
        getPlaylists(userId)
            .then((result) => !cancelled && setPlaylists(result))
            .catch((error) => {
                console.error("Failed to load playlists:", error);
                if (!cancelled) setPlaylists([]);
            });
        return () => {
            cancelled = true;
        };
    }, [userId]);

    if (playlists === null) return <ProfileTabContentSkeleton variant="playlists" />;

    if (playlists.length === 0) {
        return (
            <EmptyTab message={`${whoPhrase(isCurrentUser, username)} made any playlists yet.`}>
                {isCurrentUser && (
                    <Link to="/create-playlist" className="mt-3 text-sm font-bold text-accent-400 hover:underline">
                        Create one now
                    </Link>
                )}
            </EmptyTab>
        );
    }

    return (
        <div>
            <div className="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-4">
                {playlists.slice(0, visible).map((item) => (
                    <Link key={item.playlistId} to={`/playlist/${item.playlistId}`} className="flex flex-col gap-2 group">
                        <div className="relative overflow-hidden rounded-2xl aspect-square bg-gray-800 border border-gray-800">
                            {item.coverUrl ? (
                                <img
                                    src={item.coverUrl}
                                    alt=""
                                    loading="lazy"
                                    className="w-full h-full object-cover shadow-lg group-hover:scale-105 transition-transform duration-300"
                                />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center opacity-20">
                                    <Music size={48} />
                                </div>
                            )}
                        </div>
                        <div>
                            <p className="text-sm font-semibold truncate group-hover:text-accent-400 transition-colors">{item.name}</p>
                            <span className="text-xs text-gray-500">
                                {item.albumCount > 0
                                    ? `${item.albumCount} ${item.albumCount === 1 ? "album" : "albums"}, ${item.totalTracks} tracks`
                                    : `${item.totalTracks} ${item.totalTracks === 1 ? "track" : "tracks"}`}
                            </span>
                        </div>
                    </Link>
                ))}
            </div>
            {visible < playlists.length && <LoadMore onClick={() => setVisible((count) => count + PAGE)} loading={false} />}
        </div>
    );
};

export default PlaylistsTab;
