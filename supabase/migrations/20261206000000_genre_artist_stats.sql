-- Artist and genre numbers for the admin stats page (/admin/stats), plus a safe way for the app to save an artist's genres.
-- Safe to run more than once.
--
-- Genres come from Spotify. The app saves them when an artist page is first loaded (set_artist_genres),
-- and scripts/backfill-artist-genres.mjs fills in the artists that were loaded before that existed.
-- A listen counts once per genre, even when an album has several artists in that genre.

-- One row per genre name, ignoring case. Skipped (with a notice) if duplicates already exist, so this never fails the migration.
do $$
begin
  if exists (select 1 from public.genres group by lower(name) having count(*) > 1) then
    raise notice 'genres has duplicate names (ignoring case): not adding the unique index. set_artist_genres still works.';
  else
    create unique index if not exists genres_name_lower_key on public.genres (lower(name));
  end if;
end $$;

-- Saves genres for an artist that has none yet. Anyone signed in can call it, so it only fills a gap and never replaces what is there.
create or replace function public.set_artist_genres(p_artist_id text, p_genres text[])
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  cleaned text[];
  added integer := 0;
begin
  if not exists (select 1 from public.artists where artist_id::text = p_artist_id) then
    return 0;
  end if;
  if exists (select 1 from public.artist_genres where artist_id::text = p_artist_id) then
    return 0;
  end if;

  select coalesce(array_agg(distinct g), '{}') into cleaned
  from (
    select left(lower(btrim(x)), 60) as g from unnest(coalesce(p_genres, '{}')) as x limit 20
  ) t
  where g <> '';

  insert into public.genres (name)
  select g from unnest(cleaned) as g
  where not exists (select 1 from public.genres e where lower(e.name) = g);

  insert into public.artist_genres (artist_id, genre_id)
  select p_artist_id, e.genre_id
  from public.genres e
  where lower(e.name) = any (cleaned)
  on conflict do nothing;

  get diagnostics added = row_count;
  return added;
end;
$$;

revoke all on function public.set_artist_genres(text, text[]) from public, anon;
grant execute on function public.set_artist_genres(text, text[]) to authenticated;

-- Numbers for the admin page. Only admins can call it.
-- "This period" is the last p_days days; "before" is the same length just before that.
create or replace function public.admin_taste_stats(p_days integer default 30)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  days integer := least(greatest(coalesce(p_days, 30), 7), 365);
  result jsonb;
begin
  if not public.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  with
  -- One row per listen per artist on it. kind + item_id + at identify the listen itself.
  listens as (
    select al.user_id::text as user_id, al.listen_date as at, al.listen_date::date as day,
           'album'::text as kind, al.album_id::text as item_id, aa.artist_id::text as artist_id
    from public.album_listens al
    join public.artistalbum aa on aa.album_id = al.album_id
    where al.listen_date::date > current_date - days * 2
    union all
    select sl.user_id::text, sl.listen_date, sl.listen_date::date,
           'song', sl.song_id::text, sa.artist_id::text
    from public.song_listens sl
    join public.artistsongs sa on sa.song_id = sl.song_id
    where sl.listen_date::date > current_date - days * 2
  ),
  now_listens as (select * from listens where day > current_date - days),
  before_listens as (select * from listens where day <= current_date - days),
  genre_links as (
    select ag.artist_id::text as artist_id, g.name as genre
    from public.artist_genres ag join public.genres g on g.genre_id = ag.genre_id
  ),
  top_artists as (
    select a.artist_id, a.name,
           count(distinct (l.user_id, l.at, l.kind, l.item_id)) as listens,
           count(distinct l.user_id) as listeners
    from now_listens l join public.artists a on a.artist_id::text = l.artist_id
    group by a.artist_id, a.name
    order by listens desc, listeners desc, a.name
    limit 10
  ),
  artist_trend as (
    select a.artist_id, a.name,
           (select count(distinct (n.user_id, n.at, n.kind, n.item_id)) from now_listens n where n.artist_id = a.artist_id::text) as listens,
           (select count(distinct (b.user_id, b.at, b.kind, b.item_id)) from before_listens b where b.artist_id = a.artist_id::text) as before
    from public.artists a
    where a.artist_id::text in (select artist_id from now_listens)
  ),
  rising as (
    select artist_id, name, listens, before, listens - before as change
    from artist_trend
    where listens >= 3 and listens > before
    order by change desc, listens desc, name
    limit 10
  ),
  top_genres as (
    select gl.genre as name,
           count(distinct (l.user_id, l.at, l.kind, l.item_id)) as listens,
           count(distinct l.user_id) as listeners,
           count(distinct l.artist_id) as artists
    from now_listens l join genre_links gl on gl.artist_id = l.artist_id
    group by gl.genre
    order by listens desc, listeners desc, gl.genre
    limit 15
  ),
  -- Every rating once per genre, whatever the number of artists on the album or song.
  genre_ratings as (
    select distinct gl.genre, r.user_id, r.kind, r.item_id, r.rating
    from (
      select ar.user_id::text as user_id, 'album'::text as kind, ar.album_id::text as item_id, ar.rating, aa.artist_id::text as artist_id
      from public.album_rating ar join public.artistalbum aa on aa.album_id = ar.album_id
      where ar.rating is not null
      union all
      select sr.user_id::text, 'song', sr.song_id::text, sr.rating, sa.artist_id::text
      from public.song_rating sr join public.artistsongs sa on sa.song_id = sr.song_id
      where sr.rating is not null
    ) r
    join genre_links gl on gl.artist_id = r.artist_id
  ),
  rated as (
    select genre as name, round(avg(rating)::numeric, 2) as average, count(*) as ratings
    from genre_ratings
    group by genre
    having count(*) >= 5
    order by average desc, ratings desc, genre
    limit 10
  )
  select jsonb_build_object(
    'days', days,
    'coverage', jsonb_build_object(
      'artists', (select count(*) from public.artists),
      'artists_with_genres', (select count(distinct artist_id) from public.artist_genres),
      'genres', (select count(*) from public.genres),
      'listens', (select count(distinct (user_id, at, kind, item_id)) from now_listens),
      'listens_with_genre', (select count(distinct (user_id, at, kind, item_id)) from now_listens where artist_id in (select artist_id from genre_links))
    ),
    'top_artists', (select coalesce(jsonb_agg(to_jsonb(t) order by t.listens desc, t.listeners desc, t.name), '[]'::jsonb) from top_artists t),
    'rising_artists', (select coalesce(jsonb_agg(to_jsonb(t) order by t.change desc, t.listens desc, t.name), '[]'::jsonb) from rising t),
    'top_genres', (select coalesce(jsonb_agg(to_jsonb(t) order by t.listens desc, t.listeners desc, t.name), '[]'::jsonb) from top_genres t),
    'rated_genres', (select coalesce(jsonb_agg(to_jsonb(t) order by t.average desc, t.ratings desc, t.name), '[]'::jsonb) from rated t)
  ) into result;

  return result;
end;
$$;

revoke all on function public.admin_taste_stats(integer) from public, anon;
grant execute on function public.admin_taste_stats(integer) to authenticated;
