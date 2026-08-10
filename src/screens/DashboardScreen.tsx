import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { DrawerNavigationProp } from '@react-navigation/drawer';
import { ScreenLayout } from '../components/ScreenLayout';
import { Card } from '../components/Card';
import { CategoryBar } from '../components/CategoryBar';
import { colors, fonts } from '../theme';
import { useApp, CATS } from '../context/AppContext';
import { RootDrawerParamList } from '../navigation';

export default function DashboardScreen() {
  const app = useApp();
  const navigation = useNavigation<DrawerNavigationProp<RootDrawerParamList>>();
  const { state } = app;

  const banks = app.activeBanks();
  const inc = banks.reduce((a, b) => a + b.inc, 0);
  const exp = banks.reduce((a, b) => a + b.exp, 0);
  const txCount = banks.reduce((a, b) => a + b.tx, 0);
  const missing = banks.filter((b) => !app.hasStatement(b.name));
  const allClear = missing.length === 0 && banks.length === 4;
  const hasMissing = missing.length > 0;
  const missingText = hasMissing
    ? `Falta el estado de cuenta de agosto de ${missing.map((b) => b.name).join(', ')}. Súbelo para completar el resumen del mes.`
    : '';

  const rows = app.allTxRows();
  const otrosRows = rows.filter((r) => r.cat === 'Otros' && r.amt < 0 && banks.some((b) => b.name === r.bank));
  const hasOtros = otrosRows.length > 0;

  const catMax = CATS[0][1];
  const topCats = useMemo(() => CATS.slice(0, 6), []);

  return (
    <ScreenLayout title="Resumen">
      <Pressable style={styles.monthPill} onPress={app.openMonthSheet}>
        <Text style={styles.monthPillText}>{state.month}</Text>
        <Text style={styles.monthCaret}>▾</Text>
        <Text style={styles.monthTag}>MÁS RECIENTE</Text>
      </Pressable>

      {hasMissing && (
        <Card style={styles.missingCard}>
          <View style={styles.missingRow}>
            <View style={styles.warnDot}>
              <Text style={styles.warnDotText}>!</Text>
            </View>
            <Text style={styles.missingText}>{missingText}</Text>
          </View>
          <Pressable
            style={styles.blackBtn}
            onPress={() => app.openUpload(missing.length ? missing[0].name : 'HSBC')}
          >
            <Text style={styles.blackBtnText}>Subir estado de cuenta</Text>
          </Pressable>
        </Card>
      )}

      <Card style={styles.balanceCard}>
        <Text style={styles.balanceLabel}>BALANCE NETO</Text>
        <View style={styles.balanceRow}>
          <Text style={styles.balanceCurrency}>$</Text>
          <Text style={styles.balanceAmount}>{app.n(inc - exp)}</Text>
          <Text style={styles.balanceMxn}>MXN</Text>
        </View>
        <View style={styles.balanceCols}>
          <View style={[styles.miniCard, { backgroundColor: colors.greenBg }]}>
            <Text style={[styles.miniLabel, { color: colors.greenLabel }]}>Ingresos</Text>
            <Text style={[styles.miniValue, { color: colors.green }]}>{app.money(inc)}</Text>
          </View>
          <View style={[styles.miniCard, { backgroundColor: colors.terracottaBg }]}>
            <Text style={[styles.miniLabel, { color: colors.terracottaLabel }]}>Gastos</Text>
            <Text style={[styles.miniValue, { color: colors.terracotta }]}>{app.money(exp)}</Text>
          </View>
        </View>
        <View style={styles.statRow}>
          <View style={styles.statCol}>
            <Text style={styles.statValue}>{banks.length}</Text>
            <Text style={styles.statLabel}>Bancos</Text>
          </View>
          <View style={[styles.statCol, styles.statColBorder]}>
            <Text style={styles.statValue}>{txCount}</Text>
            <Text style={styles.statLabel}>Movimientos</Text>
          </View>
          <View style={[styles.statCol, styles.statColBorder, { flex: 1.3 }]}>
            <Text style={styles.statValue}>$128,430</Text>
            <Text style={styles.statLabel}>Saldo disponible</Text>
          </View>
        </View>
      </Card>

      {hasOtros && (
        <Pressable style={styles.otrosRow} onPress={() => app.openCategoryDetail('Otros')}>
          <View style={styles.otrosDot}>
            <Text style={styles.otrosDotText}>?</Text>
          </View>
          <Text style={styles.otrosText}>{otrosRows.length} movimientos sin categoría detectada por OCR</Text>
          <Text style={styles.otrosLink}>Revisar ›</Text>
        </Pressable>
      )}

      {allClear && (
        <View style={styles.clearRow}>
          <View style={styles.clearDot}>
            <Text style={styles.clearDotText}>✓</Text>
          </View>
          <Text style={styles.clearText}>Los 4 estados de cuenta de agosto están procesados.</Text>
        </View>
      )}

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Resumen por banco</Text>
        <Pressable onPress={() => navigation.navigate('Banks')}>
          <Text style={styles.sectionLink}>Mis bancos ›</Text>
        </Pressable>
      </View>

      {banks.map((b) => {
        const ok = app.hasStatement(b.name);
        const net = b.inc - b.exp;
        return (
          <Card
            key={b.name}
            style={styles.bankCard as any}
          >
            <Pressable
              onPress={() => (ok ? navigation.navigate('Transactions') : app.openUpload(b.name))}
            >
              <View style={styles.bankTop}>
                <View style={[styles.bankTile, { backgroundColor: b.tile }]}>
                  <Text style={styles.bankTileText}>{b.mono}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.bankName}>{b.name}</Text>
                  <Text style={styles.bankSub}>
                    {ok ? `Agosto 2026 · ${b.tx} movimientos` : 'Agosto 2026 · sin documento'}
                  </Text>
                </View>
                <View
                  style={[
                    styles.statusChip,
                    { backgroundColor: ok ? colors.greenBg : colors.amberBg },
                  ]}
                >
                  <Text style={[styles.statusChipText, { color: ok ? colors.green : colors.amberChipFg }]}>
                    {ok ? 'Cargado' : 'Pendiente'}
                  </Text>
                </View>
              </View>
              <View style={styles.bankStats}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.bankStatLabel}>Ingresos</Text>
                  <Text style={[styles.bankStatValue, { color: colors.green }]}>{app.money(b.inc)}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.bankStatLabel}>Gastos</Text>
                  <Text style={[styles.bankStatValue, { color: colors.terracotta }]}>{app.money(b.exp)}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.bankStatLabel}>Neto</Text>
                  <Text style={[styles.bankStatValue, { color: net >= 0 ? colors.green : colors.terracotta }]}>
                    {app.signed(net)}
                  </Text>
                </View>
              </View>
            </Pressable>
          </Card>
        );
      })}

      <Card style={styles.catsCard}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Gastos por categoría</Text>
          <Pressable onPress={() => navigation.navigate('History')}>
            <Text style={styles.sectionLink}>Ver todo ›</Text>
          </Pressable>
        </View>
        <View style={{ gap: 13, marginTop: 15 }}>
          {topCats.map((c, i) => (
            <CategoryBar
              key={c[0]}
              name={c[0]}
              amount={'$' + app.n(c[1])}
              pct={Math.round((c[1] / catMax) * 100)}
              color={colors.catColors[i]}
              onPress={() => app.openCategoryDetail(c[0])}
            />
          ))}
        </View>
      </Card>
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  monthPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 7,
    paddingHorizontal: 13,
    borderRadius: 999,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.borderChip,
  },
  monthPillText: { fontSize: 13, fontFamily: fonts.sansSemibold, color: colors.ink },
  monthCaret: { fontSize: 10, color: colors.textMuted },
  monthTag: { fontFamily: fonts.mono, fontSize: 10, color: colors.textMuted, letterSpacing: 0.5 },

  missingCard: { backgroundColor: colors.amberBg, borderColor: colors.amberBorder, padding: 15, gap: 11 },
  missingRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  warnDot: {
    width: 18,
    height: 18,
    borderRadius: 99,
    backgroundColor: colors.amber,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  warnDotText: { color: '#fff', fontSize: 12, fontFamily: fonts.sansBold },
  missingText: { flex: 1, fontSize: 13, lineHeight: 19, color: colors.amberText, fontFamily: fonts.sans },
  blackBtn: { alignSelf: 'flex-start', paddingVertical: 9, paddingHorizontal: 15, borderRadius: 10, backgroundColor: colors.ink },
  blackBtnText: { color: '#fff', fontSize: 13, fontFamily: fonts.sansSemibold },

  balanceCard: { padding: 18, paddingTop: 20, paddingBottom: 16 },
  balanceLabel: { fontFamily: fonts.mono, fontSize: 10, letterSpacing: 1.4, color: colors.textMuted, textTransform: 'uppercase' },
  balanceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6, marginTop: 8 },
  balanceCurrency: { fontSize: 15, color: colors.textSecondary, fontFamily: fonts.sansMedium },
  balanceAmount: { fontSize: 38, fontFamily: fonts.sansSemibold, color: colors.ink, letterSpacing: -1.1 },
  balanceMxn: { fontSize: 13, color: colors.textMuted, fontFamily: fonts.mono },
  balanceCols: { flexDirection: 'row', gap: 8, marginTop: 16 },
  miniCard: { flex: 1, borderRadius: 12, padding: 11, paddingHorizontal: 12 },
  miniLabel: { fontSize: 11, fontFamily: fonts.sansSemibold },
  miniValue: { fontSize: 17, fontFamily: fonts.sansSemibold, marginTop: 3, letterSpacing: -0.17 },
  statRow: { flexDirection: 'row', marginTop: 16, paddingTop: 14, borderTopWidth: 1, borderTopColor: colors.border },
  statCol: { flex: 1 },
  statColBorder: { borderLeftWidth: 1, borderLeftColor: colors.border, paddingLeft: 14 },
  statValue: { fontSize: 16, fontFamily: fonts.sansSemibold, color: colors.ink },
  statLabel: { fontSize: 11, color: colors.textMuted, marginTop: 2 },

  otrosRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    padding: 13,
    paddingHorizontal: 14,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.amberBorder,
    borderRadius: 12,
  },
  otrosDot: { width: 16, height: 16, borderRadius: 99, backgroundColor: colors.amber, alignItems: 'center', justifyContent: 'center' },
  otrosDotText: { color: '#fff', fontSize: 10, fontFamily: fonts.sansBold },
  otrosText: { flex: 1, fontSize: 12.5, color: colors.inkSoft, lineHeight: 18 },
  otrosLink: { fontSize: 12, fontFamily: fonts.sansSemibold, color: colors.textSecondary },

  clearRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 11,
    paddingHorizontal: 14,
    backgroundColor: colors.greenBg,
    borderWidth: 1,
    borderColor: colors.greenBorder,
    borderRadius: 12,
  },
  clearDot: { width: 16, height: 16, borderRadius: 99, backgroundColor: colors.green, alignItems: 'center', justifyContent: 'center' },
  clearDotText: { color: '#fff', fontSize: 10 },
  clearText: { fontSize: 12.5, color: colors.greenDeep, lineHeight: 18 },

  sectionHeader: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  sectionTitle: { fontSize: 15, fontFamily: fonts.sansSemibold, color: colors.ink, letterSpacing: -0.15 },
  sectionLink: { fontSize: 12, color: colors.textSecondary },

  bankCard: { padding: 15 },
  bankTop: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  bankTile: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  bankTileText: { fontFamily: fonts.mono, fontSize: 11, color: '#fff' },
  bankName: { fontSize: 14.5, fontFamily: fonts.sansSemibold, color: colors.ink },
  bankSub: { fontSize: 11.5, color: colors.textMuted, marginTop: 1 },
  statusChip: { paddingVertical: 4, paddingHorizontal: 9, borderRadius: 999 },
  statusChipText: { fontSize: 10.5, fontFamily: fonts.sansSemibold },
  bankStats: { flexDirection: 'row', gap: 14, marginTop: 13, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.borderSoft },
  bankStatLabel: { fontSize: 10.5, color: colors.textMuted },
  bankStatValue: { fontSize: 13.5, fontFamily: fonts.sansSemibold, marginTop: 2 },

  catsCard: { padding: 17, paddingHorizontal: 16, marginTop: 4 },
});
