-- Storage remove() first selects the objects, so without a select policy an admin delete
-- silently removed nothing and left orphan files. Public URLs do not need this policy.
create policy "admin lists product images" on storage.objects for select to authenticated
  using (bucket_id = 'product-images' and public.is_admin());
