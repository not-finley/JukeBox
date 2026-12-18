import { bottombarLinks, isNavActive } from "@/constants";
import { Link, useLocation } from "react-router-dom";
import { useUserContext } from "@/lib/AuthContext";
import AuthModal from "./AuthModal";
import { useEffect, useRef, useState } from "react";
import { Plus } from "lucide-react"
import { INavLink } from "@/types";
import LogEntryModal from "@/components/shared/LogEntryModal";

const Bottombar = () => {
  const { pathname } = useLocation();
  const { isAuthenticated } = useUserContext();
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showLogModal, setShowLogModal] = useState(false);
  const bar = useRef<HTMLElement>(null);
  const logButton = useRef<HTMLButtonElement>(null);

  // Tell the rest of the page how far up from the bottom of the screen the bar reaches, including the round + button
  // that rises above it, so the preview player can sit right on top. The bar grows with the phone's gesture area,
  // so this is measured, not guessed. See PlayerDock.
  useEffect(() => {
    const element = bar.current;
    const button = logButton.current;
    if (!element) return;
    const publish = () => {
      const barTop = element.getBoundingClientRect().top;
      const buttonTop = button ? button.getBoundingClientRect().top : barTop;
      const reach = element.offsetHeight + Math.max(0, barTop - buttonTop);
      document.documentElement.style.setProperty("--bottombar-reach", `${Math.round(reach)}px`);
    };
    publish();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(publish);
    observer?.observe(element);
    if (button) observer?.observe(button);
    return () => {
      observer?.disconnect();
      document.documentElement.style.removeProperty("--bottombar-reach");
    };
  }, []);

  // Split links to place the "Plus" in the middle
  const midIndex = Math.floor(bottombarLinks.length / 2);
  const leftLinks = bottombarLinks.slice(0, midIndex);
  const rightLinks = bottombarLinks.slice(midIndex);

  const renderLink = (link : INavLink) => {
    const isActive = isNavActive(pathname, link.route);
    const Icon = link.icon;
    const itemClass = `flex flex-1 flex-col items-center gap-0.5 py-1.5 text-xs font-medium transition-colors ${
      isActive ? "text-accent-400" : "text-gray-500 active:text-white"
    }`;
    const content = (
      <>
        <Icon size={22} strokeWidth={isActive ? 2.25 : 1.75} aria-hidden />
        <span>{link.label}</span>
      </>
    );

    if (link.authRequired && !isAuthenticated) {
      return (
        <button type="button" key={link.label} className={itemClass} onClick={() => setShowAuthModal(true)}>
          {content}
        </button>
      );
    }

    return (
      <Link to={link.route} key={link.label} className={itemClass} aria-current={isActive ? "page" : undefined}>
        {content}
      </Link>
    );
  };

  return (
    <>
      <section ref={bar} className="fixed bottom-0 left-0 right-0 z-30 bg-black/90 backdrop-blur-lg border-t border-white/10 pb-safe overflow-visible md:hidden">
        {/* Constrain max width and center so it doesn't stretch too wide */}
        <div className="max-w-md mx-auto flex justify-around items-center w-full px-4 relative py-1"> 
          
          {/* Left Side Links */}
          {leftLinks.map(renderLink)}

          {/* Central Floating Action Button (FAB) */}
          <div className="relative flex-1 flex justify-center">
            <button
              ref={logButton}
              type="button"
              aria-label="Log music"
              onClick={() => setShowLogModal(true)}
              className="absolute -top-10 flex flex-center bg-emerald-500 hover:bg-emerald-400 w-14 h-14 rounded-full shadow-lg shadow-emerald-500/20 border-4 border-dark-2 transition active:scale-90"
            >
              <Plus size={26} strokeWidth={2.5} className="text-on-accent" />
            </button>
            <div className="h-2 w-2" />
          </div>

          {/* Right Side Links */}
          {rightLinks.map(renderLink)}
          
        </div>
      </section>
      <AuthModal isOpen={showAuthModal} onClose={() => setShowAuthModal(false)} />
      <LogEntryModal isOpen={showLogModal} onClose={() => setShowLogModal(false)} />
    </>
  );
};

export default Bottombar;