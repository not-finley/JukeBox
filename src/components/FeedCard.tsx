import { Link } from "react-router-dom";
import Avatar from "@/components/shared/Avatar";
import { Activity } from "@/types";
import { timeAgo } from "@/lib/supabase/api";
import RatingChip from '@/components/shared/RatingChip';
interface FeedCardProps {
  activity: Activity;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onReviewClick: () => void;
  activityTypeToPastTense: (type: string) => string;
}

export const FeedCard = ({
  activity,
  isExpanded,
  onToggleExpand,
  onReviewClick,
  activityTypeToPastTense,
}: FeedCardProps) => {
  const isAggregated = (activity as Activity & { isAggregated?: boolean }).isAggregated;
  const groupedActivities =
    (activity as Activity & { groupedActivities?: Activity[] }).groupedActivities || [];
  const primaryLink =
    activity.targetType === "song" ? `/song/${activity.targetId}` : `/album/${activity.targetId}`;

  return (
    <div
      onClick={() => {
        if (activity.type === "review") onReviewClick();
      }}
      // Feed items sit on the page, separated by the list's dividers, rather than each in its own box.
      className={`flex flex-col py-4 px-2 sm:px-3 -mx-2 sm:-mx-3 rounded-xl transition-colors duration-200 ${
        activity.type === "review" ? "hover:bg-white/[0.03] cursor-pointer" : ""
      }`}
    >
      {/* Top User Info Bar (Compact & Full Width) */}
      <div className="flex items-center justify-between mb-3 text-sm">
        <div className="flex items-center gap-2.5 min-w-0">
          <Link to={`/profile/${activity.userId}`} onClick={(e) => e.stopPropagation()} className="shrink-0">
            <Avatar src={activity.profileUrl} alt={activity.username} className="w-8 h-8 rounded-full object-cover border border-gray-700" />
          </Link>
          <div className="flex items-center gap-1.5 min-w-0 truncate">
            <Link
              to={`/profile/${activity.userId}`}
              className="font-bold text-gray-200 hover:underline truncate"
              onClick={(e) => e.stopPropagation()}
            >
              {activity.username}
            </Link>
            <span className="text-gray-500 shrink-0">
              {isAggregated ? "juked an album" : activityTypeToPastTense(activity.type).toLowerCase()}
            </span>
            <span className="text-gray-600 px-1">•</span>
            <span className="text-gray-500 shrink-0">
              {timeAgo(activity.date)}
            </span>
          </div>
        </div>
      </div>

      {/* Main Content Area: Entire block wrapped in Link to song/album */}
      <Link
        to={primaryLink}
        className="flex gap-3.5 items-center group cursor-pointer"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Album / Song Thumbnail */}
        <div className="relative w-20 h-20 sm:w-24 sm:h-24 shrink-0 rounded-lg overflow-hidden bg-black/40 shadow-md shadow-black/30">
          <img
            src={activity.album_cover_url || "/assets/icons/empty-state.svg"}
            loading="lazy"
            decoding="async"
            alt={activity.targetName}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        </div>

        <div className="flex-1 min-w-0 flex flex-col justify-center gap-1.5">
          <div className="flex items-start justify-between gap-2">
            <span className="font-bold text-white group-hover:text-accent-400 text-base truncate transition-colors">
              {activity.targetName}
            </span>
            {activity.rating ? <RatingChip rating={activity.rating} /> : null}
          </div>

          {activity.text && (
            <p className="text-gray-300 text-sm leading-relaxed line-clamp-2">
              &ldquo;{activity.text}&rdquo;
            </p>
          )}
        </div>
      </Link>

      {/* Aggregated Batch Section (If Juked multiple tracks) */}
      {isAggregated && groupedActivities.length > 0 && (
        <div className="mt-3 sm:ml-[110px]">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleExpand();
            }}
            className="flex items-center justify-between w-full text-xs text-accent-400 hover:text-accent-300 font-medium py-1"
          >
            <span>{groupedActivities.length} tracks rated</span>
            <span>{isExpanded ? "Hide" : "Show"}</span>
          </button>

          {isExpanded && (
            <div className="mt-2 space-y-1.5 pl-2 border-l border-emerald-500/30">
              {groupedActivities.map((g, idx) => (
                <div key={g.id || idx} className="flex items-center justify-between gap-2 text-sm py-1">
                  <Link
                    to={`/song/${g.targetId}`}
                    className="text-gray-300 hover:text-white truncate max-w-[280px]"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {g.targetName}
                  </Link>
                  {g.rating ? (
                    <RatingChip rating={g.rating} />
                  ) : (
                    <span className="text-gray-500 text-xs">Listened</span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};