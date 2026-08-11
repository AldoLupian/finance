// Extracts transactions from a PDF bank statement using Claude's native PDF
// support, so the app doesn't need a hand-written parser per bank.
//
// Request:  { path: string }  — a storage path inside the `bank-statements`
//           bucket, e.g. "{user_id}/{bank_id}/{year}/{month}/{file_name}".
// Response: 200 { transactions: ParsedTransaction[] }
//           4xx/5xx { error: string }
//
// Security: the Supabase client below is built with the CALLER's forwarded
// JWT (not service_role), so storage.objects RLS — see
// bank_statements_storage_select in supabase/migrations/20260810120000_init_schema.sql
// — is what actually stops a user from reading someone else's statement.
// There is deliberately no manual path/ownership check here.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const ANTHROPIC_API_KEY = Deno.env.get('ANTHROPIC_API_KEY');
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;

const BUCKET = 'bank-statements';
const MODEL = 'claude-sonnet-5';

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

const RECORD_TRANSACTIONS_TOOL = {
  name: 'record_transactions',
  description: 'Record every transaction line item found in the bank statement, in the order they appear.',
  input_schema: {
    type: 'object',
    properties: {
      transactions: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            date: { type: 'string', description: 'Transaction date normalized to YYYY-MM-DD. Infer the year from the statement period if the line only shows day/month.' },
            description: { type: 'string', description: 'The transaction description/merchant/concept as printed on the statement.' },
            amount: { type: 'number', description: 'Signed amount: positive for deposits/income/credits, negative for withdrawals/charges/debits.' },
            reference: { type: 'string', description: 'Reference/folio/authorization number if printed, omit if none.' },
          },
          required: ['date', 'description', 'amount'],
        },
      },
    },
    required: ['transactions'],
  },
};

function jsonResponse(body: unknown, status: number) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return jsonResponse({ error: 'Method not allowed' }, 405);
  if (!ANTHROPIC_API_KEY) return jsonResponse({ error: 'ANTHROPIC_API_KEY is not configured on the server.' }, 500);

  let path: string;
  try {
    ({ path } = await req.json());
    if (!path || typeof path !== 'string') throw new Error('missing path');
  } catch {
    return jsonResponse({ error: 'Request body must be { path: string }.' }, 400);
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

  const pdfBase64 = bytesToBase64(new Uint8Array(await file.arrayBuffer()));

  let anthropicRes: Response;
  try {
    anthropicRes = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 8192,
        tools: [RECORD_TRANSACTIONS_TOOL],
        tool_choice: { type: 'tool', name: 'record_transactions' },
        messages: [
          {
            role: 'user',
            content: [
              { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: pdfBase64 } },
              {
                type: 'text',
                text: 'Este es un estado de cuenta bancario. Extrae cada movimiento (fecha, descripción, monto con signo, referencia si existe) usando la herramienta record_transactions. No omitas ninguna transacción.',
              },
            ],
          },
        ],
      }),
    });
  } catch (err) {
    return jsonResponse({ error: `No se pudo contactar al servicio de extracción: ${err instanceof Error ? err.message : String(err)}` }, 502);
  }

  if (!anthropicRes.ok) {
    const body = await anthropicRes.text().catch(() => '');
    return jsonResponse({ error: `El servicio de extracción respondió con error (${anthropicRes.status}): ${body.slice(0, 300)}` }, 502);
  }

  const payload = await anthropicRes.json();
  const toolUse = (payload.content ?? []).find((b: { type: string }) => b.type === 'tool_use');
  const rawTransactions = toolUse?.input?.transactions;

  if (!Array.isArray(rawTransactions) || rawTransactions.length === 0) {
    return jsonResponse({ error: 'No se detectaron movimientos en el documento. Puede estar escaneado con baja calidad o no ser un estado de cuenta.' }, 422);
  }

  const transactions: ParsedTransaction[] = [];
  for (const row of rawTransactions) {
    const date = String(row?.date ?? '');
    const description = String(row?.description ?? '').trim();
    const amount = Number(row?.amount);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !description || Number.isNaN(amount)) continue;
    transactions.push({
      transaction_date: date,
      description,
      original_description: description,
      amount,
      is_income: amount > 0,
      is_expense: amount < 0,
      transaction_type: amount > 0 ? 'income' : 'expense',
      reference: row?.reference ? String(row.reference) : null,
    });
  }

  if (transactions.length === 0) {
    return jsonResponse({ error: 'Los movimientos extraídos no tenían un formato válido (fecha/monto).' }, 422);
  }

  return jsonResponse({ transactions }, 200);
});
