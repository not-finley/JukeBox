import { useEffect, useState } from "react";
import { Bookmark, BookmarkCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useUserContext } from "@/lib/AuthContext";
import { addToListenNext, isInListenNext, removeFromListenNext, type ListenNextType } from "@/lib/supabase/api";

interface ListenNextButtonProps {
    itemId: string;
    type: ListenNextType;
    // Bump this after recording a listen: doing so removes the item from the list, so the button re-checks.
    refreshKey?: number;
    onRequireAuth: () => void;
}

const ListenNextButton = ({ itemId, type, refreshKey = 0, onRequireAuth }: ListenNextButtonProps) => {
    const { user, isAuthenticated } = useUserContext();
    const { toast } = useToast();
    const [inList, setInList] = useState(false);
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        if (!isAuthenticated || !user.accountId || !itemId) {
            setInList(false);
            return;
        }
        let cancelled = false;
        isInListenNext(user.accountId, itemId).then((value) => {
            if (!cancelled) setInList(value);
        });
        return () => { cancelled = true; };
    }, [isAuthenticated, user.accountId, itemId, refreshKey]);

    const toggle = async () => {
        if (!isAuthenticated) {
            onRequireAuth();
            return;
        }
        if (busy) return;

        setBusy(true);
        try {
            if (inList) {
                if (!(await removeFromListenNext(user.accountId, itemId))) throw new Error("Remove failed");
                setInList(false);
                toast({ title: "Removed from Listen next" });
            } else {
                const { status } = await addToListenNext(user.accountId, itemId, type);
                setInList(true);
                toast({ title: status === "exists" ? "Already in Listen next" : "Added to Listen next" });
            }
        } catch (error) {
            console.error("Listen next error:", error);
            toast({ title: "Couldn't update Listen next", description: "Please try again.", variant: "destructive" });
        } finally {
            setBusy(false);
        }
    };

    return (
        <Button
            onClick={toggle}
            disabled={busy}
            aria-pressed={inList}
            className={`flex items-center gap-2 font-bold h-10 px-4 rounded-xl transition-all active:scale-95 border ${
                inList
                    ? "bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border-emerald-500/40"
                    : "bg-white/10 hover:bg-white/20 text-white border-white/10"
            }`}
        >
            {inList ? <BookmarkCheck size={18} /> : <Bookmark size={18} />}
            <span className="text-xs uppercase tracking-wider">{inList ? "In Listen next" : "Listen next"}</span>
        </Button>
    );
};

export default ListenNextButton;
