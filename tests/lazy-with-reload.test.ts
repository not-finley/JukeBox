import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loadWithReload } from "@/lib/lazyWithReload";

let store: Map<string, string>;
let reload: ReturnType<typeof vi.fn>;

beforeEach(() => {
  store = new Map();
  reload = vi.fn();
  vi.stubGlobal("sessionStorage", {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => { store.set(k, v); },
    removeItem: (k: string) => { store.delete(k); },
  });
  vi.stubGlobal("window", { location: { reload } });
});
afterEach(() => vi.unstubAllGlobals());

describe("loadWithReload", () => {
  it("returns the module and clears the reload flag on success", async () => {
    store.set("chunk_reload_attempted", "1");
    const mod = { default: "Page" };

    expect(await loadWithReload(async () => mod)).toBe(mod);
    expect(store.has("chunk_reload_attempted")).toBe(false);
    expect(reload).not.toHaveBeenCalled();
  });

  it("reloads the page once when a chunk fails to load", async () => {
    const pending = Promise.race([
      loadWithReload(async () => { throw new Error("Failed to fetch dynamically imported module"); }),
      new Promise((resolve) => setTimeout(() => resolve("still pending"), 20)),
    ]);

    expect(await pending).toBe("still pending");
    expect(reload).toHaveBeenCalledTimes(1);
    expect(store.get("chunk_reload_attempted")).toBe("1");
  });

  it("throws instead of reloading again if it already tried", async () => {
    store.set("chunk_reload_attempted", "1");

    await expect(loadWithReload(async () => { throw new Error("still broken"); })).rejects.toThrow("still broken");
    expect(reload).not.toHaveBeenCalled();
  });
});
