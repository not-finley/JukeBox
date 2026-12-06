import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Avatar from "@/components/shared/Avatar";
import { getUserTaste, type UserTaste } from "@/lib/supabase/api";

const MIN_LISTENS = 5;

// Top genres and artists from someone's listens, laid out like the other profile sections. Hidden until there is enough to say something true.
const TasteCard = ({ userId, isCurrentUser, username }: { userId: string; isCurrentUser: boolean; username: string }) => {
    const [taste, setTaste] = useState<UserTaste | null>(null);

    useEffect(() => {
        let cancelled = false;
        setTaste(null);
        getUserTaste(userId).then((value) => {
            if (!cancelled) setTaste(value);
        });
        return () => {
            cancelled = true;
        };
    }, [userId]);

    if (!taste || taste.with_genre < MIN_LISTENS || taste.genres.length === 0) return null;

    const top = taste.genres[0].listens;
    return (
        <section className="mb-8" aria-label="Taste">
            <div className="flex justify-between items-center mb-4 border-b border-gray-800 pb-2">
                <h2 className="text-sm uppercase tracking-[0.2em] font-bold text-gray-500">{isCurrentUser ? "Your taste" : `${username}'s taste`}</h2>
            </div>
            <div className="grid gap-x-10 gap-y-6 md:grid-cols-2">
                <ol className="space-y-3">
                    {taste.genres.map((genre) => (
                        <li key={genre.name}>
                            <Link to={`/genre/${encodeURIComponent(genre.name)}`} className="block group">
                                <div className="flex justify-between text-sm mb-1">
                                    <span className="text-white capitalize group-hover:text-accent-400 transition-colors">{genre.name}</span>
                                    <span className="text-xs text-gray-500 tabular-nums">{Math.round((genre.listens / taste.with_genre) * 100)}%</span>
                                </div>
                                <div className="h-1 rounded-full bg-gray-800 overflow-hidden">
                                    <div className="h-full rounded-full bg-emerald-500/70" style={{ width: `${(genre.listens / top) * 100}%` }} />
                                </div>
                            </Link>
                        </li>
                    ))}
                </ol>
                <ol className="space-y-3">
                    {taste.artists.map((artist) => (
                        <li key={artist.artist_id}>
                            <Link to={`/artist/${artist.artist_id}`} className="flex items-center gap-3 group">
                                <Avatar src={artist.image_url} alt="" className="w-9 h-9 rounded-full object-cover bg-gray-800 border border-gray-800 shrink-0" />
                                <span className="text-sm text-white truncate group-hover:text-accent-400 transition-colors">{artist.name}</span>
                                <span className="ml-auto text-xs text-gray-500 tabular-nums shrink-0">{artist.listens} {artist.listens === 1 ? "listen" : "listens"}</span>
                            </Link>
                        </li>
                    ))}
                </ol>
            </div>
        </section>
    );
};

export default TasteCard;
