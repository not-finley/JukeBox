import * as Sentry from "@sentry/react";

// Error monitoring is off unless VITE_SENTRY_DSN is set, so local dev, forks and previews without the
// variable behave exactly as before. Nothing here may ever break what the person is doing.

// Errors that come from the browser or extensions rather than from the app, and are not actionable.
const IGNORED_ERRORS = [
    "ResizeObserver loop limit exceeded",
    "ResizeObserver loop completed with undelivered notifications",
];

// Sign-in redirects carry codes and tokens in the query string or hash. Keep the page, drop the rest.
export function scrubUrl(url: string): string {
    const cut = url.search(/[?#]/);
    return cut === -1 ? url : url.slice(0, cut);
}

export function scrubEvent<T extends Sentry.ErrorEvent>(event: T): T {
    if (event.request) {
        if (event.request.url) event.request.url = scrubUrl(event.request.url);
        delete event.request.query_string;
        delete event.request.cookies;
        delete event.request.headers;
    }
    // If an account id is ever attached it is the only identifier we keep; never email, username or IP address.
    if (event.user) event.user = event.user.id ? { id: event.user.id } : undefined;
    for (const crumb of event.breadcrumbs ?? []) {
        const data = crumb.data as Record<string, unknown> | undefined;
        if (!data) continue;
        for (const key of ["url", "from", "to"]) {
            if (typeof data[key] === "string") data[key] = scrubUrl(data[key] as string);
        }
    }
    return event;
}

// Returns whether monitoring was switched on.
export function initMonitoring(
    dsn: string | undefined = import.meta.env.VITE_SENTRY_DSN as string | undefined,
    environment: string = import.meta.env.MODE,
): boolean {
    if (!dsn?.trim()) return false;
    try {
        Sentry.init({
            dsn: dsn.trim(),
            environment,
            // The SDK's defaults collect cookies, headers, request bodies and query strings; we want none of it.
            dataCollection: { userInfo: false, cookies: false, httpHeaders: false, httpBodies: [], urlQueryParams: false },
            ignoreErrors: IGNORED_ERRORS,
            beforeSend: scrubEvent,
        });
        return true;
    } catch {
        return false;
    }
}

// For errors the app catches and handles but still wants to hear about.
export function reportError(error: unknown, context?: Record<string, unknown>): void {
    try {
        Sentry.captureException(error, context ? { extra: context } : undefined);
    } catch {
        // Monitoring must never be the thing that fails.
    }
}
