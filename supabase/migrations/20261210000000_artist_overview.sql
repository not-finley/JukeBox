-- Everything the artist page shows from Jukeboxd itself: numbers, top songs, top reviews and similar artists.
-- Listens, ratings and reviews are already public in the app, so anyone can call it, signed in or not.
-- A listen counts once per person per listen, and artists are matched through the albums and songs they are linked to.
-- Safe to run more than once.

create or replace function public.get_artist_overview(p_artist_id text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  with
  alb as (select album_id from public.artistalbum where artist_id::text = p_artist_id),
  sng as (select song_id from public.artistsongs where artist_id::text = p_artist_id),
  listens as (
    select al.user_id::text as user_id from public.album_listens al where al.album_id in (select album_id from alb)
    union all
    select sl.user_id::text from public.song_listens sl where sl.song_id in (select song_id from sng)
  ),
  ratings as (
    select ar.rating from public.album_rating ar where ar.album_id in (select album_id from alb) and ar.rating is not null
    union all
    select sr.rating from public.song_rating sr where sr.song_id in (select song_id from sng) and sr.rating is not null
  ),
  top_songs as (
    select s.song_id, s.title, s.album_id, al.album_cover_url, count(*) as listens
    from public.song_listens sl
    join public.songs s on s.song_id = sl.song_id
    left join public.albums al on al.album_id = s.album_id
    where sl.song_id in (select song_id from sng)
    group by s.song_id, s.title, s.album_id, al.album_cover_url
    order by listens desc, s.title
    limit 5
  ),
  top_reviews as (
    select r.review_id, r.review_title as title, left(r.review_text, 400) as text, r.created_at,
           r.user_id::text as user_id, u.username, u.avatar_url,
           case when r.album_id is not null then 'album' else 'song' end as kind,
           coalesce(a.title, s.title) as item_title,
           coalesce(a.album_id, s.album_id) as album_id,
           coalesce(a.album_cover_url, sa.album_cover_url) as cover,
           (select count(*) from public.reviewlikes l where l.review_id = r.review_id) as likes,
           coalesce(
             (select x.rating from public.album_rating x where x.user_id::text = r.user_id::text and x.album_id = r.album_id limit 1),
             (select x.rating from public.song_rating x where x.user_id::text = r.user_id::text and x.song_id = r.song_id limit 1)
           ) as rating
    from public.reviews r
    join public.users u on u.user_id::text = r.user_id::text
    left join public.albums a on a.album_id = r.album_id
    left join public.songs s on s.song_id = r.song_id
    left join public.albums sa on sa.album_id = s.album_id
    where (r.album_id in (select album_id from alb) or r.song_id in (select song_id from sng))
      and btrim(coalesce(r.review_text, '')) <> ''
    order by likes desc, r.created_at desc
    limit 8
  ),
  related as (
    select a.artist_id, a.name, a.image_url, count(distinct l.user_id::text) as shared
    from public.album_listens l
    join public.artistalbum aa on aa.album_id = l.album_id
    join public.artists a on a.artist_id = aa.artist_id
    where l.user_id::text in (select distinct user_id from listens)
      and aa.artist_id::text <> p_artist_id
    group by a.artist_id, a.name, a.image_url
    having count(distinct l.user_id::text) >= 2
    order by shared desc, a.name
    limit 6
  )
  select jsonb_build_object(
    'stats', jsonb_build_object(
      'listeners', (select count(distinct user_id) from listens),
      'listens', (select count(*) from listens),
      'ratings', (select count(*) from ratings),
      'average_rating', (select round(avg(rating)::numeric, 2) from ratings),
      'reviews', (select count(*) from public.reviews r
                  where (r.album_id in (select album_id from alb) or r.song_id in (select song_id from sng))
                    and btrim(coalesce(r.review_text, '')) <> '')
    ),
    'top_songs', (select coalesce(jsonb_agg(to_jsonb(t) order by t.listens desc, t.title), '[]'::jsonb) from top_songs t),
    'reviews', (select coalesce(jsonb_agg(to_jsonb(t) order by t.likes desc, t.created_at desc), '[]'::jsonb) from top_reviews t),
    'similar', (select coalesce(jsonb_agg(to_jsonb(t) order by t.shared desc, t.name), '[]'::jsonb) from related t)
  );
$$;

revoke all on function public.get_artist_overview(text) from public;
grant execute on function public.get_artist_overview(text) to anon, authenticated;
