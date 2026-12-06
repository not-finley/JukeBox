import { useState, useEffect } from "react";
import { useUserContext } from "@/lib/AuthContext";
import { Link, useParams } from "react-router-dom";
import { getProfileCounts, getUserById, updateUser, addFollow, removeFollow, checkIfFollowing, getFollowersList, type ProfileCounts } from "@/lib/supabase/api";
import { IUser } from "@/types";
import { FollowerColumnSkeleton, ProfileFullPageSkeleton } from "@/components/shared/PageSkeletons";
import AuthModal from "@/components/shared/AuthModal";
import { Edit2, Disc, Settings } from "lucide-react";
import NotificationDropdown from "@/components/NotificationDropdown";
import ListensTab from "@/components/profile/ListensTab";
import ReviewsTab from "@/components/profile/ReviewsTab";
import RatingsTab from "@/components/profile/RatingsTab";
import PlaylistsTab from "@/components/profile/PlaylistsTab";
import TasteCard from "@/components/profile/TasteCard";
import NotFound from "@/components/shared/NotFound";
import ShareButton from "@/components/shared/ShareButton";
import ModerationMenu from "@/components/shared/ModerationMenu";
import { useBlockedUsers } from "@/lib/blockedUsers";

type profileProps = {
    userid: string;
    profileuser: IUser;
    setProfileUser: React.Dispatch<React.SetStateAction<IUser | null>>;
    activeTab: string;
    setActiveTab: React.Dispatch<React.SetStateAction<string>>;
    isCurrentUser: boolean;
    counts: ProfileCounts | null;
    following: boolean;
};

const TABS = ["Listens", "Reviews", "Ratings", "Playlists"];

const ProfileComponent = ({
    userid,
    profileuser,
    setProfileUser,
    activeTab,
    setActiveTab,
    isCurrentUser,
    counts,
    following,
}: profileProps) => {

    const fallbackImage = "/assets/icons/profile-placeholder.svg";
    const { setUser, isAuthenticated } = useUserContext();
    
    const [editing, setEditing] = useState(false);
    const [bio, setBio] = useState("");
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [previewUrl, setPreviewUrl] = useState(profileuser.imageUrl || fallbackImage);
    const [topFive, setTopFive] = useState<any[]>(profileuser.top_five || []);
    const [isFollowing, setIsFollowing] = useState(following);
    const [showAuthModal, setShowAuthModal] = useState(false);
    const [showFollowModal, setShowFollowModal] = useState<{show: boolean, type: 'followers' | 'following'}>({
        show: false,
        type: 'followers'
    });
    // A tab loads the first time it is opened, then stays loaded.
    const [visitedTabs, setVisitedTabs] = useState<Set<string>>(() => new Set([activeTab]));
    const openTab = (tab: string) => {
        setVisitedTabs((current) => (current.has(tab) ? current : new Set(current).add(tab)));
        setActiveTab(tab);
    };
    const [list, setList] = useState<any[]>([]);
    const [loadingList, setLoadingList] = useState(false);

    // Sync state with props
    useEffect(() => {
        if(!editing){
            setPreviewUrl(profileuser.imageUrl || fallbackImage);
            setBio(profileuser?.bio || "");
            setTopFive(profileuser.top_five || []);
        }
        setIsFollowing(following);
    }, [profileuser, following, editing]);

    useEffect(() => {
        // Only fetch if the modal is actually open!
        if (!showFollowModal.show) return;

        const fetchList = async () => {
        setLoadingList(true);
        try {
            // Use profileuser.accountId, NOT userid
            const data = await getFollowersList(profileuser.accountId, showFollowModal.type);
            setList(data);
        } catch (err) {
            console.error(err);
        } finally {
            setLoadingList(false);
        }
        };

        fetchList();
    }, [profileuser.accountId, showFollowModal.type, showFollowModal.show]); 

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files?.[0]) {
        setImageFile(e.target.files[0]);
        setPreviewUrl(URL.createObjectURL(e.target.files[0]));
        }
    };


    const handleSave = async () => {
        try {
            await updateUser({
                accountId: profileuser.accountId,
                bio,
                imageFile,
                topFive
            });

            const newBaseUrl = profileuser.imageUrl || fallbackImage;
            
            const cacheBustedUrl = imageFile 
                ? `${newBaseUrl.split('?')[0]}?t=${new Date().getTime()}`
                : newBaseUrl;
            

            setProfileUser(prev => {
                if (!prev) return prev;

                return {
                ...prev, 
                bio, 
                imageUrl: cacheBustedUrl,
                top_five: topFive 
            }});

            // 4. Update Global Auth Context
            setUser(prev => ({ 
                ...prev, 
                bio, 
                imageUrl: cacheBustedUrl,
                top_five: topFive 
            }));

            // 5. Clean up local state
            setImageFile(null);
            setEditing(false);

        } catch (err) {
            console.error("Failed to save profile:", err);
        }
    };

    const handleCancel = () => {
        // If there was a preview URL created from a file, revoke it to prevent memory leaks
        if (imageFile && previewUrl.startsWith('blob:')) {
            URL.revokeObjectURL(previewUrl);
        }

        // Reset to the original data from props
        setPreviewUrl(profileuser.imageUrl || fallbackImage);
        setBio(profileuser?.bio || "");
        setTopFive(profileuser.top_five || []);
        setImageFile(null); 
        setEditing(false);
    };

    const toggleTopFive = (item: any) => {
        if (!editing) return;

        if (item.type === 'song') return;
        
        setTopFive(prev => {
            // Remove if already there
            if (prev.find(a => a.id === item.id)) {
                return prev.filter(a => a.id !== item.id);
            }
            // Add if less than 5
            if (prev.length < 5) {
                return [...prev, item];
            }
            return prev;
        });
    };

    const handleFollowToggle = async () => {
        if (!isAuthenticated) return setShowAuthModal(true);
        try {
        if (isFollowing) {
            await removeFollow(profileuser.accountId, userid);
            profileuser.followersCount = Math.max((profileuser.followersCount || 1) - 1, 0);
        } else {
            await addFollow(profileuser.accountId, userid);
            profileuser.followersCount = (profileuser.followersCount || 0) + 1;
        }
        setIsFollowing(!isFollowing);
        } catch (err) {
        console.error("Follow action failed:", err);
        }
    };

    return (
        <div className="w-full max-w-6xl mx-auto text-gray-100">
        
        {/* --- HEADER SECTION --- */}
        <header className="flex flex-col md:flex-row gap-8 items-center md:items-end mb-5">
            <div className="relative group">
        {/* Profile Image Container */}
        <div className={`relative w-32 h-32 md:w-40 md:h-40 rounded-xl overflow-hidden border-2 shadow-2xl transition-all ${editing ? 'border-emerald-500 cursor-pointer' : 'border-gray-800'}`}>
                <img 
                    src={previewUrl || "assets/icons/music-placeholder.png"} 
                    className="w-full h-full object-cover bg-gray-900"
                    alt="Avatar"
                    onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    // If the URL we tried failed, swap it for the placeholder
                        if (target.src !== window.location.origin + "/assets/icons/music-placeholder.png ") {
                        target.src = window.location.origin + "/assets/icons/music-placeholder.png";
                        }
                    }}
                />
                
                {/* Camera Overlay (Only visible when editing) */}
                {editing && (
                    <label htmlFor="profile-upload" className="theme-dark absolute inset-0 bg-black/50 flex flex-col items-center justify-center cursor-pointer group-hover:bg-black/40 transition-colors">
                        <Edit2 size={24} className="text-white mb-1" />
                        <span className="text-[10px] font-bold text-white uppercase tracking-widest">Change</span>
                        <input
                            id="profile-upload"
                            type="file"
                            accept="image/*"
                            onChange={handleFileChange}
                            className="hidden"
                        />
                    </label>
                )}
            </div>

            {/* Edit/Cancel Toggle Button */}
            {isCurrentUser && (<button 
                onClick={() => editing ? handleCancel() : setEditing(true)}
                className={`absolute -bottom-2 -right-2 p-2 rounded-full transition shadow-lg z-10 ${
                    editing ? 'bg-red-500 hover:bg-red-400' : 'bg-emerald-500 hover:bg-emerald-400'
                }`}
            >
                {editing ? (
                    <span className="text-white font-bold px-1 text-xs">✕</span>
                ) : (
                    <Edit2 size={14} className="text-on-accent" />
                )}
            </button> )}
        </div>

            <div className="flex-1 text-center md:text-left">
            <div className="flex flex-col md:flex-row md:items-center gap-4 mb-4">
                <div>
                <h1 className="text-4xl font-black tracking-tight">{profileuser.name}</h1>
                <p className="text-light-3 text-sm">@{profileuser.username}</p>
                </div>
                
                {/* Main action fills the row on a phone; the rest are matching icon buttons. */}
                <div className="flex gap-2 justify-center w-full max-w-xs mx-auto md:mx-0 md:w-auto md:max-w-none">
                {isCurrentUser ? (
                    <>
                        <button 
                            onClick={() => editing ? handleSave() : setEditing(true)}
                            className={`flex-1 md:flex-none h-[34px] px-4 rounded-md text-sm font-bold transition ${
                                editing ? 'bg-emerald-500 text-on-accent hover:bg-emerald-400' : 'bg-gray-800 hover:bg-gray-700'
                            }`}
                        >
                            {editing ? "Save Changes" : "Edit Profile"}
                        </button>
                        
                        {editing && (
                            <button 
                                onClick={handleCancel}
                                className="h-[34px] px-4 bg-gray-800 hover:bg-red-500/20 hover:text-danger-500 rounded-md text-sm font-bold transition border border-transparent hover:border-red-500/50"
                            >
                                Cancel
                            </button>
                        )}
                        {!editing && <NotificationDropdown userId={profileuser.accountId} />}
                        {!editing && (
                            <Link 
                                to="/settings"
                                aria-label="Settings"
                                className="inline-flex items-center justify-center h-[34px] w-[34px] shrink-0 bg-gray-800 hover:bg-gray-700 rounded-md transition text-gray-400 hover:text-white"
                            >
                                <Settings size={18} />
                            </Link>
                        )}
                    </>
                ) : (
                    <button 
                    onClick={handleFollowToggle}
                    className={`flex-1 md:flex-none h-[34px] md:px-6 rounded-md text-sm font-bold transition ${isFollowing ? 'bg-gray-800 text-white' : 'bg-emerald-500 text-on-accent hover:bg-emerald-400'}`}
                    >
                    {isFollowing ? "Following" : "Follow"}
                    </button>
                )}
                {!editing && <ShareButton kind="profile" variant="icon" path={`/profile/${profileuser.accountId}`} title={`@${profileuser.username} on Jukeboxd`} />}
                {!isCurrentUser && (
                    <ModerationMenu targetType="user" targetId={profileuser.accountId} reportedUserId={profileuser.accountId} username={profileuser.username} snapshot={`@${profileuser.username}: ${profileuser.bio ?? ""}`} />
                )}
                </div>
            </div>
            
            {editing ? (
                <textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full max-w-xl bg-gray-900 border border-gray-700 rounded p-2 text-sm text-gray-100 mb-4"
                placeholder="Write something about your music taste..."
                />
            ) : (
                <p className="text-gray-400 max-w-xl mb-6 leading-relaxed">
                {profileuser?.bio || "No bio yet."}
                </p>
            )}

            <div className="flex gap-8 justify-center md:justify-start border-t border-gray-800/50 pt-6">
                <StatItem label="Listens" value={counts ? counts.listens : "–"} />
                <StatItem label="Reviews" value={counts ? counts.reviews : "–"} />
                <div 
                    className="cursor-pointer hover:opacity-70" 
                    onClick={() => setShowFollowModal({ show: true, type: 'followers' })}
                >
                <StatItem label="Followers" value={profileuser.followersCount || 0} />
                </div>
                <div 
                    className="cursor-pointer hover:opacity-70" 
                    onClick={() => setShowFollowModal({ show: true, type: 'following' })}
                >
                    <StatItem label="Following" value={profileuser.followingCount || 0} />
                </div>
            </div>
            </div>
        </header>

        {/* --- JUKEBOXD FIVE SECTION --- */}
        {((topFive && topFive.length > 0) || editing) && (
            <section className="mb-8">
                <div className="flex justify-between items-center mb-4 border-b border-gray-800 pb-2">
                    <h2 className="text-sm uppercase tracking-[0.2em] font-bold text-gray-500">
                        Current Fav's{editing && <span className="text-accent-500 normal-case ml-2">- Select up to 5 albums from your Listens below</span>}
                    </h2>
                </div>
                
                <div className="grid grid-cols-3 sm:grid-cols-3 md:grid-cols-5 gap-4">
                    {[...Array(editing ? 5 : topFive.length)].map((_, i) => {
                        const item = topFive[i];
                        const containerStyles = `relative aspect-square rounded-lg border-2 transition-all overflow-hidden ${
                            editing ? 'border-emerald-500/30 border-dashed' : 'border-gray-800'
                        }`;

                        const content = (
                            <div className="h-full w-full">
                                {item ? (
                                    <div className="relative h-full w-full group">
                                        <img src={item.album_cover_url} className="w-full h-full object-cover" alt={item.name} />
                                        <div className="theme-dark absolute inset-x-0 bottom-0 bg-black/10 backdrop-blur-lg p-1.5 md:p-2">
                                            <p className="text-[10px] md:text-xs font-bold text-white truncate">{item.name}</p>
                                            <p className="text-[8px] md:text-[10px] text-gray-300 truncate">{item.artist_name || item.artist}</p>
                                        </div>
                                        {editing && (
                                            <button 
                                                onClick={(e) => { e.preventDefault(); toggleTopFive(item); }}
                                                className="absolute top-1 right-1 w-5 h-5 bg-red-500 rounded-full z-20 backdrop-blur-sm flex items-center justify-center shadow-lg transition-transform active:scale-90"
                                            >
                                                <span className="text-[10px] font-bold text-white">✕</span>
                                            </button>
                                        )}
                                    </div>
                                ) : (
                                    <div className="h-full flex items-center justify-center text-gray-800">
                                        <Disc size={24} className="opacity-20" />
                                    </div>
                                )}
                            </div>
                        );

                        return !editing && item ? (
                            <Link to={`/album/${item.id}`} key={i} className={containerStyles}>
                                {content}
                            </Link>
                        ) : (
                            <div key={i} className={containerStyles}>
                                {content}
                            </div>
                        );
                    })}
                </div>
            </section>
        )}

        {/* --- MAIN CONTENT & SIDEBAR --- */}
            <div className="grid grid-cols-1 gap-12">
                <div className="lg:col-span-3">
                <TasteCard userId={profileuser.accountId} isCurrentUser={isCurrentUser} username={profileuser.username} />

                <nav className="flex gap-8 border-b border-gray-800 mb-6 overflow-x-auto" role="tablist">
                    {TABS.map(tab => {
                    const count = counts ? { Listens: counts.listens, Reviews: counts.reviews, Ratings: counts.ratings }[tab] : undefined;
                    return (
                    <button 
                        key={tab}
                        role="tab"
                        aria-selected={activeTab === tab}
                        onClick={() => openTab(tab)}
                        className={`pb-4 text-sm font-bold tracking-widest uppercase whitespace-nowrap transition-colors ${activeTab === tab ? 'text-accent-400 border-b-2 border-emerald-400' : 'text-gray-500 hover:text-gray-300'}`}
                    >
                        {tab}
                        {count !== undefined && <span className="ml-1.5 text-[10px] font-medium text-gray-500">{count}</span>}
                    </button>
                    );
                    })}
                </nav>

                {/* Each tab loads when first opened and stays mounted, so switching back is instant. */}
                <div role="tabpanel">
                    {visitedTabs.has("Listens") && (
                        <div hidden={activeTab !== "Listens"}>
                            <ListensTab
                                userId={profileuser.accountId}
                                username={profileuser.username}
                                isCurrentUser={isCurrentUser}
                                editing={editing}
                                topFive={topFive}
                                onTogglePick={toggleTopFive}
                            />
                        </div>
                    )}
                    {visitedTabs.has("Reviews") && (
                        <div hidden={activeTab !== "Reviews"}>
                            <ReviewsTab userId={profileuser.accountId} username={profileuser.username} isCurrentUser={isCurrentUser} />
                        </div>
                    )}
                    {visitedTabs.has("Ratings") && (
                        <div hidden={activeTab !== "Ratings"}>
                            <RatingsTab userId={profileuser.accountId} username={profileuser.username} isCurrentUser={isCurrentUser} />
                        </div>
                    )}
                    {visitedTabs.has("Playlists") && (
                        <div hidden={activeTab !== "Playlists"}>
                            <PlaylistsTab userId={profileuser.accountId} username={profileuser.username} isCurrentUser={isCurrentUser} />
                        </div>
                    )}
                </div>
            </div>

            {/* Sidebar */}
            {/* <aside className="space-y-8">
            <div className="p-4 rounded-xl bg-gradient-to-br from-emerald-900/20 to-gray-900 border border-emerald-500/20">
                <h3 className="text-xs uppercase tracking-widest font-bold text-accent-400 mb-2">Community Status</h3>
                <p className="text-xs text-gray-400 leading-relaxed">
                Member since {new Date(profileuser.createdAt || Date.now()).getFullYear()}. 
                Active contributor in the <span className="text-white">Music Discovery</span> community.
                </p>
            </div>
            </aside> */}
        </div>
        {showFollowModal.show && (
            <div className="fixed inset-0 bottom-10 md:bottom-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
            <div className="bg-gray-900 border  border-gray-800 w-full max-w-md rounded-2xl max-h-[80vh] flex flex-col">
                <div className="p-4 border-b border-gray-800 flex justify-between items-center">
                <h3 className="text-lg font-bold capitalize">{showFollowModal.type}</h3>
                <button onClick={() => setShowFollowModal({ ...showFollowModal, show: false })}>✕</button>
                </div>
                <div className="flex-1 overflow-y-auto p-4">
                {loadingList ? (
                    <FollowerColumnSkeleton />
                ) : list.length === 0 ? (
                    <p className="text-gray-500 italic">No {showFollowModal.type} found.</p>
                ) : (
                    <div className="space-y-2">
                    {list.map((item) => (
                        <Link to={`/profile/${item.accountId}`} key={item.accountId} onClick={() => setShowFollowModal({ ...showFollowModal, show: false })} className="flex items-center gap-3 p-2 hover:bg-gray-800 rounded-lg">
                        <img
                            src={item.imageUrl || "/assets/icons/profile-placeholder.svg"}
                            alt={item.name}
                            className="w-10 h-10 rounded-full object-cover"
                            onError={(e) => {
                            const target = e.target as HTMLImageElement;
                            if (target.src !== window.location.origin + "/assets/icons/profile-placeholder.svg") {
                                target.src = "/assets/icons/profile-placeholder.svg";
                            }
                            }}
                        />
                        <div>
                            <p className="font-medium">{item.name}</p>
                            <p className="text-xs text-gray-500">{item.username}</p>
                        </div>
                        </Link>
                    ))}
                    </div>
                )}
                </div>
            </div>
            </div>
        )}
        <AuthModal isOpen={showAuthModal} onClose={() => setShowAuthModal(false)} />
        </div>
    );
};

const StatItem = ({ label, value }: { label: string; value: string | number }) => (
    <div className="flex flex-col items-center md:items-start">
        <span className="text-xl font-black text-white">{value}</span>
        <span className="text-[10px] uppercase tracking-tighter text-gray-500 font-bold">{label}</span>
    </div>
);


const NewProfile = () => {
    const { user } = useUserContext();
    const { id } = useParams();
    const [activeTab, setActiveTab] = useState("Listens");
    const [counts, setCounts] = useState<ProfileCounts | null>(null);
    const [loading, setLoading] = useState(true);
    const [profileUser, setProfileUser] = useState<IUser | null>(null);
    const [following, setFollowing] = useState<boolean>(false);
    const isCurrentUser = user?.accountId === id;
    const { isBlocked, unblock } = useBlockedUsers();

    useEffect(() => {
        const fetchProfileUser = async () => {
        setLoading(true);

        if (isCurrentUser) {
            // Refresh your own user from the server
            const updatedUser = await getUserById(user.accountId);
            setProfileUser(updatedUser);
        } else if (id) {
            const otherUser = await getUserById(id);
            const following = await checkIfFollowing(id, user.accountId);
            setProfileUser(otherUser);
            setFollowing(following);
        }

        setLoading(false);
        };

        fetchProfileUser();
    }, [id, user, isCurrentUser]);

    // Only the totals are fetched up front; each tab loads its own list when it is opened.
    const profileAccountId = profileUser?.accountId;
    useEffect(() => {
        if (!profileAccountId) return;
        let cancelled = false;
        setCounts(null);
        getProfileCounts(profileAccountId).then((result) => !cancelled && setCounts(result));
        return () => {
            cancelled = true;
        };
    }, [profileAccountId]);

    if (loading) {
        return <ProfileFullPageSkeleton />;
    }


    if (!profileUser) {
        return <NotFound/>;
    }

    if (!isCurrentUser && isBlocked(profileUser.accountId)) {
        return (
            <div className="w-full max-w-md mx-auto py-16 px-4 text-center">
                <p className="text-white font-semibold mb-1">You blocked @{profileUser.username}</p>
                <p className="text-gray-400 text-sm mb-5">Their profile, reviews and comments are hidden from you.</p>
                <button onClick={() => unblock(profileUser.accountId)} className="px-5 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-sm font-bold text-white">
                    Unblock
                </button>
            </div>
        );
    }


    return (
        <div className=" flex">
        <ProfileComponent
            key={profileUser.accountId}
            userid={user.accountId}
            profileuser={profileUser}
            setProfileUser={setProfileUser}
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            isCurrentUser={isCurrentUser}
            counts={counts}
            following={following}
        />
        </div>
    );
};

export default NewProfile;
