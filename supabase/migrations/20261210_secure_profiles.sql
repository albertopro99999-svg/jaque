-- JAQUE Cloud security hardening
-- Authenticated users may create a profile and edit only its public username.
-- Elo, Jaqwinn and result counters are server-managed and cannot be set by the browser.
revoke insert, update on public.profiles from authenticated;
grant insert (id, username) on public.profiles to authenticated;
grant update (username) on public.profiles to authenticated;
