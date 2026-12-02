-- Explicit grants keep behavior independent of a project's default privileges.
grant usage on schema public to authenticated, service_role;
grant select on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;
revoke insert, update, delete on all tables in schema public from anon, authenticated;
