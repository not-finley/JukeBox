import { Disc3, House, Library, Search } from "lucide-react";
import type { INavLink } from "@/types";

// One list for both the desktop sidebar and the phone's bottom bar, so they never drift apart.
export const navLinks: INavLink[] = [
  { icon: House, route: "/home", label: "Home", authRequired: true },
  { icon: Search, route: "/search", label: "Search" },
  { icon: Disc3, route: "/trending", label: "Trending" },
  { icon: Library, route: "/library", label: "Library", authRequired: true },
];

export const sidebarLinks = navLinks;
export const bottombarLinks = navLinks;

// A tab stays highlighted on its sub-pages too (/library/reviews is still Library).
export const isNavActive = (pathname: string, route: string) =>
  pathname === route || pathname.startsWith(`${route}/`);
