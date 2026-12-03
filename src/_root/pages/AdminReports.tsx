import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useUserContext } from "@/lib/AuthContext";
import { useToast } from "@/hooks/use-toast";
import NotFound from "@/components/shared/NotFound";
import { timeAgo } from "@/lib/supabase/api";
import {
    checkIsAdmin,
    getReports,
    removeReportedContent,
    setReportStatus,
    type ReportRow,
    type ReportStatus,
} from "@/lib/supabase/api";

const FILTERS: { value: ReportStatus | "all"; label: string }[] = [
    { value: "open", label: "Open" },
    { value: "resolved", label: "Resolved" },
    { value: "dismissed", label: "Dismissed" },
    { value: "all", label: "All" },
];

// Where the report points: reviews and users have pages, comments live on their review (the id of which isn't stored here).
function targetLink(r: ReportRow): string | null {
    if (r.targetType === "review") return `/review/${r.targetId}`;
    if (r.targetType === "user") return `/profile/${r.targetId}`;
    return r.reported ? `/profile/${r.reported.id}` : null;
}

const AdminReports = () => {
    const { user, isAuthenticated } = useUserContext();
    const { toast } = useToast();
    const [allowed, setAllowed] = useState<boolean | null>(null);
    const [filter, setFilter] = useState<ReportStatus | "all">("open");
    const [reports, setReports] = useState<ReportRow[] | null>(null);
    const [error, setError] = useState(false);
    const [busyId, setBusyId] = useState<string | null>(null);

    useEffect(() => {
        if (!isAuthenticated) {
            setAllowed(false);
            return;
        }
        checkIsAdmin(user.accountId).then(setAllowed);
    }, [isAuthenticated, user.accountId]);

    const load = useCallback(async () => {
        setError(false);
        setReports(null);
        try {
            setReports(await getReports(filter));
        } catch (e) {
            console.error("Failed to load reports:", e);
            setError(true);
        }
    }, [filter]);

    useEffect(() => {
        if (allowed) load();
    }, [allowed, load]);

    const act = async (report: ReportRow, status: ReportStatus, takeDown = false) => {
        setBusyId(report.id);
        if (takeDown && !(await removeReportedContent(report))) {
            toast({ title: "Couldn't remove it", description: "It may already be gone, or something depends on it.", variant: "destructive" });
            setBusyId(null);
            return;
        }
        const ok = await setReportStatus(report.id, status, user.accountId);
        setBusyId(null);
        if (!ok) {
            toast({ title: "Couldn't update the report", variant: "destructive" });
            return;
        }
        toast({ title: takeDown ? "Removed and resolved" : status === "dismissed" ? "Dismissed" : status === "open" ? "Reopened" : "Marked resolved" });
        load();
    };

    // Not an admin: look like any other missing page rather than advertising that one exists.
    if (allowed === false) return <NotFound />;
    if (allowed === null) return <p className="p-8 text-center text-gray-500">Loading…</p>;

    return (
        <div className="w-full max-w-3xl mx-auto px-4 py-6">
            <h1 className="text-2xl font-bold text-white mb-1">Reports</h1>
            <p className="text-sm text-gray-400 mb-5">What people have reported. Only moderators can see this page.</p>

            <div className="flex gap-2 mb-5 flex-wrap" role="tablist">
                {FILTERS.map((f) => (
                    <button
                        key={f.value}
                        role="tab"
                        aria-selected={filter === f.value}
                        onClick={() => setFilter(f.value)}
                        className={`px-3 py-1.5 rounded-full text-xs font-bold border transition ${
                            filter === f.value ? "bg-emerald-500 text-on-accent border-emerald-500" : "border-gray-700 text-gray-300 hover:bg-gray-800"
                        }`}
                    >
                        {f.label}
                    </button>
                ))}
            </div>

            {error ? (
                <div className="text-sm text-gray-400">
                    Couldn't load reports. <button onClick={load} className="underline text-white">Try again</button>
                </div>
            ) : reports === null ? (
                <p className="text-sm text-gray-500">Loading…</p>
            ) : reports.length === 0 ? (
                <p className="text-sm text-gray-400 py-10 text-center border border-gray-800 rounded-2xl">Nothing here.</p>
            ) : (
                <ul className="space-y-3">
                    {reports.map((r) => {
                        const link = targetLink(r);
                        const busy = busyId === r.id;
                        return (
                            <li key={r.id} className="p-4 rounded-2xl border border-gray-800 bg-gray-900/40">
                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-400 mb-2">
                                    <span className="uppercase tracking-wider font-bold text-gray-300">{r.targetType}</span>
                                    <span>{timeAgo(r.createdAt)}</span>
                                    {r.status !== "open" && <span className="uppercase font-bold text-gray-500">{r.status}</span>}
                                </div>
                                <p className="text-white font-semibold">{r.reason}</p>
                                {r.details && <p className="text-sm text-gray-300 mt-1 break-words">"{r.details}"</p>}
                                {r.snapshot && (
                                    <blockquote className="mt-3 pl-3 border-l-2 border-gray-700 text-sm text-gray-300 whitespace-pre-wrap break-words">{r.snapshot}</blockquote>
                                )}
                                <p className="text-xs text-gray-500 mt-3">
                                    Reported by {r.reporter ? <Link to={`/profile/${r.reporter.id}`} className="underline">@{r.reporter.username}</Link> : "a deleted account"}
                                    {r.reported && (
                                        <> · About <Link to={`/profile/${r.reported.id}`} className="underline">@{r.reported.username}</Link></>
                                    )}
                                    {link && <> · <Link to={link} className="underline">Open</Link></>}
                                </p>

                                <div className="flex flex-wrap gap-2 mt-4">
                                    {r.status === "open" ? (
                                        <>
                                            {r.targetType !== "user" && (
                                                <button disabled={busy} onClick={() => act(r, "resolved", true)} className="px-3 py-1.5 rounded-lg text-xs font-bold bg-red-500/20 text-danger-400 hover:bg-red-500/30 disabled:opacity-50">
                                                    Remove {r.targetType}
                                                </button>
                                            )}
                                            <button disabled={busy} onClick={() => act(r, "resolved")} className="px-3 py-1.5 rounded-lg text-xs font-bold bg-gray-800 text-white hover:bg-gray-700 disabled:opacity-50">
                                                Mark resolved
                                            </button>
                                            <button disabled={busy} onClick={() => act(r, "dismissed")} className="px-3 py-1.5 rounded-lg text-xs font-bold text-gray-400 hover:text-white disabled:opacity-50">
                                                Dismiss
                                            </button>
                                        </>
                                    ) : (
                                        <button disabled={busy} onClick={() => act(r, "open")} className="px-3 py-1.5 rounded-lg text-xs font-bold bg-gray-800 text-white hover:bg-gray-700 disabled:opacity-50">
                                            Reopen
                                        </button>
                                    )}
                                </div>
                            </li>
                        );
                    })}
                </ul>
            )}
        </div>
    );
};

export default AdminReports;
