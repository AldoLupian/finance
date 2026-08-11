-- ============================================================================
-- Harden functions per Supabase security advisor findings after the initial
-- migration:
--   1. function_search_path_mutable — every function below now pins
--      search_path explicitly, closing the search_path hijacking vector
--      (a malicious schema earlier in a caller's search_path could
--      otherwise shadow an unqualified identifier).
--   2. anon/authenticated_security_definer_function_executable —
--      handle_new_user/handle_user_email_update are SECURITY DEFINER
--      trigger functions only ever meant to fire from the auth.users
--      triggers. Postgres' `returns trigger` pseudo-type already stops them
--      from being invoked as ordinary functions (so the RPC exposure the
--      advisor flagged wasn't actually callable), but PostgREST still lists
--      every public-schema function as a potential RPC endpoint by default.
--      Revoking EXECUTE from anon/authenticated removes that surface
--      entirely instead of relying on the trigger-only return type as the
--      only backstop.
-- ============================================================================

alter function public.set_updated_at() set search_path = public;
alter function public.check_bank_statement_owner() set search_path = public;
alter function public.check_transaction_owner() set search_path = public;
alter function public.check_tax_review_owner() set search_path = public;
alter function public.set_tax_calculation_version() set search_path = public;
alter function public.supersede_previous_tax_calculations() set search_path = public;
alter function public.prevent_tax_calculation_mutation() set search_path = public;
alter function public.handle_new_user() set search_path = public;
alter function public.handle_user_email_update() set search_path = public;

revoke execute on function public.handle_new_user() from anon, authenticated;
revoke execute on function public.handle_user_email_update() from anon, authenticated;
revoke execute on function public.set_updated_at() from anon, authenticated;
revoke execute on function public.check_bank_statement_owner() from anon, authenticated;
revoke execute on function public.check_transaction_owner() from anon, authenticated;
revoke execute on function public.check_tax_review_owner() from anon, authenticated;
revoke execute on function public.set_tax_calculation_version() from anon, authenticated;
revoke execute on function public.supersede_previous_tax_calculations() from anon, authenticated;
revoke execute on function public.prevent_tax_calculation_mutation() from anon, authenticated;
