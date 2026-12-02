-- A follow could be recorded more than once for the same pair, which inflates follower counts.
-- Keep one row per (follower_id, following_id), then forbid duplicates. Safe to run more than once.
delete from public.followers a
using public.followers b
where a.ctid > b.ctid
  and a.follower_id = b.follower_id
  and a.following_id = b.following_id;

create unique index if not exists followers_follower_id_following_id_key
  on public.followers (follower_id, following_id);
