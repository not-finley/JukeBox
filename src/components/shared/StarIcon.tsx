import { maskImage } from "@/lib/maskImage";

const EMPTY_STAR = "/assets/icons/cute-star.svg";
const FULL_STAR = "/assets/icons/cute-star_full.svg";

const StarIcon = ({ 
    fillLevel, 
    sizeClass = "w-4 h-4" // Default size for lists/profile
    }: { 
    fillLevel: number, 
    sizeClass?: string 
}) => {
    return (
        <div className={`relative ${sizeClass}`}>
            {/* Stars are masks filled with the text colour, so they are white on dark and dark on light. */}
            <span role="img" aria-label="star-empty" className="absolute inset-0 bg-white opacity-20" style={maskImage(EMPTY_STAR)} />
            {fillLevel > 0 && (
                // The glow is a filter, and a mask would cut it off, so the filter sits on a wrapper around the masked shape.
                <span
                    className="absolute inset-0 dark:drop-shadow-[0_0_5px_rgba(16,185,129,0.4)]"
                    style={{ clipPath: fillLevel === 0.5 ? 'inset(0 50% 0 0)' : 'none' }}
                >
                    <span role="img" aria-label="star-full" className="absolute inset-0 bg-white" style={maskImage(FULL_STAR)} />
                </span>
            )}
        </div>
    );
};

export default StarIcon;
