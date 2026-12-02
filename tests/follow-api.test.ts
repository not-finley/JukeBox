import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/supabaseClient", () => ({ supabase: { from: vi.fn() } }));
vi.mock("@/lib/supabase/api/users", () => ({ getProfileUrl: vi.fn() }));

import { supabase } from "@/lib/supabaseClient";
import { addFollow, removeFollow } from "@/lib/supabase/api/social";

type Result = { data?: unknown; error?: unknown };
type Call = { method: string; args: unknown[] };

const from = supabase.from as unknown as ReturnType<typeof vi.fn>;
let calls: Call[];

// Queries resolve to the queued results in order; every method returns the same builder.
function script(...results: Result[]) {
  calls = [];
  let i = -1;
  from.mockImplementation(() => {
    const result = results[(i += 1)] ?? {};
    const proxy: any = new Proxy({}, {
      get(_t, method: string) {
        if (method === "then") return (resolve: (v: unknown) => unknown) => resolve({ data: null, error: null, ...result });
        return (...args: unknown[]) => { calls.push({ method, args }); return proxy; };
      },
    });
    return proxy;
  });
}
const inserts = () => calls.filter((c) => c.method === "insert");

beforeEach(() => {
  from.mockReset();
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(console, "log").mockImplementation(() => {});
});

describe("addFollow", () => {
  it("reports success even though a plain insert returns no data", async () => {
    script({ data: [] }, { data: null, error: null });

    expect(await addFollow("them", "me")).toBe(true);
    expect(inserts()[0].args[0]).toMatchObject({ following_id: "them", follower_id: "me" });
  });

  it("does not add a second row when already following", async () => {
    script({ data: [{ following_id: "them" }] });

    expect(await addFollow("them", "me")).toBe(true);
    expect(inserts()).toHaveLength(0);
  });

  it("reports failure when the insert is rejected", async () => {
    script({ data: [] }, { error: new Error("rls") });

    expect(await addFollow("them", "me")).toBe(false);
  });
});

describe("removeFollow", () => {
  it("reports success and failure", async () => {
    script({});
    expect(await removeFollow("them", "me")).toBe(true);

    script({ error: new Error("rls") });
    expect(await removeFollow("them", "me")).toBe(false);
  });
});
