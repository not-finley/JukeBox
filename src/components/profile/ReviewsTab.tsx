import { useState } from "react";
import { Link } from "react-router-dom";
import { Heart } from "lucide-react";
import { ProfileTabContentSkeleton } from "@/components/shared/PageSkeletons";
import { getReviewedWithLimit } from "@/lib/supabase/api";
import { parseTimestamp } from "@/lib/supabase/api/utils/format";
import { usePagedList } from "@/hooks/usePagedList";
import type { Review } from "@/types";
import { EmptyTab, FilterChips, LoadMore, StarRow } from "./shared";
import { type TypeFilter, formatDate, itemPath, whoPhrase } from "./helpers";

interface ReviewsTabProps {
    userId: string;
    username: string;
    isCurrentUser: boolean;
}

const ReviewsTab = ({ userId, username, isCurrentUser }: ReviewsTabProps) => {
    const [filter, setFilter] = useState<TypeFilter>("all");

    const { items, loading, refreshing, loadingMore, hasMore, loadMore } = usePagedList<Review>(
        (offset, limit) => getReviewedWithLimit(userId, limit, offset, "newest", filter),
        `${userId}|${filter}`
    );

    return (
        <div>
            <FilterChips value={filter} onChange={setFilter} />

            {loading ? (
                <ProfileTabContentSkeleton variant="reviews" />
            ) : items.length === 0 ? (
                <EmptyTab message={`${whoPhrase(isCurrentUser, username)} written ${filter === "all" ? "any reviews" : filter === "album" ? "any album reviews" : "any song reviews"} yet.`} />
            ) : (
                <div aria-busy={refreshing} className={`grid grid-cols-1 lg:grid-cols-2 gap-4 transition-opacity duration-150 ${refreshing ? "opacity-50 pointer-events-none" : ""}`}>
                    {items.map((review) => (
                        // The whole card opens the review; the title link sits above it so the album or song stays one tap away.
                        <article
                            key={review.reviewId}
                            className="relative flex gap-4 p-4 rounded-2xl bg-gray-900/40 border border-gray-800/60 hover:border-emerald-500/30 transition-colors"
                        >
                            <img
                                src={review.album_cover_url || "/assets/icons/music-placeholder.png"}
                                alt=""
                                loading="lazy"
                                className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg shadow-lg object-cover shrink-0"
                            />
                            <div className="min-w-0 flex-1">
                                <Link
                                    to={itemPath(review.type, review.id)}
                                    className="relative z-10 block font-bold truncate hover:text-accent-400 transition-colors"
                                >
                                    {review.name}
                                </Link>
                                <div className="flex items-center gap-2 mt-0.5 text-[10px] uppercase tracking-widest font-bold text-gray-500">
                                    <span>{review.type} review</span>
                                    {typeof review.rating === "number" && review.rating > 0 && <StarRow rating={review.rating} sizeClass="w-3 h-3" />}
                                </div>
                                {review.title && <p className="mt-2 text-sm font-bold text-white italic truncate">{review.title}</p>}
                                <p className="mt-1 text-sm text-gray-300 line-clamp-3">{review.text}</p>
                                <div className="mt-2 flex items-center gap-3 text-xs text-gray-500">
                                    <span>{formatDate(parseTimestamp(review.createdAt))}</span>
                                    {review.likes > 0 && (
                                        <span className="inline-flex items-center gap-1">
                                            <Heart size={12} aria-hidden /> {review.likes}
                                        </span>
                                    )}
                                </div>
                            </div>
                            <Link to={`/review/${review.reviewId}`} aria-label={`Read the review of ${review.name}`} className="absolute inset-0 rounded-2xl" />
                        </article>
                    ))}
                </div>
            )}

            {hasMore && <LoadMore onClick={loadMore} loading={loadingMore} />}
        </div>
    );
};

export default ReviewsTab;
