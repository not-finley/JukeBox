import { useState } from "react";
import { Link } from "react-router-dom";
import { Star } from "lucide-react";
import { ProfileTabContentSkeleton } from "@/components/shared/PageSkeletons";
import { getRatedWithLimit } from "@/lib/supabase/api";
import { parseTimestamp } from "@/lib/supabase/api/utils/format";
import { usePagedList } from "@/hooks/usePagedList";
import type { RatingGeneral } from "@/types";
import { EmptyTab, FilterChips, LoadMore } from "./shared";
import { type TypeFilter, formatDate, itemPath, whoPhrase } from "./helpers";

type Sort = "newest" | "rating";

interface RatingsTabProps {
    userId: string;
    username: string;
    isCurrentUser: boolean;
}

const RatingsTab = ({ userId, username, isCurrentUser }: RatingsTabProps) => {
    const [filter, setFilter] = useState<TypeFilter>("all");
    const [sort, setSort] = useState<Sort>("newest");

    const { items, loading, refreshing, loadingMore, hasMore, loadMore } = usePagedList<RatingGeneral>(
        (offset, limit) => getRatedWithLimit(userId, limit, offset, sort, filter),
        `${userId}|${filter}|${sort}`
    );

    return (
        <div>
            <FilterChips value={filter} onChange={setFilter}>
                <div className="ml-auto flex items-center gap-1 text-xs">
                    {([["newest", "Recent"], ["rating", "Highest"]] as const).map(([value, label]) => (
                        <button
                            key={value}
                            type="button"
                            onClick={() => setSort(value)}
                            aria-pressed={sort === value}
                            className={`px-2 py-1 rounded-md font-bold transition-colors ${sort === value ? "text-accent-400" : "text-gray-500 hover:text-gray-300"}`}
                        >
                            {label}
                        </button>
                    ))}
                </div>
            </FilterChips>

            {loading ? (
                <ProfileTabContentSkeleton variant="listens" />
            ) : items.length === 0 ? (
                <EmptyTab message={`${whoPhrase(isCurrentUser, username)} rated ${filter === "all" ? "anything" : filter === "album" ? "any albums" : "any songs"} yet.`} />
            ) : (
                <div aria-busy={refreshing} className={`grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-4 transition-opacity duration-150 ${refreshing ? "opacity-50 pointer-events-none" : ""}`}>
                    {items.map((rating) => (
                        <Link key={`${rating.type}-${rating.id}`} to={itemPath(rating.type, rating.id)} className="group flex flex-col gap-1.5">
                            <div className="relative aspect-square rounded-lg overflow-hidden border border-gray-800">
                                <img
                                    src={rating.album_cover_url || "/assets/icons/music-placeholder.png"}
                                    alt=""
                                    loading="lazy"
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                />
                                <div className="theme-dark absolute bottom-1.5 left-1.5 flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-black/70 backdrop-blur text-white text-xs font-bold">
                                    <Star size={11} fill="currentColor" className="text-accent-300" aria-hidden />
                                    {Number(rating.rating).toFixed(1)}
                                </div>
                            </div>
                            <p className="text-xs font-semibold truncate group-hover:text-accent-400 transition-colors">{rating.title}</p>
                            <p className="text-[10px] text-gray-500">
                                {rating.type === "song" ? "Song" : "Album"} • {formatDate(parseTimestamp(rating.rating_date))}
                            </p>
                        </Link>
                    ))}
                </div>
            )}

            {hasMore && <LoadMore onClick={loadMore} loading={loadingMore} />}
        </div>
    );
};

export default RatingsTab;
