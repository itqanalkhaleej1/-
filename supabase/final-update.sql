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