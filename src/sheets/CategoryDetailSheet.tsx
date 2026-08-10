import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../theme';
import { useApp } from '../context/AppContext';

export function CategoryDetailSheet() {
  const app = useApp();
  const { state } = app;
  const catDetail = state.catDetail;
  const banks = app.activeBanks();

  const rows = useMemo(() => {
    if (!catDetail) return [];
    return app
      .allTxRows()
      .filter((r) => r.cat === catDetail && r.amt < 0 && banks.some((b) => b.name === r.bank));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [catDetail, state.catOverride, state.off, state.extraBanks]);

  if (!catDetail) return null;
  const total = rows.reduce((a, r) => a + Math.abs(r.amt), 0);

  return (
    <View>
      <View style={styles.header}>
        <Text style={styles.title}>{catDetail}</Text>
        <Text style={styles.total}>{app.money(total)}</Text>
      </View>
      <Text style={styles.subtitle}>
        {rows.length} {rows.length === 1 ? 'movimiento' : 'movimientos'} · {state.month}
      </Text>
      <View style={styles.list}>
        {rows.map((r, idx) => (
          <Pressable
            key={r.i}
            style={[styles.row, idx === rows.length - 1 && styles.rowLast]}
            onPress={() => app.openCategoryPicker(r)}
          >
            <Text style={styles.date}>{r.date}</Text>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.desc} numberOfLines={1}>
                {r.desc}
              </Text>
              <Text style={styles.bank}>{r.bank}</Text>
            </View>
            <Text style={styles.amt}>{app.money(r.amt)}</Text>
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
