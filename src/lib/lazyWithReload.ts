import { lazy, type ComponentType } from "react";

const RELOAD_FLAG = "chunk_reload_attempted";

// After a deploy, an open tab may request a chunk that no longer exists; reload once to pick up the new build.
export async function loadWithReload<M>(factory: () => Promise<M>): Promise<M> {
    try {
        const module = await factory();
        sessionStorage.removeItem(RELOAD_FLAG);
        return module;
    } catch (error) {
        if (sessionStorage.getItem(RELOAD_FLAG) !== "1") {
            sessionStorage.setItem(RELOAD_FLAG, "1");
            window.location.reload();
            return new Promise<never>(() => {});
        }
        throw error;
    }
}

export function lazyWithReload<T extends ComponentType<any>>(factory: () => Promise<{ default: T }>) { // eslint-disable-line @typescript-eslint/no-explicit-any
    return lazy(() => loadWithReload(factory));
}
