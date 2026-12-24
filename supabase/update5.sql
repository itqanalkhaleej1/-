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