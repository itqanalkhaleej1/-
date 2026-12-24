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