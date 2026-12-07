import { Link } from "react-router-dom";
import { Heart } from "lucide-react";
import Avatar from "@/components/shared/Avatar";
import StarIcon from "@/components/shared/StarIcon";
import { parseTimestamp } from "@/lib/supabase/api/utils/format";
import type { ArtistOverview } from "@/lib/supabase/api";

const COVER_PLACEHOLDER = "/assets/icons/music-placeholder.png";
const plural = (n: number, word: string) => `${n.toLocaleString()} ${word}${n === 1 ? "" : "s"}`;

// Numbers from Jukeboxd. Nothing is shown until someone has logged this artist, so it never reads "0 listens".
export const ArtistStats = ({ stats }: { stats: ArtistOverview["stats"] }) => {
    if (stats.listens === 0 && stats.ratings === 0 && stats.reviews === 0) return null;
    const items = [
        { label: "Listeners", value: stats.listeners.toLocaleString() },
        { label: "Listens", value: stats.listens.toLocaleString() },
        { label: "Reviews", value: stats.reviews.toLocaleString() },
    ];
    return (
        <dl className="mt-5 flex flex-wrap items-center justify-center sm:justify-start gap-x-8 gap-y-3">
            {items.map((item) => (
                <div key={item.label} className="text-center sm:text-left">
                    <dd className="text-xl font-bold text-white tabular-nums">{item.value}</dd>
                    <dt className="text-[10px] uppercase tracking-widest text-gray-400">{item.label}</dt>
                </div>
            ))}
            {stats.average_rating !== null && stats.ratings > 0 && (
                <div className="text-center sm:text-left">
                    <dd className="text-xl font-bold text-white tabular-nums flex items-center justify-center sm:justify-start gap-1.5">
                        {Number(stats.average_rating).toFixed(1)}
                        <StarIcon fillLevel={1} sizeClass="w-4 h-4" />
                    </dd>
                    <dt className="text-[10px] uppercase tracking-widest text-gray-400">{plural(stats.ratings, "rating")}</dt>
                </div>
            )}
        </dl>
    );
};

export const PopularSongs = ({ songs }: { songs: ArtistOverview["topSongs"] }) => {
    if (songs.length === 0) return null;
    return (
        <section className="mt-10 md:mt-14">
            <h2 className="text-xl sm:text-2xl font-bold mb-4 text-white px-1">Popular on Jukeboxd</h2>
            <ol className="rounded-2xl border border-white/5 bg-gray-900/40 divide-y divide-white/5">
                {songs.map((song, i) => (
                    <li key={song.songId}>
                        <Link to={`/song/${song.songId}`} className="flex items-center gap-4 px-4 py-3 hover:bg-white/5 transition-colors first:rounded-t-2xl last:rounded-b-2xl group">
                            <span className="w-4 text-sm text-gray-500 tabular-nums text-right">{i + 1}</span>
                            <img src={song.coverUrl || COVER_PLACEHOLDER} alt="" loading="lazy" className="w-10 h-10 rounded-md object-cover bg-gray-800" />
                            <span className="min-w-0 flex-1 truncate text-sm font-medium text-white group-hover:text-accent-400 transition-colors">{song.title}</span>
                            <span className="text-xs text-gray-400 tabular-nums shrink-0">{plural(song.listens, "listen")}</span>
                        </Link>
                    </li>
                ))}
            </ol>
        </section>
    );
};

export const TopReviews = ({ reviews }: { reviews: ArtistOverview["reviews"] }) => (
    <section className="mt-10 md:mt-14">
        <h2 className="text-xl sm:text-2xl font-bold mb-4 text-white px-1">Top Reviews</h2>
        {reviews.length === 0 ? (
            <p className="text-gray-400 text-center py-8 bg-gray-900/40 rounded-2xl border border-white/5 text-sm">
                No one has reviewed this artist yet. Open an album to write the first one.
            </p>
        ) : (
            <ul className="space-y-3">
                {reviews.slice(0, 5).map((review) => (
                    <li key={review.reviewId}>
                        <Link
                            to={`/review/${review.reviewId}`}
                            className="flex gap-4 p-4 rounded-2xl border border-white/5 bg-gray-900/40 hover:bg-gray-900/60 hover:border-white/10 transition-all"
                        >
                            <img src={review.coverUrl || COVER_PLACEHOLDER} alt="" loading="lazy" className="w-14 h-14 sm:w-16 sm:h-16 rounded-lg object-cover bg-gray-800 shrink-0" />
                            <div className="min-w-0 flex-1">
                                <p className="text-xs text-gray-400 truncate">
                                    <span className="text-gray-300 font-semibold">{review.itemTitle}</span>
                                    {review.kind === "song" ? " · song" : ""}
                                </p>
                                {review.title && <h3 className="mt-0.5 text-base font-bold text-white truncate">{review.title}</h3>}
                                <p className="mt-1 text-sm text-gray-300 leading-relaxed line-clamp-3 break-words">{review.text}</p>
                                <div className="mt-2 flex items-center gap-2 text-xs text-gray-400">
                                    <Avatar src={review.avatarUrl} alt="" className="w-5 h-5 rounded-full object-cover" />
                                    <span className="font-semibold text-gray-300">{review.username}</span>
                                    {review.rating !== null && (
                                        <span className="inline-flex items-center gap-1">
                                            <StarIcon fillLevel={1} sizeClass="w-3 h-3" />
                                            {review.rating}
                                        </span>
                                    )}
                                    <span className="text-gray-600">•</span>
                                    <span>{parseTimestamp(review.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}</span>
                                    <span className="ml-auto inline-flex items-center gap-1">
                                        <Heart size={13} aria-hidden />
                                        {review.likes}
                                    </span>
                                </div>
                            </div>
                        </Link>
                    </li>
                ))}
            </ul>
        )}
    </section>
);

export const FansAlsoListen = ({ artists }: { artists: ArtistOverview["similar"] }) => {
    if (artists.length === 0) return null;
    return (
        <section className="mt-10 md:mt-14">
            <h2 className="text-xl sm:text-2xl font-bold mb-4 text-white px-1">Fans also listen to</h2>
            <ul className="grid grid-cols-3 sm:grid-cols-6 gap-4">
                {artists.map((artist) => (
                    <li key={artist.artistId}>
                        <Link to={`/artist/${artist.artistId}`} className="flex flex-col items-center text-center group">
                            <Avatar src={artist.imageUrl} alt="" className="w-20 h-20 sm:w-24 sm:h-24 rounded-full object-cover bg-gray-800 border border-white/10 group-hover:border-emerald-400/60 transition-colors" />
                            <p className="mt-2 text-xs sm:text-sm font-medium text-gray-200 truncate max-w-full group-hover:text-accent-400 transition-colors">{artist.name}</p>
                        </Link>
                    </li>
                ))}
            </ul>
        </section>
    );
};

// "You've listened to 3 of 12 albums" with a bar. Counts every album, not only the ones shown below it.
export const ListenProgress = ({ total, listened }: { total: number; listened: number }) => {
    const done = listened >= total;
    return (
        <div className="mb-4 md:mb-6 px-1" role="group" aria-label="Your listening progress">
            <p className="text-sm text-gray-300">
                {done
                    ? `You've listened to all ${plural(total, "album")}.`
                    : listened === 0
                    ? `You haven't logged any of their ${plural(total, "album")} yet.`
                    : `You've listened to ${listened} of ${plural(total, "album")}.`}
            </p>
            <div className="mt-2 h-1.5 rounded-full bg-gray-800 overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={listened}>
                <div className="h-full rounded-full bg-emerald-500/80 transition-all" style={{ width: `${Math.min(100, (listened / total) * 100)}%` }} />
            </div>
        </div>
    );
};
