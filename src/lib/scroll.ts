// Pages that scroll inside their own box (not the window) mark it with this attribute so navigation can reset it too.
export const SCROLL_CONTAINER_ATTR = "data-scroll-container";

export function resetScroll(
    win: Pick<Window, "scrollTo"> = window,
    doc: Pick<Document, "querySelectorAll"> = document
): void {
    // "instant" because the app sets scroll-behavior: smooth on every element, which would animate the jump.
    win.scrollTo({ top: 0, left: 0, behavior: "instant" });
    doc.querySelectorAll<HTMLElement>(`[${SCROLL_CONTAINER_ATTR}]`).forEach((el) => {
        el.scrollTo({ top: 0, left: 0, behavior: "instant" });
    });
}
