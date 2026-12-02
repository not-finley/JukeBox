# delete-account

Deletes the signed-in user's data and then their auth user. The user id comes only from the caller's JWT.

Removes: reviews (with their likes and comments), comments and replies, likes, ratings, listens, follows, notifications, support tickets, import queue rows, playlists they created alone (items, legacy playlist_songs, cover files), their profile photo, and the `users` row.

Deploy: `supabase functions deploy delete-account --project-ref <ref>`

Tables were checked against the generated schema (`src/types/database.ts`). When a table gains a foreign key to `users`, `reviews` or `playlists`, add it to `delete-user-data.ts` and to the fake database in `tests/delete-user-data.test.ts`.
