// Turns auth provider errors into something a person can act on.
export function friendlyAuthError(error: unknown): string {
    const message = error instanceof Error ? error.message : typeof error === "string" ? error : "";
    const text = message.toLowerCase();

    if (text.includes("invalid login credentials")) return "That email and password don't match.";
    if (text.includes("email not confirmed")) return "Please confirm your email first. Check your inbox for the link.";
    if (text.includes("already registered") || text.includes("already exists")) return "An account with this email already exists. Try signing in instead.";
    if (text.includes("rate limit") || text.includes("too many")) return "Too many attempts. Please wait a few minutes and try again.";
    if (text.includes("password") && text.includes("weak")) return "That password is too easy to guess. Try a longer one.";
    if (text.includes("failed to fetch") || text.includes("network")) return "Can't reach the server. Check your connection and try again.";

    return message || "Something went wrong. Please try again.";
}
