import type { VercelRequest, VercelResponse } from '@vercel/node';

// Includes Capacitor webview origins (iOS capacitor://, Android https://localhost) and local dev.
const ALLOWED_ORIGINS = new Set([
    'https://www.jukeboxd.ca',
    'https://jukeboxd.ca',
    'capacitor://localhost',
    'https://localhost',
    'http://localhost',
    'http://localhost:3000',
    'http://localhost:5173',
]);

let cachedToken: { body: Record<string, unknown>; expiresAt: number } | null = null;
const EXPIRY_SAFETY_MARGIN_MS = 60_000;

const handler = async (req: VercelRequest, res: VercelResponse) => {
    const origin = req.headers.origin;
    if (origin && ALLOWED_ORIGINS.has(origin)) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Vary', 'Origin');
        res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    }

    if (req.method === 'OPTIONS') {
        return res.status(204).end();
    }

    if (req.method !== 'GET') {
        res.setHeader('Allow', 'GET,OPTIONS');
        return res.status(405).json({ error: 'Method not allowed' });
    }

    // Non-browser clients send no Origin header, so only reject origins we don't recognise.
    if (origin && !ALLOWED_ORIGINS.has(origin)) {
        return res.status(403).json({ error: 'Origin not allowed' });
    }

    const clientId = process.env.SPOTIFY_CLIENT_ID;
    const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;

    if (!clientId || !clientSecret) {
        console.error('spotify-token: SPOTIFY_CLIENT_ID / SPOTIFY_CLIENT_SECRET not configured');
        return res.status(500).json({ error: 'Spotify credentials are not configured' });
    }

    res.setHeader('Cache-Control', 'no-store');

    if (cachedToken && Date.now() < cachedToken.expiresAt) {
        return res.status(200).json(cachedToken.body);
    }

    try {
        const auth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
        const response = await fetch('https://accounts.spotify.com/api/token', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                Authorization: `Basic ${auth}`,
            },
            body: 'grant_type=client_credentials',
        });

        const data = await response.json();

        if (!response.ok || !data?.access_token) {
            console.error('spotify-token: Spotify rejected the token request', response.status);
            return res.status(502).json({ error: 'Failed to obtain Spotify token' });
        }

        const expiresInMs = (Number(data.expires_in) || 3600) * 1000;
        cachedToken = {
            body: data,
            expiresAt: Date.now() + expiresInMs - EXPIRY_SAFETY_MARGIN_MS,
        };

        return res.status(200).json(data);
    } catch (error) {
        console.error('spotify-token: unexpected error', error);
        return res.status(500).json({ error: 'Failed to obtain Spotify token' });
    }
};

export default handler;
