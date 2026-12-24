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