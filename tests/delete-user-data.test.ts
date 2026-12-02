import { beforeEach, describe, expect, it } from "vitest";
import { deleteUserData } from "../supabase/functions/delete-account/delete-user-data.ts";

type Row = Record<string, any>;

// In-memory stand-in for the Supabase admin client that rejects deletes violating simple foreign keys.
class FakeAdmin {
  tables: Record<string, Row[]> = {};
  files: Record<string, string[]> = {};
  failTable: string | null = null;

  from(name: string) {
    return new Query(this, name);
  }

  storage = {
    from: (bucket: string) => ({
      remove: async (paths: string[]) => {
        this.files[bucket] = (this.files[bucket] ?? []).filter((p) => !paths.includes(p));
        return { error: null };
      },
      list: async (prefix: string) => ({
        data: (this.files[bucket] ?? []).filter((p) => p.startsWith(`${prefix}/`)).map((p) => ({ name: p.slice(prefix.length + 1) })),
        error: null,
      }),
    }),
  };

  fkViolation(table: string, gone: Row[]): string | null {
    const t = this.tables;
    const has = (name: string, pred: (r: Row) => boolean) => (t[name] ?? []).some(pred);
    if (table === "reviewcomment" && gone.some((g) => has("reviewcomment", (r) => r.parent_id === g.comment_id && !gone.includes(r)))) return "comment still has replies";
    if (table === "reviews" && gone.some((g) => has("reviewlikes", (r) => r.review_id === g.review_id) || has("reviewcomment", (r) => r.review_id === g.review_id))) return "review still has likes/comments";
    if (table === "playlists" && gone.some((g) => has("playlist_items", (r) => r.playlist_id === g.playlist_id) || has("playlist_songs", (r) => r.playlist_id === g.playlist_id) || has("playlist_creators", (r) => r.playlist_id === g.playlist_id))) return "playlist still referenced";
    if (table === "users") {
      const owned = ["reviews", "reviewlikes", "reviewcomment", "song_listens", "album_listens", "song_rating", "album_rating", "playlist_creators", "support_tickets", "import_queue"];
      if (gone.some((g) => owned.some((o) => has(o, (r) => r.user_id === g.user_id)) || has("followers", (r) => r.follower_id === g.user_id || r.following_id === g.user_id) || has("notifications", (r) => r.recipient_id === g.user_id || r.actor_id === g.user_id))) return "user still referenced";
    }
    return null;
  }
}

class Query {
  private filters: ((r: Row) => boolean)[] = [];
  private mode: "select" | "delete" = "select";
  private head = false;
  constructor(private db: FakeAdmin, private table: string) {}
  select(_cols?: string, opts?: { head?: boolean }) { this.head = !!opts?.head; return this; }
  delete() { this.mode = "delete"; return this; }
  eq(col: string, v: unknown) { this.filters.push((r) => r[col] === v); return this; }
  in(col: string, vs: unknown[]) { this.filters.push((r) => vs.includes(r[col])); return this; }
  then(resolve: (v: any) => unknown) {
    if (this.db.failTable === this.table) return resolve({ data: null, count: null, error: { message: "injected failure" } });
    const rows = this.db.tables[this.table] ?? [];
    const matches = rows.filter((r) => this.filters.every((f) => f(r)));
    if (this.mode === "delete") {
      const error = this.db.fkViolation(this.table, matches);
      if (error) return resolve({ error: { message: error } });
      this.db.tables[this.table] = rows.filter((r) => !matches.includes(r));
      return resolve({ error: null });
    }
    return resolve({ data: this.head ? null : matches.map((r) => ({ ...r })), count: matches.length, error: null });
  }
}

const ME = "u1";
const OTHER = "u2";

function seed(): FakeAdmin {
  const db = new FakeAdmin();
  db.tables = {
    users: [{ user_id: ME }, { user_id: OTHER }, { user_id: "u3" }],
    reviews: [{ review_id: "r1", user_id: ME }, { review_id: "r2", user_id: OTHER }],
    reviewlikes: [
      { review_id: "r1", user_id: OTHER },
      { review_id: "r2", user_id: ME },
      { review_id: "r2", user_id: OTHER },
    ],
    reviewcomment: [
      { comment_id: "c1", review_id: "r1", user_id: OTHER, parent_id: null },
      { comment_id: "c2", review_id: "r2", user_id: ME, parent_id: null },
      { comment_id: "c3", review_id: "r2", user_id: OTHER, parent_id: "c2" },
      { comment_id: "c4", review_id: "r2", user_id: OTHER, parent_id: "c3" },
      { comment_id: "c5", review_id: "r2", user_id: OTHER, parent_id: null },
    ],
    song_listens: [{ song_id: "s", user_id: ME }, { song_id: "s", user_id: OTHER }],
    album_listens: [{ album_id: "a", user_id: ME }],
    song_rating: [{ song_id: "s", user_id: ME }, { song_id: "s", user_id: OTHER }],
    album_rating: [{ album_id: "a", user_id: ME }],
    followers: [
      { follower_id: ME, following_id: OTHER },
      { follower_id: OTHER, following_id: ME },
      { follower_id: OTHER, following_id: "u3" },
    ],
    notifications: [
      { id: 1, recipient_id: ME, actor_id: OTHER, entity_id: "r2" },
      { id: 2, recipient_id: OTHER, actor_id: ME, entity_id: "r2" },
      { id: 3, recipient_id: OTHER, actor_id: "u3", entity_id: "r1" },
      { id: 4, recipient_id: OTHER, actor_id: "u3", entity_id: "r2" },
    ],
    playlists: [{ playlist_id: "solo" }, { playlist_id: "shared" }, { playlist_id: "others" }, { playlist_id: "dupes" }],
    playlist_items: [{ playlist_id: "solo" }, { playlist_id: "shared" }, { playlist_id: "others" }, { playlist_id: "dupes" }],
    playlist_songs: [{ playlist_id: "solo" }, { playlist_id: "shared" }],
    support_tickets: [{ id: "t1", user_id: ME }, { id: "t2", user_id: OTHER }, { id: "t3", user_id: null }],
    import_queue: [{ id: "q1", user_id: ME }, { id: "q2", user_id: OTHER }],
    playlist_creators: [
      { playlist_id: "solo", user_id: ME },
      { playlist_id: "shared", user_id: ME },
      { playlist_id: "shared", user_id: OTHER },
      { playlist_id: "others", user_id: OTHER },
      { playlist_id: "dupes", user_id: ME },
      { playlist_id: "dupes", user_id: ME },
    ],
  };
  db.files = {
    profiles: [`${ME}/profile.jpg`, `${OTHER}/profile.jpg`],
    playlists: [`${ME}/solo.webp`, `${ME}/other.webp`, `${OTHER}/others.webp`],
  };
  return db;
}

const ids = (db: FakeAdmin, table: string, key: string) => (db.tables[table] ?? []).map((r) => r[key]).sort();

describe("deleteUserData", () => {
  let db: FakeAdmin;
  beforeEach(() => { db = seed(); });

  it("removes everything belonging to the user", async () => {
    await deleteUserData(db as any, ME);

    expect(ids(db, "users", "user_id")).toEqual([OTHER, "u3"]);
    expect(ids(db, "reviews", "review_id")).toEqual(["r2"]);
    for (const t of ["reviewlikes", "reviewcomment", "song_listens", "album_listens", "song_rating", "album_rating"]) {
      expect((db.tables[t] ?? []).some((r) => r.user_id === ME), t).toBe(false);
    }
    expect(db.tables.followers).toEqual([{ follower_id: OTHER, following_id: "u3" }]);
    expect(ids(db, "notifications", "id")).toEqual([4]);
    expect(db.files.profiles).toEqual([`${OTHER}/profile.jpg`]);
  });

  it("deletes dependents before parents so foreign keys never block", async () => {
    await expect(deleteUserData(db as any, ME)).resolves.toBeUndefined();
    // c1 sits on the user's review; c3 and c4 are a reply chain under the user's comment; c5 is unrelated.
    expect(ids(db, "reviewcomment", "comment_id")).toEqual(["c5"]);
  });

  it("keeps other people's likes, comments and data on their own reviews", async () => {
    await deleteUserData(db as any, ME);

    expect(db.tables.reviewlikes).toEqual([{ review_id: "r2", user_id: OTHER }]);
    expect(db.tables.song_listens).toEqual([{ song_id: "s", user_id: OTHER }]);
    expect(db.tables.song_rating).toEqual([{ song_id: "s", user_id: OTHER }]);
  });

  it("deletes playlists the user created alone and keeps shared ones", async () => {
    await deleteUserData(db as any, ME);

    expect(ids(db, "playlists", "playlist_id")).toEqual(["others", "shared"]);
    expect(ids(db, "playlist_items", "playlist_id")).toEqual(["others", "shared"]);
    expect(db.tables.playlist_creators).toEqual([
      { playlist_id: "shared", user_id: OTHER },
      { playlist_id: "others", user_id: OTHER },
    ]);
    expect(db.files.playlists).toEqual([`${OTHER}/others.webp`]);
  });

  it("deletes a playlist when the only creator rows are the user's own, even if duplicated", async () => {
    await deleteUserData(db as any, ME);

    expect(ids(db, "playlists", "playlist_id")).not.toContain("dupes");
    expect(db.tables.playlist_creators.some((r) => r.playlist_id === "dupes")).toBe(false);
  });

  it("removes support tickets and queued imports, which reference the user by foreign key", async () => {
    await deleteUserData(db as any, ME);

    expect(ids(db, "support_tickets", "id")).toEqual(["t2", "t3"]);
    expect(ids(db, "import_queue", "id")).toEqual(["q2"]);
  });

  it("removes legacy playlist_songs rows of deleted playlists only", async () => {
    await deleteUserData(db as any, ME);

    expect(db.tables.playlist_songs).toEqual([{ playlist_id: "shared" }]);
  });

  it("is safe to run again after success", async () => {
    await deleteUserData(db as any, ME);
    await expect(deleteUserData(db as any, ME)).resolves.toBeUndefined();
  });

  it("throws with a label and leaves the profile row when a step fails, so the user can retry", async () => {
    db.failTable = "followers";

    await expect(deleteUserData(db as any, ME)).rejects.toThrow(/followers.*injected failure/);
    expect(ids(db, "users", "user_id")).toContain(ME);

    db.failTable = null;
    await expect(deleteUserData(db as any, ME)).resolves.toBeUndefined();
    expect(ids(db, "users", "user_id")).not.toContain(ME);
  });

  it("does not touch another user's data", async () => {
    const before = JSON.stringify(seed().tables.playlists.filter((p) => p.playlist_id === "others"));
    await deleteUserData(db as any, ME);
    expect(JSON.stringify(db.tables.playlists.filter((p) => p.playlist_id === "others"))).toBe(before);
    expect(ids(db, "song_rating", "user_id")).toEqual([OTHER]);
  });
});
