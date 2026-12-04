import { usePlayerContext } from "@/context/PlayerContext";
import { PreviewPlayer } from "@/components/shared/PreviewPlayer";

// Where the preview player floats, for every page that has one. On a phone it sits just above the bottom bar and the
// round + button that rises out of it. The bar reports how far up it reaches as --bottombar-reach (it grows with the
// phone's gesture area and with the font size), so the player is never guessed into the wrong place. The 4rem
// fallback is only for the instant before the bar has measured itself. On larger screens there is no bottom bar.
const PlayerDock = () => {
    const { currentTrack } = usePlayerContext();
    if (!currentTrack) return null;

    return (
        <div className="fixed bottom-[calc(var(--bottombar-reach,4rem)+0.75rem)] md:bottom-6 left-0 w-full z-40 pointer-events-none">
            <div className="pointer-events-auto">
                <PreviewPlayer />
            </div>
        </div>
    );
};

export default PlayerDock;
