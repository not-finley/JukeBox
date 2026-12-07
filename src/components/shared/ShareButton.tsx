import { Share2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { trackEvent } from "@/lib/analytics";
import { shareLink } from "@/lib/share";

interface ShareButtonProps {
    // Site path such as /album/abc. The domain is added for you.
    path: string;
    title: string;
    text?: string;
    kind: "album" | "review" | "profile" | "song" | "artist" | "playlist";
    label?: string;
    // "pill" matches the big action buttons on an album page, "link" the small text links, and
    // "icon" the square icon buttons beside Follow on a profile.
    variant?: "link" | "pill" | "icon";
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
            title={variant === "icon" ? `${label} this ${kind}` : undefined}
            className={
                variant === "icon"
                    ? "inline-flex items-center justify-center h-[34px] w-[34px] shrink-0 bg-gray-800 hover:bg-gray-700 rounded-md transition text-gray-400 hover:text-white"
                    : variant === "pill"
                    ? "flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white font-bold h-10 px-3 sm:px-4 rounded-xl transition-all active:scale-95 border border-white/10"
                    : "inline-flex items-center gap-1 text-xs text-gray-400 hover:text-white transition-colors"
            }
        >
            <Share2 size={variant === "link" ? 13 : 18} aria-hidden />
            {variant === "pill" ? <span className="hidden sm:inline text-xs uppercase tracking-wider">{label}</span> : variant === "link" ? label : null}
        </button>
    );
};

export default ShareButton;
