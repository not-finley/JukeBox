import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getAlbumRecommendations, type RecommendationRow } from "@/lib/supabase/api";
import { recommendationNote } from "@/lib/recommendations";

const MAX_ROWS = 2;
const COVER_PLACEHOLDER = "/assets/icons/music-placeholder.png";

// "Because you loved ..." rows of albums, from what the person rated 4 stars or more. Nothing is shown until there is
// something to recommend, so a new account never sees an empty box.
const Recommendations = ({ userId }: { userId: string }) => {
    const [rows, setRows] = useState<RecommendationRow[]>([]);

    useEffect(() => {
        let cancelled = false;
        setRows([]);
        getAlbumRecommendations(userId).then((value) => {
            if (!cancelled) setRows(value.slice(0, MAX_ROWS));
        });
        return () => {
            cancelled = true;
        };
    }, [userId]);

    if (rows.length === 0) return null;

    return (
        <section aria-label="Recommended albums" className="w-full max-w-2xl mx-auto px-2 sm:px-0 mb-6 space-y-5">
            {rows.map((row) => (
                <div key={row.seed.albumId}>
                    <h2 className="text-sm sm:text-base font-semibold text-white mb-2">
                        Because you loved{" "}
                        <Link to={`/album/${row.seed.albumId}`} className="text-accent-400 hover:text-accent-300">
                            {row.seed.title}
                        </Link>
                    </h2>
                    <ul className="flex gap-3 overflow-x-auto pb-2 -mx-2 px-2 sm:mx-0 sm:px-0 snap-x">
                        {row.items.map((item) => (
                            <li key={item.albumId} className="w-32 sm:w-36 shrink-0 snap-start">
                                <Link
                                    to={`/album/${item.albumId}`}
                                    className="group block rounded-lg overflow-hidden border border-gray-800 bg-gray-950/50 hover:border-emerald-600/50 transition"
                                >
                                    <div className="aspect-square">
                                        <img
                                            src={item.coverUrl || COVER_PLACEHOLDER}
                                            alt={item.title}
                                            loading="lazy"
                                            decoding="async"
                                            className="w-full h-full object-cover"
                                        />
                                    </div>
                                    <div className="p-2">
                                        <p className="text-xs font-medium text-gray-200 line-clamp-2 group-hover:text-white">{item.title}</p>
                                        {item.artists && <p className="text-[11px] text-gray-500 line-clamp-1">{item.artists}</p>}
                                        <p className="text-[10px] text-gray-500 mt-1 line-clamp-2">{recommendationNote(item, row.seed.title)}</p>
                                    </div>
                                </Link>
                            </li>
                        ))}
                    </ul>
                </div>
            ))}
        </section>
    );
};

export default Recommendations;
