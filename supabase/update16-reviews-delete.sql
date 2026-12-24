-- يسمح لصاحب الموقع (owner) بس إنه يمسح التقييمات
drop policy if exists reviews_owner_delete on public.reviews;

create policy reviews_owner_delete on public.reviews for delete to authenticated using (public.is_admin());

grant delete on public.reviews to authenticated;