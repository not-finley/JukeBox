import type { CSSProperties } from "react";

// Draws an SVG as a shape filled with the element's own background colour, so a white icon file can follow the theme
// (the file's own colours are ignored; only its outline is used).
export function maskImage(src: string): CSSProperties {
    return {
        WebkitMaskImage: `url(${src})`,
        maskImage: `url(${src})`,
        WebkitMaskSize: "100% 100%",
        maskSize: "100% 100%",
        WebkitMaskRepeat: "no-repeat",
        maskRepeat: "no-repeat",
    };
}
