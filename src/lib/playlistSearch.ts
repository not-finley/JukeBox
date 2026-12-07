export type AddFilter = "all" | "song" | "album";

interface Typed {
    type?: string;
}

// Spotify gives songs and albums as separate lists, each in its own order of relevance. Sorting them together by
// popularity pushed every album below every song (albums have no popularity), so "All" takes turns instead: an album,
// a song, an album... Each list keeps its own order, and whichever runs out first leaves the rest of the other.
export function arrangeResults<T extends Typed>(results: T[], filter: AddFilter): T[] {
    const albums = results.filter((r) => r.type === "album");
    const songs = results.filter((r) => r.type === "track");
    if (filter === "album") return albums;
    if (filter === "song") return songs;

    const merged: T[] = [];
    for (let i = 0; i < Math.max(albums.length, songs.length); i++) {
        if (i < albums.length) merged.push(albums[i]);
        if (i < songs.length) merged.push(songs[i]);
    }
    return merged;
}

export function countResults(results: Typed[]): Record<AddFilter, number> {
    const album = results.filter((r) => r.type === "album").length;
    const song = results.filter((r) => r.type === "track").length;
    return { all: album + song, album, song };
}

export const releaseYear = (date?: string) => (date && /^\d{4}/.test(date) ? date.slice(0, 4) : "");
