import { useEffect, useState } from "react";
import Avatar from "@/components/shared/Avatar";
import { useLocation, useNavigate } from "react-router-dom";
import { Check, Disc, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useUserContext } from "@/lib/AuthContext";
import { markWelcomeDone } from "@/lib/onboarding";
import { trackEvent } from "@/lib/analytics";
import { resetScroll } from "@/lib/scroll";
import { getSpotifyToken, searchSpotifyByType } from "@/lib/integrations/spotify";
import type { SearchResult } from "@/lib/integrations/spotifyApi";
import {
    MAX_TASTE_PICKS,
    addFollow,
    getSuggestedPeople,
    removeFollow,
    saveTasteSelections,
    type SuggestedPerson,
    type TastePick,
} from "@/lib/supabase/api";

type Step = "albums" | "people";

const toPick = (result: SearchResult): TastePick => ({
    id: result.id,
    name: result.title ?? result.name ?? "",
    artist: result.artist ?? result.artists?.[0]?.name ?? "",
    album_cover_url: result.album_cover_url ?? result.image_url ?? "",
});

const Welcome = () => {
    const { user } = useUserContext();
    const navigate = useNavigate();
    const location = useLocation();
    const { toast } = useToast();
    const next = (location.state as { next?: string } | null)?.next || "/home";

    const [step, setStep] = useState<Step>("albums");
    const [query, setQuery] = useState("");
    const [results, setResults] = useState<TastePick[]>([]);
    const [searching, setSearching] = useState(false);
    const [picks, setPicks] = useState<TastePick[]>([]);
    const [saving, setSaving] = useState(false);
    const [progress, setProgress] = useState(0);
    const [people, setPeople] = useState<SuggestedPerson[] | null>(null);
    const [following, setFollowing] = useState<Set<string>>(new Set());

    useEffect(() => {
        resetScroll();
    }, [step]);

    useEffect(() => {
        const q = query.trim();
        if (q.length < 2) {
            setResults([]);
            setSearching(false);
            return;
        }

        let cancelled = false;
        setSearching(true);
        const timer = setTimeout(async () => {
            try {
                const found = await searchSpotifyByType(q, "album", await getSpotifyToken());
                if (!cancelled) setResults(found.map(toPick));
            } catch (error) {
                console.error("Album search failed:", error);
                if (!cancelled) setResults([]);
            } finally {
                if (!cancelled) setSearching(false);
            }
        }, 350);

        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [query]);

    const finish = () => {
        if (user.accountId) markWelcomeDone(user.accountId);
        trackEvent("onboarding_done", { picked: picks.length, followed: following.size });
        navigate(next, { replace: true });
    };

    const togglePick = (pick: TastePick) => {
        setPicks((current) => {
            if (current.some((p) => p.id === pick.id)) return current.filter((p) => p.id !== pick.id);
            return current.length < MAX_TASTE_PICKS ? [...current, pick] : current;
        });
    };

    const handleContinue = async () => {
        if (!user.accountId || picks.length === 0 || saving) return;

        setSaving(true);
        setProgress(0);
        try {
            const { saved, failed } = await saveTasteSelections(user.accountId, picks, (done) => setProgress(done));
            if (failed.length > 0) {
                toast({
                    title: `Couldn't add ${failed.length} album${failed.length === 1 ? "" : "s"}`,
                    description: "You can add them later from the album page.",
                });
            }
            setStep("people");
            getSuggestedPeople(user.accountId, saved.map((p) => p.id))
                .then(setPeople)
                .catch((error) => {
                    console.error("Could not load suggestions:", error);
                    setPeople([]);
                });
        } catch (error) {
            console.error("Could not save taste picks:", error);
            toast({ title: "Couldn't save your picks", description: "Please try again.", variant: "destructive" });
        } finally {
            setSaving(false);
        }
    };

    const toggleFollow = async (person: SuggestedPerson) => {
        if (!user.accountId) return;
        const isFollowing = following.has(person.userId);
        const ok = isFollowing ? await removeFollow(person.userId, user.accountId) : await addFollow(person.userId, user.accountId);

        if (!ok) {
            toast({ title: "Couldn't update follow", description: "Please try again.", variant: "destructive" });
            return;
        }
        setFollowing((current) => {
            const updated = new Set(current);
            if (isFollowing) updated.delete(person.userId);
            else updated.add(person.userId);
            return updated;
        });
    };

    const greeting = user.name?.split(" ")[0] || user.username;

    if (step === "people") {
        return (
            <div className="w-full max-w-2xl mx-auto py-6">
                <h1 className="text-2xl sm:text-3xl font-bold text-white">Follow a few people</h1>
                <p className="text-gray-400 text-sm mt-1 mb-6">Your home feed shows what the people you follow are listening to.</p>

                {people === null ? (
                    <p className="text-gray-500 text-sm py-8 text-center" role="status">Finding people for you…</p>
                ) : people.length === 0 ? (
                    <p className="text-gray-400 text-sm py-8 text-center bg-gray-900/40 rounded-2xl border border-white/5">
                        No suggestions yet. People will show up here as more join.
                    </p>
                ) : (
                    <ul className="space-y-2">
                        {people.map((person) => {
                            const isFollowing = following.has(person.userId);
                            return (
                                <li key={person.userId} className="flex items-center gap-3 p-3 rounded-xl bg-gray-900/40 border border-gray-800">
                                    <Avatar src={person.avatarUrl} alt="" className="w-11 h-11 rounded-full object-cover bg-gray-800 shrink-0" />
                                    <div className="min-w-0 flex-1">
                                        <p className="text-sm font-semibold text-white truncate">{person.name}</p>
                                        <p className="text-xs text-gray-500 truncate">@{person.username} · {person.reason}</p>
                                    </div>
                                    <Button
                                        type="button"
                                        onClick={() => toggleFollow(person)}
                                        aria-pressed={isFollowing}
                                        className={`h-9 px-4 rounded-lg text-xs font-bold uppercase tracking-wider ${
                                            isFollowing ? "bg-white/10 text-white border border-white/10 hover:bg-white/20" : "bg-emerald-500 text-black hover:bg-emerald-400"
                                        }`}
                                    >
                                        {isFollowing ? "Following" : "Follow"}
                                    </Button>
                                </li>
                            );
                        })}
                    </ul>
                )}

                <div className="mt-8 flex justify-end">
                    <Button type="button" onClick={finish} className="shad-button_primary px-8">
                        {following.size > 0 ? "Done" : "Skip for now"}
                    </Button>
                </div>
            </div>
        );
    }

    return (
        <div className="w-full max-w-3xl mx-auto py-6">
            <h1 className="text-2xl sm:text-3xl font-bold text-white">Welcome, {greeting}</h1>
            <p className="text-gray-400 text-sm mt-1 mb-6">
                Pick up to {MAX_TASTE_PICKS} albums you love. They go on your profile, and we'll find people with similar taste.
            </p>

            <div className="grid grid-cols-5 gap-2 sm:gap-3 mb-2">
                {[...Array(MAX_TASTE_PICKS)].map((_, i) => {
                    const pick = picks[i];
                    return (
                        <div key={i} className={`relative aspect-square rounded-lg overflow-hidden border-2 ${pick ? "border-gray-800" : "border-dashed border-emerald-500/30"}`}>
                            {pick ? (
                                <>
                                    <img src={pick.album_cover_url} alt={`${pick.name} by ${pick.artist}`} className="w-full h-full object-cover" />
                                    <button
                                        type="button"
                                        onClick={() => togglePick(pick)}
                                        aria-label={`Remove ${pick.name}`}
                                        className="theme-dark absolute top-1 right-1 w-5 h-5 rounded-full bg-black/70 text-white flex items-center justify-center hover:bg-red-500"
                                    >
                                        <X size={12} />
                                    </button>
                                </>
                            ) : (
                                <div className="h-full flex items-center justify-center text-gray-700">
                                    <Disc size={22} className="opacity-30" aria-hidden />
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
            <p className="text-xs text-gray-500 mb-6" aria-live="polite">{picks.length} of {MAX_TASTE_PICKS} chosen</p>

            <label htmlFor="taste-search" className="sr-only">Search for an album</label>
            <div className="relative mb-4">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" aria-hidden />
                <Input
                    id="taste-search"
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search for an album or artist"
                    autoComplete="off"
                    className="shad-input pl-9"
                />
            </div>

            {searching && <p className="text-gray-500 text-sm py-4 text-center" role="status">Searching…</p>}
            {!searching && query.trim().length >= 2 && results.length === 0 && (
                <p className="text-gray-500 text-sm py-4 text-center">No albums found. Try another search.</p>
            )}
            {!searching && query.trim().length < 2 && picks.length === 0 && (
                <p className="text-gray-500 text-sm py-6 text-center">Start typing to find an album you love.</p>
            )}

            <ul className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
                {results.map((album) => {
                    const selected = picks.some((p) => p.id === album.id);
                    const full = picks.length >= MAX_TASTE_PICKS && !selected;
                    return (
                        <li key={album.id}>
                            <button
                                type="button"
                                onClick={() => togglePick(album)}
                                disabled={full}
                                aria-pressed={selected}
                                className={`group w-full text-left transition-all ${full ? "opacity-40 cursor-not-allowed" : ""}`}
                            >
                                <div className={`relative aspect-square rounded-lg overflow-hidden border-2 ${selected ? "border-emerald-500" : "border-transparent group-hover:border-emerald-500/50"}`}>
                                    <img src={album.album_cover_url || "/assets/icons/music-placeholder.png"} alt="" className="w-full h-full object-cover" />
                                    {selected && (
                                        <div className="absolute inset-0 bg-emerald-500/30 flex items-center justify-center">
                                            <Check size={28} className="text-white" aria-hidden />
                                        </div>
                                    )}
                                </div>
                                <p className="text-xs font-semibold text-white mt-1.5 truncate">{album.name}</p>
                                <p className="text-[11px] text-gray-500 truncate">{album.artist}</p>
                            </button>
                        </li>
                    );
                })}
            </ul>

            <div className="mt-8 flex items-center justify-between gap-4">
                <button type="button" onClick={finish} disabled={saving} className="text-sm text-gray-400 hover:text-white underline disabled:opacity-50">
                    Skip for now
                </button>
                <Button
                    type="button"
                    onClick={handleContinue}
                    disabled={picks.length === 0 || saving}
                    className="shad-button_primary px-8"
                >
                    {saving ? `Saving… ${progress}/${picks.length}` : "Continue"}
                </Button>
            </div>
        </div>
    );
};

export default Welcome;
