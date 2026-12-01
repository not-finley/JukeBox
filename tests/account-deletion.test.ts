import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/supabaseClient", () => ({
  supabase: { functions: { invoke: vi.fn() }, auth: { signOut: vi.fn() } },
}));

import { supabase } from "@/lib/supabaseClient";
import { deleteUserAccount } from "@/lib/supabase/api/accountDeletion";

const invoke = supabase.functions.invoke as unknown as ReturnType<typeof vi.fn>;
const signOut = supabase.auth.signOut as unknown as ReturnType<typeof vi.fn>;

beforeEach(() => {
  invoke.mockReset();
  signOut.mockReset().mockResolvedValue({ error: null });
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("deleteUserAccount", () => {
  it("calls the delete-account function with no user id from the client, then clears the local session", async () => {
    invoke.mockResolvedValue({ data: { ok: true }, error: null });

    expect(await deleteUserAccount()).toEqual({ ok: true });
    expect(invoke).toHaveBeenCalledWith("delete-account", { method: "POST" });
    expect(signOut).toHaveBeenCalledWith({ scope: "local" });
  });

  it("returns an error and keeps the session when the function fails", async () => {
    invoke.mockResolvedValue({ data: null, error: new Error("boom") });

    const result = await deleteUserAccount();

    expect(result.ok).toBe(false);
    expect(signOut).not.toHaveBeenCalled();
  });

  it("returns an error when the request itself throws", async () => {
    invoke.mockRejectedValue(new Error("network"));
    expect((await deleteUserAccount()).ok).toBe(false);
    expect(signOut).not.toHaveBeenCalled();
  });

  it("still succeeds if clearing the local session throws", async () => {
    invoke.mockResolvedValue({ data: { ok: true }, error: null });
    signOut.mockRejectedValue(new Error("no session"));
    expect(await deleteUserAccount()).toEqual({ ok: true });
  });
});
