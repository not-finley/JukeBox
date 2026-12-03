import { useState } from "react";
import { Ban } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useUserContext } from "@/lib/AuthContext";
import { useBlockedUsers } from "@/lib/blockedUsers";
import AuthModal from "@/components/shared/AuthModal";

interface BlockUserButtonProps {
    userId: string;
    username: string;
    className?: string;
    // Called after the block succeeds (for example to leave the page).
    onBlocked?: () => void;
}

// Two taps on purpose: blocking hides someone everywhere, so a stray tap shouldn't do it.
const BlockUserButton = ({ userId, username, className = "", onBlocked }: BlockUserButtonProps) => {
    const { user, isAuthenticated } = useUserContext();
    const { block } = useBlockedUsers();
    const { toast } = useToast();
    const [confirming, setConfirming] = useState(false);
    const [busy, setBusy] = useState(false);
    const [showAuth, setShowAuth] = useState(false);

    if (isAuthenticated && userId === user.accountId) return null;

    const stop = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
    };

    const confirm = async (e: React.MouseEvent) => {
        stop(e);
        if (busy) return;
        setBusy(true);
        const ok = await block(userId);
        setBusy(false);
        setConfirming(false);
        if (ok) {
            toast({ title: `Blocked @${username}`, description: "You won't see their reviews or comments. You can unblock them from their profile." });
            onBlocked?.();
        } else {
            toast({ title: "Couldn't block this user", description: "Please try again.", variant: "destructive" });
        }
    };

    if (confirming) {
        return (
            <span className={`inline-flex items-center gap-2 text-xs ${className}`} onClick={stop}>
                <span className="text-gray-300">Block @{username}?</span>
                <button type="button" onClick={confirm} disabled={busy} className="font-bold text-danger-400 hover:text-danger-300 disabled:opacity-50">
                    {busy ? "Blocking…" : "Block"}
                </button>
                <button type="button" onClick={(e) => { stop(e); setConfirming(false); }} className="text-gray-400 hover:text-white">
                    Cancel
                </button>
            </span>
        );
    }

    return (
        <>
            <button
                type="button"
                onClick={(e) => {
                    stop(e);
                    if (isAuthenticated) setConfirming(true);
                    else setShowAuth(true);
                }}
                className={`inline-flex items-center gap-1 text-xs text-gray-500 hover:text-danger-400 transition-colors ${className}`}
                aria-label={`Block ${username}`}
            >
                <Ban size={13} aria-hidden />
                Block
            </button>
            <AuthModal isOpen={showAuth} onClose={() => setShowAuth(false)} />
        </>
    );
};

export default BlockUserButton;
