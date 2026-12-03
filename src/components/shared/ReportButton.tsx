import { useState } from "react";
import { createPortal } from "react-dom";
import { Flag, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import AuthModal from "@/components/shared/AuthModal";
import { useToast } from "@/hooks/use-toast";
import { useUserContext } from "@/lib/AuthContext";
import { REPORT_REASONS, reportContent, type ReportTargetType } from "@/lib/supabase/api";

interface ReportButtonProps {
    targetType: ReportTargetType;
    targetId: string;
    // Who wrote it. Nobody gets a button to report themselves.
    reportedUserId?: string;
    // The text being reported, saved with the report.
    snapshot?: string;
    label?: string;
    className?: string;
    // "menu" is a full-width row for use inside a menu.
    variant?: "link" | "menu";
}

const ReportButton = ({ targetType, targetId, reportedUserId, snapshot, label = "Report", className = "", variant = "link" }: ReportButtonProps) => {
    const { user, isAuthenticated } = useUserContext();
    const { toast } = useToast();
    const [open, setOpen] = useState(false);
    const [showAuth, setShowAuth] = useState(false);
    const [reason, setReason] = useState<string>(REPORT_REASONS[0]);
    const [details, setDetails] = useState("");
    const [sending, setSending] = useState(false);

    if (isAuthenticated && reportedUserId && reportedUserId === user.accountId) return null;

    // The button often sits inside a card that is itself a link, so clicks must not reach it.
    const stop = (e: React.SyntheticEvent) => {
        e.stopPropagation();
    };

    const send = async () => {
        if (sending) return;
        setSending(true);
        const ok = await reportContent({ reporterId: user.accountId, targetType, targetId, reportedUserId, reason, details, snapshot });
        setSending(false);
        if (ok) {
            toast({ title: "Report sent", description: "Thanks. We'll take a look." });
            setOpen(false);
            setDetails("");
            setReason(REPORT_REASONS[0]);
        } else {
            toast({ title: "Couldn't send the report", description: "Please try again.", variant: "destructive" });
        }
    };

    return (
        <>
            <button
                type="button"
                onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (isAuthenticated) setOpen(true);
                    else setShowAuth(true);
                }}
                className={`${variant === "menu" ? "flex w-full items-center gap-3 px-4 py-3 text-sm text-gray-200 hover:bg-white/5 transition-colors" : "inline-flex items-center gap-1 text-xs text-gray-500 hover:text-danger-400 transition-colors"} ${className}`}
                aria-label={`${label} ${targetType}`}
            >
                <Flag size={variant === "menu" ? 16 : 13} aria-hidden />
                {label}
            </button>

            <AuthModal isOpen={showAuth} onClose={() => setShowAuth(false)} />

            {open &&
                createPortal(
                    <div
                        className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
                        onClick={(e) => {
                            stop(e);
                            if (e.target === e.currentTarget) setOpen(false);
                        }}
                        onKeyDown={(e) => {
                            stop(e);
                            if (e.key === "Escape") setOpen(false);
                        }}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="report-title"
                    >
                        <div className="bg-gray-900 border border-gray-800 w-full max-w-md rounded-2xl p-6 shadow-2xl max-h-[90dvh] overflow-y-auto">
                            <div className="flex justify-between items-center mb-1">
                                <h3 id="report-title" className="text-xl font-bold text-white">Report this {targetType}</h3>
                                <button type="button" onClick={() => setOpen(false)} className="text-gray-500 hover:text-white" aria-label="Close">
                                    <X size={20} />
                                </button>
                            </div>
                            <p className="text-sm text-gray-400 mb-4">Tell us what's wrong. Reports are private, and the person isn't told who reported them.</p>

                            <fieldset className="space-y-2 mb-4">
                                <legend className="sr-only">Reason</legend>
                                {REPORT_REASONS.map((r) => (
                                    <label key={r} className="flex items-center gap-3 text-sm text-gray-200 cursor-pointer">
                                        <input type="radio" name="report-reason" checked={reason === r} onChange={() => setReason(r)} className="accent-emerald-500" />
                                        {r}
                                    </label>
                                ))}
                            </fieldset>

                            <label htmlFor="report-details" className="sr-only">More details</label>
                            <textarea
                                id="report-details"
                                value={details}
                                onChange={(e) => setDetails(e.target.value)}
                                maxLength={500}
                                rows={3}
                                placeholder="Anything else we should know? (optional)"
                                className="w-full bg-gray-800/50 border border-gray-700 text-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-emerald-500/50 resize-none mb-4"
                            />

                            <div className="flex justify-end gap-2">
                                <Button type="button" variant="ghost" onClick={() => setOpen(false)} disabled={sending} className="text-gray-400 hover:text-white">
                                    Cancel
                                </Button>
                                <Button type="button" onClick={send} disabled={sending} className="shad-button_primary">
                                    {sending ? "Sending…" : "Send report"}
                                </Button>
                            </div>
                        </div>
                    </div>,
                    document.body
                )}
        </>
    );
};

export default ReportButton;
