/**
 * Hand-written to match supabase/migrations/20260810120000_init_schema.sql.
 * Once the migration is applied to a real project, regenerate/verify with:
 *   npx supabase gen types typescript --project-id <ref> > src/lib/database.types.ts
 * (then re-apply the `Database` export wrapper below if the generator's
 * output shape differs).
 */

export type BankAccountType = 'debit' | 'credit' | 'investment' | 'savings' | 'other';
export type DocumentProcessingStatus = 'uploaded' | 'processing' | 'processed' | 'error' | 'needs_review';
export type TransactionType = 'income' | 'expense' | 'transfer' | 'refund' | 'fee' | 'payment' | 'withdrawal' | 'other';
export type TaxClassification =
  | 'taxable_income'
  | 'potentially_exempt_income'
  | 'non_taxable_movement'
  | 'own_account_transfer'
  | 'potentially_deductible_expense'
  | 'non_deductible_expense'
  | 'iva_related'
  | 'requires_review'
  | 'not_applicable';
export type CategoryType = 'income' | 'expense';
export type TaxCalculationStatus = 'draft' | 'final' | 'superseded';
export type TaxReviewStatus = 'pending' | 'confirmed' | 'rejected' | 'needs_more_info';

export type ProfileRow = {
  id: string;
  full_name: string | null;
  email: string | null;
  created_at: string;
  updated_at: string;
};

export type CategoryRow = {
  id: string;
  user_id: string | null;
  name: string;
  type: CategoryType;
  parent_id: string | null;
  is_default: boolean;
  created_at: string;
  updated_at: string;
};

export type BankRow = {
  id: string;
  user_id: string;
  name: string;
  alias: string | null;
  account_type: BankAccountType;
  last_four_digits: string | null;
  currency: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type BankStatementRow = {
  id: string;
  user_id: string;
  bank_id: string;
  statement_year: number;
  statement_month: number;
  period_start: string | null;
  period_end: string | null;
  file_name: string;
  file_path: string;
  file_type: 'pdf' | 'csv' | 'xlsx' | 'xls';
  file_size: number | null;
  document_hash: string | null;
  processing_status: DocumentProcessingStatus;
  processing_error: string | null;
  uploaded_at: string;
  processed_at: string | null;
  created_at: string;
};

export type TransactionRow = {
  id: string;
  user_id: string;
  bank_id: string;
  statement_id: string;
  transaction_date: string;
  description: string;
  original_description: string;
  amount: number;
  currency: string;
  transaction_type: TransactionType;
  category_id: string | null;
  tax_classification: TaxClassification;
  is_income: boolean;
  is_expense: boolean;
  balance_after_transaction: number | null;
  reference: string | null;
  external_id: string | null;
  confidence_score: number | null;
  row_hash: string;
  created_at: string;
  updated_at: string;
};

export type TaxProfileRow = {
  id: string;
  user_id: string;
  rfc: string;
  tax_regime: string | null;
  economic_activities: unknown[];
  tax_obligations: unknown[];
  document_path: string | null;
  document_name: string | null;
  document_hash: string | null;
  issue_date: string | null;
  uploaded_at: string;
  processed_at: string | null;
  processing_status: DocumentProcessingStatus;
  created_at: string;
  updated_at: string;
};

export type TaxCalculationRow = {
  id: string;
  user_id: string;
  tax_year: number;
  tax_month: number | null;
  tax_regime: string;
  taxable_income: number;
  exempt_income: number;
  deductible_expenses: number;
  non_deductible_expenses: number;
  iva_transferred: number;
  iva_creditable: number;
  estimated_isr: number;
  estimated_iva: number;
  estimated_total_tax: number;
  calculation_version: number;
  legal_framework_date: string;
  status: TaxCalculationStatus;
  created_at: string;
  updated_at: string;
};

export type TaxTransactionReviewRow = {
  id: string;
  user_id: string;
  transaction_id: string;
  reason: string;
  user_classification: TaxClassification | null;
  system_classification: TaxClassification | null;
  review_status: TaxReviewStatus;
  notes: string | null;
  reviewed_at: string | null;
  created_at: string;
};

export type TaxRuleRow = {
  id: string;
  tax_type: string;
  tax_year: number;
  tax_regime: string | null;
  rule_name: string;
  rule_description: string | null;
  parameters: Record<string, unknown>;
  source_reference: string | null;
  effective_from: string;
  effective_until: string | null;
  version: number;
  is_active: boolean;
  created_at: string;
};

export type AuditLogRow = {
  id: string;
  user_id: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
};

// supabase-js's generic resolution requires this exact shape (GenericTable /
// GenericSchema in @supabase/postgrest-js) — Relationships, and Views/Functions
// at the schema level, all present — or `.from()` silently falls back to `never`.
type TableDef<Row, Insert, Update> = { Row: Row; Insert: Insert; Update: Update; Relationships: [] };
type ViewDef<Row> = { Row: Row; Relationships: [] };

export type TransactionWithPeriodRow = TransactionRow & {
  statement_year: number;
  statement_month: number;
  statement_processing_status: DocumentProcessingStatus;
};

export type Database = {
  public: {
    Tables: {
      profiles: TableDef<ProfileRow, Pick<ProfileRow, 'id'> & Partial<ProfileRow>, Partial<ProfileRow>>;
      categories: TableDef<
        CategoryRow,
        Pick<CategoryRow, 'name' | 'type'> & Partial<CategoryRow>,
        Partial<CategoryRow>
      >;
      banks: TableDef<BankRow, Pick<BankRow, 'user_id' | 'name'> & Partial<BankRow>, Partial<BankRow>>;
      bank_statements: TableDef<
        BankStatementRow,
        Pick<
          BankStatementRow,
          'user_id' | 'bank_id' | 'statement_year' | 'statement_month' | 'file_name' | 'file_path' | 'file_type'
        > &
          Partial<BankStatementRow>,
        Partial<BankStatementRow>
      >;
      transactions: TableDef<
        TransactionRow,
        Pick<
          TransactionRow,
          'user_id' | 'bank_id' | 'statement_id' | 'transaction_date' | 'description' | 'original_description' | 'amount' | 'row_hash'
        > &
          Partial<TransactionRow>,
        Partial<TransactionRow>
      >;
      tax_profiles: TableDef<
        TaxProfileRow,
        Pick<TaxProfileRow, 'user_id' | 'rfc'> & Partial<TaxProfileRow>,
        Partial<TaxProfileRow>
      >;
      tax_calculations: TableDef<
        TaxCalculationRow,
        Pick<TaxCalculationRow, 'user_id' | 'tax_year' | 'tax_regime' | 'legal_framework_date'> &
          Partial<TaxCalculationRow>,
        Partial<TaxCalculationRow>
      >;
      tax_transaction_reviews: TableDef<
        TaxTransactionReviewRow,
        Pick<TaxTransactionReviewRow, 'user_id' | 'transaction_id' | 'reason'> & Partial<TaxTransactionReviewRow>,
        Partial<TaxTransactionReviewRow>
      >;
      tax_rules: TableDef<TaxRuleRow, Partial<TaxRuleRow>, Partial<TaxRuleRow>>;
      audit_logs: TableDef<
        AuditLogRow,
        Pick<AuditLogRow, 'user_id' | 'action' | 'entity_type'> & Partial<AuditLogRow>,
        Partial<AuditLogRow>
      >;
    };
    Views: {
      transactions_with_period: ViewDef<TransactionWithPeriodRow>;
    };
    Functions: Record<string, never>;
  };
};
