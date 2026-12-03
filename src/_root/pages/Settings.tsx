import { useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useUserContext, } from "@/lib/AuthContext";
import { ChevronLeft, User, Lock, LogOut, Moon, Monitor, Sun, X, HelpCircle, Trash2, Flag, BarChart3 } from "lucide-react";
import { useSignOutAccount } from '@/lib/react-query/queriesAndMutations';
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/lib/supabaseClient";
import { updateUsername, deleteUserAccount, checkIsAdmin } from "@/lib/supabase/api";
import {
    AlertDialog,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import SupportModal from "@/components/shared/SupportModal";
import BlockedUsers from "@/components/settings/BlockedUsers";
import { getPasswordResetUrl } from "@/lib/auth/oauth";
import { useTheme } from "@/context/themeContext";
import type { ThemePreference } from "@/lib/theme";

const THEME_OPTIONS: { value: ThemePreference; label: string; icon: ReactNode }[] = [
    { value: "system", label: "System", icon: <Monitor size={16} /> },
    { value: "light", label: "Light", icon: <Sun size={16} /> },
    { value: "dark", label: "Dark", icon: <Moon size={16} /> },
];

const AppearanceSetting = () => {
    const { preference, setPreference } = useTheme();

    return (
        <div className="p-4">
            <div className="flex items-center gap-4 mb-3">
                <div className="text-accent-500"><Moon size={18} /></div>
                <div>
                    <p className="font-bold text-sm">Appearance</p>
                    <p className="text-xs text-gray-500">Choose how Jukeboxd looks. System follows your device.</p>
                </div>
            </div>
            <div role="radiogroup" aria-label="Theme" className="grid grid-cols-3 gap-2">
                {THEME_OPTIONS.map((option) => {
                    const selected = preference === option.value;
                    return (
                        <button
                            key={option.value}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            onClick={() => setPreference(option.value)}
                            className={`flex items-center justify-center gap-2 h-10 rounded-lg border text-sm font-semibold transition-colors ${
                                selected
                                    ? "bg-emerald-500 border-emerald-500 text-on-accent"
                                    : "bg-gray-900/40 border-gray-800 text-gray-300 hover:bg-gray-800/60"
                            }`}
                        >
                            {option.icon}
                            {option.label}
                        </button>
                    );
                })}
            </div>
        </div>
    );
};

const SettingsPage = () => {
    const { user, setUser } = useUserContext();
    const { mutate: signOut } = useSignOutAccount();
    const [modalType, setModalType] = useState<"username" | "password"| null>(null);
    const [isSupportOpen, setIsSupportOpen] = useState(false);
    const [isAdmin, setIsAdmin] = useState(false);
    useEffect(() => {
        if (user.accountId) checkIsAdmin(user.accountId).then(setIsAdmin);
    }, [user.accountId]);
    const [newUsername, setNewUsername] = useState(user.username);
    const [isUpdating, setIsUpdating] = useState(false);
    const [loading, setLoading] = useState(false);
    const { toast } = useToast();
    const navigate = useNavigate();
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [deleteConfirmText, setDeleteConfirmText] = useState("");
    const [isDeletingAccount, setIsDeletingAccount] = useState(false);
    const canDelete = deleteConfirmText === user.username && !isDeletingAccount;
    const redirectUrl = getPasswordResetUrl();

    const handleUsernameUpdate = async () => {
        if (newUsername.trim().length < 3) {
            alert("Username too short");
            return;
        }

        setIsUpdating(true);
        try {
            const updatedUser = await updateUsername(user.accountId, newUsername);

            if (updatedUser) {
                setUser((prev) => ({ 
                    ...prev, 
                    username: updatedUser.username 
                }));
                setModalType(null);
            }
        } catch (err) {
            if ((err as { code?: string }).code === "23505") {
                toast({
                    title: "Already Taken!",
                    description: "Sorry, that username is already taken. Try something else!",
                });
            } else {
                toast({
                    title: "Error",
                    description: "An unexpected error occurred. Please try again.",
                });
                console.error("Full update error:", err);
            }
        } finally {
            setIsUpdating(false);
        }
    };

    const handleDeleteAccount = async () => {
        if (!canDelete) return;
        setIsDeletingAccount(true);
        const result = await deleteUserAccount();
        setIsDeletingAccount(false);

        if (!result.ok) {
            toast({ title: "Could not delete account", description: result.error });
            return;
        }

        setDeleteDialogOpen(false);
        toast({ title: "Account deleted", description: "Your account and data have been removed." });
        navigate("/auth-select");
    };

    async function handleReset() {

        setLoading(true);

        const { error } = await supabase.auth.resetPasswordForEmail(user.email, {
            redirectTo: redirectUrl,
        });

        setLoading(false);

        if (error) {
            toast({
                title: "Error",
                description: error.message,
            });
        } else {
            toast({
                title: "Check your inbox",
                description: "Password reset instructions have been sent.",
            });
        }
    }

    return (
        <div className="common-container min-h-screen w-full text-gray-100 p-6">
            <div className="w-full">
                {/* Header */}
                <div className="flex items-center gap-4 mb-10">
                    <Link to={`/profile/${user.accountId}`} className="p-2 hover:bg-gray-900 rounded-full transition">
                        <ChevronLeft size={24} />
                    </Link>
                    <h1 className="text-3xl font-black tracking-tight">Settings</h1>
                </div>

                <div className="space-y-10">
                    {/* Section: Account */}
                    <section>
                        <h2 className="text-xs uppercase tracking-[0.2em] font-bold text-gray-500 mb-4 px-2">Account</h2>
                        <div className="bg-gray-900/40 border border-gray-800 rounded-2xl overflow-hidden">
                            <div onClick={() => setModalType("username")}>
                                <SettingsItem 
                                    icon={<User size={18}/>} 
                                    label="Change Username" 
                                    description={`Current: @${user.username}`} 
                                />
                            </div>
                            <div onClick={() => setModalType("password")}>
                                <SettingsItem 
                                    icon={<Lock size={18}/>} 
                                    label="Password" 
                                    description="Update your security credentials" 
                                    isLast 
                                />
                            </div>
                        </div>
                    </section>

                    <section>
                        <h2 className="text-xs uppercase tracking-[0.2em] font-bold text-gray-500 mb-4 px-2">Support</h2>
                        <div className="bg-gray-900/40 border border-gray-800 rounded-2xl overflow-hidden">
                            <div onClick={() => setIsSupportOpen(true)}>
                                <SettingsItem 
                                    icon={<HelpCircle size={18}/>} 
                                    label="Help & Feedback" 
                                    description="Report a bug or ask a question" 
                                    isLast 
                                />
                            </div>
                        </div>
                    </section>

                    <BlockedUsers />

                    {isAdmin && (
                        <section>
                            <h2 className="text-xs uppercase tracking-[0.2em] font-bold text-gray-500 mb-4 px-2">Moderation</h2>
                            <div className="bg-gray-900/40 border border-gray-800 rounded-2xl overflow-hidden">
                                <Link to="/admin/reports">
                                    <SettingsItem icon={<Flag size={18}/>} label="Reports" description="Review what people have reported" />
                                </Link>
                                <Link to="/admin/stats">
                                    <SettingsItem icon={<BarChart3 size={18}/>} label="Stats" description="Sign-ups, activity and who comes back" isLast />
                                </Link>
                            </div>
                        </section>
                    )}

                    {/* Section: Privacy (Static for now) */}
                    <section>
                        <h2 className="text-xs uppercase tracking-[0.2em] font-bold text-gray-500 mb-4 px-2">Experience</h2>
                        <div className="bg-gray-900/40 border border-gray-800 rounded-2xl overflow-hidden">
                            <AppearanceSetting />
                            {/* <SettingsItem icon={<Shield size={18}/>} label="Privacy" description="Control who sees your listens" isLast /> */}
                        </div>
                    </section>

                    {/* Dangerous Zone */}
                    <div className="space-y-2">
                        <button 
                            onClick={() => signOut()}
                            className="w-full flex items-center gap-3 p-4 text-gray-400 hover:bg-gray-900 transition-colors rounded-2xl font-bold"
                        >
                            <LogOut size={18} />
                            Logout
                        </button>
                        <button
                            type="button"
                            onClick={() => { setDeleteConfirmText(""); setDeleteDialogOpen(true); }}
                            className="w-full flex items-center gap-3 p-4 text-danger-500 hover:bg-red-500/10 transition-colors rounded-2xl font-bold"
                        >
                            <Trash2 size={18} />
                            Delete account
                        </button>
                    </div>
                </div>
            </div>

            {/* Simple Modal Overlay */}
            {modalType && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
                    <div className="bg-gray-900 border border-gray-800 w-full max-w-md rounded-2xl p-6 shadow-2xl">
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="text-xl font-bold">
                                {modalType === "username" ? "Update Username" : "Update Password"}
                            </h3>
                            <button onClick={() => setModalType(null)} className="text-gray-500 hover:text-white transition-colors">
                                <X size={20} />
                            </button>
                        </div>

                        {modalType === "username" && (
                            <div className="space-y-4">
                                <input 
                                    type="text"
                                    value={newUsername}
                                    onChange={(e) => setNewUsername(e.target.value)}
                                    className="w-full bg-black border border-gray-800 rounded-lg p-3 text-white focus:border-emerald-500 outline-none"
                                />
                                <button onClick={handleUsernameUpdate} disabled={isUpdating} className="w-full bg-emerald-500 text-on-accent font-bold py-3 rounded-lg hover:bg-emerald-400">
                                    {isUpdating ? "Saving..." : "Save Username"}
                                </button>
                            </div>
                        )}

                        {modalType === "password" && (
                            <div className="text-center py-4">
                                <p className="text-gray-400 mb-6 text-sm">A password reset link will be sent to <b>{user.email}</b>.</p>
                                <button onClick={() => handleReset()} className="w-full bg-white text-black font-bold py-3 rounded-lg hover:bg-gray-200">
                                    {loading ? "Sending..." : "Send Reset Link"}
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}

            <AlertDialog open={deleteDialogOpen} onOpenChange={(open) => { if (!isDeletingAccount) setDeleteDialogOpen(open); }}>
                <AlertDialogContent className="bg-gray-900 border border-gray-800 text-gray-100">
                    <AlertDialogHeader>
                        <AlertDialogTitle className="text-xl font-bold text-white">Delete your account?</AlertDialogTitle>
                        <AlertDialogDescription className="text-gray-400">
                            This permanently deletes your profile, reviews, comments, ratings, listens, follows, notifications and
                            playlists you created alone. Playlists shared with other creators are kept. This cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <label className="block text-sm text-gray-400" htmlFor="delete-confirm">
                        Type <b className="text-white">{user.username}</b> to confirm
                    </label>
                    <input
                        id="delete-confirm"
                        type="text"
                        autoComplete="off"
                        value={deleteConfirmText}
                        onChange={(e) => setDeleteConfirmText(e.target.value)}
                        disabled={isDeletingAccount}
                        className="w-full bg-black border border-gray-800 rounded-lg p-3 text-white focus:border-red-500 outline-none"
                    />
                    <AlertDialogFooter>
                        <button
                            type="button"
                            onClick={() => setDeleteDialogOpen(false)}
                            disabled={isDeletingAccount}
                            className="px-4 py-2 rounded-lg font-bold text-gray-300 hover:bg-gray-800 disabled:opacity-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="button"
                            onClick={() => void handleDeleteAccount()}
                            disabled={!canDelete}
                            className="px-4 py-2 rounded-lg font-bold bg-red-600 text-on-dark hover:bg-red-500 disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                            {isDeletingAccount ? "Deleting…" : "Delete account"}
                        </button>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            <SupportModal 
                isOpen={isSupportOpen} 
                onClose={() => setIsSupportOpen(false)} 
            />
        </div>
    );
};

const SettingsItem = ({ icon, label, description, isLast = false }: { icon: ReactNode; label: string; description: string; isLast?: boolean }) => (
    <div className={`flex items-center justify-between p-4 hover:bg-gray-800/50 cursor-pointer transition-colors ${!isLast ? 'border-b border-gray-800' : ''}`}>
        <div className="flex items-center gap-4">
            <div className="text-accent-500">{icon}</div>
            <div>
                <p className="font-bold text-sm">{label}</p>
                <p className="text-xs text-gray-500">{description}</p>
            </div>
        </div>
        <span className="text-gray-600 text-xl">›</span>
    </div>
);

export default SettingsPage;