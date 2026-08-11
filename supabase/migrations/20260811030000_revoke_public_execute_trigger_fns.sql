-- ============================================================================
-- Follow-up to 20260811010000_harden_functions.sql.
--
-- Revoking EXECUTE from anon/authenticated alone didn't clear the
-- SECURITY DEFINER RPC-exposure advisor warnings: Postgres grants EXECUTE to
-- PUBLIC by default when a function is created, and that implicit PUBLIC
-- grant still covers anon/authenticated regardless of the earlier explicit
-- per-role revoke. Revoking from PUBLIC removes the privilege for everyone
-- except the function owner, which is what's actually needed here — these
-- are trigger functions, and trigger invocation doesn't check EXECUTE
-- privilege on the invoking role.
-- ============================================================================

revoke execute on function public.handle_new_user() from public;
revoke execute on function public.handle_user_email_update() from public;
revoke execute on function public.set_updated_at() from public;
revoke execute on function public.check_bank_statement_owner() from public;
revoke execute on function public.check_transaction_owner() from public;
revoke execute on function public.check_tax_review_owner() from public;
revoke execute on function public.set_tax_calculation_version() from public;
revoke execute on function public.supersede_previous_tax_calculations() from public;
revoke execute on function public.prevent_tax_calculation_mutation() from public;
