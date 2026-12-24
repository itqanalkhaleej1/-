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