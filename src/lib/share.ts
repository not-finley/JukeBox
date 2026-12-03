// Links people share always point at the real site. Inside the Android app the page's own origin is
// localhost, which nobody else can open.
export const SHARE_ORIGIN = "https://jukeboxd.ca";

export const shareUrl = (path: string): string => `${SHARE_ORIGIN}${path.startsWith("/") ? path : `/${path}`}`;

export type ShareOutcome = "shared" | "copied" | "cancelled" | "failed";

// Opens the phone's share sheet when there is one, and copies the link otherwise.
export async function shareLink(path: string, title: string, text?: string): Promise<ShareOutcome> {
    const url = shareUrl(path);

    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
        try {
            await navigator.share({ title, text, url });
            return "shared";
        } catch (error) {
            if (error instanceof DOMException && error.name === "AbortError") return "cancelled";
            // Any other failure falls through to copying the link.
        }
    }

    try {
        await navigator.clipboard.writeText(url);
        return "copied";
    } catch {
        return "failed";
    }
}
