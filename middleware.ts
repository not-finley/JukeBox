// Link previews. The site is a single-page app, so a crawler (Discord, iMessage, Slack, X...) that fetches
// /album/abc would only see the generic tags in index.html. For known crawlers this middleware answers with
// tags built from the real album, review, profile, song, playlist or artist. People get the app as usual.

const escapeHtml = (value: string): string =>
    value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

const VALID_ID = /^[A-Za-z0-9_-]{1,100}$/;
const BOT_PATTERN = /Twitterbot|facebookexternalhit|Discordbot|Slackbot|LinkedInBot|Applebot|FaceTime|TelegramBot|WhatsApp|iMessage|Pinterest|redditbot|Mastodon|Bluesky/i;
const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://akneztqjuwaharlzqwvc.supabase.co';
const FETCH_TIMEOUT_MS = 2500;
const DESCRIPTION_MAX = 200;

const DEFAULT_TITLE = 'JukeBoxd – Music has a memory. Catalog yours.';
const DEFAULT_DESCRIPTION = 'JukeBoxd is a music diary. Log albums and songs, rate and review them, build playlists, and see what your friends are listening to.';
const DEFAULT_IMAGE_PATH = '/assets/images/jukeboxd-preview.png';

type PreviewType = 'profile' | 'review' | 'album' | 'song' | 'playlist' | 'artist';
const TYPES: PreviewType[] = ['profile', 'review', 'album', 'song', 'playlist', 'artist'];

export interface Preview {
    title: string;
    description: string;
    image?: string;
}

const clip = (text: string, max = DESCRIPTION_MAX): string => {
    const clean = text.replace(/\s+/g, ' ').trim();
    return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean;
};

async function query<T>(table: string, filter: string, select: string): Promise<T[]> {
    const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
    if (!key) return [];

    const response = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${filter}&select=${encodeURIComponent(select)}&limit=5`, {
        headers: { apikey: key, Authorization: `Bearer ${key}` },
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!response.ok) return [];
    return (await response.json()) as T[];
}

// Row count without downloading the rows: PostgREST reports the total in the Content-Range header ("0-0/142").
async function count(table: string, filter: string): Promise<number | null> {
    const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
    if (!key) return null;

    const response = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${filter}&select=*`, {
        headers: { apikey: key, Authorization: `Bearer ${key}`, Prefer: 'count=exact', Range: '0-0' },
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    const total = Number(response.headers.get('content-range')?.split('/')[1]);
    return response.ok && Number.isFinite(total) ? total : null;
}

export const stars = (rating: number | null | undefined): string | null => {
    if (!rating || rating <= 0) return null;
    return `${'★'.repeat(Math.floor(rating))}${rating % 1 >= 0.5 ? '½' : ''}`;
};

const plural = (n: number, word: string) => `${n.toLocaleString('en-US')} ${word}${n === 1 ? '' : 's'}`;

// The app shows the uploaded photo at a known storage path when avatar_url is empty. Do the same, but check it
// exists first, because a missing photo would make a broken image in the card.
async function profilePhoto(userId: string, avatarUrl: string | null): Promise<string | undefined> {
    if (avatarUrl && avatarUrl.startsWith('https://')) return avatarUrl;
    const stored = `${SUPABASE_URL}/storage/v1/object/public/profiles/${encodeURIComponent(userId)}/profile.jpg`;
    try {
        const response = await fetch(stored, { method: 'HEAD', signal: AbortSignal.timeout(1500) });
        return response.ok ? stored : undefined;
    } catch {
        return undefined;
    }
}

const artistNames = (rows: { artist: { name: string } | null }[]): string =>
    rows.map((row) => row.artist?.name).filter(Boolean).join(', ');

export async function loadPreview(type: PreviewType, id: string): Promise<Preview | null> {
    const eq = `${encodeURIComponent(type === 'profile' ? 'user_id' : `${type}_id`)}=eq.${encodeURIComponent(id)}`;

    if (type === 'album') {
        const [albums, artists] = await Promise.all([
            query<{ title: string; album_cover_url: string | null; release_date: string | null }>('albums', eq, 'title,album_cover_url,release_date'),
            query<{ artist: { name: string } | null }>('artistalbum', eq, 'artist:artists(name)'),
        ]);
        const album = albums[0];
        if (!album) return null;
        const by = artistNames(artists);
        const year = album.release_date?.slice(0, 4);
        return {
            title: by ? `${album.title} by ${by}` : album.title,
            description: `${year ? `Album · ${year}. ` : 'Album. '}See ratings and reviews on JukeBoxd.`,
            image: album.album_cover_url ?? undefined,
        };
    }

    if (type === 'artist') {
        const artists = await query<{ name: string; image_url: string | null }>('artists', eq, 'name,image_url');
        const artist = artists[0];
        if (!artist) return null;
        return {
            title: artist.name,
            description: 'Artist. See their albums, ratings and reviews on JukeBoxd.',
            image: artist.image_url ?? undefined,
        };
    }

    if (type === 'song') {
        const songs = await query<{ title: string; album: { title: string; album_cover_url: string | null } | null }>(
            'songs', eq, 'title,album:albums(title,album_cover_url)');
        const song = songs[0];
        if (!song) return null;
        return {
            title: song.title,
            description: `${song.album ? `Song from ${song.album.title}. ` : 'Song. '}See ratings and reviews on JukeBoxd.`,
            image: song.album?.album_cover_url ?? undefined,
        };
    }

    if (type === 'playlist') {
        const playlists = await query<{ name: string; description: string | null; cover_url: string | null }>(
            'playlists', eq, 'name,description,cover_url');
        const playlist = playlists[0];
        if (!playlist) return null;
        return {
            title: `${playlist.name} (playlist)`,
            description: clip(playlist.description || 'A playlist on JukeBoxd.'),
            image: playlist.cover_url ?? undefined,
        };
    }

    if (type === 'profile') {
        const users = await query<{ username: string; name: string | null; bio: string | null; avatar_url: string | null; top_five: unknown }>(
            'users', eq, 'username,name,bio,avatar_url,top_five');
        const user = users[0];
        if (!user) return null;

        const [listens, reviews, followers, photo] = await Promise.all([
            count('user_history_view', `user_id=eq.${encodeURIComponent(id)}`).catch(() => null),
            count('searchable_reviews', `user_id=eq.${encodeURIComponent(id)}`).catch(() => null),
            count('followers', `following_id=eq.${encodeURIComponent(id)}`).catch(() => null),
            profilePhoto(id, user.avatar_url),
        ]);

        const favorites = (Array.isArray(user.top_five) ? user.top_five : []) as { name?: string; album_cover_url?: string }[];
        const favoriteNames = favorites.map((album) => album.name).filter((name): name is string => !!name).slice(0, 3);

        const facts = [
            listens !== null && plural(listens, 'listen'),
            reviews !== null && plural(reviews, 'review'),
            followers !== null && plural(followers, 'follower'),
        ].filter(Boolean).join(' · ');
        const parts = [
            facts,
            favoriteNames.length > 0 && `Favorites: ${favoriteNames.join(', ')}`,
            user.bio && clip(user.bio, 110),
        ].filter(Boolean);

        return {
            title: user.name ? `${user.name} (@${user.username})` : `@${user.username}`,
            description: clip(parts.join(' · ') || `See what @${user.username} has been listening to on JukeBoxd.`, 260),
            // No photo: their first favorite album's cover is a better card than the generic site image.
            image: photo ?? favorites.find((album) => album.album_cover_url)?.album_cover_url,
        };
    }

    // The searchable_reviews view already joins the album or song title and the cover.
    const reviews = await query<{
        review_title: string | null; review_text: string | null; user_id: string | null;
        album_id: string | null; song_id: string | null;
        album_title: string | null; song_title: string | null; effective_cover_url: string | null;
    }>('searchable_reviews', eq, 'review_title,review_text,user_id,album_id,song_id,album_title,song_title,effective_cover_url');
    const review = reviews[0];
    if (!review) return null;

    // The author, their star rating of the same thing, and (for albums) the artist.
    const who = review.user_id ? encodeURIComponent(review.user_id) : null;
    const [users, ratings, artists] = await Promise.all([
        who ? query<{ username: string }>('users', `user_id=eq.${who}`, 'username') : [],
        who && review.album_id
            ? query<{ rating: number | null }>('album_rating', `album_id=eq.${encodeURIComponent(review.album_id)}&user_id=eq.${who}`, 'rating')
            : who && review.song_id
                ? query<{ rating: number | null }>('song_rating', `song_id=eq.${encodeURIComponent(review.song_id)}&user_id=eq.${who}`, 'rating')
                : [],
        review.album_id && !review.song_id
            ? query<{ artist: { name: string } | null }>('artistalbum', `album_id=eq.${encodeURIComponent(review.album_id)}`, 'artist:artists(name)')
            : [],
    ].map((request) => Promise.resolve(request).catch(() => []))) as [{ username: string }[], { rating: number | null }[], { artist: { name: string } | null }[]];

    const about = review.song_title || review.album_title;
    const by = artistNames(artists);
    const rating = stars(ratings[0]?.rating);
    const author = users[0]?.username;
    const text = [review.review_title, review.review_text].filter(Boolean).join(' – ');

    return {
        title: `${rating ? `${rating} ` : ''}${author ? `@${author}'s review` : 'A review'}${about ? ` of ${about}` : ''}${by ? ` by ${by}` : ''}`,
        description: text ? clip(`“${text}”`) : 'Read this review on JukeBoxd.',
        image: review.effective_cover_url ?? undefined,
    };
}

// Only https images (or site-relative paths) are allowed into the tags, and anything else falls back to the site image.
export const resolveImage = (image: string | undefined, origin: string): string | null => {
    if (!image) return null;
    if (image.startsWith('/') && !image.startsWith('//')) return `${origin}${image}`;
    return image.startsWith('https://') ? image : null;
};

export const renderPreviewHtml = (preview: Preview | null, canonicalUrl: string, origin: string): string => {
    const title = preview ? `${preview.title} | JukeBoxd` : DEFAULT_TITLE;
    const description = preview?.description ?? DEFAULT_DESCRIPTION;
    const cover = resolveImage(preview?.image, origin);
    const image = cover ?? `${origin}${DEFAULT_IMAGE_PATH}`;
    // A square cover looks wrong cropped into a wide card, so covers use the compact card.
    const card = cover ? 'summary' : 'summary_large_image';

    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>${escapeHtml(title)}</title>
<meta name="description" content="${escapeHtml(description)}">
<link rel="canonical" href="${escapeHtml(canonicalUrl)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="JukeBoxd">
<meta property="og:title" content="${escapeHtml(title)}">
<meta property="og:description" content="${escapeHtml(description)}">
<meta property="og:image" content="${escapeHtml(image)}">
<meta property="og:url" content="${escapeHtml(canonicalUrl)}">
<meta name="twitter:card" content="${card}">
<meta name="twitter:title" content="${escapeHtml(title)}">
<meta name="twitter:description" content="${escapeHtml(description)}">
<meta name="twitter:image" content="${escapeHtml(image)}">
</head>
<body></body>
</html>`;
};

export default async function middleware(request: Request) {
    const userAgent = request.headers.get('user-agent') || '';
    if (!BOT_PATTERN.test(userAgent)) return; // Humans proceed to the actual React app

    const url = new URL(request.url);
    const [, type, id] = url.pathname.split('/');

    if (!id || !TYPES.includes(type as PreviewType)) return;
    if (!VALID_ID.test(id)) return;

    let preview: Preview | null = null;
    try {
        preview = await loadPreview(type as PreviewType, id);
    } catch (error) {
        console.error('Link preview lookup failed:', error);
    }

    const canonicalUrl = `${url.origin}/${type}/${encodeURIComponent(id)}`;
    return new Response(renderPreviewHtml(preview, canonicalUrl, url.origin), {
        headers: {
            'Content-Type': 'text/html; charset=utf-8',
            // Edits and deletions should show up soon, but crawlers shouldn't hit the database on every paste.
            'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=3600',
        },
    });
}

export const config = {
    matcher: ['/profile/:id*', '/review/:id*', '/album/:id*', '/song/:id*', '/playlist/:id*', '/artist/:id*'],
};
