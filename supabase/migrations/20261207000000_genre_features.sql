-- Genre features: a person's taste (profile) and a page for each genre.
-- Listens are already public in the app (anyone can open a profile), so these functions are open to everyone, signed in or not.
-- A listen counts once per genre, even when an album has several artists in that genre.
-- Safe to run more than once.

create or replace function public.get_user_taste(p_user_id text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  with l as (
    select 'album'::text as kind, al.album_id::text as item_id, al.listen_date as at, aa.artist_id::text as artist_id
    from public.album_listens al join public.artistalbum aa on aa.album_id = al.album_id
    where al.user_id::text = p_user_id
    union all
    select 'song', sl.song_id::text, sl.listen_date, sa.artist_id::text
    from public.song_listens sl join public.artistsongs sa on sa.song_id = sl.song_id
    where sl.user_id::text = p_user_id
  ),
  genre_links as (
    select ag.artist_id::text as artist_id, g.name
    from public.artist_genres ag join public.genres g on g.genre_id = ag.genre_id
  ),
  top_genres as (
    select gl.name, count(distinct (l.kind, l.item_id, l.at)) as listens
    from l join genre_links gl on gl.artist_id = l.artist_id
    group by gl.name
    order by listens desc, gl.name
    limit 6
  ),
  top_artists as (
    select a.artist_id, a.name, a.image_url, count(distinct (l.kind, l.item_id, l.at)) as listens
    from l join public.artists a on a.artist_id::text = l.artist_id
    group by a.artist_id, a.name, a.image_url
    order by listens desc, a.name
    limit 5
  )
  select jsonb_build_object(
    'total', (select count(distinct (kind, item_id, at)) from l),
    'with_genre', (select count(distinct (kind, item_id, at)) from l where artist_id in (select artist_id from genre_links)),
    'genres', (select coalesce(jsonb_agg(to_jsonb(t) order by t.listens desc, t.name), '[]'::jsonb) from top_genres t),
    'artists', (select coalesce(jsonb_agg(to_jsonb(t) order by t.listens desc, t.name), '[]'::jsonb) from top_artists t)
  );
$$;

-- Most listened artists and albums in one genre, all time.
create or replace function public.get_genre_overview(p_genre text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  with g as (
    select ag.artist_id::text as artist_id, min(x.name) as name
    from public.genres x join public.artist_genres ag on ag.genre_id = x.genre_id
    where lower(x.name) = lower(btrim(p_genre))
    group by ag.artist_id
  ),
  artist_listens as (
    select aa.artist_id::text as artist_id, 'album'::text as kind, al.album_id::text as item_id, al.listen_date as at, al.user_id::text as user_id
    from public.album_listens al join public.artistalbum aa on aa.album_id = al.album_id
    union all
    select sa.artist_id::text, 'song', sl.song_id::text, sl.listen_date, sl.user_id::text
    from public.song_listens sl join public.artistsongs sa on sa.song_id = sl.song_id
  ),
  top_artists as (
    select a.artist_id, a.name, a.image_url, count(distinct (l.kind, l.item_id, l.at, l.user_id)) as listens
    from artist_listens l
    join g on g.artist_id = l.artist_id
    join public.artists a on a.artist_id::text = l.artist_id
    group by a.artist_id, a.name, a.image_url
    order by listens desc, a.name
    limit 10
  ),
  top_albums as (
    select al.album_id, al.title, al.album_cover_url, count(distinct (l.user_id, l.listen_date)) as listens,
           (select string_agg(ar.name, ', ' order by ar.name)
            from public.artistalbum x join public.artists ar on ar.artist_id = x.artist_id
            where x.album_id = al.album_id) as artists
    from public.album_listens l
    join public.albums al on al.album_id = l.album_id
    where exists (
      select 1 from public.artistalbum aa join g on g.artist_id = aa.artist_id::text where aa.album_id = l.album_id
    )
    group by al.album_id, al.title, al.album_cover_url
    order by listens desc, al.title
    limit 12
  )
  select jsonb_build_object(
    'name', (select min(name) from g),
    'artist_count', (select count(*) from g),
    'artists', (select coalesce(jsonb_agg(to_jsonb(t) order by t.listens desc, t.name), '[]'::jsonb) from top_artists t),
    'albums', (select coalesce(jsonb_agg(to_jsonb(t) order by t.listens desc, t.title), '[]'::jsonb) from top_albums t)
  );
$$;

revoke all on function public.get_user_taste(text) from public;
revoke all on function public.get_genre_overview(text) from public;
grant execute on function public.get_user_taste(text) to anon, authenticated;
grant execute on function public.get_genre_overview(text) to anon, authenticated;
