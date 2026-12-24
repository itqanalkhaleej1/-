create table if not exists public.chat_ratings (
  id bigint generated always as identity primary key,
  stars int not null check (stars between 1 and 5),
  created_at timestamptz not null default now());
alter table public.chat_ratings enable row level security;
drop policy if exists chat_ratings_add on public.chat_ratings;
create policy chat_ratings_add on public.chat_ratings for insert to anon, authenticated with check (true);
drop policy if exists chat_ratings_read on public.chat_ratings;
create policy chat_ratings_read on public.chat_ratings for select to authenticated using (public.is_admin());
grant insert on public.chat_ratings to anon, authenticated;
grant select on public.chat_ratings to authenticated;
