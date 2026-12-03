import { useCallback, useEffect, useState } from "react";
import { useUserContext } from "@/lib/AuthContext";
import NotFound from "@/components/shared/NotFound";
import { checkIsAdmin, getAdminStats, type AdminStats as Stats, type DailyStat } from "@/lib/supabase/api";

const RANGES = [7, 30, 90];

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

    const load = useCallback(async () => {
        setError(false);
        setStats(null);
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
                </div>
            )}
        </div>
    );
};

export default AdminStats;
