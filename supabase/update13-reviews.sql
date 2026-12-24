-- تقييمات العملاء (إضافة جديدة فقط، لا تعدل أي جدول موجود)
create table if not exists public.reviews (
  code text primary key,
  stars int not null check (
    stars between 1
    and 5
  ),
  comment text check (char_length(comment) <= 500),
  created_at timestamptz not null default now()
);

alter table
  public.reviews enable row level security;

drop policy if exists reviews_owner on public.reviews;

create policy reviews_owner on public.reviews for
select
  to authenticated using (public.is_admin());

grant
select
  on public.reviews to authenticated;

create
or replace function public.submit_review(
  p_code text,
  p_phone text,
  p_stars int,
  p_comment text
) returns boolean language plpgsql security definer
set
  search_path = public as $ $ begin if not exists (
    select
      1
    from
      public.track_request(p_code, p_phone) t
    where
      t.status = 'done'
  ) then return false;

end if;

insert into
  public.reviews (code, stars, comment)
values
  (
    upper(trim(p_code)),
    p_stars,
    left(p_comment, 500)
  ) on conflict (code) do
update
set
  stars = excluded.stars,
  comment = excluded.comment;

return true;

end $ $;

grant execute on function public.submit_review(text, text, int, text) to anon,
authenticated;