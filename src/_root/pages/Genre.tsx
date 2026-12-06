import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Avatar from "@/components/shared/Avatar";
import NotFound from "@/components/shared/NotFound";
import { getGenreOverview, type GenreOverview } from "@/lib/supabase/api";

const Genre = () => {
    const { name = "" } = useParams();
    const [overview, setOverview] = useState<GenreOverview | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        getGenreOverview(name).then((value) => {
            if (cancelled) return;
            setOverview(value);
            setLoading(false);
        });
        return () => {
            cancelled = true;
        };
    }, [name]);

    if (loading) return <p className="common-container text-gray-500 text-sm" role="status">Loading…</p>;
    if (!overview || !overview.name) return <NotFound />;

    return (
        <div className="common-container pb-20">
            <div className="max-w-5xl w-full mx-auto">
                <span className="text-accent-400 text-xs font-bold uppercase tracking-widest">Genre</span>
                <h1 className="text-3xl sm:text-5xl font-black text-white capitalize break-words">{overview.name}</h1>
                <p className="text-sm text-gray-400 mt-1">
                    {overview.artist_count.toLocaleString()} {overview.artist_count === 1 ? "artist" : "artists"} on Jukeboxd
                </p>

                <section className="mt-8">
                    <h2 className="text-xl font-bold text-white mb-4">Most listened albums</h2>
                    {overview.albums.length === 0 ? (
                        <p className="text-sm text-gray-500">No one has logged an album in this genre yet.</p>
                    ) : (
                        <ul className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                            {overview.albums.map((album) => (
                                <li key={album.album_id}>
                                    <Link to={`/album/${album.album_id}`} className="block group">
                                        <img
                                            src={album.album_cover_url || "/assets/icons/music-placeholder.png"}
                                            alt=""
                                            loading="lazy"
                                            className="w-full aspect-square object-cover rounded-xl border border-white/10 group-hover:border-emerald-400/60 transition-colors"
                                        />
                                        <p className="mt-2 text-sm font-semibold text-white truncate">{album.title}</p>
                                        <p className="text-xs text-gray-500 truncate">{album.artists} · {album.listens} {album.listens === 1 ? "listen" : "listens"}</p>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>

                <section className="mt-10">
                    <h2 className="text-xl font-bold text-white mb-4">Most listened artists</h2>
                    {overview.artists.length === 0 ? (
                        <p className="text-sm text-gray-500">No listens for these artists yet.</p>
                    ) : (
                        <ul className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
                            {overview.artists.map((artist) => (
                                <li key={artist.artist_id}>
                                    <Link to={`/artist/${artist.artist_id}`} className="flex flex-col items-center text-center group">
                                        <Avatar src={artist.image_url} alt="" className="w-24 h-24 rounded-full object-cover bg-gray-800 border border-white/10 group-hover:border-emerald-400/60 transition-colors" />
                                        <p className="mt-2 text-sm font-semibold text-white truncate max-w-full">{artist.name}</p>
                                        <p className="text-xs text-gray-500">{artist.listens} {artist.listens === 1 ? "listen" : "listens"}</p>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            </div>
        </div>
    );
};

export default Genre;
