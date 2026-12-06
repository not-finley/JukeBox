import { useCallback, useEffect, useState } from "react";
import { useUserContext } from "@/lib/AuthContext";
import NotFound from "@/components/shared/NotFound";
import { checkIsAdmin, getAdminStats, getTasteStats, type AdminStats as Stats, type DailyStat, type TasteStats } from "@/lib/supabase/api";

const RANGES = [7, 30, 90];

// A ranked list with a bar behind each row, sized against the biggest.
const RankList = ({ title, note, rows, empty }: { title: string; note?: string; rows: { key: string; label: string; value: number; detail: string }[]; empty: string }) => {
    const max = Math.max(1, ...rows.map((row) => row.value));
    return (
        <section className="p-4 rounded-2xl border border-gray-800 bg-gray-900/40">
            <h2 className="text-sm font-semibold text-white">{title}</h2>
            {note && <p className="text-xs text-gray-500 mt-1">{note}</p>}
            {rows.length === 0 ? (
                <p className="text-sm text-gray-500 mt-3">{empty}</p>
            ) : (
                <ol className="mt-3 space-y-1.5">
                    {rows.map((row) => (
                        <li key={row.key} className="relative rounded-md overflow-hidden">
                            <div className="absolute inset-y-0 left-0 bg-emerald-500/20" style={{ width: `${(row.value / max) * 100}%` }} aria-hidden />
                            <div className="relative flex items-baseline justify-between gap-3 px-2 py-1 text-sm">
                                <span className="text-white truncate">{row.label}</span>
                                <span className="text-xs text-gray-400 tabular-nums shrink-0">{row.detail}</span>
                            </div>
                        </li>
                    ))}
                </ol>
            )}
        </section>
    );
};

const plural = (n: number, word: string) => `${n.toLocaleString()} ${word}${n === 1 ? "" : "s"}`;

const TasteSection = ({ taste, error, days }: { taste: TasteStats | null; error: boolean; days: number }) => {
    if (error) {
        return <p className="text-sm text-gray-400">Couldn't load the artist and genre numbers. Make sure the genre_artist_stats migration has been run.</p>;
    }
    if (!taste) return <p className="text-sm text-gray-500">Loading artists and genres…</p>;

    const coverage = taste.coverage;
    const listens = coverage?.listens ?? 0;
    const genreShare = listens > 0 ? Math.round(((coverage?.listens_with_genre ?? 0) / listens) * 100) : 0;
    const lowCoverage = listens > 0 && genreShare < 70;

    return (
        <div className="space-y-5">
            <h2 className="text-lg font-bold text-white pt-2">Artists and genres</h2>
            {coverage && (
                <p className="text-xs text-gray-400">
                    Genres are known for {coverage.artists_with_genres.toLocaleString()} of {coverage.artists.toLocaleString()} artists, which covers {genreShare}% of
                    the last {days} days of listens.
                    {lowCoverage && " Genre numbers are incomplete until more artists have genres: run the backfill script."}
                </p>
            )}
            <div className="grid gap-5 md:grid-cols-2">
                <RankList
                    title={`Top artists, ${days} days`}
                    rows={(taste.top_artists ?? []).map((a) => ({ key: a.artist_id, label: a.name, value: a.listens, detail: `${plural(a.listens, "listen")} · ${plural(a.listeners, "person")}` }))}
                    empty="No listens in this range."
                />
                <RankList
                    title="Rising artists"
                    note={`Most new listens compared with the ${days} days before. Needs at least 3.`}
                    rows={(taste.rising_artists ?? []).map((a) => ({ key: a.artist_id, label: a.name, value: a.change, detail: `+${a.change} (${a.before} → ${a.listens})` }))}
                    empty="No artist has picked up enough listens yet."
                />
                <RankList
                    title={`Top genres, ${days} days`}
                    note="A listen counts once per genre, even when an album has several artists in it."
                    rows={(taste.top_genres ?? []).map((g) => ({ key: g.name, label: g.name, value: g.listens, detail: `${plural(g.listens, "listen")} · ${plural(g.listeners, "person")}` }))}
                    empty="No genres yet. Run the backfill script."
                />
                <RankList
                    title="Highest rated genres"
                    note="All time, average of the ratings people gave. Only genres with at least 5 ratings."
                    rows={(taste.rated_genres ?? []).map((g) => ({ key: g.name, label: g.name, value: Number(g.average), detail: `${Number(g.average).toFixed(2)} · ${plural(g.ratings, "rating")}` }))}
                    empty="Not enough ratings yet."
                />
            </div>
        </div>
    );
};

const percent = (part: number, whole: number) => (whole > 0 ? `${Math.round((part / whole) * 100)}%` : "–");

const StatCard = ({ label, value, note }: { label: string; value: number | string; note?: string }) => (
    <div className="p-4 rounded-2xl border border-gray-800 bg-gray-900/40">
        <p className="text-2xl font-bold text-white tabular-nums">{typeof value === "number" ? value.toLocaleString() : value}</p>
        <p className="text-xs uppercase tracking-wider text-gray-400 mt-1">{label}</p>
        {note && <p className="text-xs text-gray-500 mt-1">{note}</p>}
    </div>
);

// A bar per day. Plain divs: this is one small chart on an admin page, not worth a charting library.
const DailyBars = ({ title, rows, pick }: { title: string; rows: DailyStat[]; pick: (row: DailyStat) => number }) => {
    const max = Math.max(1, ...rows.map(pick));
    const total = rows.reduce((sum, row) => sum + pick(row), 0);
    return (
        <section className="p-4 rounded-2xl border border-gray-800 bg-gray-900/40">
            <div className="flex items-baseline justify-between mb-3">
                <h2 className="text-sm font-semibold text-white">{title}</h2>
                <span className="text-xs text-gray-400 tabular-nums">{total.toLocaleString()} total</span>
            </div>
            <div className="flex items-end gap-px h-24" role="img" aria-label={`${title} per day, ${total} in total`}>
                {rows.map((row) => {
                    const value = pick(row);
                    return (
                        <div
                            key={row.day}
                            title={`${row.day}: ${value}`}
                            className="flex-1 min-w-px rounded-t-sm bg-emerald-500/80"
                            style={{ height: `${Math.max(value > 0 ? 4 : 1, (value / max) * 100)}%`, opacity: value > 0 ? 1 : 0.2 }}
                        />
                    );
                })}
            </div>
            <div className="flex justify-between text-[10px] text-gray-500 mt-1">
                <span>{rows[0]?.day}</span>
                <span>{rows[rows.length - 1]?.day}</span>
            </div>
        </section>
    );
};

const AdminStats = () => {
    const { user, isAuthenticated } = useUserContext();
    const [allowed, setAllowed] = useState<boolean | null>(null);
    const [days, setDays] = useState(30);
    const [stats, setStats] = useState<Stats | null>(null);
    const [error, setError] = useState(false);

    useEffect(() => {
        if (!isAuthenticated) {
            setAllowed(false);
            return;
        }
        checkIsAdmin(user.accountId).then(setAllowed);
    }, [isAuthenticated, user.accountId]);

    const [taste, setTaste] = useState<TasteStats | null>(null);
    const [tasteError, setTasteError] = useState(false);

    const load = useCallback(async () => {
        setError(false);
        setStats(null);
        setTasteError(false);
        setTaste(null);
        // Separate calls: the main page still works if the artist and genre migration hasn't been run.
        getTasteStats(days)
            .then(setTaste)
            .catch((e) => {
                console.error("Failed to load artist and genre stats:", e);
                setTasteError(true);
            });
        try {
            setStats(await getAdminStats(days));
        } catch (e) {
            console.error("Failed to load stats:", e);
            setError(true);
        }
    }, [days]);

    useEffect(() => {
        if (allowed) load();
    }, [allowed, load]);

    // Not an admin: look like any other missing page rather than advertising that one exists.
    if (allowed === false) return <NotFound />;
    if (allowed === null) return <p className="p-8 text-center text-gray-500">Loading…</p>;

    const cohort = stats?.cohort;

    return (
        <div className="w-full max-w-3xl mx-auto px-4 py-6">
            <h1 className="text-2xl font-bold text-white mb-1">Stats</h1>
            <p className="text-sm text-gray-400 mb-5">
                Worked out from what people have done in the app. "Active" means they logged a listen, wrote a review or followed someone.
            </p>

            <div className="flex gap-2 mb-5" role="tablist">
                {RANGES.map((range) => (
                    <button
                        key={range}
                        role="tab"
                        aria-selected={days === range}
                        onClick={() => setDays(range)}
                        className={`px-3 py-1.5 rounded-full text-xs font-bold border transition ${
                            days === range ? "bg-emerald-500 text-on-accent border-emerald-500" : "border-gray-700 text-gray-300 hover:bg-gray-800"
                        }`}
                    >
                        {range} days
                    </button>
                ))}
            </div>

            {error ? (
                <div className="text-sm text-gray-400">
                    Couldn't load stats. Make sure the admin_stats migration has been run.{" "}
                    <button onClick={load} className="underline text-white">Try again</button>
                </div>
            ) : !stats ? (
                <p className="text-sm text-gray-500">Loading…</p>
            ) : (
                <div className="space-y-5">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <StatCard label="People" value={stats.totals.users} />
                        <StatCard label="Active today" value={stats.totals.active_1d} />
                        <StatCard label="Active, 7 days" value={stats.totals.active_7d} />
                        <StatCard label="Active, 30 days" value={stats.totals.active_30d} />
                        <StatCard label="Listens" value={stats.totals.album_listens + stats.totals.song_listens} note="All time" />
                        <StatCard label="Reviews" value={stats.totals.reviews} note="All time" />
                        <StatCard label="Follows" value={stats.totals.follows} note="All time" />
                    </div>

                    <section className="p-4 rounded-2xl border border-gray-800 bg-gray-900/40">
                        <h2 className="text-sm font-semibold text-white mb-1">New people: what happened in their first week</h2>
                        <p className="text-xs text-gray-500 mb-3">
                            Everyone who joined in the last {stats.days} days, at least a week ago. "Came back" means active on a later day, so what
                            they did while signing up doesn't count.
                        </p>
                        {cohort && cohort.size > 0 ? (
                            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                                <div><dd className="text-xl font-bold text-white tabular-nums">{cohort.size}</dd><dt className="text-xs text-gray-400">Joined</dt></div>
                                <div><dd className="text-xl font-bold text-white tabular-nums">{percent(cohort.came_back, cohort.size)}</dd><dt className="text-xs text-gray-400">Came back ({cohort.came_back})</dt></div>
                                <div><dd className="text-xl font-bold text-white tabular-nums">{percent(cohort.reviewed, cohort.size)}</dd><dt className="text-xs text-gray-400">Wrote a review ({cohort.reviewed})</dt></div>
                                <div><dd className="text-xl font-bold text-white tabular-nums">{percent(cohort.followed, cohort.size)}</dd><dt className="text-xs text-gray-400">Followed someone ({cohort.followed})</dt></div>
                            </dl>
                        ) : (
                            <p className="text-sm text-gray-500">No one has been around for a week yet in this range.</p>
                        )}
                    </section>

                    <DailyBars title="New people" rows={stats.daily} pick={(r) => r.signups} />
                    <DailyBars title="Active people" rows={stats.daily} pick={(r) => r.active} />
                    <DailyBars title="Listens" rows={stats.daily} pick={(r) => r.listens} />
                    <DailyBars title="Reviews" rows={stats.daily} pick={(r) => r.reviews} />

                    <TasteSection taste={taste} error={tasteError} days={stats.days} />
                </div>
            )}
        </div>
    );
};

export default AdminStats;
