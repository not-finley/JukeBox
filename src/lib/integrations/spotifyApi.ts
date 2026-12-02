// Raw shapes returned by the Spotify Web API (only the fields this app reads).
import type { SongDetails } from '@/types';

export interface ApiImage {
    url: string;
    height: number;
    width: number;
}

export interface ApiArtist {
    id: string;
    name: string;
    external_urls: { spotify: string };
    images: ApiImage[];
    popularity: number;
    followers: { total: number };
    genres: string[];
}

export interface ApiAlbum {
    id: string;
    name: string;
    album_type: string;
    external_urls: { spotify: string };
    images: ApiImage[];
    artists: ApiArtist[];
    release_date: string;
    total_tracks: number;
    popularity?: number;
    explicit?: boolean;
}

export interface ApiTrack {
    id: string;
    name: string;
    album: ApiAlbum;
    artists: ApiArtist[];
    external_urls: { spotify: string };
    external_ids?: { isrc?: string };
    popularity: number;
    explicit?: boolean;
    track_number: number;
}

export interface ApiPaging<T> {
    href: string;
    items: T[];
    limit: number;
    next: string | null;
    offset: number;
    total: number;
}

export interface ApiSearchResponse {
    tracks?: ApiPaging<ApiTrack>;
    albums?: ApiPaging<ApiAlbum>;
    artists?: ApiPaging<ApiArtist>;
}

export interface ApiPlaylistItem {
    track: ApiTrack | null;
}

// Search results as the UI consumes them (a loose union keyed by `type`).
export interface SearchResult {
    type: string;
    id: string;
    title?: string;
    name?: string;
    album_cover_url?: string;
    image_url?: string;
    spotify_url?: string;
    album?: string;
    artist?: string;
    release_date?: string;
    total_tracks?: number;
    followers?: number;
    genres?: string[];
    popularity?: number;
    explicit?: boolean;
    artists?: { id: string; name: string }[];
    matchScore?: number;
}

export interface DiscographyAlbum {
    albumId: string;
    title: string;
    spotify_url: string;
    album_cover_url: string;
    release_date: string;
    artists: ApiArtist[];
    album_type?: string;
    tracks: SongDetails[];
    isLoaded: boolean;
}

export type PlaylistTrack = ApiTrack & {
    title: string;
    songId: string;
    album_cover_url?: string;
    spotify_url?: string;
};
