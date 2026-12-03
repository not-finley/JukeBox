import { filterBlocked, useBlockedUsers } from "@/lib/blockedUsers";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getTrendingData, timeAgo } from "@/lib/supabase/api";
import { AlbumActivity, LiveActivityItem, ReviewActivity, SongActivity, TrendingResponse } from "@/types";
import { TrendingHubSkeleton } from "@/components/shared/PageSkeletons";
import StarIcon from "@/components/shared/StarIcon";
import { Heart } from "lucide-react";
import EmptyState from "@/components/shared/EmptyState";
import { isEarlyDays, listenersLabel, playsLabel } from "@/lib/activityLabel";

const SongMeta = ({ song }: { song: SongActivity }) => {
  const plays = playsLabel(song.playCount, song.recentPlays);
  return (
    <div className="flex items-center gap-2 text-xs text-gray-500 mt-1">
      {plays ? <span>{plays}</span> : !song.avgRating && <span>Be one of the first to rate</span>}
      {song.avgRating ? (
        <span className="inline-flex items-center gap-1 font-semibold">
          <StarIcon fillLevel={1} sizeClass="w-3.5 h-3.5" />
          {Number(song.avgRating).toFixed(1)}
        </span>
      ) : null}
    </div>
  );
};

const AlbumMeta = ({ album }: { album: AlbumActivity }) => {
  const parts = [listenersLabel(album.playCount), album.avgRating ? `${Number(album.avgRating).toFixed(1)}★` : null].filter(Boolean);
  return <p className="text-gray-500 text-xs">{parts.join(" · ") || "Be one of the first to rate"}</p>;
};

const TrendingPage = () => {
  const navigate = useNavigate();
  const [trending, setTrending] = useState<TrendingResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const { blocked } = useBlockedUsers();

  useEffect(() => {
    const fetchTrending = async () => {
      try {
        const data = await getTrendingData(10);
        setTrending(data);
      } finally {
        setLoading(false);
      }
    };
    fetchTrending();
  }, []);

  const balancedReviews = useMemo<ReviewActivity[]>(() => {
    const list = filterBlocked(trending?.recentReviews || [], blocked, (r) => r.userId);
    if (list.length <= 2) return list;

    const result: ReviewActivity[] = [];
    const remaining = [...list];

    while (remaining.length > 0) {
      const lastUser = result[result.length - 1]?.username;
      const nextIdx = remaining.findIndex((r) => r.username !== lastUser);
      const pickIdx = nextIdx >= 0 ? nextIdx : 0;
      result.push(remaining[pickIdx]);
      remaining.splice(pickIdx, 1);
    }
    return result;
  }, [trending?.recentReviews, blocked]);

  if (loading) {
    return <TrendingHubSkeleton />;
  }

  const earlyDays = isEarlyDays([
    ...(trending?.topSongs ?? []).map((s) => s.playCount),
    ...(trending?.topAlbums ?? []).map((a) => a.playCount),
  ]);

  return (
    <div className="common-container w-full px-4 sm:px-8 lg:px-16 py-6 pb-28">
      <div className="max-w-7xl w-full mx-auto space-y-8">
        {/* Header — aligned with Library.tsx */}
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white mb-1">
            Trending
          </h1>
          <p className="text-gray-400 text-xs sm:text-sm">
            {earlyDays
              ? "Jukeboxd is just getting started. Log, rate or review something and it shows up here."
              : "Recent listens, ratings, and reviews across Jukeboxd."}
          </p>
        </div>

        {/* Recent Activity Strip */}
        {trending?.liveActivity && trending.liveActivity.length > 0 && (
          <section>
            <div className="flex items-center gap-3 mb-3">
              <h2 className="text-xs font-bold uppercase tracking-widest text-accent-500 whitespace-nowrap">
                Recent Activity
              </h2>
              <div className="h-[1px] w-full bg-gray-800" />
            </div>

            <div className="flex gap-3 overflow-x-auto pb-2 no-scrollbar">
              {filterBlocked(trending.liveActivity, blocked, (item: LiveActivityItem) => item.userId).map((item: LiveActivityItem) => (
                <div
                  key={item.id}
                  onClick={() => navigate(`/${item.targetType}/${item.targetId}`)}
                  className="cursor-pointer flex items-center gap-3 min-w-[240px] max-w-[265px] p-2.5 rounded-xl bg-gray-900/40 border border-gray-800 hover:border-emerald-500/50 transition-all shrink-0 group"
                >
                  <img
                    src={item.albumCoverUrl || "/assets/icons/default-album.svg"}
                    alt={item.targetTitle}
                    className="w-11 h-11 rounded-lg object-cover shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1 text-xs text-gray-400">
                      <Link
                        to={`/profile/${item.userId}`}
                        onClick={(e) => e.stopPropagation()}
                        className="text-gray-200 font-semibold hover:text-accent-400 truncate"
                      >
                        {item.username}
                      </Link>
                      <span className="shrink-0">
                        {item.actionType === "rating" && item.rating != null
                          ? `rated ${Number(item.rating).toFixed(1)}★`
                          : "listened"}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-white group-hover:text-accent-400 truncate transition-colors">
                      {item.targetTitle}
                    </p>
                    <p className="text-[11px] text-gray-500">
                      {timeAgo(item.createdAt)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* LEFT / CENTER: Top Songs & Top Albums */}
          <div className="lg:col-span-2 flex flex-col gap-10">
            {/* Top Songs */}
            <section>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg sm:text-xl font-semibold text-white">
                  Top Songs
                </h2>
                {(trending?.topSongs.length ?? 0) > 0 && (
                  <Link
                    to="/trending/songs"
                    className="text-xs font-bold text-gray-500 hover:text-accent-400 uppercase tracking-widest transition-colors"
                  >
                    See All &rarr;
                  </Link>
                )}
              </div>

              {trending?.topSongs.length === 0 && (
                <EmptyState title="No songs yet" description="The first listen puts a song here.">
                  <Link to="/search" className="px-4 h-9 inline-flex items-center rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-bold uppercase tracking-wider transition-all active:scale-95">Find a song</Link>
                </EmptyState>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {trending?.topSongs.map((song, index) => (
                  <Link
                    to={`/song/${song.songId}`}
                    key={song.songId}
                    className="flex items-center gap-3.5 p-3 rounded-xl bg-gray-900/40 border border-gray-800 hover:border-emerald-500/50 transition-all group"
                  >
                    <span
                      className={`w-5 text-center text-xs font-bold shrink-0 ${
                        index < 3 ? "text-accent-400" : "text-gray-500"
                      }`}
                    >
                      {index + 1}
                    </span>

                    <img
                      src={song.albumCoverUrl || "/assets/icons/default-album.svg"}
                      className="w-14 h-14 rounded-lg object-cover shrink-0"
                      alt={song.title}
                    />

                    <div className="flex-1 min-w-0">
                      <p className="text-white text-sm font-medium truncate group-hover:text-accent-400 transition-colors">
                        {song.title}
                      </p>
                      <SongMeta song={song} />
                    </div>
                  </Link>
                ))}
              </div>
            </section>

            {/* Top Albums */}
            <section>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg sm:text-xl font-semibold text-white">
                  Top Albums
                </h2>
                {(trending?.topAlbums.length ?? 0) > 0 && (
                  <Link
                    to="/trending/albums"
                    className="text-xs font-bold text-gray-500 hover:text-accent-400 uppercase tracking-widest transition-colors"
                  >
                    See All &rarr;
                  </Link>
                )}
              </div>

              {trending?.topAlbums.length === 0 && (
                <EmptyState title="No albums yet" description="The first listen puts an album here.">
                  <Link to="/search" className="px-4 h-9 inline-flex items-center rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-bold uppercase tracking-wider transition-all active:scale-95">Find an album</Link>
                </EmptyState>
              )}

              <div className="flex gap-4 overflow-x-auto pb-2 no-scrollbar">
                {trending?.topAlbums.map((album) => (
                  <Link
                    to={`/album/${album.albumId}`}
                    key={album.albumId}
                    className="min-w-[155px] max-w-[155px] flex flex-col gap-2.5 group"
                  >
                    <img
                      src={album.albumCoverUrl || "/assets/icons/default-album.svg"}
                      alt={album.title}
                      className="w-full aspect-square rounded-2xl object-cover shadow-lg group-hover:scale-[1.02] transition-transform"
                    />
                    <div className="min-w-0">
                      <p className="text-white text-sm font-semibold truncate group-hover:text-accent-400 transition-colors">
                        {album.title}
                      </p>
                      <AlbumMeta album={album} />
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          </div>

          {/* RIGHT COLUMN: Latest Talk */}
          <aside className="lg:col-span-1">
            <div className="p-5 rounded-2xl border border-gray-800 bg-gray-900/40 flex flex-col max-h-[820px] sticky top-6">
              <div className="flex items-center justify-between mb-4 shrink-0">
                <h2 className="text-lg sm:text-xl font-semibold text-white">
                  Latest Talk
                </h2>
                {balancedReviews.length > 0 && (
                  <Link
                    to="/trending/reviews"
                    className="text-xs font-bold text-gray-500 hover:text-accent-400 uppercase tracking-widest transition-colors"
                  >
                    See All &rarr;
                  </Link>
                )}
              </div>

              {balancedReviews.length === 0 && (
                <EmptyState title="No reviews yet" description="Be the first to review something.">
                  <Link to="/search" className="px-4 h-9 inline-flex items-center rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-bold uppercase tracking-wider transition-all active:scale-95">Find something to review</Link>
                </EmptyState>
              )}

              <div className="flex flex-col gap-3 overflow-y-auto pr-1">
                {balancedReviews.map((review) => (
                  <div
                    key={review.reviewId}
                    onClick={() => navigate(`/review/${review.reviewId}`)}
                    className="cursor-pointer flex flex-col gap-2.5 p-3.5 rounded-xl bg-black/30 border border-gray-800 hover:border-emerald-500/40 transition-colors"
                  >
                    <div className="flex justify-between items-center gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Link
                          to={`/profile/${review.userId}`}
                          onClick={(e) => e.stopPropagation()}
                          className="font-semibold text-xs text-gray-200 hover:text-accent-400 truncate"
                        >
                          {review.username}
                        </Link>
                        <span className="text-gray-500 text-[10px] shrink-0">
                          {timeAgo(review.createdAt)}
                        </span>
                      </div>

                      <div className="flex items-center gap-1 text-gray-400 text-xs shrink-0">
                        <Heart
                          size={12}
                          className={
                            review.likeCount > 0
                              ? "text-accent-400 fill-emerald-400"
                              : "text-gray-500"
                          }
                        />
                        <span className="text-[11px] font-medium">
                          {review.likeCount}
                        </span>
                      </div>
                    </div>

                    <p className="text-gray-300 text-xs leading-relaxed line-clamp-3">
                      "{review.reviewText}"
                    </p>

                    <Link
                      to={
                        review.targetType === "song"
                          ? `/song/${review.targetId}`
                          : `/album/${review.targetId}`
                      }
                      onClick={(e) => e.stopPropagation()}
                      className="flex items-center gap-2.5 p-2 rounded-lg bg-gray-900/60 hover:bg-gray-800/60 border border-white/5 transition"
                    >
                      <img
                        src={review.albumCoverUrl || "/assets/icons/default-album.svg"}
                        alt={review.targetName}
                        className="w-9 h-9 rounded-md shrink-0 object-cover"
                      />
                      <span className="text-xs font-medium text-accent-400 truncate">
                        {review.targetName}
                      </span>
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};

export default TrendingPage;