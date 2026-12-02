import type { SupabaseClient } from "npm:@supabase/supabase-js@2";

const CHUNK = 100;

function chunks<T>(items: T[], size = CHUNK): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

async function run(label: string, query: PromiseLike<{ error: { message: string } | null }>) {
  const { error } = await query;
  if (error) throw new Error(`${label}: ${error.message}`);
}

async function column<T = string>(label: string, query: PromiseLike<{ data: Record<string, T>[] | null; error: { message: string } | null }>, key: string): Promise<T[]> {
  const { data, error } = await query;
  if (error) throw new Error(`${label}: ${error.message}`);
  return (data ?? []).map((row) => row[key]);
}

async function deleteIn(label: string, admin: SupabaseClient, table: string, col: string, values: string[]) {
  for (const part of chunks(values)) await run(`${label} (${table})`, admin.from(table).delete().in(col, part));
}

// Every step is a no-op when rows are already gone, so a failed attempt can simply be retried.
export async function deleteUserData(admin: SupabaseClient, uid: string) {
  const reviewIds = await column("select reviews", admin.from("reviews").select("review_id").eq("user_id", uid), "review_id");
  if (reviewIds.length) {
    await deleteIn("review likes", admin, "reviewlikes", "review_id", reviewIds);
    await deleteIn("review comments", admin, "reviewcomment", "review_id", reviewIds);
    await deleteIn("review notifications", admin, "notifications", "entity_id", reviewIds);
    await deleteIn("reviews", admin, "reviews", "review_id", reviewIds);
  }

  // Replies to the user's comments go first so the parent_id foreign key never blocks the delete.
  const layers: string[][] = [await column("select comments", admin.from("reviewcomment").select("comment_id").eq("user_id", uid), "comment_id")];
  while (layers[layers.length - 1].length && layers.length < 20) {
    const children: string[] = [];
    for (const part of chunks(layers[layers.length - 1])) {
      children.push(...await column("select replies", admin.from("reviewcomment").select("comment_id").in("parent_id", part), "comment_id"));
    }
    layers.push(children);
  }
  for (const layer of layers.reverse()) await deleteIn("comments", admin, "reviewcomment", "comment_id", layer);

  for (const table of ["reviewlikes", "song_listens", "album_listens", "song_rating", "album_rating"]) {
    await run(table, admin.from(table).delete().eq("user_id", uid));
  }

  await run("notifications (recipient)", admin.from("notifications").delete().eq("recipient_id", uid));
  await run("notifications (actor)", admin.from("notifications").delete().eq("actor_id", uid));
  await run("followers (follower)", admin.from("followers").delete().eq("follower_id", uid));
  await run("followers (following)", admin.from("followers").delete().eq("following_id", uid));

  // Playlists with other creators survive; only this user's creator row is removed.
  // A user can have several creator rows for one playlist (the table has no unique key), so visit each playlist once.
  const playlistIds = [...new Set(await column("select playlists", admin.from("playlist_creators").select("playlist_id").eq("user_id", uid), "playlist_id"))];
  for (const playlistId of playlistIds) {
    const owners = await column("select playlist owners", admin.from("playlist_creators").select("user_id").eq("playlist_id", playlistId), "user_id");
    if (owners.some((owner) => owner !== uid)) {
      await run("playlist creator", admin.from("playlist_creators").delete().eq("playlist_id", playlistId).eq("user_id", uid));
      continue;
    }
    await run("playlist items", admin.from("playlist_items").delete().eq("playlist_id", playlistId));
    await run("playlist songs (legacy)", admin.from("playlist_songs").delete().eq("playlist_id", playlistId));
    await run("playlist creators", admin.from("playlist_creators").delete().eq("playlist_id", playlistId));
    await run("playlist", admin.from("playlists").delete().eq("playlist_id", playlistId));
  }

  const { error: avatarError } = await admin.storage.from("profiles").remove([`${uid}/profile.jpg`]);
  if (avatarError) throw new Error(`profile photo: ${avatarError.message}`);
  const { data: covers, error: listError } = await admin.storage.from("playlists").list(uid, { limit: 1000 });
  if (listError) throw new Error(`list playlist covers: ${listError.message}`);
  if (covers?.length) {
    const { error } = await admin.storage.from("playlists").remove(covers.map((f) => `${uid}/${f.name}`));
    if (error) throw new Error(`playlist covers: ${error.message}`);
  }

  await run("support tickets", admin.from("support_tickets").delete().eq("user_id", uid));
  await run("import queue", admin.from("import_queue").delete().eq("user_id", uid));
  await run("profile", admin.from("users").delete().eq("user_id", uid));
}
