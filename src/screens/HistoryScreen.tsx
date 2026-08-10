import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ScreenLayout } from '../components/ScreenLayout';
import { Card } from '../components/Card';
import { CategoryBar } from '../components/CategoryBar';
import { colors, fonts } from '../theme';
import { useApp, HIST, HIST_PREV, pctDelta, deltaText } from '../context/AppContext';

const MONTHS = ['Junio', 'Julio', 'Agosto'];

export default function HistoryScreen() {
  const app = useApp();
  const { state } = app;
  const banks = app.activeBanks();

  const h = HIST[state.histMonth];
  const prevKey = HIST_PREV[state.histMonth];
  const p = prevKey ? HIST[prevKey] : null;
  const hNet = h.inc - h.exp;
  const pNet = p ? p.inc - p.exp : 0;

  const histRows = [
    {
      label: 'Ingresos',
      value: app.money(h.inc),
      color: colors.ink,
      delta: p ? deltaText(pctDelta(h.inc, p.inc)) : '—',
      deltaColor: p && h.inc >= p.inc ? colors.green : colors.terracotta,
    },
    {
      label: 'Gastos',
      value: app.money(h.exp),
      color: colors.ink,
      delta: p ? deltaText(pctDelta(h.exp, p.exp)) : '—',
      deltaColor: p && h.exp <= p.exp ? colors.green : colors.terracotta,
    },
    {
      label: 'Balance neto',
      value: app.money(hNet),
      color: colors.ink,
      delta: p ? deltaText(pctDelta(hNet, pNet)) : '—',
      deltaColor: p && hNet >= pNet ? colors.green : colors.terracotta,
    },
  ];

  const A = HIST[state.cmpA];
  const B = HIST[state.cmpB];
  const cmpSame = state.cmpA === state.cmpB;
  const cmpItems: [string, number, number, boolean | null][] = [
    ['Ingresos', A.inc, B.inc, true],
    ['Gastos', A.exp, B.exp, false],
    ['Balance neto', A.inc - A.exp, B.inc - B.exp, true],
    ['Movimientos', A.tx, B.tx, null],
  ];
  const cmpRows = cmpItems.map(([label, a, b, goodIsUp]) => {
    const isCount = goodIsUp === null;
    const diff = b - a;
    const pct = a ? (diff / Math.abs(a)) * 100 : 0;
    const good = goodIsUp === null ? null : goodIsUp ? diff >= 0 : diff <= 0;
    return {
      label,
      a: isCount ? String(a) : app.money(a),
      b: isCount ? String(b) : app.money(b),
      pct: (pct >= 0 ? '+' : '−') + Math.abs(pct).toFixed(1) + '%',
      color: cmpSame ? colors.textMuted : good === null ? '#57534C' : good ? colors.green : colors.terracotta,
    };
  });

  const bankExpMax = Math.max(...banks.map((b) => b.exp));

  return (
    <ScreenLayout title="Historial">
      <View style={styles.segment}>
        {MONTHS.map((l) => {
          const active = state.histMonth === l;
          return (
            <Pressable
              key={l}
              style={[styles.segmentItem, active && styles.segmentItemActive]}
              onPress={() => app.setHistMonth(l)}
            >
              <Text style={[styles.segmentText, { color: active ? colors.ink : colors.textFaint }]}>{l}</Text>
            </Pressable>
          );
        })}
      </View>

      <Card style={styles.card}>
        <Text style={styles.histTitle}>
          {state.histMonth} 2026 · {h.tx} movimientos
        </Text>
        <View style={{ gap: 11, marginTop: 14 }}>
          {histRows.map((r) => (
            <View key={r.label} style={styles.histRow}>
              <Text style={styles.histLabel}>{r.label}</Text>
              <View style={styles.histValues}>
                <Text style={[styles.histValue, { color: r.color }]}>{r.value}</Text>
                <Text style={[styles.histDelta, { color: r.deltaColor }]}>{r.delta}</Text>
              </View>
            </View>
          ))}
        </View>
        <Text style={styles.histCompare}>{p ? `Comparado con ${prevKey!.toLowerCase()} 2026` : 'Sin mes anterior para comparar'}</Text>
      </Card>

      <Card style={styles.card}>
        <Text style={styles.sectionTitle}>Comparar meses</Text>
        <View style={styles.cmpPickRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.cmpPickLabel}>Mes A</Text>
            <View style={styles.cmpChipRow}>
              {MONTHS.map((l) => {
                const active = state.cmpA === l;
                return (
                  <Pressable
                    key={l}
                    style={[styles.cmpChip, { backgroundColor: active ? colors.ink : colors.card, borderColor: active ? colors.ink : colors.borderChip }]}
                    onPress={() => app.setCmpA(l)}
                  >
                    <Text style={[styles.cmpChipText, { color: active ? '#fff' : '#57534C' }]}>{l.slice(0, 3)}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
          <Text style={styles.vs}>vs</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.cmpPickLabel}>Mes B</Text>
            <View style={styles.cmpChipRow}>
              {MONTHS.map((l) => {
                const active = state.cmpB === l;
                return (
                  <Pressable
                    key={l}
                    style={[styles.cmpChip, { backgroundColor: active ? colors.ink : colors.card, borderColor: active ? colors.ink : colors.borderChip }]}
                    onPress={() => app.setCmpB(l)}
                  >
                    <Text style={[styles.cmpChipText, { color: active ? '#fff' : '#57534C' }]}>{l.slice(0, 3)}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>

        <View style={styles.cmpHeaderRow}>
          <View style={{ flex: 1.1 }} />
          <Text style={styles.cmpHeaderCell}>{state.cmpA} 2026</Text>
          <Text style={styles.cmpHeaderCell}>{state.cmpB} 2026</Text>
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

      <Card style={styles.card}>
        <Text style={styles.sectionTitle}>Gastos por banco</Text>
        <View style={{ gap: 13, marginTop: 15 }}>
          {banks.map((b, i) => (
            <CategoryBar
              key={b.name}
              name={b.name}
              amount={'$' + app.n(b.exp)}
              pct={Math.round((b.exp / bankExpMax) * 100)}
              color={colors.catColors[i]}
            />
          ))}
        </View>
      </Card>
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  segment: { flexDirection: 'row', gap: 6, backgroundColor: colors.track, padding: 4, borderRadius: 12 },
  segmentItem: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 9 },
  segmentItemActive: { backgroundColor: '#fff', shadowColor: '#1A1917', shadowOpacity: 0.1, shadowRadius: 2, shadowOffset: { width: 0, height: 1 } },
  segmentText: { fontSize: 13, fontFamily: fonts.sansSemibold },

  card: { padding: 17, paddingHorizontal: 16 },
  histTitle: { fontSize: 13, color: colors.textSecondary },
  histRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  histLabel: { fontSize: 13.5, color: colors.inkSoft, flexShrink: 1, minWidth: 0 },
  histValues: { flexDirection: 'row', alignItems: 'baseline', gap: 9, flexShrink: 0 },
  histValue: { fontFamily: fonts.mono, fontSize: 14 },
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
