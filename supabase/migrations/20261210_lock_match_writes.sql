-- JAQUE Cloud: lock match history writes until server-side verification exists.
-- Browsers may read their own history, but cannot create or alter match records.
-- A future trusted Edge Function can write using its server-side service role.

revoke insert, update, delete on public.matches from anon, authenticated;
grant select on public.matches to authenticated;
