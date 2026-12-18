import type { LucideIcon } from "lucide-react";

export type INavLink = {
  icon: LucideIcon;
  route: string;
  label: string;
  authRequired?: boolean;
};

export type IUpdateUser = {
  userId: string;
  name: string;
  bio: string;
  imageId: string;
  imageUrl: URL | string;
  file: File[];
};

export type INewPost = {
  userId: string;
  caption: string;
  file: File[];
  location?: string;
  tags?: string;
};

export type IUpdatePost = {
  postId: string;
  caption: string;
  imageId: string;
  imageUrl: URL;
  file: File[];
  location?: string;
  tags?: string;
};

export type IUser = {
  accountId: string;
  name: string;
  username: string;
  email: string;
  imageUrl: string;
  bio: string;
  followersCount?: number | null;
  followingCount?: number | null;
  top_five?: Album[]
};



export type IFollow = {
  followerId: string;
  followingId: string;
  follow_time: string
}

export type INewUser = {
  name: string;
  email: string;
  username: string;
  password: string;
};

export type IContextType = {
  user: IUser;
  isLoading: boolean;
  setUser: React.Dispatch<React.SetStateAction<IUser>>;
  isAuthenticated: boolean;
  setIsAuthenticated: React.Dispatch<React.SetStateAction<boolean>>;
  checkAuthUser: () => Promise<boolean>;
  logout: () => Promise<void>;
};

export type Song = {
  songId: string;
  title: string;
  album: string;
  spotify_url: string;
  album_cover_url: string;
  release_date: string,
  popularity: number
}

export type Track = {
    title: string;
    songId: string;
    artist: string;
    album_cover_url: string;
    preview_url: string;
    isrc: string;
};

export type Album = {
  albumId: string;
  title: string;
  spotify_url: string;
  album_cover_url: string;
  release_date: string;
  album_type: string;
}

export type AlbumDetails = {
  albumId: string;
  title: string;
  spotify_url: string;
  album_cover_url: string;
  release_date: string;
  tracks: SongDetails[];
  artists: any[];
  reviews: AlbumReview[];
  album_type: string;

}

export interface SpotifyArtist {
  id: string;
  name: string;
  external_urls: { spotify: string };
}

export interface SpotifyArtistDetailed {
  id: string;
  name: string;
  followers: { total: number };
  genres: string[];
  external_urls: {
    spotify: string;
  };
  images: { url: string, height: number, width: number }[]
  albums: SpotifyAlbum[];
}

export interface SpotifyTrack {
  id: string;
  name: string;
  popularity: number;
  external_urls: { spotify: string };
  artists: SpotifyArtist[];
  external_ids: {
    isrc: string;
  };
  track_number: number;
}

export interface SpotifySong {
  songId: string;
  title: string;
  spotify_url: string;
  album_name: string;
  album_cover_url: string;
  album: SpotifyAlbum;
  artists: SpotifyArtist[];
  release_date: string;
  popularity: number;
  isrc: string;
  track_number: number;
}

export interface SpotifyTrackPaging {
  href: string;
  items: SpotifyTrack[];
  limit: number;
  next: string | null;
  offset: number;
  total: number;
}

export interface SpotifyAlbum {
  id: string;
  name: string;
  album_type: string;
  external_urls: { spotify: string };
  images: Array<{ url: string; height: number; width: number }>;
  release_date: string;
  total_tracks: number;
  artists: SpotifyArtist[];
}

export interface SpotifyAlbumWithTracks extends SpotifyAlbum {
  tracks: SpotifyTrackPaging;
}

export type Rating = {
  user: IUser,
  rating: number,
  song: Song,
  ratingId: string,
  createdAt: number
}

export type RatingGeneral = {
  rating: number,
  type: "song" | "album",
  title: string,
  id: string,
  rating_date: number,
  album_cover_url: string | null;
}

export type SongDetails = {
  songId: string;
  title: string;
  album: string;
  album_id: string;
  spotify_url: string;
  album_cover_url: string;
  release_date: string;
  popularity: number;
  reviews: SongReview[];
  ratings: Rating[];
  artists: any[];
  isrc: string;
  preview_url: string;
}

export type ArtistDetails = {
  artistId: string;
  name: string;
  spotify_url: string;
  image_url: string;
  followers?: number;
  genres: string[];
  albums: Album[];
}

export type SongReview = {
  reviewId: string;
  text: string;
  title?: string;
  creator: IUser;
  song: Song;
  likes: number;
  createdAt: number;
  updatedAt: number;
}

export type AlbumReview = {
  reviewId: string;
  text: string;
  title?: string;
  creator: IUser;
  album: Album;
  likes: number;
  createdAt: string;
  updatedAt: string;
}

export type Comment = {
  commentId: string;
  parentId: string;
  text: string;
  creator: IUser;
  createdAt: string;
  updatedAt: string;
}

export type Review = {
  reviewId: string;
  text: string;
  id: string;
  title?: string;
  name: string;
  album_cover_url: string | null;
  createdAt: string;
  // Set when the review has been edited after posting.
  updatedAt?: string;
  likes: number;
  rating?: number | null;
  type: "song" | "album";
  creator?: IUser;
  comments?: Comment[];
}

export type Activity = {
  id: string;
  userId: string;
  username: string;
  profileUrl?: string;
  type: "listen" | "review" | "rating" | "grouped";
  targetType: "song" | "album";
  targetId: string;
  targetName: string;
  album_cover_url: string | null;
  date: string;
  rating?: number;
  text?: string;
  targetAlbumId?: string;
  targetAlbumName?: string;
  isAggregated: boolean;
  groupedActivities: Activity [];
};

export interface SongActivity {
  songId: string;
  title: string;
  albumCoverUrl: string;
  playCount: number;
  recentPlays?: number;
  avgRating?: number | null;
}

export interface AlbumActivity {
  albumId: string;
  title: string;
  albumCoverUrl: string;
  playCount: number;
  recentPlays?: number;
  avgRating?: number | null;
}

export type ReviewActivity = {
  reviewId: string;
  userId: string;
  username: string;
  targetType: "song" | "album";
  targetId: string;
  targetName: string;
  albumCoverUrl?: string;
  reviewText: string;
  createdAt: string;
  likeCount: number;
};

export interface LiveActivityItem {
  id: string;
  userId: string;
  username: string;
  actionType: "rating" | "listen";
  rating: number | null;
  targetType: "song" | "album";
  targetId: string;
  targetTitle: string;
  albumCoverUrl: string;
  createdAt: string;
}



export type TrendingResponse = {
  topSongs: SongActivity[];
  topAlbums: AlbumActivity[];
  recentReviews: ReviewActivity[];
  liveActivity: LiveActivityItem[];
};

export interface Listened {
  type: "song" | "album";
  id: string;
  name: string;
  album_cover_url: string | null;
  listen_date: string;
}

export interface ISearchUser {
  id: string;
  username: string;
  name: string;
  avatar_url: string;
  mutual_count?: number;
  reason?: string;
}

export type ItemDetails = {
  id: string;
  type: 'album' | 'song';
  albumId?: string;
  title: string;
  album_cover_url: string;
  artist: any[];
  tracks?: Song[];
  songId?: string;
  trackCount?: number;
  preview_url?: string | null;
  isrc?: string;
}

export type Playlist = {
    playlistId: string;
    name: string;
    description?: string;
    creators: IUser[];
    coverUrl: string;
    items: ItemDetails[];
    createdAt: string;
    songCount: number;
    albumCount: number;
    totalTracks: number;
};

export interface SuggestedAlbum {
  id: string;
  title: string;
  artist_name: string;
  album_cover_url: string;
}