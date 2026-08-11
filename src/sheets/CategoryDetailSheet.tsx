import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../theme';
import { useApp } from '../context/AppContext';
import { usePeriodTransactions } from '../hooks/usePeriodTransactions';
import { money, monthLabel } from '../lib/format';

export function CategoryDetailSheet() {
  const app = useApp();
  const { state } = app;
  const target = state.catDetail;
  const { rows: periodTx } = usePeriodTransactions(target?.period ?? null);

  const rows = useMemo(() => {
    if (!target) return [];
    return periodTx.filter((t) => t.is_expense && (target.id === null ? !t.category_id : t.category_id === target.id));
  }, [target, periodTx]);

  if (!target) return null;
  const total = rows.reduce((a, r) => a + Math.abs(r.amount), 0);

  return (
    <View>
      <View style={styles.header}>
        <Text style={styles.title}>{target.name}</Text>
        <Text style={styles.total}>{money(total)}</Text>
      </View>
      <Text style={styles.subtitle}>
        {rows.length} {rows.length === 1 ? 'movimiento' : 'movimientos'}
        {target.period ? ` · ${monthLabel(target.period.year, target.period.month)}` : ''}
      </Text>
      <View style={styles.list}>
        {rows.map((r, idx) => (
          <Pressable key={r.id} style={[styles.row, idx === rows.length - 1 && styles.rowLast]} onPress={() => app.openCategoryPicker(r)}>
            <Text style={styles.date}>{r.transaction_date.slice(5)}</Text>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.desc} numberOfLines={1}>
                {r.description}
              </Text>
              <Text style={styles.bank}>{app.bankById(r.bank_id)?.name ?? ''}</Text>
            </View>
            <Text style={styles.amt}>{money(r.amount)}</Text>
          </Pressable>
        ))}
      </View>
      <Pressable style={styles.closeBtn} onPress={app.closeAll}>
        <Text style={styles.closeBtnText}>Cerrar</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  title: { fontSize: 16, fontFamily: fonts.sansSemibold, color: colors.ink },
  total: { fontFamily: fonts.mono, fontSize: 13, color: colors.terracotta },
  subtitle: { fontSize: 12, color: colors.textMuted, marginTop: 3, marginBottom: 14 },
  list: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 14, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 13, paddingHorizontal: 14, borderBottomWidth: 1, borderBottomColor: colors.borderSoft },
  rowLast: { borderBottomWidth: 0 },
  date: { width: 38, fontFamily: fonts.mono, fontSize: 11, color: colors.textMuted },
  desc: { fontSize: 13.5, fontFamily: fonts.sansMedium, color: colors.ink },
  bank: { fontSize: 11, color: colors.textMuted, marginTop: 3 },
  amt: { fontFamily: fonts.mono, fontSize: 13, color: colors.inkSoft },
  closeBtn: { marginTop: 18, padding: 14, borderRadius: 12, backgroundColor: colors.ink, alignItems: 'center' },
  closeBtnText: { color: '#fff', fontSize: 14, fontFamily: fonts.sansSemibold },
});
