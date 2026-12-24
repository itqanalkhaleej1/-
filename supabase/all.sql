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

-- تحديث لوحة التحكم: شغّله مرة واحدة في SQL Editor بعد setup.sql (آمن لو اتكرر)
alter table
  public.requests
add
  column if not exists appointment timestamptz;

alter table
  public.requests
add
  column if not exists price numeric(10, 2) check (price >= 0);

alter table
  public.requests drop constraint if exists requests_source_check;

alter table
  public.requests
add
  constraint requests_source_check check (source in ('form', 'assistant', 'manual'));

grant
update
  (status, notes, appointment, price) on public.requests to authenticated;

-- الطلب اليدوي للأدمن بس
drop policy if exists req_insert on public.requests;

create policy req_insert on public.requests for
insert
  to anon,
  authenticated with check (
    status = 'new'
    and (
      source <> 'manual'
      or public.is_admin()
    )
  );

create
or replace function public.requests_limit() returns trigger language plpgsql security definer
set
  search_path = public as $ $ begin if public.is_admin() then return new;

end if;

if (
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

-- إعدادات سرية (مش بتظهر للزوار)
create table if not exists public.private_settings (key text primary key, value jsonb not null);

alter table
  public.private_settings enable row level security;

revoke all on public.private_settings
from
  anon,
  authenticated;

grant
select
,
insert
,
update
  on public.private_settings to authenticated;

drop policy if exists private_admin on public.private_settings;

create policy private_admin on public.private_settings for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- تنبيه تليجرام
create extension if not exists pg_net;

create
or replace function public.send_telegram(msg text) returns boolean language plpgsql security definer
set
  search_path = public as $ $ declare cfg jsonb;

begin
select
  value into cfg
from
  private_settings
where
  key = 'telegram';

if coalesce(cfg ->> 'token', '') !~ '^[0-9]+:[A-Za-z0-9_-]+$'
or coalesce(cfg ->> 'chat', '') = '' then return false;

end if;

perform net.http_post(
  url := 'https://api.telegram.org/bot' || (cfg ->> 'token') || '/sendMessage',
  body := jsonb_build_object('chat_id', cfg ->> 'chat', 'text', msg)
);

return true;

end $ $;

revoke all on function public.send_telegram(text)
from
  public,
  anon,
  authenticated;

create
or replace function public.test_telegram() returns boolean language plpgsql security definer
set
  search_path = public as $ $ begin if not public.is_admin() then return false;

end if;

return public.send_telegram('✅ تنبيهات الموقع شغالة');

end $ $;

revoke all on function public.test_telegram()
from
  public,
  anon;

grant execute on function public.test_telegram() to authenticated;

create
or replace function public.requests_notify() returns trigger language plpgsql security definer
set
  search_path = public as $ $ begin if new.source <> 'manual' then perform public.send_telegram(
    concat_ws(
      E '\n',
      '🔔 طلب جديد من الموقع',
      'الاسم: ' || new.name,
      'الجوال: ' || new.phone,
      'المدينة: ' || new.city,
      'الخدمة: ' || new.service,
      'التفاصيل: ' || left(new.details, 500),
      new.location_url
    )
  );

end if;

return new;

exception
when others then return new;

-- فشل التنبيه مايضيعش الطلب
end $ $;

drop trigger if exists requests_notify on public.requests;

create trigger requests_notify
after
insert
  on public.requests for each row execute function public.requests_notify();

-- متابعة الطلب من العميل
alter table
  public.requests
add
  column if not exists code text check (code ~ '^[A-Z0-9]{6}$');

alter table
  public.requests
add
  column if not exists reply text check (char_length(reply) <= 500);

alter table
  public.requests drop constraint if exists requests_status_check;

alter table
  public.requests
add
  constraint requests_status_check check (
    status in (
      'new',
      'accepted',
      'contacted',
      'in_progress',
      'done',
      'rejected',
      'cancelled'
    )
  );

grant
insert
  (code) on public.requests to anon,
  authenticated;

grant
update
  (reply) on public.requests to authenticated;

-- العميل لازم يعرف رقم المتابعة + رقم الجوال، وبيشوف الحقول دي بس (مش ملاحظاتك الداخلية)
create
or replace function public.track_request(p_code text, p_phone text) returns table (
  created_at timestamptz,
  service text,
  status text,
  appointment timestamptz,
  reply text
) language sql stable security definer
set
  search_path = public as $ $
select
  r.created_at,
  r.service,
  r.status,
  r.appointment,
  r.reply
from
  requests r
where
  r.code = upper(trim(p_code))
  and right(regexp_replace(r.phone, '\D', '', 'g'), 9) = right(regexp_replace(p_phone, '\D', '', 'g'), 9)
  and char_length(regexp_replace(p_phone, '\D', '', 'g')) >= 7
limit
  1 $ $;

grant execute on function public.track_request(text, text) to anon,
authenticated;

-- صلاحيات الفريق. شغّله مرة واحدة بعد setup.sql و upgrade.sql (آمن لو اتكرر)
-- الحسابات المضافة حالياً بتفضل "أدمن أساسي"، وأي حساب جديد بيبقى "مشاهد"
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

-- كل سياسات الإضافة والتعديل والمسح بتعتمد على is_admin، فبقت للأدمن الأساسي بس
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

create
or replace function public.my_role() returns text language sql stable security definer
set
  search_path = public as $ $
select
  role
from
  public.admins
where
  user_id = auth.uid() $ $;

-- المشاهد يقرا الطلبات بس
drop policy if exists req_select on public.requests;

create policy req_select on public.requests for
select
  to authenticated using (public.my_role() is not null);

create
or replace function public.list_members() returns table (user_id uuid, email text, role text) language sql stable security definer
set
  search_path = public as $ $
select
  a.user_id,
  u.email :: text,
  a.role
from
  public.admins a
  join auth.users u on u.id = a.user_id
where
  public.is_admin()
order by
  a.role,
  u.email $ $;

create
or replace function public.add_viewer(p_email text) returns boolean language plpgsql security definer
set
  search_path = public as $ $ declare uid uuid;

begin if not public.is_admin() then raise exception 'forbidden';

end if;

select
  id into uid
from
  auth.users
where
  lower(email) = lower(trim(p_email));

if uid is null then return false;

end if;

insert into
  admins (user_id, role)
values
  (uid, 'viewer') on conflict (user_id) do nothing;

return true;

end $ $;

create
or replace function public.remove_viewer(p_id uuid) returns void language sql security definer
set
  search_path = public as $ $
delete from
  public.admins
where
  user_id = p_id
  and role = 'viewer'
  and public.is_admin() $ $;

revoke all on function public.my_role(),
public.list_members(),
public.add_viewer(text),
public.remove_viewer(uuid)
from
  public;

grant execute on function public.my_role() to anon,
authenticated;

grant execute on function public.list_members(),
public.add_viewer(text),
public.remove_viewer(uuid) to authenticated;

-- صلاحية "موظف": يشوف الطلبات ويقبل أو يرفض الجديد منها بس
alter table
  public.admins drop constraint if exists admins_role_check;

alter table
  public.admins
add
  constraint admins_role_check check (role in ('owner', 'staff', 'viewer'));

create
or replace function public.decide_request(p_id bigint, p_status text) returns boolean language plpgsql security definer
set
  search_path = public as $ $ begin if coalesce(public.my_role(), '') not in ('owner', 'staff')
  or p_status not in ('accepted', 'rejected') then raise exception 'forbidden';

end if;

update
  requests
set
  status = p_status
where
  id = p_id
  and status = 'new';

return found;

end $ $;

create
or replace function public.set_member(p_email text, p_role text) returns boolean language plpgsql security definer
set
  search_path = public as $ $ declare uid uuid;

begin if not public.is_admin()
or p_role not in ('staff', 'viewer') then raise exception 'forbidden';

end if;

select
  id into uid
from
  auth.users
where
  lower(email) = lower(trim(p_email));

if uid is null then return false;

end if;

insert into
  admins (user_id, role)
values
  (uid, p_role) on conflict (user_id) do
update
set
  role = excluded.role
where
  admins.role <> 'owner';

return true;

end $ $;

create
or replace function public.remove_viewer(p_id uuid) returns void language sql security definer
set
  search_path = public as $ $
delete from
  public.admins
where
  user_id = p_id
  and role <> 'owner'
  and public.is_admin() $ $;

revoke all on function public.decide_request(bigint, text),
public.set_member(text, text)
from
  public;

grant execute on function public.decide_request(bigint, text),
public.set_member(text, text) to authenticated;

-- صلاحيات مخصصة لكل شخص
alter table
  public.admins
add
  column if not exists perms text [] not null default '{}';

update
  public.admins
set
  perms = case
    role
    when 'staff' then array ['requests','decide']
    else array ['requests']
  end
where
  role <> 'owner'
  and perms = '{}';

create
or replace function public.has_perm(p text) returns boolean language sql stable security definer
set
  search_path = public as $ $
select
  exists (
    select
      1
    from
      admins
    where
      user_id = auth.uid()
      and (
        role = 'owner'
        or p = any(perms)
      )
  ) $ $;

create
or replace function public.my_perms() returns text [] language sql stable security definer
set
  search_path = public as $ $
select
  perms
from
  admins
where
  user_id = auth.uid() $ $;

drop policy if exists req_select on public.requests;

create policy req_select on public.requests for
select
  to authenticated using (public.has_perm('requests'));

drop policy if exists content_member_add on public.site_content;

create policy content_member_add on public.site_content for
insert
  to authenticated with check (
    public.has_perm(
      case
        key
        when 'galleryCategories' then 'gallery'
        else key
      end
    )
  );

drop policy if exists content_member_edit on public.site_content;

create policy content_member_edit on public.site_content for
update
  to authenticated using (
    public.has_perm(
      case
        key
        when 'galleryCategories' then 'gallery'
        else key
      end
    )
  ) with check (
    public.has_perm(
      case
        key
        when 'galleryCategories' then 'gallery'
        else key
      end
    )
  );

drop policy if exists media_member_add on storage.objects;

create policy media_member_add on storage.objects for
insert
  to authenticated with check (
    bucket_id = 'media'
    and (
      public.has_perm('services')
      or public.has_perm('gallery')
      or public.has_perm('beforeAfter')
      or public.has_perm('settings')
    )
  );

create
or replace function public.decide_request(p_id bigint, p_status text) returns boolean language plpgsql security definer
set
  search_path = public as $ $ begin if not public.has_perm('decide')
  or p_status not in ('accepted', 'rejected') then raise exception 'forbidden';

end if;

update
  requests
set
  status = p_status
where
  id = p_id
  and status = 'new';

return found;

end $ $;

create
or replace function public.set_perms(p_email text, p_perms text []) returns boolean language plpgsql security definer
set
  search_path = public as $ $ declare uid uuid;

begin if not public.is_admin() then raise exception 'forbidden';

end if;

select
  id into uid
from
  auth.users
where
  lower(email) = lower(trim(p_email));

if uid is null then return false;

end if;

insert into
  admins (user_id, role, perms)
values
  (uid, 'staff', p_perms) on conflict (user_id) do
update
set
  role = 'staff',
  perms = excluded.perms
where
  admins.role <> 'owner';

return true;

end $ $;

create
or replace function public.list_team() returns table (
  user_id uuid,
  email text,
  role text,
  perms text []
) language sql stable security definer
set
  search_path = public as $ $
select
  a.user_id,
  u.email :: text,
  a.role,
  a.perms
from
  admins a
  join auth.users u on u.id = a.user_id
where
  public.is_admin()
order by
  a.role,
  u.email $ $;

drop function if exists public.set_member(text, text),
public.add_viewer(text),
public.list_members();

revoke all on function public.set_perms(text, text []),
public.list_team(),
public.my_perms()
from
  public;

grant execute on function public.set_perms(text, text []),
public.list_team(),
public.my_perms() to authenticated;

grant execute on function public.has_perm(text) to anon,
authenticated;

-- الفواتير وسجل العمليات. شغّله بعد roles.sql (آمن لو اتكرر)
create table if not exists public.invoices (
  id bigint generated always as identity primary key,
  request_id bigint unique references public.requests(id) on delete
  set
    null,
    created_at timestamptz not null default now(),
    data jsonb not null
);

alter table
  public.invoices enable row level security;

revoke all on public.invoices
from
  anon,
  authenticated;

grant
select
,
insert
,
update
  on public.invoices to authenticated;

drop policy if exists inv_owner on public.invoices;

create policy inv_owner on public.invoices for all to authenticated using (public.is_admin()) with check (public.is_admin());

create table if not exists public.audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  email text,
  action text,
  tbl text,
  target text
);

alter table
  public.audit_log enable row level security;

revoke all on public.audit_log
from
  anon,
  authenticated;

grant
select
  on public.audit_log to authenticated;

drop policy if exists log_owner on public.audit_log;

create policy log_owner on public.audit_log for
select
  to authenticated using (public.is_admin());

create
or replace function public.write_log() returns trigger language plpgsql security definer
set
  search_path = public as $ $ declare r jsonb := to_jsonb(
    case
      when tg_op = 'DELETE' then old
      else new
    end
  );

begin if auth.uid() is not null then
insert into
  audit_log (email, action, tbl, target)
values
  (
    (
      select
        email
      from
        auth.users
      where
        id = auth.uid()
    ),
    tg_op,
    tg_table_name,
    concat_ws(
      ' - ',
      r ->> 'name',
      r ->> 'key',
      r ->> 'status',
      r ->> 'request_id'
    )
  );

end if;

return null;

end $ $;

do $ $ declare t text;

begin foreach t in array array ['requests','site_content','admins','invoices'] loop execute format(
  'drop trigger if exists write_log on public.%I',
  t
);

execute format(
  'create trigger write_log after insert or update or delete on public.%I for each row execute function public.write_log()',
  t
);

end loop;

end $ $;

-- مسح الفواتير وتصفير البيانات التجريبية (للأدمن الأساسي بس)
grant delete on public.invoices to authenticated;

create
or replace function public.reset_data(
  p_requests boolean,
  p_invoices boolean,
  p_log boolean
) returns boolean language plpgsql security definer
set
  search_path = public as $ $ begin if not public.is_admin() then raise exception 'forbidden';

end if;

if p_invoices then truncate public.invoices restart identity;

end if;

if p_requests then
delete from
  public.requests
where
  true;

end if;

if p_log then truncate public.audit_log restart identity;

end if;

return true;

end $ $;

revoke all on function public.reset_data(boolean, boolean, boolean)
from
  public,
  anon;

grant execute on function public.reset_data(boolean, boolean, boolean) to authenticated;

-- صلاحية "work": كل شغل الطلبات والفواتير، من غير تعديل الموقع. شغّله بعد update5.sql
drop policy if exists req_work_add on public.requests;

create policy req_work_add on public.requests for
insert
  to authenticated with check (
    status = 'new'
    and public.has_perm('work')
  );

drop policy if exists req_work_edit on public.requests;

create policy req_work_edit on public.requests for
update
  to authenticated using (public.has_perm('work')) with check (public.has_perm('work'));

drop policy if exists req_work_del on public.requests;

create policy req_work_del on public.requests for delete to authenticated using (public.has_perm('work'));

drop policy if exists inv_work on public.invoices;

create policy inv_work on public.invoices for all to authenticated using (public.has_perm('work')) with check (public.has_perm('work'));

-- التحقق من الفاتورة بالـ QR. شغّله بعد update6.sql
alter table
  public.invoices
add
  column if not exists token uuid not null default gen_random_uuid();

create unique index if not exists invoices_token on public.invoices(token);

-- الزائر يشوف فاتورة واحدة بس، ولازم يكون معاه الكود السري اللي جوه الـ QR
create
or replace function public.verify_invoice(p_token uuid) returns table (
  id bigint,
  created_at timestamptz,
  name text,
  items jsonb,
  discount text
) language sql stable security definer
set
  search_path = public as $ $
select
  i.id,
  i.created_at,
  i.data ->> 'name',
  i.data -> 'items',
  i.data ->> 'discount'
from
  invoices i
where
  i.token = p_token $ $;

grant execute on function public.verify_invoice(uuid) to anon,
authenticated;

-- كل اللي شغالين معاك: كل شغل الطلبات والفواتير، ومن غير أي تعديل في الموقع
update
  public.admins
set
  role = 'staff',
  perms = array ['requests','decide','work']
where
  role <> 'owner';

-- العميل يوصل لفاتورته برقم المتابعة + الجوال، بعد ما الطلب يخلص. شغّله بعد final-update.sql
create
or replace function public.track_invoice(p_code text, p_phone text) returns uuid language sql stable security definer
set
  search_path = public as $ $
select
  i.token
from
  requests r
  join invoices i on i.request_id = r.id
where
  r.status = 'done'
  and r.code = upper(trim(p_code))
  and right(regexp_replace(r.phone, '\D', '', 'g'), 9) = right(regexp_replace(p_phone, '\D', '', 'g'), 9)
  and char_length(regexp_replace(p_phone, '\D', '', 'g')) >= 7
limit
  1 $ $;

grant execute on function public.track_invoice(text, text) to anon,
authenticated;

-- اسم الفني في صفحة الفاتورة
create
or replace function public.verify_tech(p_token uuid) returns text language sql stable security definer
set
  search_path = public as $ $
select
  data ->> 'tech'
from
  invoices
where
  token = p_token $ $;

grant execute on function public.verify_tech(uuid) to anon,
authenticated;