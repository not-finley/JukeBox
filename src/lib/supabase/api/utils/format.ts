// Postgres "timestamp without time zone" values arrive with no Z or offset, e.g. "2026-12-02T15:00:00".
// JavaScript reads those as the viewer's local time, which shifts them by the viewer's UTC offset
// (a 5-minute-old event looks like "just now" in Toronto and "9h ago" in Tokyo). This app stores UTC.
const NAIVE_TIMESTAMP = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/;

// Numbers and Dates (some types in this app say number) are already absolute, so they pass straight through.
export function parseTimestamp(value: string | number | Date): Date {
    if (typeof value !== "string") return new Date(value);
    const text = value.trim();
    return new Date(NAIVE_TIMESTAMP.test(text) ? `${text.replace(" ", "T")}Z` : text);
}

export const timeAgo = (dateString: string) => {
    if (!dateString) return "";

    const date = parseTimestamp(dateString);
    const then = date.getTime();
    if (isNaN(then)) return "";

    return calculate(then, Date.now(), date);
};

// Helper to keep logic clean
const calculate = (then: number, now: number, dateObj: Date) => {
    const diff = (now - then) / 1000;

    if (diff < 60) return "just now";
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;

    return dateObj.toLocaleString(undefined, {
        month: "short",
        day: "numeric"
    });
};
