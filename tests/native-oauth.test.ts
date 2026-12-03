import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/supabaseClient", () => ({ supabase: {} }));
import { NATIVE_CALLBACK_URL, nativeCallbackToRoute } from "@/lib/auth/oauth";

describe("nativeCallbackToRoute", () => {
    it("turns the deep link back into the in-app callback route, keeping the tokens", () => {
        expect(nativeCallbackToRoute(`${NATIVE_CALLBACK_URL}#access_token=a&refresh_token=b`)).toBe(
            "/auth/callback#access_token=a&refresh_token=b",
        );
    });

    it("ignores links that are not the sign-in callback", () => {
        expect(nativeCallbackToRoute("ca.jukeboxd.app://other")).toBeNull();
        expect(nativeCallbackToRoute("https://www.jukeboxd.ca/auth/callback")).toBeNull();
    });
});
