import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { BANKS, Bank, CAT_LIST, CATS, HIST, HIST_PREV, TX } from '../data';
import { navigate } from '../navigation';

export type SheetType = 'month' | 'cat' | 'catDetail' | 'add' | 'upload' | null;
export type UploadStep = 'pick' | 'processing' | 'ocr' | 'review' | 'done';
export type UploadState = { bank: string; step: UploadStep; pct: number } | null;
export type TxRow = { i: number; date: string; desc: string; bank: string; cat: string; amt: number };
export type BankType = 'Débito' | 'Crédito' | 'Inversión';

type State = {
  month: string;
  q: string;
  typeF: 'Todos' | 'Ingresos' | 'Gastos';
  bankF: string;
  sort: 'fecha' | 'monto';
  catTx: TxRow | null;
  catDetail: string | null;
  customCats: string[];
  addingCat: boolean;
  newCatText: string;
  addName: string;
  addType: BankType;
  up: UploadState;
  histMonth: string;
  cmpA: string;
  cmpB: string;
  extraBanks: Bank[];
  off: Record<string, boolean>;
  catOverride: Record<number, string>;
  uploadedHSBC: boolean;
  sheet: SheetType;
};

const initialState: State = {
  month: 'Agosto 2026',
  q: '',
  typeF: 'Todos',
  bankF: 'Todos',
  sort: 'fecha',
  catTx: null,
  catDetail: null,
  customCats: [],
  addingCat: false,
  newCatText: '',
  addName: '',
  addType: 'Débito',
  up: null,
  histMonth: 'Agosto',
  cmpA: 'Julio',
  cmpB: 'Agosto',
  extraBanks: [],
  off: {},
  catOverride: {},
  uploadedHSBC: true,
  sheet: null,
};

function n(v: number) {
  return v.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function money(v: number) {
  return '$' + n(Math.abs(v));
}
function signed(v: number) {
  return (v < 0 ? '−$' : '+$') + n(Math.abs(v));
}
function pctDelta(current: number, previous: number) {
  return previous ? ((current - previous) / Math.abs(previous)) * 100 : 0;
}
function deltaText(pct: number) {
  return (pct >= 0 ? '+' : '−') + Math.abs(pct).toFixed(1) + '%';
}

type Ctx = {
  state: State;
  set: (patch: Partial<State>) => void;
  n: typeof n;
  money: typeof money;
  signed: typeof signed;

  activeBanks: () => Bank[];
  hasStatement: (bankName: string) => boolean;
  allTxRows: () => TxRow[];

  closeAll: () => void;
  openMonthSheet: () => void;
  selectMonth: (m: string) => void;

  openUpload: (bank: string) => void;
  startUpload: () => void;
  confirmUpload: () => void;
  goToTx: () => void;

  openCategoryDetail: (cat: string) => void;
  openCategoryPicker: (row: TxRow) => void;
  selectCategory: (cat: string) => void;
  startAddCategory: () => void;
  setNewCatText: (t: string) => void;
  saveNewCategory: () => void;

  toggleBankActive: (name: string) => void;
  openAddBank: () => void;
  setAddName: (v: string) => void;
  setAddType: (v: BankType) => void;
  saveBank: () => void;

  setQuery: (v: string) => void;
  setTypeFilter: (v: State['typeF']) => void;
  setBankFilter: (v: string) => void;
  toggleSort: () => void;

  setHistMonth: (v: string) => void;
  setCmpA: (v: string) => void;
  setCmpB: (v: string) => void;
};

const AppContext = createContext<Ctx | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<State>(initialState);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  const set = useCallback((patch: Partial<State>) => setState((s) => ({ ...s, ...patch })), []);

  const activeBanks = useCallback(() => {
    const all = [...BANKS, ...state.extraBanks];
    return all.filter((b) => !state.off[b.name]);
  }, [state.extraBanks, state.off]);

  const hasStatement = useCallback(
    (bankName: string) => {
      if (bankName === 'HSBC') return state.uploadedHSBC;
      return BANKS.some((b) => b.name === bankName);
    },
    [state.uploadedHSBC]
  );

  const allTxRows = useCallback((): TxRow[] => {
    return TX.map((t, i) => ({
      i,
      date: t[0],
      desc: t[1],
      bank: t[2],
      cat: state.catOverride[i] || t[3],
      amt: t[4],
    }));
  }, [state.catOverride]);

  const clearTimer = () => {
    if (timer.current) {
      clearInterval(timer.current);
      timer.current = null;
    }
  };

  const closeAll = useCallback(() => {
    clearTimer();
    set({ sheet: null, up: null, catTx: null, catDetail: null, addingCat: false, newCatText: '' });
  }, [set]);

  const openMonthSheet = useCallback(() => set({ sheet: 'month' }), [set]);
  const selectMonth = useCallback((m: string) => set({ month: m, sheet: null }), [set]);

  const openUpload = useCallback(
    (bank: string) => {
      clearTimer();
      set({ sheet: 'upload', up: { bank, step: 'pick', pct: 0 } });
    },
    [set]
  );

  const startUpload = useCallback(() => {
    const bank = stateRef.current.up?.bank;
    if (!bank) return;
    set({ up: { bank, step: 'processing', pct: 4 } });
    clearTimer();
    timer.current = setInterval(() => {
      setState((s) => {
        if (!s.up) return s;
        const pct = Math.min(100, s.up.pct + 7);
        const step: UploadStep = pct >= 100 ? 'review' : pct > 46 ? 'ocr' : 'processing';
        if (pct >= 100) clearTimer();
        return { ...s, up: { bank: s.up.bank, step, pct } };
      });
    }, 260);
  }, [set]);

  const confirmUpload = useCallback(() => {
    setState((s) => (s.up ? { ...s, up: { bank: s.up.bank, step: 'done', pct: 100 }, uploadedHSBC: true } : s));
  }, []);

  const goToTx = useCallback(() => {
    set({ sheet: null, up: null });
    navigate('Transactions');
  }, [set]);

  const openCategoryDetail = useCallback((cat: string) => set({ sheet: 'catDetail', catDetail: cat }), [set]);
  const openCategoryPicker = useCallback((row: TxRow) => set({ sheet: 'cat', catTx: row }), [set]);

  const selectCategory = useCallback(
    (cat: string) => {
      setState((s) => {
        if (!s.catTx) return s;
        const catOverride = { ...s.catOverride, [s.catTx.i]: cat };
        return { ...s, catOverride, catTx: { ...s.catTx, cat } };
      });
    },
    []
  );

  const startAddCategory = useCallback(() => set({ addingCat: true }), [set]);
  const setNewCatText = useCallback((t: string) => set({ newCatText: t }), [set]);

  const saveNewCategory = useCallback(() => {
    setState((s) => {
      const nm = s.newCatText.trim();
      if (!nm || !s.catTx) return s;
      const catOverride = { ...s.catOverride, [s.catTx.i]: nm };
      const customCats = s.customCats.includes(nm) ? s.customCats : [...s.customCats, nm];
      return {
        ...s,
        catOverride,
        catTx: { ...s.catTx, cat: nm },
        customCats,
        addingCat: false,
        newCatText: '',
      };
    });
  }, []);

  const toggleBankActive = useCallback((name: string) => {
    setState((s) => ({ ...s, off: { ...s.off, [name]: !s.off[name] } }));
  }, []);

  const openAddBank = useCallback(() => set({ sheet: 'add' }), [set]);
  const setAddName = useCallback((v: string) => set({ addName: v }), [set]);
  const setAddType = useCallback((v: BankType) => set({ addType: v }), [set]);

  const saveBank = useCallback(() => {
    setState((s) => {
      const nm = s.addName.trim();
      if (!nm) return s;
      const extraBanks = [
        ...s.extraBanks,
        { name: nm, mono: nm.slice(0, 2).toUpperCase(), tile: '#6E6A63', inc: 0, exp: 0, tx: 0 },
      ];
      return { ...s, extraBanks, addName: '', sheet: null };
    });
    navigate('Dashboard');
  }, []);

  const setQuery = useCallback((v: string) => set({ q: v }), [set]);
  const setTypeFilter = useCallback((v: State['typeF']) => set({ typeF: v }), [set]);
  const setBankFilter = useCallback((v: string) => set({ bankF: v }), [set]);
  const toggleSort = useCallback(() => {
    setState((s) => ({ ...s, sort: s.sort === 'fecha' ? 'monto' : 'fecha' }));
  }, []);

  const setHistMonth = useCallback((v: string) => set({ histMonth: v }), [set]);
  const setCmpA = useCallback((v: string) => set({ cmpA: v }), [set]);
  const setCmpB = useCallback((v: string) => set({ cmpB: v }), [set]);

  const value = useMemo<Ctx>(
    () => ({
      state,
      set,
      n,
      money,
      signed,
      activeBanks,
      hasStatement,
      allTxRows,
      closeAll,
      openMonthSheet,
      selectMonth,
      openUpload,
      startUpload,
      confirmUpload,
      goToTx,
      openCategoryDetail,
      openCategoryPicker,
      selectCategory,
      startAddCategory,
      setNewCatText,
      saveNewCategory,
      toggleBankActive,
      openAddBank,
      setAddName,
      setAddType,
      saveBank,
      setQuery,
      setTypeFilter,
      setBankFilter,
      toggleSort,
      setHistMonth,
      setCmpA,
      setCmpB,
    }),
    [
      state,
      set,
      activeBanks,
      hasStatement,
      allTxRows,
      closeAll,
      openMonthSheet,
      selectMonth,
      openUpload,
      startUpload,
      confirmUpload,
      goToTx,
      openCategoryDetail,
      openCategoryPicker,
      selectCategory,
      startAddCategory,
      setNewCatText,
      saveNewCategory,
      toggleBankActive,
      openAddBank,
      setAddName,
      setAddType,
      saveBank,
      setQuery,
      setTypeFilter,
      setBankFilter,
      toggleSort,
      setHistMonth,
      setCmpA,
      setCmpB,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}

export { CATS, CAT_LIST, HIST, HIST_PREV, pctDelta, deltaText };
