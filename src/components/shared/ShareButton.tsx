import { Share2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { trackEvent } from "@/lib/analytics";
import { shareLink } from "@/lib/share";

interface ShareButtonProps {
    // Site path such as /album/abc. The domain is added for you.
    path: string;
    title: string;
    text?: string;
    kind: "album" | "review" | "profile" | "song";
    label?: string;
    // "pill" matches the big action buttons on an album page, "link" the small text links.
    variant?: "link" | "pill";
}

const ShareButton = ({ path, title, text, kind, label = "Share", variant = "link" }: ShareButtonProps) => {
    const { toast } = useToast();

    const share = async (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        const outcome = await shareLink(path, title, text);
        if (outcome === "copied") toast({ title: "Link copied" });
        else if (outcome === "failed") toast({ title: "Couldn't share", description: "Copy the link from the address bar instead.", variant: "destructive" });
        if (outcome === "shared" || outcome === "copied") trackEvent("share", { kind, method: outcome });
    };

    return (
        <button
            type="button"
            onClick={share}
            aria-label={`${label} this ${kind}`}
            className={
                variant === "pill"
                    ? "flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white font-bold h-10 px-4 rounded-xl transition-all active:scale-95 border border-white/10"
                    : "inline-flex items-center gap-1 text-xs text-gray-400 hover:text-white transition-colors"
            }
        >
            <Share2 size={variant === "pill" ? 18 : 13} aria-hidden />
            {variant === "pill" ? <span className="text-xs uppercase tracking-wider">{label}</span> : label}
        </button>
    );
};

export default ShareButton;
