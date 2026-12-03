-- Editing reviews: remember when a review was last edited, and let people edit their own.
-- Safe to run more than once.
alter table public.reviews add column if not exists updated_at timestamptz;

drop policy if exists "users edit their own reviews" on public.reviews;
create policy "users edit their own reviews" on public.reviews
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
