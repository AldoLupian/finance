import * as Crypto from 'expo-crypto';
import * as FileSystem from 'expo-file-system/legacy';
import { supabase, BANK_STATEMENTS_BUCKET } from './supabase';
import type {
  BankRow,
  BankAccountType,
  BankStatementRow,
  CategoryRow,
  CategoryType,
  DocumentProcessingStatus,
  TransactionRow,
} from './database.types';

// ----------------------------------------------------------------------------
// Banks
// ----------------------------------------------------------------------------
export async function listBanks(): Promise<BankRow[]> {
  const { data, error } = await supabase.from('banks').select('*').order('created_at', { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function createBank(
  userId: string,
  input: { name: string; account_type: BankAccountType; alias?: string | null; last_four_digits?: string | null }
): Promise<BankRow> {
  const { data, error } = await supabase
    .from('banks')
    .insert({ user_id: userId, name: input.name, account_type: input.account_type, alias: input.alias ?? null, last_four_digits: input.last_four_digits ?? null })
    .select()
    .single();
  if (error) throw error;
  await logAudit(userId, 'bank_created', 'bank', data.id, { name: input.name });
  return data;
}

export async function setBankActive(userId: string, bankId: string, isActive: boolean): Promise<void> {
  const { error } = await supabase.from('banks').update({ is_active: isActive }).eq('id', bankId);
  if (error) throw error;
  await logAudit(userId, isActive ? 'bank_activated' : 'bank_deactivated', 'bank', bankId, {});
}

// ----------------------------------------------------------------------------
// Categories
// ----------------------------------------------------------------------------
export async function listCategories(): Promise<CategoryRow[]> {
  // RLS returns defaults (user_id is null) plus the caller's own rows.
  const { data, error } = await supabase.from('categories').select('*').order('name', { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function createCategory(userId: string, name: string, type: CategoryType): Promise<CategoryRow> {
  const { data, error } = await supabase.from('categories').insert({ user_id: userId, name, type }).select().single();
  if (error) throw error;
  return data;
}

// ----------------------------------------------------------------------------
// Bank statements
// ----------------------------------------------------------------------------
export async function listBankStatements(): Promise<BankStatementRow[]> {
  const { data, error } = await supabase.from('bank_statements').select('*').order('statement_year', { ascending: false }).order('statement_month', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function findExistingStatement(bankId: string, year: number, month: number): Promise<BankStatementRow | null> {
  const { data, error } = await supabase
    .from('bank_statements')
    .select('*')
    .eq('bank_id', bankId)
    .eq('statement_year', year)
    .eq('statement_month', month)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function findStatementByHash(bankId: string, documentHash: string): Promise<BankStatementRow | null> {
  const { data, error } = await supabase
    .from('bank_statements')
    .select('*')
    .eq('bank_id', bankId)
    .eq('document_hash', documentHash)
    .maybeSingle();
  if (error) throw error;
  return data;
}

/** Latest period (year, month) that has at least one processed statement for this user. */
export async function getLatestProcessedPeriod(): Promise<{ year: number; month: number } | null> {
  const { data, error } = await supabase
    .from('bank_statements')
    .select('statement_year, statement_month')
    .eq('processing_status', 'processed')
    .order('statement_year', { ascending: false })
    .order('statement_month', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data ? { year: data.statement_year, month: data.statement_month } : null;
}

/** Every distinct period with at least one processed statement, most recent first. */
export async function listAvailablePeriods(): Promise<{ year: number; month: number }[]> {
  const { data, error } = await supabase
    .from('bank_statements')
    .select('statement_year, statement_month')
    .eq('processing_status', 'processed')
    .order('statement_year', { ascending: false })
    .order('statement_month', { ascending: false });
  if (error) throw error;
  const seen = new Set<string>();
  const periods: { year: number; month: number }[] = [];
  for (const row of data ?? []) {
    const key = `${row.statement_year}-${row.statement_month}`;
    if (!seen.has(key)) {
      seen.add(key);
      periods.push({ year: row.statement_year, month: row.statement_month });
    }
  }
  return periods;
}

type NewStatement = {
  userId: string;
  bankId: string;
  year: number;
  month: number;
  fileName: string;
  filePath: string;
  fileType: 'pdf' | 'csv' | 'xlsx' | 'xls';
  fileSize: number;
  documentHash: string;
};

/** Insert a brand-new statement row (period not previously used for this bank). */
export async function createBankStatement(input: NewStatement): Promise<BankStatementRow> {
  const { data, error } = await supabase
    .from('bank_statements')
    .insert({
      user_id: input.userId,
      bank_id: input.bankId,
      statement_year: input.year,
      statement_month: input.month,
      file_name: input.fileName,
      file_path: input.filePath,
      file_type: input.fileType,
      file_size: input.fileSize,
      document_hash: input.documentHash,
      processing_status: 'uploaded',
    })
    .select()
    .single();
  if (error) throw error;
  await logAudit(input.userId, 'statement_uploaded', 'bank_statement', data.id, { bank_id: input.bankId, year: input.year, month: input.month });
  return data;
}

/** Replace an existing statement's file (user already confirmed the overwrite). Deletes its old transactions. */
export async function replaceBankStatement(userId: string, existing: BankStatementRow, input: Omit<NewStatement, 'userId' | 'bankId' | 'year' | 'month'>): Promise<BankStatementRow> {
  const { error: deleteTxError } = await supabase.from('transactions').delete().eq('statement_id', existing.id);
  if (deleteTxError) throw deleteTxError;

  const { data, error } = await supabase
    .from('bank_statements')
    .update({
      file_name: input.fileName,
      file_path: input.filePath,
      file_type: input.fileType,
      file_size: input.fileSize,
      document_hash: input.documentHash,
      processing_status: 'uploaded',
      processing_error: null,
      processed_at: null,
      uploaded_at: new Date().toISOString(),
    })
    .eq('id', existing.id)
    .select()
    .single();
  if (error) throw error;
  await logAudit(userId, 'statement_replaced', 'bank_statement', existing.id, {});
  return data;
}

export async function setStatementStatus(statementId: string, status: DocumentProcessingStatus, error?: string | null): Promise<void> {
  const patch: Partial<BankStatementRow> = { processing_status: status };
  if (error !== undefined) patch.processing_error = error;
  if (status === 'processed') patch.processed_at = new Date().toISOString();
  const { error: dbError } = await supabase.from('bank_statements').update(patch).eq('id', statementId);
  if (dbError) throw dbError;
}

// ----------------------------------------------------------------------------
// Transactions
// ----------------------------------------------------------------------------
export async function listTransactions(limit = 1000): Promise<TransactionRow[]> {
  const { data, error } = await supabase.from('transactions').select('*').order('transaction_date', { ascending: false }).limit(limit);
  if (error) throw error;
  return data ?? [];
}

export async function listTransactionsForPeriod(year: number, month: number) {
  const { data, error } = await supabase
    .from('transactions_with_period')
    .select('*')
    .eq('statement_year', year)
    .eq('statement_month', month);
  if (error) throw error;
  return data ?? [];
}

export async function updateTransactionCategory(userId: string, transactionId: string, categoryId: string): Promise<void> {
  const { error } = await supabase.from('transactions').update({ category_id: categoryId }).eq('id', transactionId);
  if (error) throw error;
  await logAudit(userId, 'transaction_recategorized', 'transaction', transactionId, { category_id: categoryId });
}

export type ParsedTransaction = {
  transaction_date: string;
  description: string;
  original_description: string;
  amount: number;
  is_income: boolean;
  is_expense: boolean;
  transaction_type: TransactionRow['transaction_type'];
  reference?: string | null;
  balance_after_transaction?: number | null;
};

/** Bulk-insert parsed rows for a statement, idempotently. Re-processing the same statement is a no-op for rows already present (row_hash unique index). */
export async function insertTransactionsIdempotent(
  userId: string,
  bankId: string,
  statementId: string,
  rows: ParsedTransaction[]
): Promise<number> {
  const withHashes = await Promise.all(
    rows.map(async (r, i) => ({
      user_id: userId,
      bank_id: bankId,
      statement_id: statementId,
      transaction_date: r.transaction_date,
      description: r.description,
      original_description: r.original_description,
      amount: r.amount,
      is_income: r.is_income,
      is_expense: r.is_expense,
      transaction_type: r.transaction_type,
      reference: r.reference ?? null,
      balance_after_transaction: r.balance_after_transaction ?? null,
      tax_classification: 'requires_review' as const,
      row_hash: await hashString(`${statementId}|${i}|${r.transaction_date}|${r.original_description}|${r.amount}`),
    }))
  );

  const { data, error } = await supabase
    .from('transactions')
    .upsert(withHashes, { onConflict: 'statement_id,row_hash', ignoreDuplicates: true })
    .select('id');
  if (error) throw error;
  return data?.length ?? 0;
}

/** Extracts transactions from a PDF statement via the extract-statement-pdf Edge Function (embedded PDF text, or OCR.space for scanned documents). */
export async function extractPdfTransactions(path: string, year: number, month: number): Promise<ParsedTransaction[]> {
  const { data, error } = await supabase.functions.invoke('extract-statement-pdf', { body: { path, year, month } });
  if (error) {
    // supabase-js only gives a generic "non-2xx status" message by default —
    // the function's own { error: string } body is on error.context (the raw Response).
    const body = await (error as { context?: Response }).context?.json().catch(() => null);
    throw new Error(body?.error ?? error.message);
  }
  return data.transactions as ParsedTransaction[];
}

// ----------------------------------------------------------------------------
// Storage + hashing
// ----------------------------------------------------------------------------
export async function hashString(value: string): Promise<string> {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, value);
}

export async function hashFile(uri: string): Promise<string> {
  const base64 = await FileSystem.readAsStringAsync(uri, { encoding: 'base64' });
  return hashString(base64);
}

export function statementStoragePath(userId: string, bankId: string, year: number, month: number, fileName: string) {
  return `${userId}/${bankId}/${year}/${String(month).padStart(2, '0')}/${fileName}`;
}

export async function uploadStatementFile(path: string, uri: string, contentType: string): Promise<void> {
  const response = await fetch(uri);
  const arrayBuffer = await response.arrayBuffer();
  const { error } = await supabase.storage.from(BANK_STATEMENTS_BUCKET).upload(path, arrayBuffer, { contentType, upsert: true });
  if (error) throw error;
}

// ----------------------------------------------------------------------------
// Audit log
// ----------------------------------------------------------------------------
export async function logAudit(userId: string, action: string, entityType: string, entityId: string | null, metadata: Record<string, unknown>): Promise<void> {
  // Best-effort — never block a user action on the audit write.
  const { error } = await supabase.from('audit_logs').insert({ user_id: userId, action, entity_type: entityType, entity_id: entityId, metadata });
  if (error) console.warn('audit log failed:', error.message);
}
