-- صلاحيات الفريق. شغّله مرة واحدة بعد setup.sql و upgrade.sql (آمن لو اتكرر)
-- الحسابات المضافة حالياً بتفضل "أدمن أساسي"، وأي حساب جديد بيبقى "مشاهد"
alter table public.admins add column if not exists role text not null default 'owner' check (role in ('owner','viewer'));
alter table public.admins alter column role set default 'viewer';

-- كل سياسات الإضافة والتعديل والمسح بتعتمد على is_admin، فبقت للأدمن الأساسي بس
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.admins where user_id = auth.uid() and role = 'owner') $$;

create or replace function public.my_role() returns text
language sql stable security definer set search_path = public as
$$ select role from public.admins where user_id = auth.uid() $$;

-- المشاهد يقرا الطلبات بس
drop policy if exists req_select on public.requests;
create policy req_select on public.requests for select to authenticated
  using (public.my_role() is not null);

create or replace function public.list_members()
returns table (user_id uuid, email text, role text)
language sql stable security definer set search_path = public as
$$ select a.user_id, u.email::text, a.role from public.admins a join auth.users u on u.id = a.user_id
   where public.is_admin() order by a.role, u.email $$;

create or replace function public.add_viewer(p_email text) returns boolean
language plpgsql security definer set search_path = public as $$
declare uid uuid;
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  select id into uid from auth.users where lower(email) = lower(trim(p_email));
  if uid is null then return false; end if;
  insert into admins (user_id, role) values (uid, 'viewer') on conflict (user_id) do nothing;
  return true;
end $$;

create or replace function public.remove_viewer(p_id uuid) returns void
language sql security definer set search_path = public as
$$ delete from public.admins where user_id = p_id and role = 'viewer' and public.is_admin() $$;

revoke all on function public.my_role(), public.list_members(), public.add_viewer(text), public.remove_viewer(uuid) from public;
grant execute on function public.my_role() to anon, authenticated;
grant execute on function public.list_members(), public.add_viewer(text), public.remove_viewer(uuid) to authenticated;
