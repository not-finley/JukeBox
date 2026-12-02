import type { ReactNode } from "react";
import StarIcon from "@/components/shared/StarIcon";
import type { TypeFilter } from "./helpers";

const FILTERS: { value: TypeFilter; label: string }[] = [
    { value: "all", label: "All" },
    { value: "album", label: "Albums" },
    { value: "song", label: "Songs" },
];

export const FilterChips = ({ value, onChange, children }: { value: TypeFilter; onChange: (value: TypeFilter) => void; children?: ReactNode }) => (
    <div className="flex flex-wrap items-center gap-2 mb-5">
        {FILTERS.map((filter) => (
            <button
                key={filter.value}
                type="button"
                onClick={() => onChange(filter.value)}
                aria-pressed={value === filter.value}
                className={`px-3 py-1 rounded-full text-xs font-bold border transition-colors ${
                    value === filter.value
                        ? "bg-emerald-500 border-emerald-500 text-on-accent"
                        : "border-gray-800 text-gray-400 hover:text-white hover:border-gray-600"
                }`}
            >
                {filter.label}
            </button>
        ))}
        {children}
    </div>
);

export const LoadMore = ({ onClick, loading }: { onClick: () => void; loading: boolean }) => (
    <div className="flex justify-center pt-6">
        <button
            type="button"
            onClick={onClick}
            disabled={loading}
            className="px-6 py-2 rounded-xl text-sm font-bold border border-gray-800 text-gray-300 hover:text-white hover:border-gray-600 transition-colors disabled:opacity-50"
        >
            {loading ? "Loading…" : "Show more"}
        </button>
    </div>
);

export const EmptyTab = ({ message, children }: { message: string; children?: ReactNode }) => (
    <div className="flex flex-col items-center justify-center py-16 text-center">
        <p className="text-gray-400 font-medium">{message}</p>
        {children}
    </div>
);

export const StarRow = ({ rating, sizeClass = "w-3.5 h-3.5" }: { rating: number; sizeClass?: string }) => (
    <div className="flex items-center gap-0.5" role="img" aria-label={`${rating} out of 5 stars`}>
        {[1, 2, 3, 4, 5].map((star) => (
            <StarIcon key={star} fillLevel={rating >= star ? 1 : rating >= star - 0.5 ? 0.5 : 0} sizeClass={sizeClass} />
        ))}
    </div>
);
