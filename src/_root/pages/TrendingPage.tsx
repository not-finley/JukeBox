import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getTrendingData, timeAgo } from "@/lib/supabase/api";
import { LiveActivityItem, ReviewActivity, TrendingResponse } from "@/types";
import { TrendingHubSkeleton } from "@/components/shared/PageSkeletons";
import StarIcon from "@/components/shared/StarIcon";

const TrendingPage = () => {
  const navigate = useNavigate();
  const [trending, setTrending] = useState<TrendingResponse | null>(null);
  const [loading, setLoading] = useState(true);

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
    const list = [...(trending?.recentReviews || [])];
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
  }, [trending?.recentReviews]);

  if (loading) {
    return <TrendingHubSkeleton />;
  }

  return (
    <div className="common-container w-full px-4 sm:px-8 lg:px-16 py-6 pb-20">
      <div className="max-w-7xl w-full mx-auto space-y-10">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Trending</h1>
          <p className="text-gray-400">
            Recent listens, ratings, and reviews across Jukeboxd.
          </p>
        </div>

        {/* Recent Listens & Ratings */}
        {trending?.liveActivity && trending.liveActivity.length > 0 && (
          <section>
            <h2 className="text-xs font-bold uppercase tracking-widest text-gray-500 mb-3">
              Recent Activity
            </h2>
            <div className="flex gap-3 overflow-x-auto pb-2 no-scrollbar">
              {trending.liveActivity.map((item: LiveActivityItem) => (
                <div
                  key={item.id}
                  onClick={() => navigate(`/${item.targetType}/${item.targetId}`)}
                  className="cursor-pointer flex items-center gap-3 min-w-[235px] max-w-[260px] p-2.5 rounded-xl bg-gray-900/40 border border-gray-800 hover:border-emerald-500/50 transition-all shrink-0 group"
                >
                  <img
                    src={item.albumCoverUrl || "/assets/icons/default-album.svg"}
                    alt={item.targetTitle}
                    className="w-11 h-11 rounded-lg object-cover shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-gray-400 truncate">
                      <Link
                        to={`/profile/${item.userId}`}
                        onClick={(e) => e.stopPropagation()}
                        className="text-gray-200 font-semibold hover:text-emerald-400 hover:underline transition-colors"
                      >
                        {item.username}
                      </Link>{" "}
                      {item.actionType === "rating" && item.rating != null
                        ? `rated ${Number(item.rating).toFixed(1)}★`
                        : "listened"}
                    </p>
                    <p className="text-sm font-medium text-white group-hover:text-emerald-400 truncate transition-colors">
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

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          {/* LEFT / CENTER: Top Songs & Buzzing Albums */}
          <div className="lg:col-span-2 flex flex-col gap-12">
            {/* Top Songs */}
            <section>
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold text-white flex items-center gap-2">
                  Top Songs
                </h2>
                <Link
                  to="/trending/songs"
                  className="text-xs font-bold text-gray-500 hover:text-emerald-400 uppercase tracking-widest transition-colors flex items-center gap-1"
                >
                  See All <span>&rarr;</span>
                </Link>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {trending?.topSongs.map((song, index) => (
                  <Link
                    to={`/song/${song.songId}`}
                    key={song.songId}
                    className="flex items-center gap-4 p-3 rounded-xl bg-gray-900/40 border border-gray-800 hover:border-emerald-500/50 transition-all group"
                  >
                    <div className="relative shrink-0">
                      <img
                        src={song.albumCoverUrl || "/assets/icons/default-album.svg"}
                        className="w-16 h-16 rounded-lg object-cover"
                        alt={song.title}
                      />
                      <div className="absolute -top-2 -left-2 w-6 h-6 bg-emerald-600 rounded-full flex items-center justify-center text-[10px] font-bold text-white border-2 border-black">
                        {index + 1}
                      </div>
                    </div>

                    <div className="flex-1 min-w-0">
                      <p className="text-white font-medium truncate group-hover:text-emerald-400 transition-colors">
                        {song.title}
                      </p>
                      <div className="flex items-center gap-2 text-xs text-gray-500 mt-1">
                        <span>
                          {song.recentPlays && song.recentPlays > 0
                            ? `${song.recentPlays} recent · ${song.playCount} plays`
                            : `${song.playCount} ${song.playCount === 1 ? "play" : "plays"}`}
                        </span>
                        {song.avgRating ? (
                          <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
                            <StarIcon fillLevel={1} sizeClass="w-3.5 h-3.5" />
                            {Number(song.avgRating).toFixed(1)}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </section>

            {/* Buzzing Albums */}
            <section>
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                  Top Albums
                </h2>
                <Link
                  to="/trending/albums"
                  className="text-xs font-bold text-gray-500 hover:text-emerald-400 uppercase tracking-widest transition-colors flex items-center gap-1"
                >
                  See All <span>&rarr;</span>
                </Link>
              </div>

              <div className="flex gap-4 overflow-x-auto pb-4 no-scrollbar">
                {trending?.topAlbums.map((album) => (
                  <Link
                    to={`/album/${album.albumId}`}
                    key={album.albumId}
                    className="min-w-[160px] flex flex-col gap-3 group"
                  >
                    <img
                      src={album.albumCoverUrl || "/assets/icons/default-album.svg"}
                      alt={album.title}
                      className="w-40 h-40 rounded-2xl object-cover shadow-lg group-hover:scale-[1.02] transition-transform"
                    />
                    <div className="min-w-0">
                      <p className="text-white text-sm font-semibold truncate group-hover:text-emerald-400 transition-colors">
                        {album.title}
                      </p>
                      <p className="text-gray-500 text-xs">
                        {album.playCount}{" "}
                        {album.playCount === 1 ? "listener" : "listeners"}
                        {album.avgRating
                          ? ` · ${Number(album.avgRating).toFixed(1)}★`
                          : ""}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          </div>

          {/* RIGHT COLUMN: Latest Buzz */}
          <aside className="lg:col-span-1">
            <div className="p-6 rounded-2xl border border-gray-800 bg-gray-900/40 h-full md:h-[900px] flex flex-col sticky top-6">
              <div className="flex items-center justify-between mb-6 shrink-0">
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                   Latest Talk
                </h2>
                <Link
                  to="/trending/reviews"
                  className="text-xs font-bold text-gray-500 hover:text-emerald-400 uppercase tracking-widest transition-colors flex items-center gap-1"
                >
                  See All <span>&rarr;</span>
                </Link>
              </div>

              <div className="flex flex-col gap-4 overflow-y-auto pr-2">
                {balancedReviews.map((review) => (
                  <div
                    key={review.reviewId}
                    onClick={() => navigate(`/review/${review.reviewId}`)}
                    className="cursor-pointer flex flex-col gap-3 p-4 rounded-xl bg-gray-800/30 border border-gray-700/50 hover:border-emerald-500/40 transition-colors"
                  >
                    <div className="flex justify-between items-start gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Link
                          to={`/profile/${review.userId}`}
                          onClick={(e) => e.stopPropagation()}
                          className="font-bold text-sm text-white hover:text-emerald-400 truncate"
                        >
                          {review.username}
                        </Link>
                        <span className="text-gray-500 text-[10px] shrink-0">
                          {timeAgo(review.createdAt)}
                        </span>
                      </div>

                      <div className="flex items-center gap-1 bg-pink-500/10 px-2 py-0.5 rounded-full border border-pink-500/20 shrink-0">
                        <span className="text-pink-500 text-xs">❤️</span>
                        <span className="text-pink-500 text-xs font-bold">
                          {review.likeCount}
                        </span>
                      </div>
                    </div>

                    <p className="text-gray-300 text-sm italic line-clamp-3">
                      "{review.reviewText}"
                    </p>

                    <Link
                      to={
                        review.targetType === "song"
                          ? `/song/${review.targetId}`
                          : `/album/${review.targetId}`
                      }
                      onClick={(e) => e.stopPropagation()}
                      className="flex items-center gap-3 mt-1 p-2 rounded-lg bg-black/20 hover:bg-black/40 transition"
                    >
                      <img
                        src={review.albumCoverUrl || "/assets/icons/default-album.svg"}
                        alt={review.targetName}
                        className="w-10 h-10 rounded shadow-md shrink-0 object-cover"
                      />
                      <span className="text-xs font-semibold text-emerald-400 truncate">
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