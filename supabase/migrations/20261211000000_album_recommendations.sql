-- "Because you loved ..." recommendations: albums for one person, grouped under the albums they rated 4 stars or more.
-- Each seed album (the 3 most recently rated) gets up to p_per_seed albums the person has not listened to or rated:
--   1. albums that other people who also rated the seed 4+ rated 4+ too (the more of them, the higher), then
--   2. popular albums by artists that share genres with the seed's artists, for when not enough people overlap yet.
-- An album shows under one seed only. People the caller has blocked do not count towards (1).
-- Ratings and listens are already public in the app, so this is open to anyone, like get_user_taste. It only ever
-- returns album details and counts, never who else rated what.
-- Safe to run more than once.

create or replace function public.get_album_recommendations(p_user_id text, p_per_seed integer default 8)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  with
  seeds as (
    select r.album_id::text as album_id, row_number() over (order by max(r.rating_date) desc nulls last, r.album_id::text) as seed_rank
    from public.album_rating r
    where r.user_id::text = p_user_id and r.rating >= 4
    group by r.album_id
    order by seed_rank
    limit 3
  ),
  known as (
    select al.album_id::text as album_id from public.album_listens al where al.user_id::text = p_user_id
    union
    select ar.album_id::text from public.album_rating ar where ar.user_id::text = p_user_id
  ),
  fans as (
    select s.album_id as seed_id, r.user_id::text as fan
    from seeds s
    join public.album_rating r on r.album_id::text = s.album_id
    where r.rating >= 4
      and r.user_id::text <> p_user_id
      and r.user_id::text not in (select b.blocked_id from public.user_blocks b where b.blocker_id = p_user_id)
    group by s.album_id, r.user_id::text
  ),
  by_fans as (
    select f.seed_id, r.album_id::text as album_id, 1 as source, count(*) as score, null::text as genre
    from fans f
    join public.album_rating r on r.user_id::text = f.fan
    where r.rating >= 4
      and r.album_id::text not in (select album_id from known)
    group by f.seed_id, r.album_id::text
  ),
  seed_genres as (
    select s.album_id as seed_id, ag.genre_id
    from seeds s
    join public.artistalbum aa on aa.album_id::text = s.album_id
    join public.artist_genres ag on ag.artist_id::text = aa.artist_id::text
    group by s.album_id, ag.genre_id
  ),
  engagement as (
    select e.album_id, count(*) as n
    from (
      select al.album_id::text as album_id from public.album_listens al
      union all
      select ar.album_id::text from public.album_rating ar
    ) e
    group by e.album_id
  ),
  by_genre as (
    select sg.seed_id, aa.album_id::text as album_id, 2 as source,
           count(distinct sg.genre_id) * 1000 + coalesce(max(en.n), 0) as score,
           min(g.name) as genre
    from seed_genres sg
    join public.artist_genres ag on ag.genre_id = sg.genre_id
    join public.artistalbum aa on aa.artist_id::text = ag.artist_id::text
    join public.genres g on g.genre_id = sg.genre_id
    join engagement en on en.album_id = aa.album_id::text
    where aa.album_id::text not in (select album_id from known)
    group by sg.seed_id, aa.album_id::text
  ),
  candidates as (
    select * from by_fans
    union all
    select * from by_genre
  ),
  -- One seed per album: the strongest reason wins, then the more recently rated seed.
  best as (
    select c.*, s.seed_rank,
           row_number() over (partition by c.album_id order by c.source, c.score desc, s.seed_rank) as pick
    from candidates c
    join seeds s on s.album_id = c.seed_id
  ),
  ranked as (
    select b.*,
           row_number() over (partition by b.seed_id order by b.source, b.score desc, b.album_id) as place
    from best b
    where b.pick = 1
  ),
  shown as (
    select r.seed_id, r.seed_rank, r.album_id, r.source, r.score, r.genre, r.place
    from ranked r
    where r.place <= least(greatest(coalesce(p_per_seed, 8), 1), 20)
  )
  select coalesce(jsonb_agg(row_json order by seed_rank), '[]'::jsonb)
  from (
    select sh.seed_rank,
           jsonb_build_object(
             'seed', jsonb_build_object('album_id', se.album_id, 'title', se.title, 'album_cover_url', se.album_cover_url),
             'items', jsonb_agg(
               jsonb_build_object(
                 'album_id', al.album_id,
                 'title', al.title,
                 'album_cover_url', al.album_cover_url,
                 'artists', (select string_agg(ar.name, ', ' order by ar.name)
                             from public.artistalbum x join public.artists ar on ar.artist_id::text = x.artist_id::text
                             where x.album_id::text = al.album_id::text),
                 'reason', case when sh.source = 1 then 'fans' else 'genre' end,
                 'fans', case when sh.source = 1 then sh.score else null end,
                 'genre', sh.genre
               ) order by sh.place
             )
           ) as row_json
    from shown sh
    join public.albums al on al.album_id::text = sh.album_id
    join public.albums se on se.album_id::text = sh.seed_id
    group by sh.seed_rank, se.album_id, se.title, se.album_cover_url
  ) rows;
$$;

revoke all on function public.get_album_recommendations(text, integer) from public;
grant execute on function public.get_album_recommendations(text, integer) to anon, authenticated;
