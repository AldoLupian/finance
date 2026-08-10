-- ============================================================================
-- Finanzas — initial schema
--
-- Design summary
--   auth.users -> profiles -> banks -> bank_statements -> transactions
--   auth.users -> profiles -> tax_profiles
--   auth.users -> profiles -> tax_calculations
--   transactions -> tax_transaction_reviews
--   profiles -> categories (categories may also be global defaults, user_id null)
--   profiles -> audit_logs
--
-- Every user-owned table has row level security enabled. Policies key off
-- auth.uid(). Cross-table references (bank_id, statement_id, category_id,
-- transaction_id) are additionally checked by BEFORE INSERT/UPDATE triggers
-- so a row can never be created that points at a parent owned by a
-- different user, even though RLS alone would already stop that user from
-- reading it back.
--
-- Deliberate deviations from "every user table gets full SELECT/INSERT/
-- UPDATE/DELETE for its owner":
--   - audit_logs: SELECT + INSERT only. An audit log a user can edit or
--     delete is not an audit log — allowing that would defeat the whole
--     purpose of the table. Writes happen from the app on the user's own
--     behalf (or from a backend/service role for system-generated events).
--   - tax_rules: not a user-owned table (no user_id) — it's shared,
--     versioned configuration. Authenticated users get read-only access;
--     writes are expected from a trusted backend (service role / Edge
--     Function), matching "las reglas deben poder actualizarse sin
--     modificar la estructura principal de la aplicación".
--   - tax_calculations: full CRUD is granted per spec, but a trigger blocks
--     mutation of the financial fields after creation (only `status` may
--     change). Reproducibility requires history; DELETE is still allowed
--     because it is the user's own data and they may want to discard a
--     draft/erroneous run — historical `final`/`superseded` rows are simply
--     immutable in content, not undeletable.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Extensions
-- ----------------------------------------------------------------------------
create extension if not exists pgcrypto with schema extensions;

-- ----------------------------------------------------------------------------
-- Enum types
-- ----------------------------------------------------------------------------
create type public.bank_account_type as enum ('debit', 'credit', 'investment', 'savings', 'other');

create type public.document_processing_status as enum ('uploaded', 'processing', 'processed', 'error', 'needs_review');

create type public.transaction_type as enum ('income', 'expense', 'transfer', 'refund', 'fee', 'payment', 'withdrawal', 'other');

create type public.tax_classification as enum (
  'taxable_income',
  'potentially_exempt_income',
  'non_taxable_movement',
  'own_account_transfer',
  'potentially_deductible_expense',
  'non_deductible_expense',
  'iva_related',
  'requires_review',
  'not_applicable'
);

create type public.category_type as enum ('income', 'expense');

create type public.tax_calculation_status as enum ('draft', 'final', 'superseded');

create type public.tax_review_status as enum ('pending', 'confirmed', 'rejected', 'needs_more_info');

-- ----------------------------------------------------------------------------
-- profiles
-- ----------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_email_unique unique (email)
);

comment on table public.profiles is 'One row per auth.users id. Created automatically by handle_new_user().';

-- ----------------------------------------------------------------------------
-- categories
-- user_id is null for system default categories (readable by everyone,
-- writable by no one from the client).
-- ----------------------------------------------------------------------------
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete cascade,
  name text not null,
  type public.category_type not null,
  parent_id uuid references public.categories (id) on delete set null,
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint categories_default_has_no_owner check (not is_default or user_id is null),
  constraint categories_name_not_blank check (char_length(btrim(name)) > 0)
);

-- Partial unique indexes: name+type must be unique within "no owner"
-- (defaults) and, separately, unique per user for their own categories.
create unique index categories_default_unique on public.categories (name, type) where user_id is null;
create unique index categories_user_unique on public.categories (user_id, name, type) where user_id is not null;

-- ----------------------------------------------------------------------------
-- banks
-- ----------------------------------------------------------------------------
create table public.banks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  alias text,
  account_type public.bank_account_type not null default 'debit',
  last_four_digits text,
  currency text not null default 'MXN',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint banks_last_four_digits_format check (last_four_digits is null or last_four_digits ~ '^[0-9]{4}$'),
  constraint banks_name_not_blank check (char_length(btrim(name)) > 0)
);

comment on column public.banks.is_active is 'Deactivating a bank stops missing-statement alerts; history (statements, transactions) is preserved, never deleted by deactivation.';

-- ----------------------------------------------------------------------------
-- bank_statements
-- ----------------------------------------------------------------------------
create table public.bank_statements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  bank_id uuid not null references public.banks (id) on delete cascade,
  statement_year integer not null check (statement_year between 2000 and 2100),
  statement_month integer not null check (statement_month between 1 and 12),
  period_start date,
  period_end date,
  file_name text not null,
  file_path text not null,
  file_type text not null check (file_type in ('pdf', 'csv', 'xlsx', 'xls')),
  file_size bigint check (file_size is null or file_size > 0),
  document_hash text,
  processing_status public.document_processing_status not null default 'uploaded',
  processing_error text check (processing_error is null or char_length(processing_error) <= 2000),
  uploaded_at timestamptz not null default now(),
  processed_at timestamptz,
  created_at timestamptz not null default now(),
  constraint bank_statements_period_valid check (period_end is null or period_start is null or period_end >= period_start),
  -- One statement per bank+year+month. The app must ask the user to
  -- confirm before *replacing* an existing row (update file_path/file_name,
  -- reset processing_status, delete the old row's transactions) rather than
  -- inserting a second one, which this constraint would reject anyway.
  constraint bank_statements_period_unique unique (bank_id, statement_year, statement_month)
);

-- Detects re-uploading the exact same file (independent of the period-dedup above).
create unique index bank_statements_hash_unique on public.bank_statements (bank_id, document_hash) where document_hash is not null;

comment on column public.bank_statements.file_path is 'Path inside the bank-statements Storage bucket, e.g. {user_id}/{bank_id}/{year}/{month}/statement.pdf. The file itself is never stored in Postgres.';
comment on column public.bank_statements.processing_error is 'Human-readable failure summary only — never raw document contents, account numbers, or credentials.';

-- ----------------------------------------------------------------------------
-- transactions
-- ----------------------------------------------------------------------------
create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  bank_id uuid not null references public.banks (id) on delete cascade,
  statement_id uuid not null references public.bank_statements (id) on delete cascade,
  transaction_date date not null,
  description text not null,
  original_description text not null,
  amount numeric(14, 2) not null,
  currency text not null default 'MXN',
  transaction_type public.transaction_type not null default 'other',
  category_id uuid references public.categories (id) on delete set null,
  tax_classification public.tax_classification not null default 'requires_review',
  is_income boolean not null default false,
  is_expense boolean not null default false,
  balance_after_transaction numeric(14, 2),
  reference text,
  external_id text,
  confidence_score numeric(4, 3) check (confidence_score is null or confidence_score between 0 and 1),
  row_hash text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint transactions_not_both_income_and_expense check (not (is_income and is_expense))
);

-- Idempotent re-processing: prefer the bank-provided external_id when
-- present; otherwise fall back to a hash of (statement_id, date,
-- description, amount, running index) computed by the extraction step.
create unique index transactions_statement_external_unique on public.transactions (statement_id, external_id) where external_id is not null;
create unique index transactions_statement_rowhash_unique on public.transactions (statement_id, row_hash);

comment on column public.transactions.original_description is 'Verbatim text from the statement — never overwritten, so re-classification can always be checked against the source.';
comment on column public.transactions.tax_classification is 'Independent from category_id: category_id drives the financial/budgeting view, tax_classification drives the tax module. A deposit is not assumed taxable income just because it is a deposit.';

-- ----------------------------------------------------------------------------
-- tax_profiles
-- ----------------------------------------------------------------------------
create table public.tax_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  rfc text not null check (rfc ~ '^[A-ZÑ&]{3,4}[0-9]{6}[A-Z0-9]{3}$'),
  tax_regime text,
  economic_activities jsonb not null default '[]'::jsonb,
  tax_obligations jsonb not null default '[]'::jsonb,
  document_path text,
  document_name text,
  document_hash text,
  issue_date date,
  uploaded_at timestamptz not null default now(),
  processed_at timestamptz,
  processing_status public.document_processing_status not null default 'uploaded',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index tax_profiles_user_hash_unique on public.tax_profiles (user_id, document_hash) where document_hash is not null;

comment on table public.tax_profiles is 'Constancia de Situación Fiscal uploads. document_path points into the private tax-documents Storage bucket; the file is never stored in Postgres.';

-- ----------------------------------------------------------------------------
-- tax_calculations
-- ----------------------------------------------------------------------------
create table public.tax_calculations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  tax_year integer not null check (tax_year between 2000 and 2100),
  tax_month integer check (tax_month between 1 and 12),
  tax_regime text not null,
  taxable_income numeric(14, 2) not null default 0,
  exempt_income numeric(14, 2) not null default 0,
  deductible_expenses numeric(14, 2) not null default 0,
  non_deductible_expenses numeric(14, 2) not null default 0,
  iva_transferred numeric(14, 2) not null default 0,
  iva_creditable numeric(14, 2) not null default 0,
  estimated_isr numeric(14, 2) not null default 0,
  estimated_iva numeric(14, 2) not null default 0,
  estimated_total_tax numeric(14, 2) not null default 0,
  calculation_version integer not null default 1,
  legal_framework_date date not null,
  status public.tax_calculation_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint tax_calculations_version_unique unique (user_id, tax_year, tax_month, tax_regime, calculation_version)
);

comment on column public.tax_calculations.calculation_version is 'Auto-assigned by set_tax_calculation_version(): next integer for this (user, year, month, regime) scope. Rows are content-immutable once created (see prevent_tax_calculation_mutation trigger) — a recalculation is a new version, not an edit.';
comment on column public.tax_calculations.legal_framework_date is 'The as-of date of the tax rules used, so a calculation can be reproduced against tax_rules history even after those rules change.';

-- ----------------------------------------------------------------------------
-- tax_transaction_reviews
-- ----------------------------------------------------------------------------
create table public.tax_transaction_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  transaction_id uuid not null references public.transactions (id) on delete cascade,
  reason text not null,
  user_classification public.tax_classification,
  system_classification public.tax_classification,
  review_status public.tax_review_status not null default 'pending',
  notes text,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  constraint tax_transaction_reviews_transaction_unique unique (transaction_id)
);

comment on table public.tax_transaction_reviews is 'One current review row per transaction — e.g. confirming a transfer is a family donation vs. a transfer between the user''s own accounts.';

-- ----------------------------------------------------------------------------
-- tax_rules (not user-owned — shared, versioned configuration)
-- ----------------------------------------------------------------------------
create table public.tax_rules (
  id uuid primary key default gen_random_uuid(),
  tax_type text not null,
  tax_year integer not null check (tax_year between 2000 and 2100),
  tax_regime text,
  rule_name text not null,
  rule_description text,
  parameters jsonb not null default '{}'::jsonb,
  source_reference text,
  effective_from date not null,
  effective_until date,
  version integer not null default 1,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint tax_rules_validity check (effective_until is null or effective_until >= effective_from)
);

comment on table public.tax_rules is 'Read-only to the app''s authenticated users. Managed by a trusted backend (service role / Edge Function), so legal changes ship as data, not deploys.';

-- ----------------------------------------------------------------------------
-- audit_logs
-- ----------------------------------------------------------------------------
create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

comment on table public.audit_logs is 'Append-only. metadata should hold identifiers and small contextual fields, not full financial records.';

-- ============================================================================
-- Functions & triggers
-- ============================================================================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at before update on public.profiles for each row execute function public.set_updated_at();
create trigger categories_set_updated_at before update on public.categories for each row execute function public.set_updated_at();
create trigger banks_set_updated_at before update on public.banks for each row execute function public.set_updated_at();
create trigger transactions_set_updated_at before update on public.transactions for each row execute function public.set_updated_at();
create trigger tax_profiles_set_updated_at before update on public.tax_profiles for each row execute function public.set_updated_at();
create trigger tax_calculations_set_updated_at before update on public.tax_calculations for each row execute function public.set_updated_at();

-- Auto-create a profile row whenever a new Supabase Auth user is created.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email)
  values (new.id, new.raw_user_meta_data ->> 'full_name', new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Keep profiles.email in sync if the auth user's email changes.
create or replace function public.handle_user_email_update()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  update public.profiles set email = new.email, updated_at = now() where id = new.id;
  return new;
end;
$$;

create trigger on_auth_user_email_updated
  after update of email on auth.users
  for each row execute function public.handle_user_email_update();

-- Ownership-consistency guards: RLS keeps other users from *reading* rows
-- that aren't theirs, but nothing stops a client from writing a row whose
-- user_id is their own while a foreign key (bank_id, statement_id,
-- category_id, transaction_id) points at a parent owned by someone else.
-- These triggers close that gap.
create or replace function public.check_bank_statement_owner()
returns trigger
language plpgsql
as $$
begin
  if not exists (select 1 from public.banks b where b.id = new.bank_id and b.user_id = new.user_id) then
    raise exception 'bank_id % does not belong to user_id %', new.bank_id, new.user_id;
  end if;
  return new;
end;
$$;

create trigger bank_statements_check_owner
  before insert or update on public.bank_statements
  for each row execute function public.check_bank_statement_owner();

create or replace function public.check_transaction_owner()
returns trigger
language plpgsql
as $$
begin
  if not exists (select 1 from public.banks b where b.id = new.bank_id and b.user_id = new.user_id) then
    raise exception 'bank_id % does not belong to user_id %', new.bank_id, new.user_id;
  end if;
  if not exists (
    select 1 from public.bank_statements s
    where s.id = new.statement_id and s.user_id = new.user_id and s.bank_id = new.bank_id
  ) then
    raise exception 'statement_id % does not belong to user_id %/bank_id %', new.statement_id, new.user_id, new.bank_id;
  end if;
  if new.category_id is not null and not exists (
    select 1 from public.categories c where c.id = new.category_id and (c.user_id = new.user_id or c.user_id is null)
  ) then
    raise exception 'category_id % is not accessible to user_id %', new.category_id, new.user_id;
  end if;
  return new;
end;
$$;

create trigger transactions_check_owner
  before insert or update on public.transactions
  for each row execute function public.check_transaction_owner();

create or replace function public.check_tax_review_owner()
returns trigger
language plpgsql
as $$
begin
  if not exists (select 1 from public.transactions t where t.id = new.transaction_id and t.user_id = new.user_id) then
    raise exception 'transaction_id % does not belong to user_id %', new.transaction_id, new.user_id;
  end if;
  return new;
end;
$$;

create trigger tax_transaction_reviews_check_owner
  before insert or update on public.tax_transaction_reviews
  for each row execute function public.check_tax_review_owner();

-- Auto-assign the next calculation_version for this (user, year, month, regime).
create or replace function public.set_tax_calculation_version()
returns trigger
language plpgsql
as $$
begin
  select coalesce(max(calculation_version), 0) + 1
  into new.calculation_version
  from public.tax_calculations
  where user_id = new.user_id
    and tax_year = new.tax_year
    and coalesce(tax_month, -1) = coalesce(new.tax_month, -1)
    and tax_regime = new.tax_regime;
  return new;
end;
$$;

create trigger tax_calculations_set_version
  before insert on public.tax_calculations
  for each row execute function public.set_tax_calculation_version();

-- When a new 'final' calculation lands for a scope, retire the previous final one.
create or replace function public.supersede_previous_tax_calculations()
returns trigger
language plpgsql
as $$
begin
  if new.status = 'final' then
    update public.tax_calculations
    set status = 'superseded'
    where user_id = new.user_id
      and tax_year = new.tax_year
      and coalesce(tax_month, -1) = coalesce(new.tax_month, -1)
      and tax_regime = new.tax_regime
      and status = 'final'
      and id <> new.id;
  end if;
  return new;
end;
$$;

create trigger tax_calculations_supersede
  after insert on public.tax_calculations
  for each row execute function public.supersede_previous_tax_calculations();

-- Tax calculations are content-immutable once created: only `status` (and
-- updated_at) may change. A recalculation must insert a new version.
create or replace function public.prevent_tax_calculation_mutation()
returns trigger
language plpgsql
as $$
begin
  if new.user_id is distinct from old.user_id
    or new.tax_year is distinct from old.tax_year
    or new.tax_month is distinct from old.tax_month
    or new.tax_regime is distinct from old.tax_regime
    or new.taxable_income is distinct from old.taxable_income
    or new.exempt_income is distinct from old.exempt_income
    or new.deductible_expenses is distinct from old.deductible_expenses
    or new.non_deductible_expenses is distinct from old.non_deductible_expenses
    or new.iva_transferred is distinct from old.iva_transferred
    or new.iva_creditable is distinct from old.iva_creditable
    or new.estimated_isr is distinct from old.estimated_isr
    or new.estimated_iva is distinct from old.estimated_iva
    or new.estimated_total_tax is distinct from old.estimated_total_tax
    or new.calculation_version is distinct from old.calculation_version
    or new.legal_framework_date is distinct from old.legal_framework_date
  then
    raise exception 'tax_calculations rows are immutable except for status — insert a new version instead of editing this one';
  end if;
  return new;
end;
$$;

create trigger tax_calculations_immutable
  before update on public.tax_calculations
  for each row execute function public.prevent_tax_calculation_mutation();

-- ============================================================================
-- Views
-- security_invoker makes the view run with the *querying* user's
-- permissions, so it inherits RLS from transactions/bank_statements rather
-- than the view owner's — required for a view to stay just as safe as the
-- tables it reads from.
-- ============================================================================
create view public.transactions_with_period
with (security_invoker = true) as
select
  t.*,
  s.statement_year,
  s.statement_month,
  s.processing_status as statement_processing_status
from public.transactions t
join public.bank_statements s on s.id = t.statement_id;

comment on view public.transactions_with_period is 'Transactions joined to their statement''s year/month, so the app can query "give me the latest processed period" without a second round trip.';

-- ============================================================================
-- Indexes
-- ============================================================================
create index banks_user_id_idx on public.banks (user_id);
create index banks_user_active_idx on public.banks (user_id, is_active);

create index bank_statements_user_id_idx on public.bank_statements (user_id);
create index bank_statements_bank_id_idx on public.bank_statements (bank_id);
create index bank_statements_status_idx on public.bank_statements (processing_status);
create index bank_statements_period_idx on public.bank_statements (statement_year, statement_month);
create index bank_statements_user_period_idx on public.bank_statements (user_id, statement_year, statement_month);

create index transactions_user_id_idx on public.transactions (user_id);
create index transactions_bank_id_idx on public.transactions (bank_id);
create index transactions_statement_id_idx on public.transactions (statement_id);
create index transactions_date_idx on public.transactions (transaction_date);
create index transactions_category_id_idx on public.transactions (category_id);
create index transactions_tax_classification_idx on public.transactions (tax_classification);
create index transactions_user_bank_period_idx on public.transactions (user_id, bank_id, transaction_date);
create index transactions_user_date_idx on public.transactions (user_id, transaction_date desc);

create index categories_user_id_idx on public.categories (user_id);

create index tax_profiles_user_id_idx on public.tax_profiles (user_id);

create index tax_calculations_user_id_idx on public.tax_calculations (user_id);
create index tax_calculations_user_period_idx on public.tax_calculations (user_id, tax_year, tax_month);

create index tax_transaction_reviews_user_id_idx on public.tax_transaction_reviews (user_id);
create index tax_transaction_reviews_transaction_id_idx on public.tax_transaction_reviews (transaction_id);

create index tax_rules_lookup_idx on public.tax_rules (tax_type, tax_year, is_active);

create index audit_logs_user_id_idx on public.audit_logs (user_id);
create index audit_logs_entity_idx on public.audit_logs (entity_type, entity_id);

-- ============================================================================
-- Row Level Security
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.banks enable row level security;
alter table public.bank_statements enable row level security;
alter table public.transactions enable row level security;
alter table public.tax_profiles enable row level security;
alter table public.tax_calculations enable row level security;
alter table public.tax_transaction_reviews enable row level security;
alter table public.tax_rules enable row level security;
alter table public.audit_logs enable row level security;

-- profiles: a user can see/update their own row. Rows are normally created
-- by the handle_new_user trigger; the insert policy is a safety net only.
create policy profiles_select_own on public.profiles for select to authenticated using (id = auth.uid());
create policy profiles_insert_own on public.profiles for insert to authenticated with check (id = auth.uid());
create policy profiles_update_own on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- categories: defaults (user_id is null) are readable by everyone, owned
-- rows are fully managed by their owner. No one can write a default row
-- from the client (user_id = auth.uid() can never match null).
create policy categories_select on public.categories for select to authenticated using (user_id = auth.uid() or user_id is null);
create policy categories_insert_own on public.categories for insert to authenticated with check (user_id = auth.uid());
create policy categories_update_own on public.categories for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy categories_delete_own on public.categories for delete to authenticated using (user_id = auth.uid());

-- banks
create policy banks_select_own on public.banks for select to authenticated using (user_id = auth.uid());
create policy banks_insert_own on public.banks for insert to authenticated with check (user_id = auth.uid());
create policy banks_update_own on public.banks for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy banks_delete_own on public.banks for delete to authenticated using (user_id = auth.uid());

-- bank_statements
create policy bank_statements_select_own on public.bank_statements for select to authenticated using (user_id = auth.uid());
create policy bank_statements_insert_own on public.bank_statements for insert to authenticated with check (user_id = auth.uid());
create policy bank_statements_update_own on public.bank_statements for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy bank_statements_delete_own on public.bank_statements for delete to authenticated using (user_id = auth.uid());

-- transactions
create policy transactions_select_own on public.transactions for select to authenticated using (user_id = auth.uid());
create policy transactions_insert_own on public.transactions for insert to authenticated with check (user_id = auth.uid());
create policy transactions_update_own on public.transactions for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy transactions_delete_own on public.transactions for delete to authenticated using (user_id = auth.uid());

-- tax_profiles
create policy tax_profiles_select_own on public.tax_profiles for select to authenticated using (user_id = auth.uid());
create policy tax_profiles_insert_own on public.tax_profiles for insert to authenticated with check (user_id = auth.uid());
create policy tax_profiles_update_own on public.tax_profiles for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy tax_profiles_delete_own on public.tax_profiles for delete to authenticated using (user_id = auth.uid());

-- tax_calculations (content-immutability is enforced by trigger, not RLS)
create policy tax_calculations_select_own on public.tax_calculations for select to authenticated using (user_id = auth.uid());
create policy tax_calculations_insert_own on public.tax_calculations for insert to authenticated with check (user_id = auth.uid());
create policy tax_calculations_update_own on public.tax_calculations for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy tax_calculations_delete_own on public.tax_calculations for delete to authenticated using (user_id = auth.uid());

-- tax_transaction_reviews
create policy tax_transaction_reviews_select_own on public.tax_transaction_reviews for select to authenticated using (user_id = auth.uid());
create policy tax_transaction_reviews_insert_own on public.tax_transaction_reviews for insert to authenticated with check (user_id = auth.uid());
create policy tax_transaction_reviews_update_own on public.tax_transaction_reviews for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy tax_transaction_reviews_delete_own on public.tax_transaction_reviews for delete to authenticated using (user_id = auth.uid());

-- tax_rules: shared read-only reference data. Writes are for a trusted
-- backend only (service role bypasses RLS entirely), no policy grants
-- INSERT/UPDATE/DELETE to `authenticated`.
create policy tax_rules_select_all on public.tax_rules for select to authenticated using (true);

-- audit_logs: append-only from the client's perspective (see note at top of file).
create policy audit_logs_select_own on public.audit_logs for select to authenticated using (user_id = auth.uid());
create policy audit_logs_insert_own on public.audit_logs for insert to authenticated with check (user_id = auth.uid());

-- ============================================================================
-- Grants
-- Supabase projects normally pre-grant these for the public schema, but
-- they're declared explicitly here so the migration is self-contained.
-- RLS policies above are what actually restrict row access — these grants
-- only permit the operation type at all, and only for `authenticated`.
-- ============================================================================
grant usage on schema public to authenticated;
grant select, insert, update, delete on
  public.profiles,
  public.categories,
  public.banks,
  public.bank_statements,
  public.transactions,
  public.tax_profiles,
  public.tax_calculations,
  public.tax_transaction_reviews,
  public.audit_logs
  to authenticated;
grant select on public.tax_rules to authenticated;
grant select on public.transactions_with_period to authenticated;

-- ============================================================================
-- Storage buckets
-- ============================================================================
insert into storage.buckets (id, name, public)
values ('bank-statements', 'bank-statements', false)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('tax-documents', 'tax-documents', false)
on conflict (id) do nothing;

-- Path convention: {bucket}/{user_id}/... — the first path segment must
-- equal the caller's auth.uid(), for every operation.
create policy bank_statements_storage_select on storage.objects for select to authenticated
  using (bucket_id = 'bank-statements' and (storage.foldername(name))[1] = auth.uid()::text);
create policy bank_statements_storage_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'bank-statements' and (storage.foldername(name))[1] = auth.uid()::text);
create policy bank_statements_storage_update on storage.objects for update to authenticated
  using (bucket_id = 'bank-statements' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'bank-statements' and (storage.foldername(name))[1] = auth.uid()::text);
create policy bank_statements_storage_delete on storage.objects for delete to authenticated
  using (bucket_id = 'bank-statements' and (storage.foldername(name))[1] = auth.uid()::text);

create policy tax_documents_storage_select on storage.objects for select to authenticated
  using (bucket_id = 'tax-documents' and (storage.foldername(name))[1] = auth.uid()::text);
create policy tax_documents_storage_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'tax-documents' and (storage.foldername(name))[1] = auth.uid()::text);
create policy tax_documents_storage_update on storage.objects for update to authenticated
  using (bucket_id = 'tax-documents' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'tax-documents' and (storage.foldername(name))[1] = auth.uid()::text);
create policy tax_documents_storage_delete on storage.objects for delete to authenticated
  using (bucket_id = 'tax-documents' and (storage.foldername(name))[1] = auth.uid()::text);

-- ============================================================================
-- Seed data: default categories (shared, user_id null)
-- ============================================================================
insert into public.categories (user_id, name, type, is_default) values
  (null, 'Alimentación', 'expense', true),
  (null, 'Transporte', 'expense', true),
  (null, 'Vivienda', 'expense', true),
  (null, 'Servicios', 'expense', true),
  (null, 'Entretenimiento', 'expense', true),
  (null, 'Compras', 'expense', true),
  (null, 'Salud', 'expense', true),
  (null, 'Educación', 'expense', true),
  (null, 'Suscripciones', 'expense', true),
  (null, 'Viajes', 'expense', true),
  (null, 'Comisiones bancarias', 'expense', true),
  (null, 'Otros gastos', 'expense', true),
  (null, 'Salario', 'income', true),
  (null, 'Transferencias recibidas', 'income', true),
  (null, 'Otros ingresos', 'income', true)
on conflict (name, type) where user_id is null do nothing;
