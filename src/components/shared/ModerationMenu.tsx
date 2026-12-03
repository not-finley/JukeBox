import { useEffect, useRef, useState } from "react";
import { MoreHorizontal } from "lucide-react";
import BlockUserButton from "@/components/shared/BlockUserButton";
import ReportButton from "@/components/shared/ReportButton";
import { useUserContext } from "@/lib/AuthContext";
import type { ReportTargetType } from "@/lib/supabase/api";

interface ModerationMenuProps {
    targetType: ReportTargetType;
    targetId: string;
    // Who wrote it (or who the profile is). Nobody gets a menu for their own content.
    reportedUserId: string;
    username: string;
    // The text saved with a report.
    snapshot: string;
    // "button" is a square button beside Follow, "inline" a small icon in a row of text links.
    appearance?: "button" | "inline";
    // Which edge of the trigger the menu lines up with. Use "left" when the trigger sits near the left of the screen.
    align?: "left" | "right";
}

// Report and Block are rarely used and can't be undone with a slip of the thumb, so they live behind a "more" button
// instead of crowding the actions people use all the time. The panel is hidden rather than removed when closed:
// Report's form and Block's confirmation belong to those buttons and must survive the menu closing.
const ModerationMenu = ({ targetType, targetId, reportedUserId, username, snapshot, appearance = "button", align = "right" }: ModerationMenuProps) => {
    const { user, isAuthenticated } = useUserContext();
    const [open, setOpen] = useState(false);
    const root = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open) return;
        const onPointerDown = (e: PointerEvent) => {
            if (root.current && !root.current.contains(e.target as Node)) setOpen(false);
        };
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") setOpen(false);
        };
        document.addEventListener("pointerdown", onPointerDown);
        document.addEventListener("keydown", onKeyDown);
        return () => {
            document.removeEventListener("pointerdown", onPointerDown);
            document.removeEventListener("keydown", onKeyDown);
        };
    }, [open]);

    if (isAuthenticated && reportedUserId === user.accountId) return null;

    return (
        <div ref={root} className="relative shrink-0">
            <button
                type="button"
                onClick={(e) => {
                    // Often inside a card that is itself a link.
                    e.preventDefault();
                    e.stopPropagation();
                    setOpen((value) => !value);
                }}
                aria-label="More actions"
                aria-haspopup="menu"
                aria-expanded={open}
                className={
                    appearance === "button"
                        ? "inline-flex items-center justify-center h-[34px] w-[34px] bg-gray-800 hover:bg-gray-700 rounded-md transition text-gray-400 hover:text-white"
                        : "inline-flex items-center justify-center h-6 w-6 -my-1 rounded-md transition text-gray-500 hover:text-white hover:bg-white/10"
                }
            >
                <MoreHorizontal size={appearance === "button" ? 18 : 16} aria-hidden />
            </button>

            <div
                role="menu"
                hidden={!open}
                className={`absolute ${align === "left" ? "left-0" : "right-0"} top-full mt-2 w-56 z-30 rounded-xl border border-gray-800 bg-gray-900 shadow-xl overflow-hidden divide-y divide-gray-800 text-left`}
            >
                {/* Report opens a form over the page, so the menu closes behind it. Block confirms in place, so its row stays. */}
                <div onClickCapture={() => setOpen(false)}>
                    <ReportButton variant="menu" targetType={targetType} targetId={targetId} reportedUserId={reportedUserId} snapshot={snapshot} />
                </div>
                <BlockUserButton variant="menu" userId={reportedUserId} username={username} onBlocked={() => setOpen(false)} />
            </div>
        </div>
    );
};

export default ModerationMenu;
