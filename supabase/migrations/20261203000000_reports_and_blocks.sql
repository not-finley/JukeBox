-- Reporting and blocking, required by Google Play for apps with user-generated content.
-- Safe to run more than once.

-- Who can moderate. Add yourself in the SQL editor: insert into public.admins (user_id) values ('<your user id>');
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);
alter table public.admins enable row level security;

drop policy if exists "admins can see their own row" on public.admins;
create policy "admins can see their own row" on public.admins
  for select to authenticated using (user_id = auth.uid());

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

-- People's ids (public.users.user_id) are text in this database, so every column that points at a person is text too.

-- Blocks: the blocker stops seeing the blocked person's reviews and comments.
create table if not exists public.user_blocks (
  blocker_id text not null references public.users (user_id) on delete cascade,
  blocked_id text not null references public.users (user_id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
alter table public.user_blocks enable row level security;

drop policy if exists "users read their own blocks" on public.user_blocks;
create policy "users read their own blocks" on public.user_blocks
  for select to authenticated using (blocker_id = auth.uid()::text);

drop policy if exists "users block as themselves" on public.user_blocks;
create policy "users block as themselves" on public.user_blocks
  for insert to authenticated with check (blocker_id = auth.uid()::text);

drop policy if exists "users unblock their own blocks" on public.user_blocks;
create policy "users unblock their own blocks" on public.user_blocks
  for delete to authenticated using (blocker_id = auth.uid()::text);

-- Reports. `snapshot` keeps the text as it was reported, so it survives the author editing or deleting it.
create table if not exists public.content_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id text references public.users (user_id) on delete set null,
  target_type text not null check (target_type in ('review', 'comment', 'user')),
  target_id text not null,
  reported_user_id text references public.users (user_id) on delete set null,
  reason text not null,
  details text,
  snapshot text,
  status text not null default 'open' check (status in ('open', 'resolved', 'dismissed')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by text references public.users (user_id) on delete set null
);
create index if not exists content_reports_status_created_idx on public.content_reports (status, created_at desc);
alter table public.content_reports enable row level security;

drop policy if exists "users file reports as themselves" on public.content_reports;
create policy "users file reports as themselves" on public.content_reports
  for insert to authenticated with check (reporter_id = auth.uid()::text);

drop policy if exists "admins read reports" on public.content_reports;
create policy "admins read reports" on public.content_reports
  for select to authenticated using (public.is_admin());

drop policy if exists "admins update reports" on public.content_reports;
create policy "admins update reports" on public.content_reports
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- Admins can take reported reviews and comments down.
drop policy if exists "admins delete reviews" on public.reviews;
create policy "admins delete reviews" on public.reviews
  for delete to authenticated using (public.is_admin());

drop policy if exists "admins delete comments" on public.reviewcomment;
create policy "admins delete comments" on public.reviewcomment
  for delete to authenticated using (public.is_admin());
