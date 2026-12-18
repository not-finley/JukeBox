import StarIcon from "@/components/shared/StarIcon";

const formatRating = (rating: number) => (Number.isInteger(rating) ? String(rating) : rating.toFixed(1));

// A compact "★ 4.5" in place of a row of five stars, so the rating doesn't outweigh the title next to it.
const RatingChip = ({ rating, className = "" }: { rating: number; className?: string }) => (
  <span
    role="img"
    aria-label={`Rated ${formatRating(rating)} out of 5`}
    className={`inline-flex shrink-0 items-center gap-1 rounded-full bg-white/5 px-2 py-0.5 text-xs font-semibold text-gray-200 ${className}`}
  >
    <StarIcon fillLevel={1} sizeClass="w-3.5 h-3.5" />
    <span aria-hidden>{formatRating(rating)}</span>
  </span>
);

export default RatingChip;
