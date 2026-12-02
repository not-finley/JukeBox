import { useState } from "react";
import { Link } from "react-router-dom";
import { Star } from "lucide-react";
import { ProfileTabContentSkeleton } from "@/components/shared/PageSkeletons";
import { getListenedWithLimit } from "@/lib/supabase/api";
import { parseTimestamp } from "@/lib/supabase/api/utils/format";
import { usePagedList } from "@/hooks/usePagedList";
import type { Listened } from "@/types";
import { EmptyTab, FilterChips, LoadMore } from "./shared";
import { type TypeFilter, formatDate, itemPath, whoPhrase } from "./helpers";

interface ListensTabProps {
    userId: string;
    username: string;
    isCurrentUser: boolean;
    // While editing, albums can be picked as favourites. Songs cannot, so they are left out of the list.
    editing: boolean;
    topFive: { id: string }[];
    onTogglePick: (item: Listened) => void;
}

const ListensTab = ({ userId, username, isCurrentUser, editing, topFive, onTogglePick }: ListensTabProps) => {
    const [filter, setFilter] = useState<TypeFilter>("all");
    const effectiveFilter: TypeFilter = editing ? "album" : filter;

    const { items, loading, refreshing, loadingMore, hasMore, loadMore } = usePagedList<Listened>(
        (offset, limit) => getListenedWithLimit(userId, limit, offset, "newest", effectiveFilter),
        `${userId}|${effectiveFilter}`
    );

    if (loading) return <ProfileTabContentSkeleton variant="listens" />;

    return (
        <div>
            {!editing && <FilterChips value={filter} onChange={setFilter} />}

            {items.length === 0 ? (
                <EmptyTab message={`${whoPhrase(isCurrentUser, username)} listened to ${filter === "all" ? "anything" : filter === "album" ? "any albums" : "any songs"} yet.`} />
            ) : (
                <div aria-busy={refreshing} className={`grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-4 transition-opacity duration-150 ${refreshing ? "opacity-50 pointer-events-none" : ""}`}>
                    {items.map((item) => {
                        const selected = topFive.some((pick) => pick.id === item.id);
                        const cover = (
                            <div
                                className={`relative aspect-square rounded-lg overflow-hidden border border-gray-800 transition-all ${
                                    editing ? (selected ? "ring-4 ring-emerald-500 scale-[0.95]" : "hover:ring-2 hover:ring-emerald-500/50") : "group-hover:opacity-80"
                                }`}
                            >
                                <img src={item.album_cover_url || "/assets/icons/music-placeholder.png"} alt="" loading="lazy" className="w-full h-full object-cover" />
                                {editing && selected && (
                                    <div className="absolute inset-0 bg-emerald-500/20 flex items-center justify-center">
                                        <Star size={20} fill="#10b981" className="text-accent-500" />
                                    </div>
                                )}
                                {editing && !selected && (
                                    <div className="theme-dark absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                                        <Star size={20} className="text-white/70" />
                                    </div>
                                )}
                            </div>
                        );
                        const label = (
                            <>
                                <p className="mt-1.5 text-[10px] md:text-xs font-bold text-gray-100 truncate">{item.name}</p>
                                <p className="text-[10px] text-gray-500 truncate">
                                    {item.type === "song" ? "Song" : "Album"} • {formatDate(parseTimestamp(item.listen_date))}
                                </p>
                            </>
                        );
                        const key = `${item.type}-${item.id}-${item.listen_date}`;

                        return editing ? (
                            <button key={key} type="button" onClick={() => onTogglePick(item)} aria-pressed={selected} className="group text-left">
                                {cover}
                                {label}
                            </button>
                        ) : (
                            <Link key={key} to={itemPath(item.type, item.id)} className="group">
                                {cover}
                                {label}
                            </Link>
                        );
                    })}
                </div>
            )}

            {hasMore && <LoadMore onClick={loadMore} loading={loadingMore} />}
        </div>
    );
};

export default ListensTab;
