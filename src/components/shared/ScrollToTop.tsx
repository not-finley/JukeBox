import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { resetScroll } from "@/lib/scroll";

export default function ScrollToTop() {
    const { pathname } = useLocation();

    useEffect(() => {
        resetScroll();
    }, [pathname]);

    return null;
}
