create table if not exists public.request_photos (
  code text primary key,
  data text not null check (char_length(data) <= 500000 and data like 'data:image/jpeg;base64,%'),
  created_at timestamptz not null default now());
alter table public.request_photos enable row level security;
drop policy if exists photos_admin on public.request_photos;
create policy photos_admin on public.request_photos for select to authenticated using (public.is_admin());
grant select on public.request_photos to authenticated;
-- الصورة تتقبل بس لطلب اتعمل من ربع ساعة وبنفس الجوال
create or replace function public.add_request_photo(p_code text, p_phone text, p_data text)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.requests where code = p_code and phone = p_phone
    and created_at > now() - interval '15 minutes') then return false; end if;
  insert into public.request_photos (code, data) values (p_code, p_data) on conflict (code) do nothing;
  return true;
end $$;
grant execute on function public.add_request_photo(text, text, text) to anon, authenticated;
