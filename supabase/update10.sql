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