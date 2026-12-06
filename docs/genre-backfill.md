# Filling in artist genres

The app saves an artist's genres from Spotify when their page is first loaded.
Artists loaded before that need a one-time backfill so the genre stats on `/admin/stats` are complete.

## Run it

1. Run the migration `supabase/migrations/20261206000000_genre_artist_stats.sql` in the Supabase SQL editor.
2. Set these in your terminal. Never commit them or add them to the app's `.env` files.

   ```sh
   export SUPABASE_URL="https://<project>.supabase.co"
   export SUPABASE_SERVICE_ROLE_KEY="..."   # Project Settings > API > service_role. It skips all access rules.
   export SPOTIFY_CLIENT_ID="..."
   export SPOTIFY_CLIENT_SECRET="..."
   ```

3. Preview, then try a few, then run it all:

   ```sh
   node scripts/backfill-artist-genres.mjs --dry-run
   node scripts/backfill-artist-genres.mjs --limit 20
   node scripts/backfill-artist-genres.mjs
   ```

The script only touches artists that have no genres, so you can run it again at any time.
Some artists have no genres on Spotify. They stay empty and are tried again on the next run.
