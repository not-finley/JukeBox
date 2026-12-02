import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/supabaseClient", () => ({ supabase: { from: vi.fn(), auth: { signUp: vi.fn() } } }));

import { supabase } from "@/lib/supabaseClient";
import { createUserAccount, escapeLikePattern, isUsernameTaken } from "@/lib/supabase/api/users";

const from = supabase.from as unknown as ReturnType<typeof vi.fn>;
const signUp = supabase.auth.signUp as unknown as ReturnType<typeof vi.fn>;
const newUser = { email: "a@b.co", password: "password1", name: "A", username: "a_b" };

beforeEach(() => {
  from.mockReset();
  signUp.mockReset();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("createUserAccount", () => {
  it("returns the new user and sends the name and username as metadata", async () => {
    signUp.mockResolvedValue({ data: { user: { id: "u1", identities: [{}] } }, error: null });

    expect(await createUserAccount(newUser)).toMatchObject({ id: "u1" });
    expect(signUp).toHaveBeenCalledWith({ email: "a@b.co", password: "password1", options: { data: { name: "A", username: "a_b" } } });
  });

  it("throws the real error instead of returning null, so the form can explain it", async () => {
    signUp.mockResolvedValue({ data: { user: null }, error: new Error("User already registered") });

    await expect(createUserAccount(newUser)).rejects.toThrow("User already registered");
  });

  it("treats a user with no identities as an already-registered email", async () => {
    signUp.mockResolvedValue({ data: { user: { id: "u1", identities: [] } }, error: null });

    await expect(createUserAccount(newUser)).rejects.toThrow(/already exists/);
  });

  it("throws when no user comes back", async () => {
    signUp.mockResolvedValue({ data: { user: null }, error: null });

    await expect(createUserAccount(newUser)).rejects.toThrow("Failed to create user");
  });
});

describe("escapeLikePattern", () => {
  it("escapes ILIKE wildcards, because underscores are valid in usernames", () => {
    expect(escapeLikePattern("a_b")).toBe("a\\_b");
    expect(escapeLikePattern("100%")).toBe("100\\%");
    expect(escapeLikePattern("plain")).toBe("plain");
  });
});

describe("isUsernameTaken", () => {
  function usernamesQuery(result: { data?: unknown; error?: unknown }) {
    const calls: [string, unknown[]][] = [];
    const proxy: any = new Proxy({}, {
      get(_t, method: string) {
        if (method === "then") return (resolve: (v: unknown) => unknown) => resolve({ data: null, error: null, ...result });
        return (...args: unknown[]) => { calls.push([method, args]); return proxy; };
      },
    });
    from.mockReturnValue(proxy);
    return calls;
  }

  it("is true when a user already has that username, matched case-insensitively with wildcards escaped", async () => {
    const calls = usernamesQuery({ data: [{ user_id: "u9" }] });

    expect(await isUsernameTaken("a_b")).toBe(true);
    expect(calls.find(([m]) => m === "ilike")![1]).toEqual(["username", "a\\_b"]);
  });

  it("is false when nobody has it", async () => {
    usernamesQuery({ data: [] });
    expect(await isUsernameTaken("free_name")).toBe(false);
  });

  it("never blocks sign-up if the check itself fails", async () => {
    usernamesQuery({ error: new Error("network") });
    expect(await isUsernameTaken("whatever")).toBe(false);
  });
});
