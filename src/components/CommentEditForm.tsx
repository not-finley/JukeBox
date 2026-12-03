import { useEffect, useRef, useState } from "react";
import { REVIEW_TEXT_MAX } from "@/lib/supabase/api";

interface CommentEditFormProps {
    initialText: string;
    saving: boolean;
    onSave: (text: string) => void;
    onCancel: () => void;
}

const CommentEditForm = ({ initialText, saving, onSave, onCancel }: CommentEditFormProps) => {
    const [text, setText] = useState(initialText);
    const ref = useRef<HTMLTextAreaElement>(null);

    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        el.focus();
        el.setSelectionRange(el.value.length, el.value.length);
    }, []);
    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        el.style.height = "auto";
        el.style.height = `${Math.min(el.scrollHeight, 240)}px`;
    }, [text]);

    const trimmed = text.trim();
    const canSave = !!trimmed && trimmed !== initialText.trim() && !saving;

    return (
        <form
            className="space-y-2"
            onSubmit={(e) => {
                e.preventDefault();
                if (canSave) onSave(text);
            }}
            onKeyDown={(e) => {
                if (e.key === "Escape" && !saving) onCancel();
            }}
        >
            <label htmlFor="edit-comment-text" className="sr-only">Edit your comment</label>
            <textarea
                id="edit-comment-text"
                ref={ref}
                value={text}
                onChange={(e) => setText(e.target.value)}
                maxLength={REVIEW_TEXT_MAX}
                rows={2}
                className="w-full bg-gray-900 border border-gray-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-emerald-500/50 resize-none"
            />
            {!trimmed && <p className="text-xs text-danger-400">A comment can't be empty.</p>}
            <div className="flex justify-end gap-3 text-xs">
                <button type="button" onClick={onCancel} disabled={saving} className="text-gray-400 hover:text-white disabled:opacity-50">
                    Cancel
                </button>
                <button type="submit" disabled={!canSave} className="font-bold px-3 py-1 rounded-lg bg-emerald-500 text-on-accent hover:bg-emerald-400 disabled:opacity-50">
                    {saving ? "Saving…" : "Save"}
                </button>
            </div>
        </form>
    );
};

export default CommentEditForm;
