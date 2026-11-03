-- public.rls_auto_enable() is the event-trigger function behind the project's
-- "enable RLS automatically" setting. Being SECURITY DEFINER in the exposed
-- public schema, the advisor flags that anon/authenticated could reach it at
-- /rest/v1/rpc/rls_auto_enable. Only the event trigger needs it; trigger
-- firing does not check EXECUTE, so revoking it from API roles is safe.
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
