-- Restrict private one-to-one call signaling to conversation members and reject blocked pairs.
drop policy if exists "AZi call channel membership required" on realtime.messages;
create policy "AZi call channel membership required"
on realtime.messages as restrictive
for select to authenticated
using (
 case when extension='broadcast' and realtime.topic() ~ '^azi-call:[0-9a-fA-F-]{36}$'
 then exists (
  select 1 from public.direct_conversations c
  where c.id::text=split_part(realtime.topic(),':',2)
   and (select auth.uid()) in (c.user_a,c.user_b)
   and not private.azi_pair_is_blocked(c.user_a,c.user_b)
 ) else true end
);
drop policy if exists "AZi call channel sender membership required" on realtime.messages;
create policy "AZi call channel sender membership required"
on realtime.messages as restrictive
for insert to authenticated
with check (
 case when extension='broadcast' and realtime.topic() ~ '^azi-call:[0-9a-fA-F-]{36}$'
 then exists (
  select 1 from public.direct_conversations c
  where c.id::text=split_part(realtime.topic(),':',2)
   and (select auth.uid()) in (c.user_a,c.user_b)
   and not private.azi_pair_is_blocked(c.user_a,c.user_b)
 ) else true end
);
