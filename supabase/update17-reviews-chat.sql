-- عرض التقييمات للزوار (بعد موافقتك) + حد استخدام للمساعد
alter table public.reviews add column if not exists approved boolean not null default false;

drop policy if exists reviews_owner_update on public.reviews;
create policy reviews_owner_update on public.reviews for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
grant update (approved) on public.reviews to authenticated;

-- لو العميل عدّل تقييمه يرجع للمراجعة
create or replace function public.reset_review() returns trigger language plpgsql as $$
begin
  if new.stars is distinct from old.stars or new.comment is distinct from old.comment then
    new.approved := false;
  end if;
  return new;
end $$;
drop trigger if exists reviews_reset on public.reviews;
create trigger reviews_reset before update on public.reviews for each row execute function public.reset_review();

-- من غير اسم ولا جوال ولا رقم متابعة
create or replace function public.public_reviews(p_limit int default 100)
returns table (stars int, comment text, service text, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select v.stars, v.comment, q.service, v.created_at
  from public.reviews v left join public.requests q on upper(q.code) = v.code
  where v.approved order by v.created_at desc limit least(greatest(p_limit, 1), 100)
$$;
grant execute on function public.public_reviews(int) to anon, authenticated;

create table if not exists public.chat_usage (
  ip text, day date default current_date, hits int not null default 1, primary key (ip, day));
alter table public.chat_usage enable row level security;
create or replace function public.chat_hit(p_ip text) returns int
language sql security definer set search_path = public as $$
  insert into public.chat_usage (ip) values (p_ip)
  on conflict (ip, day) do update set hits = chat_usage.hits + 1 returning hits
$$;
revoke execute on function public.chat_hit(text) from public, anon, authenticated;
grant execute on function public.chat_hit(text) to service_role;
