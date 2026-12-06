-- Genres for some artists, most common first, for the genre chips on artist and album pages.
-- Reads through a function instead of the tables, so it works whatever row level security the genre tables have.
-- Safe to run more than once.

create or replace function public.get_genres_for_artists(p_artist_ids text[], p_limit integer default 5)
returns text[]
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(array_agg(name order by n desc, name), '{}')
  from (
    select g.name, count(*) as n
    from public.artist_genres ag
    join public.genres g on g.genre_id = ag.genre_id
    where ag.artist_id::text = any (p_artist_ids)
    group by g.name
    order by n desc, g.name
    limit least(greatest(coalesce(p_limit, 5), 1), 20)
  ) t;
$$;

revoke all on function public.get_genres_for_artists(text[], integer) from public;
grant execute on function public.get_genres_for_artists(text[], integer) to anon, authenticated;
