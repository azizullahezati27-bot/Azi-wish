-- AZi voice comments migration
-- Run once in Supabase Dashboard > SQL Editor.
alter table public.comments add column if not exists audio_path text;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values (
  'aziwish-comment-audio',
  'aziwish-comment-audio',
  false,
  10485760,
  array['audio/webm','audio/ogg','audio/mp4','audio/mpeg']
)
on conflict (id) do update
set public=false,
    file_size_limit=10485760,
    allowed_mime_types=excluded.allowed_mime_types;

drop policy if exists "AZi comment audio upload own folder" on storage.objects;
create policy "AZi comment audio upload own folder"
on storage.objects for insert to authenticated
with check (
  bucket_id='aziwish-comment-audio'
  and (storage.foldername(name))[1]=(select auth.uid())::text
);

drop policy if exists "AZi comment audio read signed-in" on storage.objects;
create policy "AZi comment audio read signed-in"
on storage.objects for select to authenticated
using (bucket_id='aziwish-comment-audio');

drop policy if exists "AZi comment audio delete own folder" on storage.objects;
create policy "AZi comment audio delete own folder"
on storage.objects for delete to authenticated
using (
  bucket_id='aziwish-comment-audio'
  and (storage.foldername(name))[1]=(select auth.uid())::text
);
