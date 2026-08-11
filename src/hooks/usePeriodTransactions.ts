import { useEffect, useState } from 'react';
import * as api from '../lib/api';
import type { TransactionRow } from '../lib/database.types';

type Period = { year: number; month: number };

export function usePeriodTransactions(period: Period | null) {
  const [rows, setRows] = useState<TransactionRow[]>([]);
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    let cancelled = false;
    if (!period) {
      setRows([]);
      return;
    }
    setLoading(true);
    api
      .listTransactionsForPeriod(period.year, period.month)
      .then((r) => {
        if (!cancelled) {
          setRows(r as unknown as TransactionRow[]);
          setLoading(false);
        }
      })
      .catch(() => setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [period?.year, period?.month]);
  return { rows, loading };
}
