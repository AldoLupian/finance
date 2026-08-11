import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Alert } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { useAuth } from './AuthContext';
import { navigate } from '../navigation';
import * as api from '../lib/api';
import type { BankAccountType, BankRow, BankStatementRow, CategoryRow, TransactionRow } from '../lib/database.types';
import type { ParsedTransaction } from '../lib/api';

export type SheetType = 'cat' | 'catDetail' | 'add' | 'upload' | 'userMenu' | 'month' | null;
export type UploadStep = 'pick' | 'uploading' | 'parsing' | 'needs_review' | 'review' | 'saving' | 'done' | 'error';

export type CatDetailTarget = { id: string | null; name: string; period: { year: number; month: number } | null };

export type UploadState = {
  bankId: string;
  bankName: string;
  year: number;
  month: number;
  step: UploadStep;
  pct: number;
  fileName?: string;
  fileType?: 'pdf' | 'csv' | 'xlsx' | 'xls';
  statementId?: string;
  parsedRows?: ParsedTransaction[];
  errorMessage?: string;
} | null;

type State = {
  loading: boolean;
  banks: BankRow[];
  categories: CategoryRow[];
  transactions: TransactionRow[];
  bankStatements: BankStatementRow[];
  availablePeriods: { year: number; month: number }[];
  latestPeriod: { year: number; month: number } | null;

  q: string;
  typeF: 'Todos' | 'Ingresos' | 'Gastos';
  bankF: string;
  sort: 'fecha' | 'monto';
  catTx: TransactionRow | null;
  catDetail: CatDetailTarget | null;
  addingCat: boolean;
  newCatText: string;
  addName: string;
  addType: BankAccountType;
  histPeriod: { year: number; month: number } | null;
  cmpA: { year: number; month: number } | null;
  cmpB: { year: number; month: number } | null;
  dashboardPeriod: { year: number; month: number } | null;
  sheet: SheetType;
  up: UploadState;
};

const initialState: State = {
  loading: true,
  banks: [],
  categories: [],
  transactions: [],
  bankStatements: [],
  availablePeriods: [],
  latestPeriod: null,

  q: '',
  typeF: 'Todos',
  bankF: 'Todos',
  sort: 'fecha',
  catTx: null,
  catDetail: null,
  addingCat: false,
  newCatText: '',
  addName: '',
  addType: 'debit',
  histPeriod: null,
  cmpA: null,
  cmpB: null,
  dashboardPeriod: null,
  sheet: null,
  up: null,
};

type Ctx = {
  state: State;
  categoryById: (id: string | null) => CategoryRow | undefined;
  bankById: (id: string) => BankRow | undefined;
  refresh: () => Promise<void>;

  setQuery: (v: string) => void;
  setTypeFilter: (v: State['typeF']) => void;
  setBankFilter: (v: string) => void;
  toggleSort: () => void;

  closeAll: () => void;
  openUserMenu: () => void;
  openCategoryPicker: (row: TransactionRow) => void;
  openCategoryDetail: (target: CatDetailTarget) => void;
  selectCategory: (categoryId: string) => Promise<void>;
  startAddCategory: () => void;
  setNewCatText: (v: string) => void;
  saveNewCategory: () => Promise<void>;

  openAddBank: () => void;
  setAddName: (v: string) => void;
  setAddType: (v: BankAccountType) => void;
  saveBank: () => Promise<void>;
  toggleBankActive: (bankId: string, isActive: boolean) => Promise<void>;

  openUpload: (bankId: string, bankName: string, year: number, month: number) => void;
  pickFile: () => Promise<void>;
  confirmUpload: () => Promise<void>;
  goToTx: () => void;

  setHistPeriod: (p: { year: number; month: number }) => void;
  setCmpA: (p: { year: number; month: number }) => void;
  setCmpB: (p: { year: number; month: number }) => void;

  openMonthSheet: () => void;
  setDashboardPeriod: (p: { year: number; month: number }) => void;
};

const AppContext = createContext<Ctx | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const { session } = useAuth();
  const userId = session?.user.id ?? null;
  const [state, setState] = useState<State>(initialState);
  const set = useCallback((patch: Partial<State>) => setState((s) => ({ ...s, ...patch })), []);

  const refresh = useCallback(async () => {
    if (!userId) return;
    const [banks, categories, transactions, bankStatements, availablePeriods, latestPeriod] = await Promise.all([
      api.listBanks(),
      api.listCategories(),
      api.listTransactions(),
      api.listBankStatements(),
      api.listAvailablePeriods(),
      api.getLatestProcessedPeriod(),
    ]);
    setState((s) => ({
      ...s,
      loading: false,
      banks,
      categories,
      transactions,
      bankStatements,
      availablePeriods,
      latestPeriod,
      histPeriod: s.histPeriod ?? latestPeriod,
      cmpA: s.cmpA ?? availablePeriods[1] ?? latestPeriod,
      cmpB: s.cmpB ?? latestPeriod,
      dashboardPeriod: s.dashboardPeriod ?? latestPeriod,
    }));
  }, [userId]);

  useEffect(() => {
    if (userId) refresh();
    else setState(initialState);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  const categoryById = useCallback((id: string | null) => (id ? state.categories.find((c) => c.id === id) : undefined), [state.categories]);
  const bankById = useCallback((id: string) => state.banks.find((b) => b.id === id), [state.banks]);

  const setQuery = useCallback((v: string) => set({ q: v }), [set]);
  const setTypeFilter = useCallback((v: State['typeF']) => set({ typeF: v }), [set]);
  const setBankFilter = useCallback((v: string) => set({ bankF: v }), [set]);
  const toggleSort = useCallback(() => setState((s) => ({ ...s, sort: s.sort === 'fecha' ? 'monto' : 'fecha' })), []);

  const closeAll = useCallback(
    () => set({ sheet: null, catTx: null, catDetail: null, addingCat: false, newCatText: '', up: null, addName: '' }),
    [set]
  );

  const openUserMenu = useCallback(() => set({ sheet: 'userMenu' }), [set]);

  const openCategoryPicker = useCallback((row: TransactionRow) => set({ sheet: 'cat', catTx: row }), [set]);
  const openCategoryDetail = useCallback((target: CatDetailTarget) => set({ sheet: 'catDetail', catDetail: target }), [set]);

  const selectCategory = useCallback(
    async (categoryId: string) => {
      if (!userId || !state.catTx) return;
      await api.updateTransactionCategory(userId, state.catTx.id, categoryId);
      await refresh();
      setState((s) => (s.catTx ? { ...s, catTx: { ...s.catTx, category_id: categoryId } } : s));
    },
    [userId, state.catTx, refresh]
  );

  const startAddCategory = useCallback(() => set({ addingCat: true }), [set]);
  const setNewCatText = useCallback((v: string) => set({ newCatText: v }), [set]);

  const saveNewCategory = useCallback(async () => {
    const nm = state.newCatText.trim();
    if (!nm || !userId) return;
    const type = state.catTx && state.catTx.amount >= 0 ? 'income' : 'expense';
    const created = await api.createCategory(userId, nm, type);
    await refresh();
    setState((s) => ({ ...s, addingCat: false, newCatText: '' }));
    await selectCategory(created.id);
  }, [state.newCatText, state.catTx, userId, refresh, selectCategory]);

  const openAddBank = useCallback(() => set({ sheet: 'add' }), [set]);
  const setAddName = useCallback((v: string) => set({ addName: v }), [set]);
  const setAddType = useCallback((v: BankAccountType) => set({ addType: v }), [set]);

  const saveBank = useCallback(async () => {
    const nm = state.addName.trim();
    if (!nm || !userId) return;
    await api.createBank(userId, { name: nm, account_type: state.addType });
    await refresh();
    set({ addName: '', sheet: null });
  }, [state.addName, state.addType, userId, refresh, set]);

  const toggleBankActive = useCallback(
    async (bankId: string, isActive: boolean) => {
      if (!userId) return;
      await api.setBankActive(userId, bankId, isActive);
      await refresh();
    },
    [userId, refresh]
  );

  const openUpload = useCallback(
    (bankId: string, bankName: string, year: number, month: number) => set({ sheet: 'upload', up: { bankId, bankName, year, month, step: 'pick', pct: 0 } }),
    [set]
  );

  const pickFile = useCallback(async () => {
    if (!userId) return;
    const up = state.up;
    if (!up) return;

    const result = await DocumentPicker.getDocumentAsync({
      type: ['application/pdf', 'text/csv', 'text/comma-separated-values', 'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
      // false, not true: in Expo Go, copyToCacheDirectory writes into the raw
      // Android cache dir, which sits outside Expo Go's per-project scoped
      // storage sandbox — expo-file-system then can't read it back ("isn't
      // readable"). Leaving the picker's original content:// URI untouched
      // avoids that copy and reads fine, both in Expo Go and dev/standalone
      // builds.
      copyToCacheDirectory: false,
    });
    if (result.canceled || !result.assets?.[0]) return;
    const asset = result.assets[0];
    const ext = (asset.name.split('.').pop() || '').toLowerCase();
    const fileType: 'pdf' | 'csv' | 'xlsx' | 'xls' = ext === 'pdf' ? 'pdf' : ext === 'csv' ? 'csv' : ext === 'xlsx' ? 'xlsx' : ext === 'xls' ? 'xls' : 'csv';

    setState((s) => (s.up ? { ...s, up: { ...s.up, step: 'uploading', pct: 20, fileName: asset.name, fileType } } : s));

    try {
      const documentHash = await api.hashFile(asset.uri);

      const dupByHash = await api.findStatementByHash(up.bankId, documentHash);
      if (dupByHash) {
        Alert.alert('Archivo ya cargado', 'Este mismo archivo ya fue subido antes para este banco.');
        setState((s) => (s.up ? { ...s, up: { ...s.up, step: 'pick', pct: 0 } } : s));
        return;
      }

      const existing = await api.findExistingStatement(up.bankId, up.year, up.month);
      if (existing) {
        const confirmed = await confirmAsync(
          'Ya existe un estado de cuenta',
          `Ya subiste un documento para este banco en ese periodo. ¿Quieres reemplazarlo? Se eliminarán los movimientos extraídos del anterior.`
        );
        if (!confirmed) {
          setState((s) => (s.up ? { ...s, up: { ...s.up, step: 'pick', pct: 0 } } : s));
          return;
        }
      }

      const path = api.statementStoragePath(userId, up.bankId, up.year, up.month, asset.name);
      await api.uploadStatementFile(path, asset.uri, mimeTypeFor(fileType));

      const fileInfo = await FileSystem.getInfoAsync(asset.uri);
      const fileSize = fileInfo.exists && 'size' in fileInfo ? fileInfo.size : asset.size ?? 0;

      const statement = existing
        ? await api.replaceBankStatement(userId, existing, { fileName: asset.name, filePath: path, fileType, fileSize, documentHash })
        : await api.createBankStatement({ userId, bankId: up.bankId, year: up.year, month: up.month, fileName: asset.name, filePath: path, fileType, fileSize, documentHash });

      setState((s) => (s.up ? { ...s, up: { ...s.up, step: 'parsing', pct: 55, statementId: statement.id } } : s));
      await api.setStatementStatus(statement.id, 'processing');

      if (fileType === 'xlsx' || fileType === 'xls') {
        const message = 'La extracción automática de Excel todavía no está integrada — solo PDF y CSV se procesan por ahora. El documento quedó guardado y puedes revisarlo manualmente.';
        await api.setStatementStatus(statement.id, 'needs_review', message);
        setState((s) => (s.up ? { ...s, up: { ...s.up, step: 'needs_review', pct: 100, errorMessage: message } } : s));
        await refresh();
        return;
      }

      let parsedRows: ParsedTransaction[];
      if (fileType === 'pdf') {
        setState((s) => (s.up ? { ...s, up: { ...s.up, pct: 65 } } : s));
        try {
          parsedRows = await api.extractPdfTransactions(path, up.year, up.month);
        } catch (err: any) {
          const message = err?.message ?? 'No se pudo extraer el documento.';
          await api.setStatementStatus(statement.id, 'needs_review', message);
          setState((s) => (s.up ? { ...s, up: { ...s.up, step: 'needs_review', pct: 100, errorMessage: message } } : s));
          await refresh();
          return;
        }
      } else {
        const text = await FileSystem.readAsStringAsync(asset.uri, { encoding: 'utf8' });
        parsedRows = parseCsv(text);
      }

      if (parsedRows.length === 0) {
        const message =
          fileType === 'pdf'
            ? 'No se encontraron movimientos en el documento.'
            : 'No se encontraron movimientos en el CSV. Verifica que tenga columnas fecha, descripción y monto.';
        await api.setStatementStatus(statement.id, 'needs_review', message);
        setState((s) => (s.up ? { ...s, up: { ...s.up, step: 'needs_review', pct: 100, errorMessage: message } } : s));
        await refresh();
        return;
      }

      setState((s) => (s.up ? { ...s, up: { ...s.up, step: 'review', pct: 80, parsedRows } } : s));
    } catch (err: any) {
      const message = err?.message ?? 'Ocurrió un error inesperado.';
      if (state.up?.statementId) await api.setStatementStatus(state.up.statementId, 'error', message).catch(() => {});
      setState((s) => (s.up ? { ...s, up: { ...s.up, step: 'error', pct: 0, errorMessage: message } } : s));
    }
  }, [userId, state.up, refresh]);

  const confirmUpload = useCallback(async () => {
    const up = state.up;
    if (!userId || !up || !up.statementId || !up.parsedRows) return;
    setState((s) => (s.up ? { ...s, up: { ...s.up, step: 'saving', pct: 90 } } : s));
    await api.insertTransactionsIdempotent(userId, up.bankId, up.statementId, up.parsedRows);
    await api.setStatementStatus(up.statementId, 'processed');
    await refresh();
    setState((s) => (s.up ? { ...s, up: { ...s.up, step: 'done', pct: 100 } } : s));
  }, [userId, state.up, refresh]);

  const goToTx = useCallback(() => {
    set({ sheet: null, up: null });
    navigate('Transactions');
  }, [set]);

  const setHistPeriod = useCallback((p: { year: number; month: number }) => set({ histPeriod: p }), [set]);
  const setCmpA = useCallback((p: { year: number; month: number }) => set({ cmpA: p }), [set]);
  const setCmpB = useCallback((p: { year: number; month: number }) => set({ cmpB: p }), [set]);

  const openMonthSheet = useCallback(() => set({ sheet: 'month' }), [set]);
  const setDashboardPeriod = useCallback((p: { year: number; month: number }) => set({ dashboardPeriod: p, sheet: null }), [set]);

  const value = useMemo<Ctx>(
    () => ({
      state,
      categoryById,
      bankById,
      refresh,
      setQuery,
      setTypeFilter,
      setBankFilter,
      toggleSort,
      closeAll,
      openUserMenu,
      openCategoryPicker,
      openCategoryDetail,
      selectCategory,
      startAddCategory,
      setNewCatText,
      saveNewCategory,
      openAddBank,
      setAddName,
      setAddType,
      saveBank,
      toggleBankActive,
      openUpload,
      pickFile,
      confirmUpload,
      goToTx,
      setHistPeriod,
      setCmpA,
      setCmpB,
      openMonthSheet,
      setDashboardPeriod,
    }),
    [
      state,
      categoryById,
      bankById,
      refresh,
      setQuery,
      setTypeFilter,
      setBankFilter,
      toggleSort,
      closeAll,
      openUserMenu,
      openCategoryPicker,
      openCategoryDetail,
      selectCategory,
      startAddCategory,
      setNewCatText,
      saveNewCategory,
      openAddBank,
      setAddName,
      setAddType,
      saveBank,
      toggleBankActive,
      openUpload,
      pickFile,
      confirmUpload,
      goToTx,
      setHistPeriod,
      setCmpA,
      setCmpB,
      openMonthSheet,
      setDashboardPeriod,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}

// ----------------------------------------------------------------------------
// Helpers
// ----------------------------------------------------------------------------
function mimeTypeFor(fileType: 'pdf' | 'csv' | 'xlsx' | 'xls') {
  switch (fileType) {
    case 'pdf':
      return 'application/pdf';
    case 'csv':
      return 'text/csv';
    case 'xlsx':
      return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    case 'xls':
      return 'application/vnd.ms-excel';
  }
}

function confirmAsync(title: string, message: string): Promise<boolean> {
  return new Promise((resolve) => {
    Alert.alert(title, message, [
      { text: 'Cancelar', style: 'cancel', onPress: () => resolve(false) },
      { text: 'Reemplazar', style: 'destructive', onPress: () => resolve(true) },
    ]);
  });
}

/**
 * Minimal CSV parser for a `date,description,amount[,reference]` shape
 * (header row optional, auto-detected). This is the one file format this
 * app genuinely parses end to end — PDF/XLSX are stored and flagged
 * `needs_review` rather than faked. Swap this for a real parser (or an
 * Edge Function calling a proper OCR/statement-parsing service for PDFs)
 * without touching anything else — the rest of the pipeline only depends
 * on getting back a ParsedTransaction[].
 */
function parseCsv(text: string): ParsedTransaction[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length === 0) return [];

  const looksLikeHeader = /[a-zA-Z]/.test(lines[0]) && !/\d{4}-\d{2}-\d{2}/.test(lines[0]);
  const dataLines = looksLikeHeader ? lines.slice(1) : lines;

  const rows: ParsedTransaction[] = [];
  for (const line of dataLines) {
    const cols = line.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
    if (cols.length < 3) continue;
    const [dateRaw, description, amountRaw, reference] = cols;
    const date = normalizeDate(dateRaw);
    const amount = Number(amountRaw.replace(/[^0-9.-]/g, ''));
    if (!date || Number.isNaN(amount)) continue;
    rows.push({
      transaction_date: date,
      description,
      original_description: description,
      amount,
      is_income: amount > 0,
      is_expense: amount < 0,
      transaction_type: amount > 0 ? 'income' : 'expense',
      reference: reference || null,
    });
  }
  return rows;
}

function normalizeDate(raw: string): string | null {
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  const m = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m) {
    const [, d, mo, y] = m;
    return `${y}-${mo.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }
  return null;
}
