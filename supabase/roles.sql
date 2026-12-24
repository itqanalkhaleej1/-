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