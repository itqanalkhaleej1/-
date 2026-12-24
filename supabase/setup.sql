-- إتقان الخليج: قاعدة البيانات والصلاحيات
-- الصق الملف كله في Supabase > SQL Editor ثم Run (آمن لو شغلته أكتر من مرة)
-- 1) المديرين: أي حساب مش هنا مالوش أي صلاحية حتى لو سجّل دخول
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

alter table
  public.admins
add
  column if not exists role text not null default 'owner' check (role in ('owner', 'viewer'));

alter table
  public.admins
alter column
  role
set
  default 'viewer';

alter table
  public.admins enable row level security;

revoke all on public.admins
from
  anon,
  authenticated;

create
or replace function public.is_admin() returns boolean language sql stable security definer
set
  search_path = public as $ $
select
  exists (
    select
      1
    from
      public.admins
    where
      user_id = auth.uid()
      and role = 'owner'
  ) $ $;

grant execute on function public.is_admin() to anon,
authenticated;

-- 2) محتوى الموقع
create table if not exists public.site_content (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

alter table
  public.site_content enable row level security;

drop policy if exists content_read on public.site_content;

create policy content_read on public.site_content for
select
  using (true);

drop policy if exists content_admin on public.site_content;

create policy content_admin on public.site_content for all to authenticated using (public.is_admin()) with check (public.is_admin());

grant
select
  on public.site_content to anon,
  authenticated;

grant
insert
,
update
,
  delete on public.site_content to authenticated;

-- 3) الطلبات
create table if not exists public.requests (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  source text not null default 'form' check (source in ('form', 'assistant')),
  page text check (char_length(page) <= 100),
  name text not null check (
    char_length(name) between 2
    and 80
  ),
  phone text not null check (
    char_length(phone) between 7
    and 25
  ),
  city text check (char_length(city) <= 160),
  service text check (char_length(service) <= 120),
  place text check (char_length(place) <= 80),
  priority text check (char_length(priority) <= 60),
  details text check (char_length(details) <= 2000),
  location_url text check (
    location_url is null
    or location_url ~ '^https://www\.google\.com/maps\?q=[-0-9.,]+$'
  ),
  status text not null default 'new' check (
    status in (
      'new',
      'contacted',
      'in_progress',
      'done',
      'cancelled'
    )
  ),
  notes text
);

alter table
  public.requests enable row level security;

revoke all on public.requests
from
  anon,
  authenticated;

-- الزائر يقدر يبعت بس: مايقراش، ومايحددش الحالة أو الملاحظات
grant
insert
  (
    source,
    page,
    name,
    phone,
    city,
    service,
    place,
    priority,
    details,
    location_url
  ) on public.requests to anon,
  authenticated;

grant
select
,
  delete on public.requests to authenticated;

grant
update
  (status, notes) on public.requests to authenticated;

drop policy if exists req_insert on public.requests;

create policy req_insert on public.requests for
insert
  to anon,
  authenticated with check (status = 'new');

drop policy if exists req_select on public.requests;

create policy req_select on public.requests for
select
  to authenticated using (public.is_admin());

drop policy if exists req_update on public.requests;

create policy req_update on public.requests for
update
  to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists req_delete on public.requests;

create policy req_delete on public.requests for delete to authenticated using (public.is_admin());

-- حماية بسيطة من الإغراق: 3 طلبات لنفس الرقم كل 10 دقايق، و100 طلب إجمالي في الساعة
create
or replace function public.requests_limit() returns trigger language plpgsql security definer
set
  search_path = public as $ $ begin if (
    select
      count(*)
    from
      requests
    where
      phone = new.phone
      and created_at > now() - interval '10 minutes'
  ) >= 3
  or (
    select
      count(*)
    from
      requests
    where
      created_at > now() - interval '1 hour'
  ) >= 100 then raise exception 'too_many_requests';

end if;

return new;

end $ $;

drop trigger if exists requests_limit on public.requests;

create trigger requests_limit before
insert
  on public.requests for each row execute function public.requests_limit();

-- 4) رفع الصور والفيديوهات
insert into
  storage.buckets (id, name, public)
values
  ('media', 'media', true) on conflict (id) do nothing;

drop policy if exists media_admin on storage.objects;

create policy media_admin on storage.objects for all to authenticated using (
  bucket_id = 'media'
  and public.is_admin()
) with check (
  bucket_id = 'media'
  and public.is_admin()
);