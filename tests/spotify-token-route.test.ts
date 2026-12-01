import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const SPOTIFY_OK = { access_token: "tok", token_type: "Bearer", expires_in: 3600 };

function makeRes() {
  const res: any = { headers: {} as Record<string, string>, statusCode: 0, body: undefined };
  res.setHeader = vi.fn((k: string, v: string) => { res.headers[k] = v; return res; });
  res.status = vi.fn((c: number) => { res.statusCode = c; return res; });
  res.json = vi.fn((b: unknown) => { res.body = b; return res; });
  res.end = vi.fn(() => res);
  return res;
}

async function callRoute(req: { method: string; headers: Record<string, string> }) {
  const { default: handler } = await import("../api/spotify-token");
  const res = makeRes();
  await handler(req as any, res);
  return res;
}

describe("api/spotify-token", () => {
  beforeEach(() => {
    vi.resetModules();
    process.env.SPOTIFY_CLIENT_ID = "id";
    process.env.SPOTIFY_CLIENT_SECRET = "secret";
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("returns a token and sets CORS for an allowed origin", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => SPOTIFY_OK });
    vi.stubGlobal("fetch", fetchMock);

    const res = await callRoute({ method: "GET", headers: { origin: "https://www.jukeboxd.ca" } });

    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual(SPOTIFY_OK);
    expect(res.headers["Access-Control-Allow-Origin"]).toBe("https://www.jukeboxd.ca");
    expect(res.headers["Cache-Control"]).toBe("no-store");
    const [, init] = fetchMock.mock.calls[0];
    expect(init.headers.Authorization).toBe(`Basic ${Buffer.from("id:secret").toString("base64")}`);
  });

  it("serves a second request from the in-memory cache", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => SPOTIFY_OK });
    vi.stubGlobal("fetch", fetchMock);
    const { default: handler } = await import("../api/spotify-token");

    await handler({ method: "GET", headers: {} } as any, makeRes());
    const res = makeRes();
    await handler({ method: "GET", headers: {} } as any, res);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(res.body).toEqual(SPOTIFY_OK);
  });

  it("rejects browser requests from unknown origins", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const res = await callRoute({ method: "GET", headers: { origin: "https://evil.example" } });

    expect(res.statusCode).toBe(403);
    expect(res.headers["Access-Control-Allow-Origin"]).toBeUndefined();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("answers preflight with 204", async () => {
    const res = await callRoute({ method: "OPTIONS", headers: { origin: "capacitor://localhost" } });
    expect(res.statusCode).toBe(204);
    expect(res.headers["Access-Control-Allow-Origin"]).toBe("capacitor://localhost");
  });

  it("rejects non-GET methods", async () => {
    const res = await callRoute({ method: "POST", headers: {} });
    expect(res.statusCode).toBe(405);
  });

  it("returns 500 when credentials are missing", async () => {
    delete process.env.SPOTIFY_CLIENT_SECRET;
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const res = await callRoute({ method: "GET", headers: {} });

    expect(res.statusCode).toBe(500);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns 502 when Spotify rejects the request", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 401, json: async () => ({ error: "invalid_client" }) }));
    const res = await callRoute({ method: "GET", headers: {} });
    expect(res.statusCode).toBe(502);
    expect(JSON.stringify(res.body)).not.toContain("invalid_client");
  });
});
