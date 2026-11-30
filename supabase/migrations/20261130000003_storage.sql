-- =============================================================================
-- Private storage for user documents.
-- Objects are stored at <user_id>/<random>.<ext>. Only the owner can read, write
-- or delete objects in their own folder. The bucket is private, so there are no
-- public URLs; the app serves short-lived signed URLs after a server-side check.
-- =============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'user-documents',
  'user-documents',
  false,
  10485760, -- 10 MB
  array['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/heic']
)
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy "user-documents: owner can read"
  on storage.objects for select to authenticated
  using (bucket_id = 'user-documents' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "user-documents: owner can upload"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'user-documents' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "user-documents: owner can update"
  on storage.objects for update to authenticated
  using (bucket_id = 'user-documents' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'user-documents' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "user-documents: owner can delete"
  on storage.objects for delete to authenticated
  using (bucket_id = 'user-documents' and (storage.foldername(name))[1] = (select auth.uid())::text);
