import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { ScreenLayout } from '../components/ScreenLayout';
import { Card } from '../components/Card';
import { CategoryBar } from '../components/CategoryBar';
import { colors, fonts } from '../theme';
import { useApp } from '../context/AppContext';
import * as api from '../lib/api';
import type { TransactionRow } from '../lib/database.types';
import { money, n, monthLabel, monthName, pctDelta, deltaText } from '../lib/format';

type Period = { year: number; month: number };

function usePeriodTransactions(period: Period | null) {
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

function summarize(rows: TransactionRow[]) {
  const inc = rows.filter((t) => t.is_income).reduce((a, t) => a + t.amount, 0);
  const exp = rows.filter((t) => t.is_expense).reduce((a, t) => a + Math.abs(t.amount), 0);
  return { inc, exp, net: inc - exp, tx: rows.length };
}

export default function HistoryScreen() {
  const app = useApp();
  const { state } = app;
  const periods = state.availablePeriods;

  const histPeriod = state.histPeriod ?? periods[0] ?? null;
  const histIdx = histPeriod ? periods.findIndex((p) => p.year === histPeriod.year && p.month === histPeriod.month) : -1;
  const prevPeriod = histIdx >= 0 ? periods[histIdx + 1] ?? null : null;

  const { rows: histRows, loading: histLoading } = usePeriodTransactions(histPeriod);
  const { rows: prevRows } = usePeriodTransactions(prevPeriod);
  const { rows: aRows } = usePeriodTransactions(state.cmpA);
  const { rows: bRows } = usePeriodTransactions(state.cmpB);

  const h = summarize(histRows);
  const p = prevPeriod ? summarize(prevRows) : null;

  const A = summarize(aRows);
  const B = summarize(bRows);
  const cmpSame = !!state.cmpA && !!state.cmpB && state.cmpA.year === state.cmpB.year && state.cmpA.month === state.cmpB.month;
  const cmpItems: [string, number, number, boolean | null][] = [
    ['Ingresos', A.inc, B.inc, true],
    ['Gastos', A.exp, B.exp, false],
    ['Balance neto', A.net, B.net, true],
    ['Movimientos', A.tx, B.tx, null],
  ];
  const cmpRows = cmpItems.map(([label, a, b, goodIsUp]) => {
    const isCount = goodIsUp === null;
    const diff = b - a;
    const pct = a ? (diff / Math.abs(a)) * 100 : 0;
    const good = goodIsUp === null ? null : goodIsUp ? diff >= 0 : diff <= 0;
    return {
      label,
      a: isCount ? String(a) : money(a),
      b: isCount ? String(b) : money(b),
      pct: (pct >= 0 ? '+' : '−') + Math.abs(pct).toFixed(1) + '%',
      color: cmpSame ? colors.textMuted : good === null ? '#57534C' : good ? colors.green : colors.terracotta,
    };
  });

  const bankExpByBank = new Map<string, number>();
  for (const t of histRows) {
    if (!t.is_expense) continue;
    bankExpByBank.set(t.bank_id, (bankExpByBank.get(t.bank_id) ?? 0) + Math.abs(t.amount));
  }
  const bankBars = Array.from(bankExpByBank.entries())
    .map(([bankId, amt]) => ({ bankId, name: app.bankById(bankId)?.name ?? '—', amt }))
    .sort((x, y) => y.amt - x.amt);
  const bankExpMax = Math.max(1, ...bankBars.map((b) => b.amt));

  if (state.loading) {
    return (
      <ScreenLayout title="Historial">
        <View style={{ paddingTop: 60, alignItems: 'center' }}>
          <ActivityIndicator color={colors.ink} />
        </View>
      </ScreenLayout>
    );
  }

  if (periods.length === 0) {
    return (
      <ScreenLayout title="Historial">
        <Card style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>Sin historial todavía</Text>
          <Text style={styles.emptyBody}>Procesa al menos un estado de cuenta para ver comparaciones mes a mes aquí.</Text>
        </Card>
      </ScreenLayout>
    );
  }

  return (
    <ScreenLayout title="Historial">
      <View style={styles.segmentScroll}>
        {periods.slice(0, 6).map((per) => {
          const active = histPeriod?.year === per.year && histPeriod?.month === per.month;
          return (
            <Pressable key={`${per.year}-${per.month}`} style={[styles.segmentItem, active && styles.segmentItemActive]} onPress={() => app.setHistPeriod(per)}>
              <Text style={[styles.segmentText, { color: active ? colors.ink : colors.textFaint }]}>{monthName(per.month).slice(0, 3)}</Text>
            </Pressable>
          );
        })}
      </View>

      <Card style={styles.card}>
        <Text style={styles.histTitle}>
          {histPeriod ? monthLabel(histPeriod.year, histPeriod.month) : ''} · {histLoading ? '…' : h.tx} movimientos
        </Text>
        <View style={{ gap: 11, marginTop: 14 }}>
          <HistRow label="Ingresos" value={money(h.inc)} delta={p ? deltaText(pctDelta(h.inc, p.inc)) : '—'} good={!!p && h.inc >= p.inc} hasPrev={!!p} />
          <HistRow label="Gastos" value={money(h.exp)} delta={p ? deltaText(pctDelta(h.exp, p.exp)) : '—'} good={!!p && h.exp <= p.exp} hasPrev={!!p} />
          <HistRow label="Balance neto" value={money(h.net)} delta={p ? deltaText(pctDelta(h.net, p.net)) : '—'} good={!!p && h.net >= p.net} hasPrev={!!p} />
        </View>
        <Text style={styles.histCompare}>{p && prevPeriod ? `Comparado con ${monthLabel(prevPeriod.year, prevPeriod.month)}` : 'Sin mes anterior para comparar'}</Text>
      </Card>

      {periods.length > 1 && (
        <Card style={styles.card}>
          <Text style={styles.sectionTitle}>Comparar meses</Text>
          <View style={styles.cmpPickRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.cmpPickLabel}>Mes A</Text>
              <View style={styles.cmpChipRow}>
                {periods.slice(0, 3).map((per) => (
                  <PeriodChip key={`a-${per.year}-${per.month}`} per={per} active={state.cmpA} onPress={() => app.setCmpA(per)} />
                ))}
              </View>
            </View>
            <Text style={styles.vs}>vs</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.cmpPickLabel}>Mes B</Text>
              <View style={styles.cmpChipRow}>
                {periods.slice(0, 3).map((per) => (
                  <PeriodChip key={`b-${per.year}-${per.month}`} per={per} active={state.cmpB} onPress={() => app.setCmpB(per)} />
                ))}
              </View>
            </View>
          </View>

          <View style={styles.cmpHeaderRow}>
            <View style={{ flex: 1.1 }} />
            <Text style={styles.cmpHeaderCell}>{state.cmpA ? monthName(state.cmpA.month).slice(0, 3) : ''}</Text>
            <Text style={styles.cmpHeaderCell}>{state.cmpB ? monthName(state.cmpB.month).slice(0, 3) : ''}</Text>
            <Text style={[styles.cmpHeaderCell, { width: 58 }]}>Cambio</Text>
          </View>
          {cmpRows.map((r) => (
            <View key={r.label} style={styles.cmpRow}>
              <Text style={styles.cmpLabel}>{r.label}</Text>
              <Text style={styles.cmpValA}>{r.a}</Text>
              <Text style={styles.cmpValB}>{r.b}</Text>
              <Text style={[styles.cmpPct, { color: r.color }]}>{r.pct}</Text>
            </View>
          ))}
          {cmpSame && <Text style={styles.cmpHint}>Selecciona dos meses distintos para ver el cambio.</Text>}
        </Card>
      )}

      {bankBars.length > 0 && (
        <Card style={styles.card}>
          <Text style={styles.sectionTitle}>Gastos por banco</Text>
          <View style={{ gap: 13, marginTop: 15 }}>
            {bankBars.map((b, i) => (
              <CategoryBar key={b.bankId} name={b.name} amount={'$' + n(b.amt)} pct={Math.round((b.amt / bankExpMax) * 100)} color={colors.catColors[i % colors.catColors.length]} />
            ))}
          </View>
        </Card>
      )}
    </ScreenLayout>
  );
}

function PeriodChip({ per, active, onPress }: { per: Period; active: Period | null; onPress: () => void }) {
  const isActive = active?.year === per.year && active?.month === per.month;
  return (
    <Pressable style={[styles.cmpChip, { backgroundColor: isActive ? colors.ink : colors.card, borderColor: isActive ? colors.ink : colors.borderChip }]} onPress={onPress}>
      <Text style={[styles.cmpChipText, { color: isActive ? '#fff' : '#57534C' }]}>{monthName(per.month).slice(0, 3)}</Text>
    </Pressable>
  );
}

function HistRow({ label, value, delta, good, hasPrev }: { label: string; value: string; delta: string; good: boolean; hasPrev: boolean }) {
  return (
    <View style={styles.histRow}>
      <Text style={styles.histLabel}>{label}</Text>
      <View style={styles.histValues}>
        <Text style={styles.histValue}>{value}</Text>
        <Text style={[styles.histDelta, { color: hasPrev ? (good ? colors.green : colors.terracotta) : colors.textMuted }]}>{delta}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  emptyCard: { padding: 20, gap: 8 },
  emptyTitle: { fontSize: 15, fontFamily: fonts.sansSemibold, color: colors.ink },
  emptyBody: { fontSize: 13, color: colors.textSecondary, lineHeight: 19 },

  segmentScroll: { flexDirection: 'row', gap: 6, backgroundColor: colors.track, padding: 4, borderRadius: 12 },
  segmentItem: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 9 },
  segmentItemActive: { backgroundColor: '#fff', shadowColor: '#1A1917', shadowOpacity: 0.1, shadowRadius: 2, shadowOffset: { width: 0, height: 1 } },
  segmentText: { fontSize: 13, fontFamily: fonts.sansSemibold },

  card: { padding: 17, paddingHorizontal: 16 },
  histTitle: { fontSize: 13, color: colors.textSecondary },
  histRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  histLabel: { fontSize: 13.5, color: colors.inkSoft, flexShrink: 1, minWidth: 0 },
  histValues: { flexDirection: 'row', alignItems: 'baseline', gap: 9, flexShrink: 0 },
  histValue: { fontFamily: fonts.mono, fontSize: 14, color: colors.ink },
  histDelta: { fontSize: 11.5, fontFamily: fonts.sansSemibold, minWidth: 52, textAlign: 'right' },
  histCompare: { marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border, fontSize: 11.5, color: colors.textMuted },

  sectionTitle: { fontSize: 15, fontFamily: fonts.sansSemibold, color: colors.ink, letterSpacing: -0.15 },
  cmpPickRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 13 },
  cmpPickLabel: { fontFamily: fonts.mono, fontSize: 10, letterSpacing: 1, color: colors.textMuted, textTransform: 'uppercase', marginBottom: 6 },
  cmpChipRow: { flexDirection: 'row', gap: 5 },
  cmpChip: { flex: 1, alignItems: 'center', paddingVertical: 7, borderRadius: 9, borderWidth: 1 },
  cmpChipText: { fontSize: 12, fontFamily: fonts.sansSemibold },
  vs: { alignSelf: 'flex-end', paddingBottom: 8, fontSize: 12, color: colors.textMuted },

  cmpHeaderRow: { flexDirection: 'row', gap: 10, marginTop: 16, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: colors.border },
  cmpHeaderCell: { flex: 1, textAlign: 'right', fontSize: 11, color: colors.textMuted },
  cmpRow: { flexDirection: 'row', gap: 10, alignItems: 'baseline', paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: colors.borderSoft },
  cmpLabel: { flex: 1.1, fontSize: 12.5, color: colors.inkSoft },
  cmpValA: { flex: 1, textAlign: 'right', fontFamily: fonts.mono, fontSize: 11.5, color: colors.textFaint },
  cmpValB: { flex: 1, textAlign: 'right', fontFamily: fonts.mono, fontSize: 11.5, color: colors.ink },
  cmpPct: { width: 58, textAlign: 'right', fontSize: 11.5, fontFamily: fonts.sansSemibold },
  cmpHint: { marginTop: 11, fontSize: 11.5, color: colors.textMuted, lineHeight: 17 },
});
