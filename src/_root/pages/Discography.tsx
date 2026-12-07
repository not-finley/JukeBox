import { useEffect, useState } from 'react';
import type { DiscographyAlbum } from '@/lib/integrations/spotifyApi';
import { Link, useParams } from 'react-router-dom';
import { DiscographyGridSkeleton } from '@/components/shared/PageSkeletons';
import { loadDiscography } from '@/lib/discography';
import DiscographyItem from '@/components/DiscographyItem';
import { ListenProgress } from '@/components/artist/ArtistSections';
import AuthModal from '@/components/shared/AuthModal';
import { useToast } from '@/hooks/use-toast';
import { useUserContext } from '@/lib/AuthContext';
import { addToListenNext, ensureAlbumInDatabase, getListenedAlbumIds, getListenNextIds, removeFromListenNext } from '@/lib/supabase/api';
import { ArrowUp } from 'lucide-react'; // Icon for back to top button

const Discography = () => {
    const { id } = useParams();
    const [discography, setDiscography] = useState<DiscographyAlbum[] | null>(null);
    const [notFound, setNotFound] = useState(false);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState<"all" | "album" | "single">("all");
    const [showTopButton, setShowTopButton] = useState(false);
    const [onlyUnheard, setOnlyUnheard] = useState(false);
    const { user, isAuthenticated } = useUserContext();
    const { toast } = useToast();
    const [listened, setListened] = useState<ReadonlySet<string>>(new Set());
    const [listenNext, setListenNext] = useState<ReadonlySet<string>>(new Set());
    const [busyAlbums, setBusyAlbums] = useState<ReadonlySet<string>>(new Set());
    const [showAuthModal, setShowAuthModal] = useState(false);
    // Signed in, the buttons wait until we know what has been listened to, so a heard album never flashes a Listen next button.
    const [personalReady, setPersonalReady] = useState(false);
    const userId = isAuthenticated ? user.accountId : "";

    const CACHE_KEY = `discog_${id}`;
    const STATE_KEY = `state_${id}`;

    useEffect(() => {
        const fetchArtistDiscog = async () => {
            try {
                setLoading(true);

                const savedState = sessionStorage.getItem(STATE_KEY);
                const hadCache = !!sessionStorage.getItem(CACHE_KEY);

                // The same list the artist page uses, kept in session storage, so only the first of the two pages asks Spotify.
                const discog = await loadDiscography(id || "");
                setDiscography(discog);

                if (hadCache && savedState) {
                    const { filter: savedFilter, onlyUnheard: savedUnheard, scrollY } = JSON.parse(savedState);
                    setFilter(savedFilter);
                    setOnlyUnheard(!!savedUnheard);
                    setTimeout(() => window.scrollTo(0, scrollY), 100);
                }
            } catch (error) {
                console.error("Error:", error);
                setNotFound(true);
            } finally {
                setLoading(false);
            }
        };

        if (id) fetchArtistDiscog();
    }, [id]);

    // Which releases this person has already listened to, and which are in their Listen next list.
    useEffect(() => {
        let cancelled = false;
        setListened(new Set());
        setListenNext(new Set());
        setPersonalReady(!userId);
        if (!userId || !discography?.length) return;

        const ids = discography.map((album) => album.albumId);
        Promise.all([getListenedAlbumIds(userId, ids), getListenNextIds(userId, ids)]).then(([heard, queued]) => {
            if (cancelled) return;
            setListened(heard);
            setListenNext(queued);
            setPersonalReady(true);
        });
        return () => {
            cancelled = true;
        };
        // Only when the person or the list of releases changes, not each time a release's tracks load.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [userId, discography?.length]);

    const toggleListenNext = async (albumId: string) => {
        if (!isAuthenticated) {
            setShowAuthModal(true);
            return;
        }
        if (busyAlbums.has(albumId)) return;

        setBusyAlbums((current) => new Set(current).add(albumId));
        try {
            if (listenNext.has(albumId)) {
                if (!(await removeFromListenNext(user.accountId, albumId))) throw new Error("Remove failed");
                setListenNext((current) => new Set([...current].filter((value) => value !== albumId)));
                toast({ title: "Removed from Listen next" });
            } else {
                // A release seen only here may not be in the database yet, and the list needs it to be.
                if (!(await ensureAlbumInDatabase(albumId))) throw new Error("Album not found");
                const { status } = await addToListenNext(user.accountId, albumId, "album");
                setListenNext((current) => new Set(current).add(albumId));
                toast({ title: status === "exists" ? "Already in Listen next" : "Added to Listen next" });
            }
        } catch (error) {
            console.error("Listen next error:", error);
            toast({ title: "Couldn't update Listen next", description: "Please try again.", variant: "destructive" });
        } finally {
            setBusyAlbums((current) => new Set([...current].filter((value) => value !== albumId)));
        }
    };

    // Track scroll position to toggle Back to Top button
    useEffect(() => {
        const handleScroll = () => {
            if (window.scrollY > 300) {
                setShowTopButton(true);
            } else {
                setShowTopButton(false);
            }
        };

        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    const scrollToTop = () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const updateAlbumTracks = (albumId: string, tracks: any[]) => {
        setDiscography(prev => {
            if (!prev) return null;
            const updated = prev.map(a => 
                a.albumId === albumId 
                ? { ...a, tracks, isLoaded: true } 
                : a
            );
            
            sessionStorage.setItem(CACHE_KEY, JSON.stringify(updated));
            return updated;
        });
    };

    const handleNavigation = () => {
        const state = {
            filter: filter,
            onlyUnheard,
            scrollY: window.scrollY
        };
        sessionStorage.setItem(STATE_KEY, JSON.stringify(state));
    };

    const matchesType = (a: DiscographyAlbum) => {
        if (filter === "all") return true;
        if (filter === "album") return a.album_type === "album";
        if (filter === "single") return a.album_type === "single" || a.album_type === "ep";
        return true;
    };
    const filteredDiscog = discography?.filter((a) => matchesType(a) && (!onlyUnheard || !listened.has(a.albumId)));

    // Progress counts full albums only, the same as on the artist page.
    const albumIds = (discography ?? []).filter((a) => a.album_type === "album").map((a) => a.albumId);
    const albumsListened = albumIds.filter((albumId) => listened.has(albumId)).length;
    const unheardCount = (discography ?? []).filter((a) => matchesType(a) && !listened.has(a.albumId)).length;

    if (notFound) {
        return (
            <div className="common-container text-center text-gray-300">
                <h1 className="text-2xl font-semibold mb-2">Discography not found.</h1>
                <Link to={`/artist/${id}`} onClick={handleNavigation} className="text-accent-400 hover:underline">
                    Back to Artist
                </Link>
            </div>
        );
    }

    return (
        <div className="common-container pb-20 relative">
            <div className="max-w-6xl w-full mx-auto">
                
                {/* Header Banner Section - Centered layout */}
                <div className="theme-dark relative w-full rounded-2xl overflow-hidden bg-gradient-to-b from-gray-900 to-black p-6 sm:p-8 border border-white/5 shadow-2xl mb-8 flex flex-col items-center text-center">
                    
                    {/* Back link positioned cleanly or neatly centered */}
                    <Link 
                        to={`/artist/${id}`} 
                        onClick={handleNavigation} 
                        className="text-xs font-bold text-accent-400 uppercase tracking-widest hover:underline mb-2 transition-colors"
                    >
                        ← Back to Artist
                    </Link>

                    <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight mb-5">
                        Discography
                    </h1>

                    {/* Centered Filter Buttons */}
                    <div className="flex items-center justify-center gap-2 bg-black/40 p-1.5 rounded-xl border border-white/5">
                        {["all", "album", "single"].map((t) => (
                            <button
                                key={t}
                                onClick={() => setFilter(t as any)}
                                className={`px-4 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${
                                    filter === t 
                                    ? "bg-emerald-500 text-on-accent shadow-lg" 
                                    : "text-gray-400 hover:text-white hover:bg-white/5"
                                }`}
                            >
                                {t}
                            </button>
                        ))}
                    </div>

                    {userId && !loading && albumIds.length > 0 && (
                        <div className="w-full max-w-md mt-5 text-left">
                            <ListenProgress total={albumIds.length} listened={albumsListened} />
                        </div>
                    )}

                    {userId && !loading && (
                        <button
                            type="button"
                            onClick={() => setOnlyUnheard((value) => !value)}
                            aria-pressed={onlyUnheard}
                            className={`mt-4 px-4 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider border transition-all ${
                                onlyUnheard
                                    ? "bg-emerald-500 text-on-accent border-emerald-500 shadow-lg"
                                    : "text-gray-300 border-white/10 hover:text-white hover:bg-white/5"
                            }`}
                        >
                            Not listened yet ({unheardCount})
                        </button>
                    )}
                </div>

                {/* Content Container */}
                <div className="w-full">
                    {loading && <DiscographyGridSkeleton />}
                    
                    {!loading && filteredDiscog?.length === 0 && (
                        <p className="text-center text-gray-400 py-12 bg-gray-900/40 rounded-2xl border border-white/5 text-sm">
                            {onlyUnheard ? "You've listened to everything here." : "No releases found for this filter."}
                        </p>
                    )}

                    {!loading && filteredDiscog?.map((album) => (
                        <div key={album.albumId} className="mb-6">
                            <DiscographyItem 
                                album={album} 
                                onUpdate={updateAlbumTracks}
                                handleNavigation={handleNavigation}
                                listened={listened.has(album.albumId)}
                                inListenNext={listenNext.has(album.albumId)}
                                listenNextBusy={busyAlbums.has(album.albumId)}
                                onToggleListenNext={personalReady ? toggleListenNext : undefined}
                            />
                        </div>
                    ))}
                </div>

            </div>

            <AuthModal isOpen={showAuthModal} onClose={() => setShowAuthModal(false)} />

            {/* Floating Back to Top Button (Visible on mobile/all screens when scrolled down) */}
            {showTopButton && (
                <button
                    onClick={scrollToTop}
                    className="fixed bottom-6 right-6 z-50 flex items-center justify-center w-11 h-11 rounded-full bg-emerald-500 text-on-accent shadow-2xl border border-white/10 hover:bg-emerald-400 transition-all active:scale-95 animate-fade-in"
                    aria-label="Back to top"
                >
                    <ArrowUp size={20} strokeWidth={2.5} />
                </button>
            )}
        </div>
    );
};

export default Discography;