import React, { useMemo } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { ScreenLayout } from '../components/ScreenLayout';
import { Card } from '../components/Card';
import { Chip } from '../components/Chip';
import { colors, fonts } from '../theme';
import { useApp } from '../context/AppContext';
import { signed } from '../lib/format';

export default function TransactionsScreen() {
  const app = useApp();
  const { state } = app;

  const rows = useMemo(() => {
    let r = state.transactions;
    if (state.q.trim()) {
      const q = state.q.trim().toLowerCase();
      r = r.filter((row) => row.description.toLowerCase().includes(q) || (app.categoryById(row.category_id)?.name ?? '').toLowerCase().includes(q));
    }
    if (state.typeF === 'Ingresos') r = r.filter((row) => row.is_income);
    if (state.typeF === 'Gastos') r = r.filter((row) => row.is_expense);
    if (state.bankF !== 'Todos') r = r.filter((row) => row.bank_id === state.bankF);
    if (state.sort === 'monto') r = [...r].sort((a, b) => Math.abs(b.amount) - Math.abs(a.amount));
    return r;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.transactions, state.q, state.typeF, state.bankF, state.sort, state.categories]);

  if (state.loading) {
    return (
      <ScreenLayout title="Movimientos">
        <View style={{ paddingTop: 60, alignItems: 'center' }}>
          <ActivityIndicator color={colors.ink} />
        </View>
      </ScreenLayout>
    );
  }

  return (
    <ScreenLayout title="Movimientos">
      <View style={styles.searchRow}>
        <View style={styles.searchDot} />
        <TextInput
          value={state.q}
          onChangeText={app.setQuery}
          placeholder="Buscar movimiento o categoría"
          placeholderTextColor={colors.textMuted}
          style={styles.searchInput}
        />
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
        {(['Todos', 'Ingresos', 'Gastos'] as const).map((l) => (
          <Chip key={l} label={l} active={state.typeF === l} onPress={() => app.setTypeFilter(l)} />
        ))}
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.chipRow, { marginTop: -4 }]}>
        <Chip label="Todos" active={state.bankF === 'Todos'} onPress={() => app.setBankFilter('Todos')} />
        {state.banks.map((b) => (
          <Chip key={b.id} label={b.alias || b.name} active={state.bankF === b.id} onPress={() => app.setBankFilter(b.id)} />
        ))}
      </ScrollView>

      <View style={styles.countRow}>
        <Text style={styles.countText}>
          {rows.length} DE {state.transactions.length} MOVIMIENTOS
        </Text>
        <Pressable style={styles.sortBtn} onPress={app.toggleSort}>
          <Text style={styles.sortLabel}>{state.sort === 'fecha' ? 'Fecha' : 'Monto'}</Text>
          <Text style={styles.sortIcon}>⇅</Text>
        </Pressable>
      </View>

      <Card style={styles.listCard}>
        {rows.map((r, idx) => {
          const bank = app.bankById(r.bank_id);
          const cat = app.categoryById(r.category_id);
          return (
            <Pressable key={r.id} style={[styles.row, idx === rows.length - 1 && styles.rowLast]} onPress={() => app.openCategoryPicker(r)}>
              <Text style={styles.date}>{formatShortDate(r.transaction_date)}</Text>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={styles.desc} numberOfLines={1}>
                  {r.description}
                </Text>
                <View style={styles.metaRow}>
                  <Text style={styles.bank}>{bank?.alias || bank?.name || ''}</Text>
                  <View style={styles.metaDot} />
                  <Text style={styles.catTag}>{cat?.name ?? 'Sin categoría'}</Text>
                </View>
              </View>
              <Text style={[styles.amt, { color: r.amount >= 0 ? colors.green : colors.inkSoft }]}>{signed(r.amount)}</Text>
            </Pressable>
          );
        })}
        {rows.length === 0 && (
          <View style={styles.empty}>
            <View style={styles.emptyBox} />
            <Text style={styles.emptyTitle}>Sin resultados</Text>
            <Text style={styles.emptyBody}>Ningún movimiento coincide con estos filtros, o aún no has subido estados de cuenta.</Text>
          </View>
        )}
      </Card>
    </ScreenLayout>
  );
}

function formatShortDate(isoDate: string) {
  const [, m, d] = isoDate.split('-');
  const months = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  return `${d} ${months[Number(m) - 1] ?? m}`;
}

const styles = StyleSheet.create({
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 9, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.borderChip, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 13 },
  searchDot: { width: 12, height: 12, borderWidth: 1.6, borderColor: colors.textMuted, borderRadius: 99 },
  searchInput: { flex: 1, fontSize: 13.5, color: colors.ink, padding: 0 },
  chipRow: { flexDirection: 'row', gap: 7, paddingBottom: 2 },
  countRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  countText: { fontFamily: fonts.mono, fontSize: 11, color: colors.textMuted, letterSpacing: 0.4 },
  sortBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6, paddingHorizontal: 11, borderRadius: 999, borderWidth: 1, borderColor: colors.borderChip, backgroundColor: colors.card },
  sortLabel: { fontSize: 12, color: colors.inkSoft },
  sortIcon: { fontSize: 10, color: colors.textMuted },
  listCard: { overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 13, paddingHorizontal: 14, borderBottomWidth: 1, borderBottomColor: colors.borderSoft },
  rowLast: { borderBottomWidth: 0 },
  date: { width: 38, fontFamily: fonts.mono, fontSize: 11, color: colors.textMuted, lineHeight: 15 },
  desc: { fontSize: 13.5, fontFamily: fonts.sansMedium, color: colors.ink },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 3 },
  bank: { fontSize: 11, color: colors.textMuted },
  metaDot: { width: 2, height: 2, borderRadius: 99, backgroundColor: '#C7C2B8' },
  catTag: { fontSize: 11, color: colors.textSecondary, paddingVertical: 1, paddingHorizontal: 6, borderRadius: 5, backgroundColor: '#F2EFE9' },
  amt: { fontFamily: fonts.mono, fontSize: 13, fontWeight: '500' },
  empty: { padding: 44, paddingHorizontal: 24, alignItems: 'center' },
  emptyBox: { width: 34, height: 34, borderRadius: 10, borderWidth: 1.5, borderColor: '#C7C2B8', borderStyle: 'dashed', marginBottom: 12 },
  emptyTitle: { fontSize: 13.5, fontFamily: fonts.sansSemibold, color: colors.ink },
  emptyBody: { fontSize: 12.5, color: colors.textMuted, marginTop: 4, lineHeight: 18, textAlign: 'center' },
});
