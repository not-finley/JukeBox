import { useEffect, useRef } from "react";
import { usePlayerContext } from "@/context/PlayerContext";
import { PreviewPlayer } from "@/components/shared/PreviewPlayer";

// Where the preview player floats, for every page that has one. On a phone it sits just above the bottom bar and the
// round + button that rises out of it. The bar reports how far up it reaches as --bottombar-reach (it grows with the
// phone's gesture area and with the font size), so the player is never guessed into the wrong place. The 4rem
// fallback is only for the instant before the bar has measured itself. On larger screens there is no bottom bar.
const PlayerDock = () => {
    const { currentTrack } = usePlayerContext();
    const dock = useRef<HTMLDivElement>(null);
    const playing = !!currentTrack;

    // Toasts sit above whatever is lowest on screen, so they never cover the player's buttons.
    useEffect(() => {
        const element = dock.current;
        if (!playing || !element) return;
        const publish = () => {
            const reach = window.innerHeight - element.getBoundingClientRect().top;
            document.documentElement.style.setProperty("--player-reach", `${Math.round(reach)}px`);
        };
        publish();
        const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(publish);
        observer?.observe(element);
        window.addEventListener("resize", publish);
        return () => {
            observer?.disconnect();
            window.removeEventListener("resize", publish);
            document.documentElement.style.removeProperty("--player-reach");
        };
    }, [playing]);

    if (!currentTrack) return null;

    return (
        <div ref={dock} className="fixed bottom-[calc(var(--bottombar-reach,4rem)+0.75rem)] md:bottom-6 left-0 w-full z-40 pointer-events-none">
            <div className="pointer-events-auto">
                <PreviewPlayer />
            </div>
        </div>
    );
};

export default PlayerDock;
