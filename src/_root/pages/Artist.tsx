import { useEffect, useState } from 'react';
import { addUpdateArtist, getArtistDetailsById, getArtistOverview, getGenresForArtists, type ArtistOverview } from '@/lib/supabase/api';
import { ArtistDetails } from '@/types';
import { Link, useParams } from 'react-router-dom';
import { getSpotifyToken, SpotifyArtistById } from '@/lib/integrations/spotify';
import { ArtistPageSkeleton } from '@/components/shared/PageSkeletons';
import NotFound from '@/components/shared/NotFound';
import GenreChips from '@/components/shared/GenreChips';
import ShareButton from '@/components/shared/ShareButton';
import { ArtistStats, FansAlsoListen, ListenProgress, PopularSongs, TopReviews } from '@/components/artist/ArtistSections';
import { useArtistProgress } from '@/lib/useArtistProgress';
import { Check } from 'lucide-react';
import { filterBlocked, useBlockedUsers } from '@/lib/blockedUsers';
import { FaSpotify } from 'react-icons/fa';

const Artist = () => {
  const { id } = useParams();
  const [artist, setArtist] = useState<ArtistDetails | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [loading, setLoading] = useState(true);
  const [genres, setGenres] = useState<string[]>([]);
  const [overview, setOverview] = useState<ArtistOverview | null>(null);
  const { blocked } = useBlockedUsers();
  const progress = useArtistProgress(artist?.artistId);

  // Fetch artist data
  const addArtist = async () => {
    try {
      const token = await getSpotifyToken();
      const spotifyArtist = await SpotifyArtistById(id || "", token);
      if (!spotifyArtist) return;
      await addUpdateArtist(spotifyArtist);
      const fetchedArtist = await getArtistDetailsById(id || "");
      setArtist(fetchedArtist);
    } catch {
      setNotFound(true);
    }
  };

  const fetchArtist = async () => {
    try {
      setLoading(true);
      let data = await getArtistDetailsById(id || "");

      if (!data) {
        await addArtist();
        data = await getArtistDetailsById(id || "");
      }

      if (data) {
        // Ensure albums are sorted and filtered to primary albums only
        data.albums = data.albums
          .filter(album => album.album_type === "album")
          .sort((a, b) => new Date(b.release_date).getTime() - new Date(a.release_date).getTime());
        
        setArtist(data);
      } else {
        setNotFound(true);
      }
    } catch (error) {
      console.error("Error fetching artist:", error);
      setNotFound(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { 
    if (id) fetchArtist(); 
  }, [id]);

  const artistId = artist?.artistId;
  useEffect(() => {
    let cancelled = false;
    setGenres([]);
    if (artistId) getGenresForArtists([artistId], 6).then((found) => !cancelled && setGenres(found));
    return () => {
      cancelled = true;
    };
  }, [artistId]);

  useEffect(() => {
    let cancelled = false;
    setOverview(null);
    if (artistId) getArtistOverview(artistId).then((found) => !cancelled && setOverview(found));
    return () => {
      cancelled = true;
    };
  }, [artistId]);

  if (loading) {
    return (
      <div className="common-container">
        <ArtistPageSkeleton />
      </div>
    );
  }

  if (notFound || !artist) {
    return <NotFound />;
  }

  return (
    <div className="common-container pb-20">
      {artist && (
        <div className="max-w-6xl w-full mx-auto">
          
          {/* MOBILE & DESKTOP FRIENDLY HERO BANNER */}
          <div className="theme-dark relative w-full rounded-2xl overflow-hidden bg-gradient-to-b from-gray-900 to-black p-6 sm:p-8 md:p-12 border border-white/5 shadow-2xl">
            
            {/* Background blurred ambiance image */}
            <div className="absolute inset-0 overflow-hidden opacity-25">
              <img
                src={artist.image_url}
                alt={artist.name}
                className="w-full h-full object-cover filter blur-2xl scale-110"
              />
            </div>
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent"></div>

            {/* Header Content Layout */}
            <div className="relative z-10 flex flex-col sm:flex-row items-center sm:items-end gap-6 text-center sm:text-left">
              <img
                src={artist.image_url}
                alt={artist.name}
                className="w-36 h-36 sm:w-44 sm:h-44 md:w-52 md:h-52 object-cover rounded-full sm:rounded-2xl shadow-2xl border-2 border-white/10 shrink-0 object-top"
              />
              <div className="flex flex-col justify-end min-w-0 flex-1">
                <span className="text-accent-400 text-xs font-bold uppercase tracking-widest mb-1.5">Artist</span>
                <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-black text-white tracking-tight break-words">
                  {artist.name}
                </h1>
                <GenreChips genres={genres} className="mt-3 justify-center sm:justify-start" />
                {overview && <ArtistStats stats={overview.stats} />}
                <div className="mt-5 flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                  {artist.spotify_url && (
                    <a
                      href={artist.spotify_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white font-bold h-10 px-3 sm:px-4 rounded-xl transition-all active:scale-95 border border-white/10"
                    >
                      <FaSpotify size={18} />
                      <span className="text-xs uppercase tracking-wider">Spotify</span>
                    </a>
                  )}
                  <ShareButton kind="artist" variant="pill" path={`/artist/${artist.artistId}`} title={artist.name} />
                </div>
              </div>
            </div>
          </div>

          {/* Albums Section */}
          <section className="mt-8 md:mt-12">
            <div className="flex justify-between items-center mb-4 md:mb-6 px-1">
              <h2 className="text-xl sm:text-2xl font-bold text-white">Albums</h2>
              <Link
                to={`/artist/${artist.artistId}/discography`}
                className="text-xs sm:text-sm font-semibold text-gray-400 hover:text-white transition-colors uppercase tracking-wider"
              >
                See all
              </Link>
            </div>

            {progress && <ListenProgress total={progress.total} listened={progress.listened.size} />}

            {artist.albums.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {artist.albums.slice(0, 5).map(album => (
                  <Link key={album.albumId} to={`/album/${album.albumId}`} className="group">
                    <div className="relative overflow-hidden rounded-xl shadow-lg bg-gray-900 border border-white/5 transition-all duration-300 group-hover:scale-[1.02] group-hover:border-white/15">
                      <img src={album.album_cover_url} alt={album.title} className="w-full aspect-square object-cover" />
                      {progress?.listened.has(album.albumId) && (
                        <span className="absolute top-2 right-2 flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 text-on-accent shadow-lg" title="You've listened to this" role="img" aria-label="Listened">
                          <Check size={14} strokeWidth={3} aria-hidden />
                        </span>
                      )}
                    </div>
                    <p className="mt-2 text-xs sm:text-sm text-gray-200 font-medium truncate group-hover:text-accent-400 transition-colors text-center">
                      {album.title}
                    </p>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-gray-400 text-center py-8 bg-gray-900/40 rounded-2xl border border-white/5 text-sm">
                No albums found
              </p>
            )}
          </section>

          {overview && (
            <>
              <PopularSongs songs={overview.topSongs} />
              <TopReviews reviews={filterBlocked(overview.reviews, blocked, (review) => review.userId)} />
              <FansAlsoListen artists={overview.similar} />
            </>
          )}

        </div>
      )}
    </div>
  );
};

export default Artist;