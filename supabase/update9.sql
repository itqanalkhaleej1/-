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