import { beforeEach, describe, expect, it, vi } from "vitest";

const sentry = vi.hoisted(() => ({ init: vi.fn(), captureException: vi.fn() }));
vi.mock("@sentry/react", () => sentry);

import { initMonitoring, reportError, scrubEvent, scrubUrl } from "@/lib/monitoring";

beforeEach(() => {
  sentry.init.mockReset();
  sentry.captureException.mockReset();
});

describe("initMonitoring", () => {
  it("stays off without a DSN, so dev, forks and previews are unaffected", () => {
    expect(initMonitoring(undefined, "development")).toBe(false);
    expect(initMonitoring("", "development")).toBe(false);
    expect(initMonitoring("   ", "development")).toBe(false);
    expect(sentry.init).not.toHaveBeenCalled();
  });

  it("starts with the DSN, without personal data, and scrubbing events", () => {
    expect(initMonitoring(" https://key@o1.ingest.sentry.io/2 ", "production")).toBe(true);
    expect(sentry.init).toHaveBeenCalledTimes(1);
    expect(sentry.init.mock.calls[0][0]).toMatchObject({
      dsn: "https://key@o1.ingest.sentry.io/2",
      environment: "production",
      dataCollection: { userInfo: false, cookies: false, httpHeaders: false, httpBodies: [], urlQueryParams: false },
      beforeSend: scrubEvent,
    });
  });

  it("does not throw if Sentry itself fails to start", () => {
    sentry.init.mockImplementation(() => { throw new Error("bad dsn"); });
    expect(initMonitoring("nonsense", "production")).toBe(false);
  });
});

describe("scrubUrl", () => {
  it("drops the query string and hash, where sign-in codes and tokens travel", () => {
    expect(scrubUrl("https://www.jukeboxd.ca/auth/callback?code=abc#access_token=xyz")).toBe("https://www.jukeboxd.ca/auth/callback");
    expect(scrubUrl("https://www.jukeboxd.ca/album/123#frag")).toBe("https://www.jukeboxd.ca/album/123");
  });

  it("leaves a clean URL alone", () => {
    expect(scrubUrl("https://www.jukeboxd.ca/album/123")).toBe("https://www.jukeboxd.ca/album/123");
  });
});

describe("scrubEvent", () => {
  it("removes cookies, headers and query strings, and keeps only the account id", () => {
    const event = scrubEvent({
      type: undefined,
      request: { url: "https://www.jukeboxd.ca/x?token=1", query_string: "token=1", cookies: { a: "b" }, headers: { Cookie: "a=b" } },
      user: { id: "u1", email: "me@example.com", username: "me", ip_address: "1.2.3.4" },
      breadcrumbs: [
        { category: "navigation", data: { from: "/a?x=1", to: "https://www.jukeboxd.ca/b#t=2" } },
        { category: "fetch", data: { url: "https://api.example.com/q?key=secret", status_code: 200 } },
      ],
    });
    expect(event.request).toEqual({ url: "https://www.jukeboxd.ca/x" });
    expect(event.user).toEqual({ id: "u1" });
    expect(event.breadcrumbs?.[0].data).toEqual({ from: "/a", to: "https://www.jukeboxd.ca/b" });
    expect(event.breadcrumbs?.[1].data).toEqual({ url: "https://api.example.com/q", status_code: 200 });
  });

  it("drops the user entirely when there is no account id", () => {
    expect(scrubEvent({ type: undefined, user: { email: "me@example.com" } }).user).toBeUndefined();
  });

  it("copes with events that have no request, user or breadcrumbs", () => {
    expect(() => scrubEvent({ type: undefined })).not.toThrow();
  });
});

describe("reportError", () => {
  it("sends the error with its context", () => {
    const error = new Error("boom");
    reportError(error, { page: "album" });
    expect(sentry.captureException).toHaveBeenCalledWith(error, { extra: { page: "album" } });
  });

  it("never throws, even if Sentry does", () => {
    sentry.captureException.mockImplementation(() => { throw new Error("offline"); });
    expect(() => reportError(new Error("boom"))).not.toThrow();
  });
});
