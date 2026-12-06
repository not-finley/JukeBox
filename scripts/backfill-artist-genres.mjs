// Saves Spotify genres for artists that have none. Safe to run again. How to run it: docs/genre-backfill.md

import { createClient } from "@supabase/supabase-js";

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const limitFlag = args.indexOf("--limit");
const limit = limitFlag >= 0 ? Number(args[limitFlag + 1]) : Infinity;
if (limitFlag >= 0 && !(limit > 0)) {
    console.error("--limit needs a number, for example --limit 20");
    process.exit(1);
}

const url = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const spotifyId = process.env.SPOTIFY_CLIENT_ID;
const spotifySecret = process.env.SPOTIFY_CLIENT_SECRET;
const missing = [
    ["SUPABASE_URL", url],
    ["SUPABASE_SERVICE_ROLE_KEY", serviceKey],
    ["SPOTIFY_CLIENT_ID", spotifyId],
    ["SPOTIFY_CLIENT_SECRET", spotifySecret],
].filter(([, value]) => !value);
if (missing.length) {
    console.error(`Missing: ${missing.map(([name]) => name).join(", ")}. See the top of this file.`);
    process.exit(1);
}

const supabase = createClient(url, serviceKey, { auth: { persistSession: false } });
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Reads a whole table, 1000 rows at a time (the most Supabase returns per request). Pages are ordered by every key
// column so no row is skipped or repeated between pages.
async function allRows(table, columns, orderBy) {
    const rows = [];
    for (let from = 0; ; from += 1000) {
        let query = supabase.from(table).select(columns);
        for (const column of orderBy) query = query.order(column);
        const { data, error } = await query.range(from, from + 999);
        if (error) throw new Error(`Could not read ${table}: ${error.message}`);
        rows.push(...data);
        if (data.length < 1000) return rows;
    }
}

let token = null;
async function getToken() {
    const response = await fetch("https://accounts.spotify.com/api/token", {
        method: "POST",
        headers: {
            Authorization: `Basic ${Buffer.from(`${spotifyId}:${spotifySecret}`).toString("base64")}`,
            "Content-Type": "application/x-www-form-urlencoded",
        },
        body: "grant_type=client_credentials",
    });
    if (!response.ok) throw new Error(`Spotify sign-in failed (${response.status}). Check the client id and secret.`);
    token = (await response.json()).access_token;
}

// GET against Spotify. Waits when rate limited, and signs in again if the token has expired.
async function spotify(path) {
    for (let attempt = 0; attempt < 6; attempt++) {
        if (!token) await getToken();
        const response = await fetch(`https://api.spotify.com/v1${path}`, { headers: { Authorization: `Bearer ${token}` } });
        if (response.status === 401) {
            token = null;
            continue;
        }
        if (response.status === 429) {
            const wait = Number(response.headers.get("retry-after") ?? 5) + 1;
            console.log(`  Spotify asked us to slow down. Waiting ${wait}s...`);
            await sleep(wait * 1000);
            continue;
        }
        return response;
    }
    throw new Error(`Spotify kept refusing ${path}`);
}

// Genres for up to 50 artists: Map(artist_id -> string[] | null). null means Spotify has no such artist or didn't answer.
async function fetchGenres(ids) {
    const result = new Map(ids.map((id) => [id, null]));
    const batch = await spotify(`/artists?ids=${ids.join(",")}`);
    if (batch.ok) {
        const { artists } = await batch.json();
        (artists ?? []).forEach((artist, i) => {
            if (artist) result.set(ids[i], Array.isArray(artist.genres) ? artist.genres : null);
        });
        return result;
    }
    // The batch endpoint isn't available to every Spotify app, so fall back to one at a time.
    for (const id of ids) {
        const single = await spotify(`/artists/${id}`);
        if (single.ok) {
            const artist = await single.json();
            result.set(id, Array.isArray(artist.genres) ? artist.genres : null);
        } else if (single.status !== 404 && single.status !== 400) {
            console.log(`  Spotify said ${single.status} for artist ${id}, skipping.`);
        }
    }
    return result;
}

// "unknown" and the like say nothing about the music, and would top the genre charts.
const PLACEHOLDERS = new Set(["unknown", "n/a", "none", "undefined", "null", "unclassified", "not specified"]);
const clean = (genres) => [...new Set(genres.map((g) => g.trim().toLowerCase().slice(0, 60)).filter((g) => g && !PLACEHOLDERS.has(g)))].slice(0, 20);

async function main() {
    console.log(dryRun ? "Dry run: nothing will be written.\n" : "");

    const [artists, linked] = await Promise.all([allRows("artists", "artist_id", ["artist_id"]), allRows("artist_genres", "artist_id, genre_id", ["artist_id", "genre_id"])]);
    const hasGenres = new Set(linked.map((row) => row.artist_id));
    const todo = artists.map((row) => row.artist_id).filter((id) => !hasGenres.has(id)).slice(0, limit);
    console.log(`${artists.length} artists, ${hasGenres.size} already have genres, ${todo.length} to do.`);
    if (todo.length === 0) return;

    const genreIds = new Map((await allRows("genres", "genre_id, name", ["genre_id"])).map((row) => [row.name.toLowerCase(), row.genre_id]));

    const totals = { withGenres: 0, none: 0, unknown: 0, newGenres: 0, links: 0 };
    let sawGenreField = false;

    for (let i = 0; i < todo.length; i += 50) {
        const ids = todo.slice(i, i + 50);
        const found = await fetchGenres(ids);

        const links = [];
        const wanted = new Set();
        for (const id of ids) {
            const genres = found.get(id);
            if (genres === null) {
                totals.unknown++;
                continue;
            }
            sawGenreField = true;
            const names = clean(genres);
            if (names.length === 0) {
                totals.none++;
                continue;
            }
            totals.withGenres++;
            names.forEach((name) => wanted.add(name));
            links.push([id, names]);
        }

        if (!dryRun && wanted.size > 0) {
            const fresh = [...wanted].filter((name) => !genreIds.has(name));
            if (fresh.length > 0) {
                const { data, error } = await supabase.from("genres").insert(fresh.map((name) => ({ name }))).select("genre_id, name");
                if (error) throw new Error(`Could not add genres: ${error.message}`);
                data.forEach((row) => genreIds.set(row.name.toLowerCase(), row.genre_id));
                totals.newGenres += fresh.length;
            }
            // Another run, or someone opening an artist page, may have added genres since we started.
            const { data: taken, error: takenError } = await supabase.from("artist_genres").select("artist_id").in("artist_id", links.map(([id]) => id));
            if (takenError) throw new Error(`Could not check existing genres: ${takenError.message}`);
            const alreadyDone = new Set(taken.map((row) => row.artist_id));
            const rows = links.filter(([id]) => !alreadyDone.has(id)).flatMap(([artist_id, names]) => names.map((name) => ({ artist_id, genre_id: genreIds.get(name) })));
            const { error } = rows.length ? await supabase.from("artist_genres").insert(rows) : { error: null };
            if (error) throw new Error(`Could not link genres to artists: ${error.message}`);
            totals.links += rows.length;
        }

        console.log(`  ${Math.min(i + 50, todo.length)} / ${todo.length}`);
        await sleep(300);
    }

    console.log(`
Done${dryRun ? " (dry run, nothing written)" : ""}.
  Artists that got genres:          ${totals.withGenres}
  Artists Spotify lists none for:   ${totals.none}
  Artists Spotify didn't return:    ${totals.unknown}
  New genres ${dryRun ? "that would be " : ""}added:        ${dryRun ? "-" : totals.newGenres}
  Artist-genre links ${dryRun ? "that would be " : ""}added: ${dryRun ? "-" : totals.links}`);

    if (!sawGenreField) {
        console.log("\nSpotify returned no genre information at all. It may have stopped sharing genres with this app, so the genre numbers will stay empty. Tell me and we can pick another source.");
    } else if (totals.withGenres === 0) {
        console.log("\nNo artist had any genres. Check that the Spotify app is the right one.");
    }
}

main().catch((error) => {
    console.error(`\n${error.message}`);
    process.exit(1);
});
