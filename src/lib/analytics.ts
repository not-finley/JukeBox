import { track } from "@vercel/analytics";

// The few events that say whether people get from sign-up to using the app. Names are fixed here so a
// typo can't split one event in two. Tracking must never break what the person is doing.
export type AnalyticsEvent =
    | "sign_up"
    | "onboarding_done"
    | "listen_logged"
    | "review_posted"
    | "follow"
    | "share";

export function trackEvent(event: AnalyticsEvent, props?: Record<string, string | number | boolean>): void {
    try {
        track(event, props);
    } catch {
        // Ad blockers and offline webviews can make this throw. Nothing to do about it.
    }
}
