import { Link, useNavigate } from "react-router-dom";
import { Capacitor } from "@capacitor/core";
import { useUserContext } from '@/lib/AuthContext';
import { useSignOutAccount } from '@/lib/react-query/queriesAndMutations';
import defaultAvatar from "/assets/icons/profile-placeholder.svg";
import { ChevronLeft, LogOut } from 'lucide-react';
import { Button } from "@/components/ui/button";

import Logo from "@/components/shared/Logo";
const InfoHeader = () => {
    const { user, isAuthenticated } = useUserContext();
    const { mutate: signOut } = useSignOutAccount();
    const navigate = useNavigate();
    const inApp = Capacitor.isNativePlatform();

    // The app draws under the status bar, so the header pads for it (pt-safe) or the logo sits behind the clock.
    // The marketing buttons don't fit a phone and lead to pages the app doesn't use, so the app gets a plain back header.
    if (inApp) {
        return (
            <header className="sticky top-0 z-50 w-full border-b border-white/10 bg-black/80 backdrop-blur-lg pt-safe">
                <div className="flex items-center gap-2 px-3 py-3">
                    <button
                        type="button"
                        onClick={() => (window.history.length > 1 ? navigate(-1) : navigate("/", { replace: true }))}
                        aria-label="Back"
                        className="inline-flex items-center justify-center h-10 w-10 -ml-1 rounded-full text-gray-300 hover:bg-white/10 active:scale-95 transition"
                    >
                        <ChevronLeft size={24} aria-hidden />
                    </button>
                    <Link to="/" className="flex items-center hover:opacity-80 transition">
                        <Logo width={110} className="h-auto" />
                    </Link>
                </div>
            </header>
        );
    }

    return (
        <header className="sticky top-0 z-50 w-full border-b border-white/10 bg-dark-1/80 backdrop-blur-lg pt-safe">
            <div className="max-w-6xl mx-auto flex items-center justify-between px-4 sm:px-6 py-4">
                
                {/* Logo */}
                <Link to="/" className="flex gap-3 items-center hover:opacity-80 transition">
                    <Logo width={150} className="h-auto" />
                </Link>

                {/* Navigation */}
                <nav className="flex items-center gap-3 sm:gap-6">
                    
                    {/* Hidden on mobile */}
                    <div className="hidden md:flex items-center gap-6">
                        <Link
                            to="/about"
                            className="text-sm text-light-3 hover:text-accent-400 transition-colors"
                        >
                            About
                        </Link>

                        <Link
                            to="/privacy"
                            className="text-sm text-light-3 hover:text-accent-400 transition-colors"
                        >
                            Privacy
                        </Link>
                    </div>

                    {/* Auth Conditional Rendering */}
                    {isAuthenticated ? (
                        <div className="flex items-center gap-3">
                            {/* Logout - subtle version for the info header */}
                            <Button 
                                variant="ghost" 
                                className="hidden sm:flex h-9 w-9 p-0 hover:bg-red-500/10 rounded-full transition group" 
                                onClick={() => signOut()}
                            >
                                <LogOut size={18} className="text-gray-400 group-hover:text-danger-500" />
                            </Button>

                            {/* User Profile */}
                            <Link 
                                to={`/profile/${user.accountId}`} 
                                className="p-0.5 rounded-full border-2 border-transparent hover:border-emerald-500 transition active:scale-90"
                            >
                                <img
                                    src={user.imageUrl || defaultAvatar}
                                    alt="profile"
                                    className="h-9 w-9 rounded-full object-cover border border-white/10"
                                    onError={(e) => {
                                        (e.target as HTMLImageElement).src = defaultAvatar;
                                    }}
                                />
                            </Link>
                        </div>
                    ) : (
                        <div className="flex items-center gap-3">
                            <Link
                                to="/sign-up"
                                className="px-4 py-2 rounded-full bg-emerald-500 text-dark-1 font-semibold hover:bg-emerald-400 transition text-sm"
                            >
                                Join free
                            </Link>

                            <Link
                                to="/sign-in"
                                className="px-4 py-2 rounded-full border border-white/25 text-white font-semibold hover:bg-white/10 transition text-sm"
                            >
                                Sign In
                            </Link>
                        </div>
                    )}
                </nav>
            </div>
        </header>
    );
};

export default InfoHeader;