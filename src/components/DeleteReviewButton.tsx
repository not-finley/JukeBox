import { useState } from "react";
import { Trash2 } from "lucide-react";

interface DeleteReviewButtonProps {
    // Resolves true once the review is gone.
    onDelete: () => Promise<boolean>;
}

// Two taps on purpose: deleting a review also removes its comments and likes, and can't be undone.
const DeleteReviewButton = ({ onDelete }: DeleteReviewButtonProps) => {
    const [confirming, setConfirming] = useState(false);
    const [busy, setBusy] = useState(false);

    const confirm = async () => {
        if (busy) return;
        setBusy(true);
        const ok = await onDelete();
        // On success the page moves on; on failure stay put so the person can try again.
        if (!ok) setBusy(false);
    };

    if (confirming) {
        return (
            <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1 text-xs" role="alertdialog" aria-label="Confirm delete">
                <span className="text-gray-300">Delete this review? Its comments and likes go too.</span>
                <button type="button" onClick={confirm} disabled={busy} className="font-bold text-danger-400 hover:text-danger-300 disabled:opacity-50">
                    {busy ? "Deleting…" : "Delete"}
                </button>
                <button type="button" onClick={() => setConfirming(false)} disabled={busy} className="text-gray-400 hover:text-white disabled:opacity-50">
                    Cancel
                </button>
            </span>
        );
    }

    return (
        <button
            type="button"
            onClick={() => setConfirming(true)}
            className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-danger-400 transition-colors"
        >
            <Trash2 size={13} aria-hidden />
            Delete
        </button>
    );
};

export default DeleteReviewButton;
