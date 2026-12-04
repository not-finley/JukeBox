import { X, Play, Pause, Volume2, VolumeX, SkipForward } from 'lucide-react';
import { usePlayerContext } from '@/context/PlayerContext';
import { useNavigate } from 'react-router-dom';

export const PreviewPlayer = () => {
    const { 
        currentTrack, 
        isPlaying, 
        togglePlay, 
        progress, 
        seek, 
        volume, 
        setVolume,
        setCurrentTrack,
        skipNext, 
        queue
    } = usePlayerContext();
    const navigate = useNavigate();

    // If no track is playing, don't render the bar at all
    if (!currentTrack) return null;

    const handleClose = () => {
        if (setCurrentTrack) setCurrentTrack(null);
    };

    const handleTitleClick = () => {
        navigate(`/song/${currentTrack.songId}`);
    };

    const handleAction = (e: React.MouseEvent) => {
        e.stopPropagation();
    };

    return (
        <div className="w-full px-4 animate-in slide-in-from-bottom-4 duration-300 hover:cursor-pointer" onClick={handleTitleClick}>
            <div className="bg-gray-900/30 backdrop-blur-md border border-white/10 px-4 pt-4 pb-3 rounded-2xl flex flex-col gap-3 shadow-2xl max-w-4xl mx-auto">
                
                <div className="flex items-center gap-3">
                    <img 
                        src={currentTrack.album_cover_url} 
                        className="w-12 h-12 rounded-lg object-cover shadow-lg shrink-0" 
                        alt={currentTrack.title} 
                    />
                    
                    <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-white truncate">{currentTrack.title}</p>
                        <p className="mt-0.5 text-[11px] text-accent-400 font-bold uppercase tracking-widest">
                            Preview
                        </p>
                    </div>

                    <div className="flex items-center gap-1">
                        {/* Play/Pause Button toggles context state */}
                        <button 
                            onClick={(e) => {
                                handleAction(e);
                                togglePlay();
                            }} 
                            className="p-2.5 bg-white text-black rounded-full hover:scale-105 transition-transform active:scale-95"
                        >
                            {isPlaying ? (
                                <Pause size={20} fill="black" />
                            ) : (
                                <Play size={20} fill="black" className="ml-0.5" />
                            )}
                        </button>

                        {queue.length > 0 && (
                                <button 
                                    onClick={(e) => {
                                        handleAction(e);
                                        skipNext();
                                    }}
                                    className="p-2 text-white hover:bg-white/10 rounded-full transition-colors active:scale-90"
                                    title="Skip to next"
                                >
                                    <SkipForward size={22} fill="white" />
                                </button>
                        )}

                        <div className="hidden sm:flex items-center gap-2 px-2 border-l border-white/10">
                            <button onClick={(e) => {
                                        handleAction(e);
                                        setVolume(volume === 0 ? 0.5 : 0)
                                    }}>
                                {volume === 0 ? (
                                    <VolumeX size={18} className="text-gray-400" />
                                ) : (
                                    <Volume2 size={18} className="text-gray-400" />
                                )}
                            </button>
                            <input 
                                type="range" 
                                min="0" 
                                max="1" 
                                step="0.01" 
                                value={volume} 
                                onClick={handleAction}
                                onMouseDown={handleAction} 
                                onChange={(e) => setVolume(Number(e.target.value))}
                                className="w-16 h-1 accent-white cursor-pointer" 
                            />
                        </div>

                        <button 
                        
                            onClick={(e) => {
                                        handleAction(e);
                                        handleClose();
                                    }}
                            aria-label="Close player"
                            className="p-2 hover:bg-white/10 rounded-full transition-colors"
                        >
                            <X size={20} className="text-gray-400" />
                        </button>
                    </div>
                </div>

                {/* The Progress Bar Slider - Linked to Context Seek */}
                <div className="relative w-full h-6 flex items-center group">
                    <input
                        type="range"
                        min="0"
                        max="100"
                        value={progress}
                        onClick={handleAction}
                        onMouseDown={handleAction} 
                        onChange={(e) => seek(Number(e.target.value))}
                        aria-label="Seek"
                        className="absolute inset-0 w-full h-6 bg-transparent appearance-none cursor-pointer z-10 opacity-0"
                    />
                    {/* Background track */}
                    <div className="w-full h-1.5 bg-gray-700 rounded-full" />
                    {/* Visual track (The green bar) */}
                    <div
                        className="absolute left-0 h-1.5 bg-emerald-500 rounded-full transition-all duration-100"
                        style={{ width: `${progress}%` }}
                    />
                    {/* Thumb, so it is clear the bar can be dragged */}
                    <div
                        className="absolute h-3.5 w-3.5 -ml-[7px] rounded-full bg-white shadow transition-all duration-100"
                        style={{ left: `${progress}%` }}
                    />
                </div>
            </div>
        </div>
    );
};