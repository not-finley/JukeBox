# delete-account

Deletes the signed-in user's data (reviews, comments, likes, ratings, listens, follows, notifications, solely-owned playlists, storage files, profile row) and then their auth user. The user id comes only from the caller's JWT.

Deploy: `supabase functions deploy delete-account --project-ref <ref>`

Table and column names are inferred from the app's queries. Check them against the real schema before deploying, and test with a throwaway account first.
