import { ISearchUser } from "@/types";
import { SuggestionsCarouselSkeleton } from "./shared/PageSkeletons";
import { Link } from "react-router-dom";
import { useState, useEffect } from "react";
import { X } from "lucide-react";
import { suggestionNote } from "@/lib/suggestions";

const STORAGE_KEY = "hide_suggestions_widget";
const PLACEHOLDER = "/assets/icons/profile-placeholder.svg";

const SuggestionsList = ({
  suggestions,
  loading,
  onFollow,
  dismissible = true,
}: {
  suggestions: ISearchUser[];
  loading: boolean;
  onFollow: (id: string) => void;
  // False while the feed is quiet: these people are the way out of an empty page, so they can't be hidden then.
  dismissible?: boolean;
}) => {
  const [hidden, setHidden] = useState(false);

  // check if user has hidden suggestions previously
  useEffect(() => {
    const flag = localStorage.getItem(STORAGE_KEY);
    if (flag === "true") setHidden(true);
  }, []);

  const hideWidget = () => {
    setHidden(true);
    localStorage.setItem(STORAGE_KEY, "true");
  };

  // auto-hide if there are NO suggestions AND not loading
  if ((dismissible && hidden) || (!loading && suggestions.length === 0)) return null;

  return (
    <div className="p-4 rounded-xl border border-gray-800 w-full max-w-2xl mx-auto mt-4">
      {/* Title + hide button */}
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-lg font-semibold">People to follow</h2>
        {dismissible && (
          <button onClick={hideWidget} aria-label="Hide suggestions" className="text-gray-500 hover:text-gray-300 transition">
            <X size={18} />
          </button>
        )}
      </div>

      {loading && <SuggestionsCarouselSkeleton />}

      <div className="flex overflow-x-auto gap-4 no-scrollbar py-2">
        {suggestions.map((u) => (
          <div key={u.id} className="flex flex-col items-center min-w-[120px] max-w-[120px]">
            <Link to={`/profile/${u.id}`}>
              <img
                src={u.avatar_url || PLACEHOLDER}
                alt=""
                loading="lazy"
                decoding="async"
                width={64}
                height={64}
                className="w-16 h-16 rounded-full object-cover border border-gray-700"
                onError={(e) => {
                  e.currentTarget.src = PLACEHOLDER;
                }}
              />
            </Link>

            <Link to={`/profile/${u.id}`}>
              <p className="text-gray-200 text-sm mt-1 text-center line-clamp-1">{u.username}</p>
            </Link>

            {suggestionNote(u) && <p className="text-gray-500 text-xs mt-0.5 text-center line-clamp-1">{suggestionNote(u)}</p>}

            <button
              onClick={() => onFollow(u.id)}
              className="mt-1.5 text-xs px-3 py-1 bg-emerald-500 hover:bg-emerald-400 text-on-accent rounded-md"
            >
              Follow
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default SuggestionsList;
