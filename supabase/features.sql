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