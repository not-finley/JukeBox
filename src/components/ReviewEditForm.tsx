import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { REVIEW_TEXT_MAX, REVIEW_TITLE_MAX } from "@/lib/supabase/api";

interface ReviewEditFormProps {
    initialTitle?: string;
    initialText: string;
    saving: boolean;
    onSave: (changes: { title: string; text: string }) => void;
    onCancel: () => void;
}

const ReviewEditForm = ({ initialTitle = "", initialText, saving, onSave, onCancel }: ReviewEditFormProps) => {
    const [title, setTitle] = useState(initialTitle);
    const [text, setText] = useState(initialText);
    const textRef = useRef<HTMLTextAreaElement>(null);

    // Start with the cursor in the review, and grow the box to fit what's already written.
    useEffect(() => {
        const el = textRef.current;
        if (!el) return;
        el.focus();
        el.setSelectionRange(el.value.length, el.value.length);
    }, []);
    useEffect(() => {
        const el = textRef.current;
        if (!el) return;
        el.style.height = "auto";
        el.style.height = `${Math.min(el.scrollHeight, 480)}px`;
    }, [text]);

    const trimmed = text.trim();
    const changed = trimmed !== initialText.trim() || title.trim() !== initialTitle.trim();
    const canSave = !!trimmed && changed && !saving;

    return (
        <form
            className="mb-4 space-y-3"
            onSubmit={(e) => {
                e.preventDefault();
                if (canSave) onSave({ title, text });
            }}
            onKeyDown={(e) => {
                if (e.key === "Escape" && !saving) onCancel();
            }}
        >
            <div>
                <label htmlFor="edit-review-title" className="sr-only">Title</label>
                <input
                    id="edit-review-title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    maxLength={REVIEW_TITLE_MAX}
                    placeholder="Title (optional)"
                    className="w-full bg-gray-800/50 border border-gray-700 text-white rounded-xl px-4 py-2.5 text-lg font-bold italic focus:outline-none focus:border-emerald-500/50"
                />
            </div>
            <div>
                <label htmlFor="edit-review-text" className="sr-only">Review</label>
                <textarea
                    id="edit-review-text"
                    ref={textRef}
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    maxLength={REVIEW_TEXT_MAX}
                    rows={4}
                    className="w-full bg-gray-800/50 border border-gray-700 text-white rounded-xl px-4 py-3 text-base leading-relaxed focus:outline-none focus:border-emerald-500/50 resize-none overflow-y-auto"
                />
                {text.length > REVIEW_TEXT_MAX * 0.9 && (
                    <p className="text-xs text-gray-500 mt-1 text-right">{text.length.toLocaleString()} / {REVIEW_TEXT_MAX.toLocaleString()}</p>
                )}
                {!trimmed && <p className="text-xs text-danger-400 mt-1">A review can't be empty.</p>}
            </div>
            <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={onCancel} disabled={saving} className="text-gray-400 hover:text-white">
                    Cancel
                </Button>
                <Button type="submit" disabled={!canSave} className="shad-button_primary">
                    {saving ? "Saving…" : "Save changes"}
                </Button>
            </div>
        </form>
    );
};

export default ReviewEditForm;
