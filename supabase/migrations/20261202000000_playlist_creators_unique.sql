-- playlist_creators had no key, so the same (playlist_id, user_id) pair could be inserted many times.
-- Keep one row per pair, then forbid duplicates. Safe to run more than once.
delete from public.playlist_creators a
using public.playlist_creators b
where a.ctid > b.ctid
  and a.playlist_id = b.playlist_id
  and a.user_id = b.user_id;

create unique index if not exists playlist_creators_playlist_id_user_id_key
  on public.playlist_creators (playlist_id, user_id);
