// Extracts transactions from a PDF bank statement for free: first tries the
// PDF's own embedded text (most Mexican bank e-statements are digitally
// generated, not scanned), and falls back to OCR.space's free tier for
// scanned/image-only PDFs. The extracted text is then parsed line-by-line
// with a generic date+amount heuristic — this is meaningfully less robust
// than a model reading the document, in particular for determining whether
// an amount is a charge or a deposit when the statement has no explicit
// sign and doesn't use a recognized keyword (see EXPENSE/INCOME keyword
// lists below): such rows are dropped rather than guessed, since there's no
// UI to fix a wrong amount after it's saved.
//
// Request:  { path: string, year: number, month: number } — path is a
//           storage path inside the `bank-statements` bucket, e.g.
//           "{user_id}/{bank_id}/{year}/{month}/{file_name}"; year/month are
//           the statement's period, used to resolve dates printed without a
//           year (e.g. "28 AGO").
// Response: 200 { transactions: ParsedTransaction[] }
//           4xx/5xx { error: string }
//
// Security: the Supabase client below is built with the CALLER's forwarded
// JWT (not service_role), so storage.objects RLS — see
// bank_statements_storage_select in supabase/migrations/20260810120000_init_schema.sql
// — is what actually stops a user from reading someone else's statement.
// There is deliberately no manual path/ownership check here.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { extractText, getDocumentProxy } from 'https://esm.sh/unpdf';

const OCR_SPACE_API_KEY = Deno.env.get('OCR_SPACE_API_KEY'); // optional — only needed for scanned/image PDFs
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;

const BUCKET = 'bank-statements';

type ParsedTransaction = {
  transaction_date: string;
  description: string;
  original_description: string;
  amount: number;
  is_income: boolean;
  is_expense: boolean;
  transaction_type: 'income' | 'expense' | 'transfer';
  reference: string | null;
};

function jsonResponse(body: unknown, status: number) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

// ----------------------------------------------------------------------------
// Text -> transactions (generic, keyword-based sign heuristic)
// ----------------------------------------------------------------------------
const MONTHS: Record<string, number> = { ene: 1, feb: 2, mar: 3, abr: 4, may: 5, jun: 6, jul: 7, ago: 8, sep: 9, oct: 10, nov: 11, dic: 12 };

// Lines are expected to start with a date (numeric or "DD MMM"), matching how
// Mexican bank statements print each movement.
const DATE_RE = /^\s*(\d{1,2})[\/\-\s](\d{1,2}|ene|feb|mar|abr|may|jun|jul|ago|sep|oct|nov|dic)[\/\-\s]?(\d{2,4})?/i;
const AMOUNT_RE = /\(?-?\$?\s?\d{1,3}(?:,\d{3})*\.\d{2}\)?-?/g;

const EXPENSE_KEYWORDS = [/\bcargo\b/i, /\bretiro\b/i, /\bcompra\b/i, /\bpago\b/i, /comisi[oó]n/i, /spei\s+enviado/i, /transferencia\s+enviada/i, /domiciliaci[oó]n/i, /\bcheque\b/i];
const INCOME_KEYWORDS = [/\babono\b/i, /dep[oó]sito/i, /n[oó]mina/i, /spei\s+recibido/i, /transferencia\s+recibida/i, /rendimiento/i, /inter[eé]s/i];

function normalizeYear(raw: string): number {
  const n = parseInt(raw, 10);
  return raw.length <= 2 ? 2000 + n : n;
}

/** Resolves a printed month with no year against the statement's own period (handles year-end/year-start statements). */
function resolveYear(month: number, statementYear: number, statementMonth: number): number {
  if (month === 12 && statementMonth === 1) return statementYear - 1;
  if (month === 1 && statementMonth === 12) return statementYear + 1;
  return statementYear;
}

function parseStatementText(text: string, statementYear: number, statementMonth: number): ParsedTransaction[] {
  const rows: ParsedTransaction[] = [];
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;

    const dateMatch = line.match(DATE_RE);
    if (!dateMatch) continue;
    const day = parseInt(dateMatch[1], 10);
    const monthToken = dateMatch[2].toLowerCase();
    const month = /^\d+$/.test(monthToken) ? parseInt(monthToken, 10) : MONTHS[monthToken.slice(0, 3)];
    if (!month || month < 1 || month > 12 || day < 1 || day > 31) continue;
    const year = dateMatch[3] ? normalizeYear(dateMatch[3]) : resolveYear(month, statementYear, statementMonth);

    const rest = line.slice(dateMatch[0].length);
    const amountMatches = [...rest.matchAll(AMOUNT_RE)];
    if (amountMatches.length === 0) continue;
    // Best-effort: the first currency-shaped number after the description is
    // taken as the amount; any further numbers on the line (common: a
    // running balance column) are ignored. This is a heuristic, not a
    // guarantee — statement layouts vary.
    const amountMatch = amountMatches[0];
    const description = rest.slice(0, amountMatch.index).replace(/\s+/g, ' ').trim();
    if (!description) continue;

    const amountRaw = amountMatch[0];
    const magnitude = parseFloat(amountRaw.replace(/[()$,\s-]/g, ''));
    if (Number.isNaN(magnitude) || magnitude === 0) continue;

    const explicitlyNegative = /^\s*-|-\s*$|^\(/.test(amountRaw);
    let isExpense: boolean;
    if (explicitlyNegative) isExpense = true;
    else if (EXPENSE_KEYWORDS.some((re) => re.test(description))) isExpense = true;
    else if (INCOME_KEYWORDS.some((re) => re.test(description))) isExpense = false;
    else continue; // no explicit sign and no recognized keyword — don't guess, skip the row

    const amount = isExpense ? -magnitude : magnitude;
    rows.push({
      transaction_date: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
      description,
      original_description: description,
      amount,
      is_income: amount > 0,
      is_expense: amount < 0,
      transaction_type: amount > 0 ? 'income' : 'expense',
      reference: null,
    });
  }
  return rows;
}

// ----------------------------------------------------------------------------
// OCR.space fallback (free tier — no card required, ~1MB file size limit)
// ----------------------------------------------------------------------------
async function ocrSpaceExtractText(bytes: Uint8Array, fileName: string): Promise<string> {
  if (!OCR_SPACE_API_KEY) {
    throw new Error('El PDF parece estar escaneado (sin texto seleccionable) y no hay una clave de OCR.space configurada en el servidor.');
  }
  const form = new FormData();
  form.append('file', new Blob([bytes], { type: 'application/pdf' }), fileName);
  form.append('filetype', 'PDF');
  form.append('OCREngine', '2');
  form.append('scale', 'true');
  form.append('isTable', 'true');

  const res = await fetch('https://api.ocr.space/parse/image', {
    method: 'POST',
    headers: { apikey: OCR_SPACE_API_KEY },
    body: form,
  });
  const json = await res.json();
  if (json.IsErroredOnProcessing) {
    const msg = Array.isArray(json.ErrorMessage) ? json.ErrorMessage.join(', ') : json.ErrorMessage;
    throw new Error(`OCR.space no pudo procesar el documento: ${msg || 'error desconocido'} (revisa que el archivo pese menos de 1MB en el tier gratuito).`);
  }
  return (json.ParsedResults ?? []).map((r: { ParsedText?: string }) => r.ParsedText ?? '').join('\n');
}

// ----------------------------------------------------------------------------
Deno.serve(async (req) => {
  if (req.method !== 'POST') return jsonResponse({ error: 'Method not allowed' }, 405);

  let path: string, year: number, month: number;
  try {
    const body = await req.json();
    path = body.path;
    year = Number(body.year);
    month = Number(body.month);
    if (!path || typeof path !== 'string' || !year || !month) throw new Error('invalid body');
  } catch {
    return jsonResponse({ error: 'Request body must be { path: string, year: number, month: number }.' }, 400);
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader) return jsonResponse({ error: 'Missing Authorization header.' }, 401);

  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    global: { headers: { Authorization: authHeader } },
  });

  const { data: file, error: downloadError } = await supabase.storage.from(BUCKET).download(path);
  if (downloadError || !file) {
    return jsonResponse({ error: `No se pudo leer el documento: ${downloadError?.message ?? 'no encontrado'}.` }, 404);
  }

  const bytes = new Uint8Array(await file.arrayBuffer());

  let text = '';
  try {
    const pdf = await getDocumentProxy(bytes);
    const result = await extractText(pdf, { mergePages: true });
    text = result.text;
  } catch {
    text = '';
  }

  // No meaningful embedded text -> this PDF is a scan/image, fall back to OCR.
  if (text.replace(/\s/g, '').length < 40) {
    try {
      text = await ocrSpaceExtractText(bytes, path.split('/').pop() ?? 'statement.pdf');
    } catch (err) {
      return jsonResponse({ error: err instanceof Error ? err.message : String(err) }, 422);
    }
  }

  const transactions = parseStatementText(text, year, month);
  if (transactions.length === 0) {
    return jsonResponse(
      { error: 'No se pudieron identificar movimientos con confianza en el documento. El formato de este banco puede no ser reconocido — revísalo manualmente.' },
      422
    );
  }

  return jsonResponse({ transactions }, 200);
});
