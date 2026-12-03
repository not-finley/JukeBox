import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Ban } from "lucide-react";
import { useBlockedUsers } from "@/lib/blockedUsers";
import { getUsernames } from "@/lib/supabase/api";

// The only place to find someone you blocked, because their reviews and profile are hidden everywhere else.
const BlockedUsers = () => {
    const { blocked, unblock, loaded } = useBlockedUsers();
    const [names, setNames] = useState<Record<string, string>>({});
    const ids = [...blocked];
    const key = ids.join(",");

    useEffect(() => {
        let cancelled = false;
        const missing = ids.filter((id) => !(id in names));
        if (missing.length) getUsernames(missing).then((found) => !cancelled && setNames((n) => ({ ...n, ...found })));
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key]);

    return (
        <section>
            <h2 className="text-xs uppercase tracking-[0.2em] font-bold text-gray-500 mb-4 px-2">Blocked users</h2>
            <div className="bg-gray-900/40 border border-gray-800 rounded-2xl overflow-hidden">
                {!loaded ? (
                    <p className="p-4 text-sm text-gray-500">Loading…</p>
                ) : ids.length === 0 ? (
                    <div className="p-4 flex items-center gap-3 text-sm text-gray-400">
                        <Ban size={18} className="text-gray-500" aria-hidden />
                        You haven't blocked anyone. You can block someone from their profile, or from a review or comment.
                    </div>
                ) : (
                    <ul>
                        {ids.map((id) => (
                            <li key={id} className="flex items-center justify-between gap-3 p-4 border-b border-gray-800/60 last:border-b-0">
                                <Link to={`/profile/${id}`} className="text-sm font-semibold text-white truncate hover:underline">
                                    {names[id] ? `@${names[id]}` : "Loading…"}
                                </Link>
                                <button onClick={() => unblock(id)} className="text-xs font-bold px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-white">
                                    Unblock
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </section>
    );
};

export default BlockedUsers;
