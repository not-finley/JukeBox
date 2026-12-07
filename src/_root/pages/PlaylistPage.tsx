import { useParams, Link, useNavigate } from "react-router-dom";
import Avatar from "@/components/shared/Avatar";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useEffect, useRef, useState } from "react";
import { Play, Music, X, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Edit2, Trash2, Check, Loader2, Settings2, Download, Import  } from "lucide-react";
import { PlaylistPageSkeleton, PlaylistSearchSkeleton } from "@/components/shared/PageSkeletons";
import PlaylistEntry from "@/components/PlaylistEntry";
import { usePlayerContext } from "@/context/PlayerContext";
import { useUserContext } from "@/lib/AuthContext";
import { getPlaylistById, processPlaylistCover, updatePlaylistMetadata, addItemToPlaylist, updatePlaylistCover, addSongToDatabase, updateItemsOrder, deletePlaylist, removeItemFromPlaylist, addAlbumComplex, batchSyncSongsToDatabase, batchAddItemsToPlaylist, getAlbumTracks, getBatchAlbumTracks, getListenedInPlaylist, type ListenedItems } from "@/lib/supabase/api";
import { Search } from "lucide-react";
import { searchSpotify, getSpotifyToken, SpotifyTrackById, getSpotifyPlaylistTracks } from "@/lib/integrations/spotify";
import { useToast } from "@/hooks/use-toast";
import { DragDropContext, Droppable, Draggable, DropResult } from "@hello-pangea/dnd";
import { Track } from "@/types";
import AuthModal from "@/components/shared/AuthModal";
import NotFound from "@/components/shared/NotFound";
import ShareButton from "@/components/shared/ShareButton";
import { arrangeResults, countResults, releaseYear, type AddFilter } from "@/lib/playlistSearch";

// The few fields of a playlist item and a search result that the listened and "Added" checks read.
type EntryRef = { type?: string; albumId?: string; songId?: string };
type SearchRef = { id: string; type?: string };

const PlaylistPage = () => {
    const { id } = useParams();
    const { toast } = useToast();
    const navigate = useNavigate();
    const { playAlbum, currentTrack, isPlaying } = usePlayerContext();
    const { user, isAuthenticated } = useUserContext();
    const [playlist, setPlaylist] = useState<any>(null);

    // Edit States
    const [isEditing, setIsEditing] = useState(false);
    const [editName, setEditName] = useState(playlist?.name || "");
    const [editDescription, setEditDescription] = useState(playlist?.description || "");

    const [searchQuery, setSearchQuery] = useState("");
    const [searchResults, setSearchResults] = useState<any[]>([]);
    const [isSearching, setIsSearching] = useState(false);
    const [addFilter, setAddFilter] = useState<AddFilter>("all");

    const [loading, setLoading] = useState(true);

    const [showAuthModal, setShowAuthModal] = useState(false);
    const [isAddingSongId, setIsAddingSongId] = useState<string | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const searchInputRef = useRef<HTMLInputElement>(null);
    const [listened, setListened] = useState<ListenedItems | null>(null);

    const [importUrl, setImportUrl] = useState("");
    const [isImporting, setIsImporting] = useState(false);

    const fetchPlaylist = async (silent = false) => {
        if (!silent) setLoading(true); 
        
        const data = await getPlaylistById(id || "");
        setPlaylist(data);
        
        if (!silent) setLoading(false);
        setEditName(data?.name || "");
        setEditDescription(data?.description || "");
    };


    useEffect(() => {
        fetchPlaylist();
    }, [id]);

    useEffect(() => {
        if (searchQuery.trim().length === 0) {
            setSearchResults([]);
            return;
        }

        const delayDebounce = setTimeout(async () => {
            setIsSearching(true);
            try {
                const token = await getSpotifyToken();
                // Spotify's own order for each kind: it ranks songs and albums better than popularity does.
                const { unsorted } = await searchSpotify(searchQuery, token);

                setSearchResults(unsorted.filter(item => item.type !== 'artist'));
            } catch (error) {
                console.error(error);
                setSearchResults([]);
            } finally {
                setIsSearching(false);
            }
        }, 500);

        return () => clearTimeout(delayDebounce);
    }, [searchQuery]);

    const isCreator = playlist?.creators?.some((c: any) => c.accountId === user.accountId);
    // The Listen next list has the person's own id as its id. It is theirs to fill, not to rename or delete.
    const isListenNext = !!playlist && playlist.playlistId === playlist.creators?.[0]?.accountId;
    const entries: (EntryRef & { id: string })[] = playlist?.items ?? [];

    // What the signed-in person has already listened to here. The Listen next list is skipped: by definition nothing in it is heard.
    const itemKey = entries.map((item) => item.id).join(",");
    useEffect(() => {
        if (!isAuthenticated || !user.accountId || !playlist || isListenNext) {
            setListened(null);
            return;
        }
        let cancelled = false;
        const albums = entries.filter((item) => item.type === "album").map((item) => item.albumId ?? "");
        const songs = entries.filter((item) => item.type === "song").map((item) => item.songId ?? "");
        getListenedInPlaylist(user.accountId, albums, songs).then((result) => {
            if (!cancelled) setListened(result);
        });
        return () => {
            cancelled = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isAuthenticated, user.accountId, isListenNext, playlist?.playlistId, itemKey]);

    const isItemListened = (item: EntryRef) => !!listened && (item.type === "album" ? listened.albums.has(item.albumId ?? "") : listened.songs.has(item.songId ?? ""));
    const itemsHeard = listened ? entries.filter(isItemListened).length : 0;
    const itemTotal = entries.length;

    // Search results call a song a "track".
    const isInPlaylist = (result: SearchRef) =>
        entries.some((item) => (result.type === "album" ? item.type === "album" && item.albumId === result.id : item.type === "song" && item.songId === result.id));

    const shownResults = arrangeResults(searchResults, addFilter);
    const resultCounts = countResults(searchResults);

    const focusSearch = () => {
        searchInputRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
        searchInputRef.current?.focus({ preventScroll: true });
    };

    const handleSave = async () => {
        if (!editName.trim() || !id) return;
        try {
            await updatePlaylistMetadata(id, { 
                name: editName, 
                description: editDescription 
            });
            
            setPlaylist((prev: any) => ({ ...prev, name: editName, description: editDescription }));
            setIsEditing(false);
            toast({ title: "Playlist updated!" });
        } catch {
            toast({ title: "Error updating playlist", variant: "destructive" });
        }
    };

    const handleAddItem = async (searchResultItem: any) => {
        if (!id) return;

        // 1. Duplicate Check
        const isDuplicate = playlist.items.some((item: any) => 
            (item.type === 'song' && item.songId === searchResultItem.id) || (item.type === 'album' && item.albumId === searchResultItem.id)
        );
        
        if (isDuplicate) {
            toast({ title: `${searchResultItem.type === 'album' ? 'Album' : 'Song'} already in playlist` });
            return;
        }

        setIsAddingSongId(searchResultItem.id);

        try {
            const token = await getSpotifyToken();
            const type = searchResultItem.type === 'track' ? 'song' : 'album';

            // 2. Fetch Full Data & Save to Database
            if (type === 'album') {
                // Fetch full album to get the tracks list for addAlbumComplex
                const response = await fetch(`https://api.spotify.com/v1/albums/${searchResultItem.id}`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                const fullAlbumData = await response.json();
                await addAlbumComplex(fullAlbumData);
            } else {
                const fullTrackData = await SpotifyTrackById(searchResultItem.id, token);
                await addSongToDatabase(fullTrackData || searchResultItem);
            }

            // 3. Link to Playlist (Join Table)
            const response = await addItemToPlaylist(
                id, 
                searchResultItem.id, 
                type, 
                playlist.items.length
            );

            if (!response.success) throw new Error("Failed to link item");

            await fetchPlaylist(true); 
            
            toast({ title: `Added ${type} to playlist!` });
        } catch (err) {
            console.error("Error adding item:", err);
            toast({ title: "Failed to add item", variant: "destructive" });
        } finally {
            setIsAddingSongId(null);
        }
    };

    const handleCoverUpdate = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file || !id) return;

        setLoading(true);
        try {
            const processedBlob = await processPlaylistCover(file);
            const processedFile = new File([processedBlob], "cover.webp", { type: "image/webp" });
            
            // Call an updatePlaylist function that handles file uploads (like your create logic)
            const result = await updatePlaylistCover(user.accountId, id, processedFile);
            setPlaylist((prev: any) => ({ ...prev, coverUrl: result }));
            
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const onDragEnd = async (result: DropResult) => {
        if (!result.destination || !isCreator) return;

        const items = Array.from(playlist.items);
        const [reorderedItem] = items.splice(result.source.index, 1);
        items.splice(result.destination.index, 0, reorderedItem);

        setPlaylist({ ...playlist, items });

        try {
            // Send the new order using the unique playlist_item ID
            await updateItemsOrder(id!, items.map((item: any) => ({
                id: item.id,
                type: item.type,
                songId: item.songId,
                albumId: item.albumId
            })));
        } catch {
            toast({ title: "Failed to save order", variant: "destructive" });
        }
    };

    const formatTrack = (item: any): Track => {
        // 1. Determine if we are looking at a playlist_item wrapper or a raw song object
        const trackData = item.song ? item.song : item;
        
        // 2. Resolve the cover URL (checking both nested and flat locations)
        const coverUrl = trackData.album?.album_cover_url || 
                        item.album_cover_url || 
                        trackData.album_cover_url || 
                        "/assets/icons/default-album.png";

        // 3. Resolve the artist (handling array of objects vs. pre-joined string)
        const artistName = Array.isArray(trackData.artists)
            ? trackData.artists.map((a: any) => a.name).join(", ")
            : trackData.artist || "Unknown Artist";

        return {
            title: trackData.title || "Unknown Title",
            songId: trackData.song_id || trackData.songId,
            artist: artistName,
            album_cover_url: coverUrl,
            preview_url: trackData.preview_url || "",
            isrc: trackData.isrc || ""
        };
    };

    const handlePlayPlaylist = async (itemIndex: number = 0, trackIndexInAlbum?: number) => {
        if (!isAuthenticated) {
            setShowAuthModal(true);
            return;
        }
        if (!playlist?.items) return;

        const clickedItem = playlist.items[itemIndex];
        if (clickedItem.type === 'album' && (!clickedItem.tracks || clickedItem.tracks.length === 0)) {
            const tracks = await getAlbumTracks(clickedItem.albumId);
            clickedItem.tracks = tracks; 
        }


        const flatTracks: Track[] = [];
        let startIndex = 0;

        playlist.items.forEach((item: any, idx: number) => {
            if (item.type === 'album') {
                if (item.tracks && item.tracks.length > 0) {
                    if (idx === itemIndex) startIndex = flatTracks.length + (trackIndexInAlbum || 0);
                    flatTracks.push(...item.tracks.map(formatTrack));
                }
            } else {
                if (idx === itemIndex) startIndex = flatTracks.length;
                flatTracks.push(formatTrack(item));
            }
        });

        playAlbum(flatTracks, startIndex);

        fetchRemainingPlaylistItems(itemIndex);
    };

    const fetchRemainingPlaylistItems = async (excludeIndex: number) => {
        const remainingAlbums = playlist.items.filter((item : any, idx : number) => 
            item.type === 'album' && 
            idx !== excludeIndex && 
            (!item.tracks || item.tracks.length === 0)
        );

        for (const album of remainingAlbums) {
            const tracks = await getAlbumTracks(album.albumId);
            album.tracks = tracks;
        }
    };


    const handleDeletePlaylist = async () => {
        if (!id) return;
        setIsDeleting(true);

        try {
            const success = await deletePlaylist(id);
            if (success) {
                toast({ title: "Playlist deleted successfully" });
                navigate("/library"); 
            } else {
                throw new Error("Delete failed");
            }
        } catch {
            toast({ 
                title: "Failed to delete playlist", 
                variant: "destructive" 
            });
            setIsDeleting(false);
        }
    };

    const handleRemoveSong = async (itemId: string) => {
        if (!id) return;
        try {
            const removed = await removeItemFromPlaylist(id, itemId);
            if (!removed) throw new Error("Remove failed");

            // Update local state to remove the song immediately
            setPlaylist((prev: any) => ({
                ...prev,
                items: prev.items.filter((s: any) => s.id !== itemId)
            }));

            toast({ title: "Removed from playlist" });
        } catch {
            toast({ title: "Failed to remove song", variant: "destructive" });
        }
    };

    const handleImportPlaylist = async () => {
        const playlistId = importUrl.split("playlist/")[1]?.split("?")[0];
        if (!playlistId || !id) return;

        setIsImporting(true);
        try {
            const token = await getSpotifyToken();
            
            const rawTracks = await getSpotifyPlaylistTracks(playlistId, token);

            const chunkSize = 100;
            for (let i = 0; i < rawTracks.length; i += chunkSize) {
                const chunk = rawTracks.slice(i, i + chunkSize);
                
                await batchSyncSongsToDatabase(chunk);

                const playlistLinks = chunk.map((track: any, index: number) => ({
                    id: track.id,
                    playlist_id: id,
                    song_id: track.id,
                    type: 'song',
                    order: playlist.items.length + i + index
                }));

                await batchAddItemsToPlaylist(playlistLinks);
            }

            await fetchPlaylist(true);
            setImportUrl("");
            toast({ title: `Successfully imported ${rawTracks.length} tracks!` });
        } catch {
            toast({ title: "Import failed", variant: "destructive" });
        } finally {
            setIsImporting(false);
        }
    };


    const exportToCSV = async () => {
        if (!playlist?.items?.length) return;

        // 1. Identify which albums need track data
        const missingAlbumIds = playlist.items
            .filter((item: any) => item.type === 'album' && (!item.tracks || item.tracks.length === 0))
            .map((item: any) => item.albumId);

        const fetchedTracksMap = new Map();

        // 2. Batch fetch only if there are missing tracks
        if (missingAlbumIds.length > 0) {
            toast({ title: "Optimizing export data..." });
            const allTracks = await getBatchAlbumTracks(missingAlbumIds);
            
            // Group tracks by albumId for easy lookup
            allTracks.forEach(track => {
                const existing = fetchedTracksMap.get(track.albumId) || [];
                fetchedTracksMap.set(track.albumId, [...existing, track]);
            });
        }

        const headers = ["Track Name", "Artist", "Album", "ISRC", "Spotify ID"];
        const rows: string[] = [];

        // 3. Generate Rows
        playlist.items.forEach((item: any) => {
            if (item.type === 'song') {
                const artistName = Array.isArray(item.artist) 
                    ? item.artist.map((a: any) => a.name).join(", ") 
                    : item.artist;

                rows.push([
                    `"${item.title?.replace(/"/g, '""')}"`,
                    `"${artistName?.replace(/"/g, '""')}"`,
                    `"${item.album?.title?.replace(/"/g, '""') || ''}"`,
                    item.isrc || "",
                    item.songId || ""
                ].join(","));
            } else if (item.type === 'album') {
                // Use already loaded tracks OR the ones we just fetched
                const tracksToExport = (item.tracks && item.tracks.length > 0) 
                    ? item.tracks 
                    : fetchedTracksMap.get(item.albumId) || [];

                tracksToExport.forEach((track: any) => {
                    const trackArtist = Array.isArray(track.artist) 
                        ? track.artist.map((a: any) => a.name).join(", ") 
                        : track.artist;

                    rows.push([
                        `"${track.title?.replace(/"/g, '""')}"`,
                        `"${(trackArtist || item.artist)?.replace(/"/g, '""')}"`,
                        `"${item.title?.replace(/"/g, '""')}"`,
                        track.isrc || "",
                        track.songId || ""
                    ].join(","));
                });
            }
        });

        // 4. Download Logic (same as before)
        const csvContent = [headers.join(","), ...rows].join("\n");
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `${playlist.name.replace(/\s+/g, '_')}_export.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        toast({ title: "Export Complete", description: `Saved ${rows.length} tracks.` });
    };
            
    
    if (loading) {
        return (
            <div className="common-container">
                <PlaylistPageSkeleton />
            </div>
        );
    }

    if (!playlist ) {
        return <NotFound />
    }
    

    return (
    <div className="">
        {playlist && (
            <div className="w-full max-w-6xl">
                {/* --- HEADER SECTION --- */}
                <div className={`relative w-full overflow-hidden rounded-b-3xl transition-all ${
                    isEditing ? "min-h-[60dvh]" : "min-h-[50dvh] md:h-[40dvh]"
                }`}>
                    {/* Background Image - Absolute stays the same */}
                    <img
                        src={playlist.coverUrl || '/assets/icons/music-placeholder.png'}
                        alt={playlist.name}
                        className="absolute inset-0 w-full h-full object-cover brightness-50 scale-110 blur-2xl"
                    />

                    <div className="absolute inset-0 bg-gradient-to-t from-dark-1 via-dark-1/40 to-transparent"></div>
                    
                    {/* CHANGE: Changed bottom-6 to pt-12 pb-8 to handle content growth */}
                    <div className="relative pt-12 pb-8 px-6 md:pt-0 md:pb-6 md:absolute md:bottom-6 md:left-6 md:right-6 flex flex-col md:flex-row items-center md:items-end gap-6">
                        <input 
                            type="file" 
                            id="cover-upload" 
                            className="hidden" 
                            onChange={handleCoverUpdate} 
                            accept="image/*" 
                        />
                        
                        {/* Cover Image Wrapper */}
                        <div className="group relative w-48 h-48 md:w-52 md:h-52 flex-shrink-0 shadow-2xl transition-transform hover:scale-[1.02]">
                            <img
                                src={playlist.coverUrl || '/assets/icons/music-placeholder.png'}
                                alt={playlist.name}
                                className="w-full h-full object-cover rounded-xl shadow-2xl border border-white/10"
                            />
                            {isCreator && (
                                <div
                                    onClick={() => document.getElementById('cover-upload')?.click()} 
                                    className="theme-dark absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center rounded-xl cursor-pointer backdrop-blur-sm">
                                    <p className="text-white text-[10px] font-bold uppercase tracking-widest">Change Cover</p>
                                </div>
                            )}
                        </div>

                        {/* Text Metadata Wrapper */}
                        <div className="flex flex-col text-center md:text-left flex-1 min-w-0 w-full">
                            <div className="flex items-center justify-center md:justify-start gap-2 mb-1">
                                <h3 className="text-accent-500 text-xs font-black uppercase tracking-[0.2em]">{isListenNext ? "Your queue" : "Playlist"}</h3>
                                {isCreator && !isEditing && !isListenNext && (
                                    <button onClick={() => setIsEditing(true)} className="p-1.5 hover:bg-white/10 rounded-full text-gray-400 hover:text-white">
                                        <Edit2 size={14} />
                                    </button>
                                )}
                            </div>

                            {isEditing ? (
                                <div className="flex flex-col gap-3 mt-1 w-full max-w-xl mx-auto md:mx-0">
                                    <Input 
                                        value={editName}
                                        onChange={(e) => setEditName(e.target.value)}
                                        className="text-2xl md:text-5xl font-black bg-white/10 border-none h-auto py-1 focus-visible:ring-emerald-500"
                                    />
                                    <Textarea 
                                        value={editDescription}
                                        onChange={(e) => setEditDescription(e.target.value)}
                                        className="bg-white/10 border-none resize-none min-h-[80px] text-sm"
                                    />
                                    <div className="flex gap-2 justify-center md:justify-start">
                                        <Button onClick={handleSave} className="bg-emerald-500 text-on-accent font-bold h-9 px-4 rounded-full"><Check size={16} className="mr-1" /> Save</Button>
                                        <Button onClick={() => setIsEditing(false)} variant="ghost" className="h-9 px-4 text-white">Cancel</Button>
                                    </div>
                                </div>
                            ) : (
                                <div className="w-full overflow-hidden">
                                    {/* CHANGE: Removed truncate and added break-words for mobile titles */}
                                    <h1 className="text-3xl md:text-6xl font-black text-white tracking-tighter leading-tight pb-2 break-words">
                                        {playlist.name}
                                    </h1>
                                    {/* CHANGE: Increased line-clamp to 3 for better mobile descriptions */}
                                    <p className="text-gray-300 bg-transparent text-sm md:text-base mt-2 line-clamp-3 md:line-clamp-2 max-w-2xl font-medium opacity-80">
                                        {playlist.description || ""}
                                    </p>
                                </div>
                            )}

                            {/* Stats Section */}
                            <div className="flex items-center justify-center md:justify-start gap-3 mt-4">
                                <div className="flex -space-x-2">
                                    {playlist.creators.map((creator: any) => (
                                        <Link key={creator.accountId} to={`/profile/${creator.accountId}`}>
                                            <Avatar src={creator.imageUrl} className="w-7 h-7 rounded-full border-2 border-dark-1" />
                                        </Link>
                                    ))}
                                </div>
                                <span className="text-sm font-bold text-white">{playlist.creators[0]?.name}</span>
                                <span className="text-gray-500">•</span>
                                <span className="text-sm text-gray-400 font-semibold">
                                    {playlist.albumCount > 0 ? (
                                        <>
                                        {playlist.albumCount} {playlist.albumCount === 1 ? 'album' : 'albums'}, {playlist.totalTracks} tracks
                                        </>
                                    ) : (
                                        <>
                                        {playlist.totalTracks} {playlist.totalTracks === 1 ? 'track' : 'tracks'}
                                        </>
                                    )} 
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* --- ACTION BAR --- */}

                <div className="flex items-center justify-between p-6 md:px-10">
                    <div className="flex items-center gap-6">
                        <Button
                            onClick={() => handlePlayPlaylist()}
                            disabled={!playlist.items.length}
                            className="w-14 h-14 rounded-full bg-emerald-500 hover:bg-emerald-400 text-on-accent shadow-[0_8px_15px_rgba(16,185,129,0.3)] transition-all hover:scale-105 active:scale-95"
                        >
                            <Play fill="black" size={24} />
                        </Button>

                        {isCreator && (
                            <Button
                                onClick={focusSearch}
                                variant="ghost"
                                className="hidden sm:flex items-center gap-2 h-10 px-4 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold border border-white/10"
                            >
                                <Plus size={18} />
                                <span className="text-xs uppercase tracking-wider">Add</span>
                            </Button>
                        )}

                        {!isListenNext && (
                            <ShareButton kind="playlist" variant="pill" path={`/playlist/${playlist.playlistId}`} title={playlist.name} text={`${playlist.name} on Jukeboxd`} />
                        )}

                        {isCreator && (
                            <div className="flex items-center gap-2">
                                {/* IMPORT/EXPORT MODAL */}
                                <Dialog>
                                    <DialogTrigger asChild>
                                        <Button variant="ghost" className="text-gray-400 hover:text-white rounded-full p-2">
                                            <Settings2 size={24} />
                                        </Button>
                                    </DialogTrigger>
                                    <DialogContent className="bg-dark-2 border-white/10 text-white sm:max-w-[500px]">
                                        <DialogHeader>
                                            <DialogTitle className="text-2xl font-bold">Playlist Tools</DialogTitle>
                                            <DialogDescription className="text-gray-400">
                                                Import tracks from Spotify or export your playlist data.
                                            </DialogDescription>
                                        </DialogHeader>

                                        <div className="space-y-8 py-4">
                                            {/* Import Section */}
                                            <div className="space-y-3">
                                                <div className="flex items-center gap-2 text-accent-500">
                                                    <Import size={18} />
                                                    <h4 className="font-bold uppercase text-xs tracking-widest">Spotify Import</h4>
                                                </div>
                                                <div className="flex gap-2">
                                                    <Input 
                                                        placeholder="Paste Spotify Playlist URL..."
                                                        value={importUrl}
                                                        onChange={(e) => setImportUrl(e.target.value)}
                                                        className="bg-dark-1 border-white/10 focus-visible:ring-emerald-500"
                                                    />
                                                    <Button 
                                                        onClick={handleImportPlaylist} 
                                                        disabled={isImporting || !importUrl}
                                                        className="bg-emerald-500 hover:bg-emerald-400 text-on-accent font-bold"
                                                    >
                                                        {isImporting ? <Loader2 className="animate-spin" /> : "Import"}
                                                    </Button>
                                                </div>
                                                <p className="text-[10px] text-gray-500 italic">
                                                    * This will batch-add all public tracks to your current playlist.
                                                </p>
                                            </div>

                                            <div className="h-[1px] bg-white/5 w-full" />

                                            {/* Export Section */}
                                            <div className="space-y-3">
                                                <div className="flex items-center gap-2 text-gray-400">
                                                    <Download size={18} />
                                                    <h4 className="font-bold uppercase text-xs tracking-widest">Data Portability</h4>
                                                </div>
                                                <Button 
                                                    onClick={exportToCSV}
                                                    variant="outline"
                                                    className="w-full border-white/10 hover:bg-white/5 flex items-center justify-center gap-2"
                                                >
                                                    Export to CSV
                                                </Button>
                                                <p className="text-[10px] text-gray-500">
                                                    Download a spreadsheet of your tracks to re-import into other platforms.
                                                </p>
                                            </div>
                                        </div>
                                    </DialogContent>
                                </Dialog>

                                {/* DELETE ALERT DIALOG. The Listen next list can't be deleted: it is made again whenever something is added. */}
                                {!isListenNext && <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                        <Button variant="ghost" className="text-gray-400 hover:text-danger-500 rounded-full p-2">
                                            <Trash2 size={24} />
                                        </Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent className="bg-dark-2 border-white/10 text-white">
                                        <AlertDialogHeader>
                                            <AlertDialogTitle className="text-xl font-bold">Delete "{playlist.name}"?</AlertDialogTitle>
                                            <AlertDialogDescription className="text-gray-400">
                                                This action cannot be undone. This will permanently delete your playlist and metadata.
                                            </AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                            <AlertDialogCancel className="bg-transparent border-white/10 hover:bg-white/5">Cancel</AlertDialogCancel>
                                            <AlertDialogAction onClick={handleDeletePlaylist} disabled={isDeleting} className="bg-red-600 hover:bg-red-700 text-on-dark">
                                                {isDeleting ? "Deleting..." : "Delete Playlist"}
                                            </AlertDialogAction>
                                        </AlertDialogFooter>
                                    </AlertDialogContent>
                                </AlertDialog>}
                            </div>
                        )}
                    </div>

                    {listened && itemTotal > 0 && (
                        <div className="hidden sm:flex flex-col items-end gap-1.5 min-w-[9rem]">
                            <span className="text-xs font-semibold text-gray-400">
                                {itemsHeard === itemTotal ? "You've listened to all of it" : `${itemsHeard} of ${itemTotal} listened`}
                            </span>
                            <div
                                role="progressbar"
                                aria-valuemin={0}
                                aria-valuemax={itemTotal}
                                aria-valuenow={itemsHeard}
                                aria-label="Listening progress"
                                className="h-1.5 w-36 rounded-full bg-white/10 overflow-hidden"
                            >
                                <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${(itemsHeard / itemTotal) * 100}%` }} />
                            </div>
                        </div>
                    )}
                </div>

                {/* --- SONG LIST --- */}
                <div className="md:px-10 max-w-7xl mx-auto w-full">
                    {itemTotal === 0 ? (
                        <div className="flex flex-col items-center justify-center py-20 border-t border-white/5">
                            <Music size={64} className="text-gray-700 mb-4" />
                            <p className="text-gray-400 text-lg">{isListenNext ? "Nothing queued yet." : isCreator ? "Your playlist is empty." : "This playlist is empty."}</p>
                            {isCreator && <p className="text-sm text-gray-500 mt-1">Search below to add songs and albums.</p>}
                        </div>
                    ) : (
                        <>
                            {/* RESPONSIVE GRID: Album hidden on mobile */}
                            <div className="grid grid-cols-[16px_1fr_40px] md:grid-cols-[110px_2.7fr_2.6fr] gap-4 py-2 px-4 border-b border-white/10 text-xs font-bold text-gray-500 uppercase tracking-widest mb-4">
                                <div>#</div>
                                <div>Title</div>
                                <div className="hidden md:block">Album</div>
                                <div className="md:hidden"></div> {/* Empty header for the delete column on mobile */}
                            </div>
                            <DragDropContext onDragEnd={onDragEnd}>
                                <Droppable droppableId="playlist-items">
                                    {(provided) => (
                                        <div {...provided.droppableProps} ref={provided.innerRef}>
                                            {playlist?.items?.map((item: any, index: number) => (
                                                <Draggable key={String(item.id)} draggableId={String(item.id)} index={index} isDragDisabled={!isCreator}>
                                                    {(provided) => (
                                                        <div ref={provided.innerRef} {...provided.draggableProps} {...provided.dragHandleProps}>
                                                            <PlaylistEntry 
                                                                item={item}
                                                                index={index}
                                                                isCreator={isCreator}
                                                                isCurrent={currentTrack?.songId === item.songId}
                                                                isPlaying={isPlaying}
                                                                listened={isItemListened(item)}
                                                                onPlay={handlePlayPlaylist}
                                                                onRemove={handleRemoveSong}
                                                                formatTrack={formatTrack}
                                                            />
                                                        </div>
                                                    )}
                                                </Draggable>
                                            ))}
                                            {provided.placeholder}
                                        </div>
                                    )}
                                </Droppable>
                            </DragDropContext>
                        </>
                    )}
                </div>


                { isCreator  && playlist.items.length == 0 && (
                    <div className="mt-8 p-6 bg-white/5 rounded-2xl border border-white/10 max-w-7xl mx-auto w-full">
                        <h3 className="text-lg font-bold text-white mb-2">Import from Spotify</h3>
                        <p className="text-sm text-gray-400 mb-4">Paste a public Spotify playlist link to add all its songs here.</p>
                        <div className="flex gap-3">
                            <Input 
                                placeholder="https://open.spotify.com/playlist/..."
                                className="bg-dark-1 border-white/10"
                                value={importUrl}
                                onChange={(e) => setImportUrl(e.target.value)}
                            />
                            <Button 
                                onClick={handleImportPlaylist}
                                disabled={isImporting || !importUrl}
                                className="bg-emerald-500 hover:bg-emerald-400 text-on-accent font-bold"
                            >
                                {isImporting ? <Loader2 className="animate-spin" /> : "Import"}
                            </Button>
                        </div>
                    </div>
                )}


                {/* --- SEARCH SECTION --- */}
                {isCreator && (
                    <div className="mt-12 border-t border-white/5 pt-12 px-6 md:px-10 max-w-7xl mx-auto w-full">
                        <h2 className="text-2xl font-bold text-white mb-6">Let's find something for your playlist</h2>
                        
                        <div className="relative max-w-xl mb-10 group">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-accent-500 transition-colors" size={20} />
                            
                            <Input 
                                ref={searchInputRef}
                                placeholder="Search for songs or albums..."
                                className="bg-white/10 border-none pl-12 pr-12 h-14 rounded-full text-lg focus:bg-white/20 transition-all focus-visible:ring-emerald-500/50"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />

                            {/* Clear Button */}
                            {searchQuery && (
                                <button 
                                    onClick={() => setSearchQuery("")}
                                    className="absolute right-4 top-1/2 -translate-y-1/2 p-1 hover:bg-white/10 rounded-full text-gray-400 hover:text-white transition-all"
                                >
                                    <X size={18} />
                                </button>
                            )}
                        </div>

                        {searchResults.length > 0 && (
                            <div className="flex gap-2 mb-6" role="tablist" aria-label="Kind of result">
                                {([["all", "All"], ["song", "Songs"], ["album", "Albums"]] as const).map(([key, label]) => (
                                    <button
                                        key={key}
                                        role="tab"
                                        aria-selected={addFilter === key}
                                        onClick={() => setAddFilter(key)}
                                        className={`px-4 py-1.5 rounded-full text-xs font-bold border transition-colors ${
                                            addFilter === key ? "bg-emerald-500 border-emerald-500 text-on-accent" : "border-white/10 text-gray-400 hover:text-white hover:bg-white/5"
                                        }`}
                                    >
                                        {label} <span className="opacity-70">{resultCounts[key]}</span>
                                    </button>
                                ))}
                            </div>
                        )}

                        {!isSearching && searchQuery.trim() && searchResults.length === 0 && <p className="text-sm text-gray-500">Nothing found for "{searchQuery.trim()}".</p>}

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-2">
                            {isSearching ? (
                                <PlaylistSearchSkeleton />
                            ) : (
                                shownResults.map((result) => (
                                    <div key={result.id} className="flex items-center justify-between p-3 hover:bg-white/5 rounded-lg group/item transition-colors">
                                        <div className="flex items-center gap-4">
                                            <div className="relative">
                                                <img src={result.album_cover_url} className="w-12 h-12 rounded-md shadow-md object-cover" />
                                                
                                                {/* Explicit Badge (Top Right) */}
                                                {result.explicit && (
                                                    <div className="absolute -top-1 -right-1 bg-zinc-800 text-gray-400 text-[7px] font-bold w-3.5 h-3.5 flex items-center justify-center rounded-sm border border-white/10 shadow-lg">
                                                        E
                                                    </div>
                                                )}

                                                {/* Type Badge (Top Left) */}
                                                {result.type === 'album' && (
                                                    <div className="absolute -top-2 -left-2 bg-emerald-500 text-[8px] font-black px-1.5 py-0.5 rounded text-on-accent uppercase shadow-lg">
                                                        Album
                                                    </div>
                                                )}
                                            </div>
                                            <div className="flex flex-col min-w-0">
                                                <p className="text-sm font-bold text-white truncate max-w-[150px] sm:max-w-[250px]">
                                                    {result.title}
                                                </p>
                                                <p className="text-xs text-gray-400 truncate max-w-[150px] sm:max-w-[250px]">
                                                    {result.artists?.map((a: any) => a.name).join(", ")}
                                                </p>
                                                <p className="text-[11px] text-gray-500 truncate max-w-[150px] sm:max-w-[250px]">
                                                    {result.type === "album"
                                                        ? ["Album", releaseYear(result.release_date), result.total_tracks ? `${result.total_tracks} tracks` : ""].filter(Boolean).join(" · ")
                                                        : ["Song", result.album].filter(Boolean).join(" · ")}
                                                </p>
                                            </div>
                                        </div>
                                        {isInPlaylist(result) ? (
                                            <span className="flex items-center gap-1 text-xs font-bold text-accent-400 px-3">
                                                <Check size={14} /> Added
                                            </span>
                                        ) : (
                                            <Button 
                                                variant="outline" 
                                                size="sm"
                                                className="border-white/10 hover:bg-emerald-500 hover:text-on-accent hover:border-emerald-500 transition-all"
                                                disabled={isAddingSongId === result.id}
                                                onClick={() => handleAddItem(result)}
                                            >
                                                {isAddingSongId === result.id ? <Loader2 className="animate-spin" /> : "Add"}
                                            </Button>
                                        )}
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                )}
            </div>
        )}
        <AuthModal isOpen={showAuthModal} onClose={() => setShowAuthModal(false)} />
    </div>
);
};

export default PlaylistPage;