import { Link } from "react-router-dom";

// Genres as small pills that open the genre's page.
const GenreChips = ({ genres, className = "" }: { genres: string[]; className?: string }) => {
    if (genres.length === 0) return null;
    return (
        <ul className={`flex flex-wrap gap-1.5 ${className}`} aria-label="Genres">
            {genres.map((genre) => (
                <li key={genre}>
                    <Link
                        to={`/genre/${encodeURIComponent(genre)}`}
                        className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize border border-white/15 text-gray-300 hover:text-white hover:border-emerald-400/60 transition-colors"
                    >
                        {genre}
                    </Link>
                </li>
            ))}
        </ul>
    );
};

export default GenreChips;
