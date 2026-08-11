import React, { useMemo } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { DrawerNavigationProp } from '@react-navigation/drawer';
import { ScreenLayout } from '../components/ScreenLayout';
import { Card } from '../components/Card';
import { CategoryBar } from '../components/CategoryBar';
import { colors, fonts } from '../theme';
import { useApp } from '../context/AppContext';
import { usePeriodTransactions } from '../hooks/usePeriodTransactions';
import { money, n, signed, monthLabel } from '../lib/format';
import { RootDrawerParamList } from '../navigation';

export default function DashboardScreen() {
  const app = useApp();
  const navigation = useNavigation<DrawerNavigationProp<RootDrawerParamList>>();
  const { state } = app;
  const dashboardPeriod = state.dashboardPeriod;
  const isLatest = !!dashboardPeriod && !!state.latestPeriod && dashboardPeriod.year === state.latestPeriod.year && dashboardPeriod.month === state.latestPeriod.month;

  const { rows: dashboardTx } = usePeriodTransactions(dashboardPeriod);
  const activeBanks = state.banks.filter((b) => b.is_active);
  const periodTx = dashboardTx.filter((t) => activeBanks.some((b) => b.id === t.bank_id));

  const inc = periodTx.filter((t) => t.is_income).reduce((a, t) => a + t.amount, 0);
  const exp = periodTx.filter((t) => t.is_expense).reduce((a, t) => a + Math.abs(t.amount), 0);
  const txCount = periodTx.length;

  const missing = dashboardPeriod
    ? activeBanks.filter(
        (b) =>
          !state.bankStatements.some(
            (s) => s.bank_id === b.id && s.statement_year === dashboardPeriod.year && s.statement_month === dashboardPeriod.month && s.processing_status === 'processed'
          )
      )
    : [];
  const allClear = !!dashboardPeriod && missing.length === 0 && activeBanks.length > 0;

  const otrosRows = periodTx.filter((t) => t.is_expense && !t.category_id);

  const catMap = useMemo(() => {
    const m = new Map<string, number>();
    for (const t of periodTx) {
      if (!t.is_expense) continue;
      const key = t.category_id ?? '__none__';
      m.set(key, (m.get(key) ?? 0) + Math.abs(t.amount));
    }
    return m;
  }, [periodTx]);
  const topCats = Array.from(catMap.entries())
    .map(([id, amount]) => ({ id, name: id === '__none__' ? 'Sin categoría' : app.categoryById(id)?.name ?? 'Otro', amount }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 6);
  const catMax = topCats[0]?.amount || 1;

  if (state.loading) {
    return (
      <ScreenLayout title="Resumen">
        <View style={styles.center}>
          <ActivityIndicator color={colors.ink} />
        </View>
      </ScreenLayout>
    );
  }

  if (state.banks.length === 0) {
    return (
      <ScreenLayout title="Resumen">
        <Card style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>Agrega tu primer banco</Text>
          <Text style={styles.emptyBody}>Registra un banco para empezar a subir estados de cuenta y ver tu resumen financiero aquí.</Text>
          <Pressable style={styles.blackBtn} onPress={() => navigation.navigate('Banks')}>
            <Text style={styles.blackBtnText}>Ir a Mis bancos</Text>
          </Pressable>
        </Card>
      </ScreenLayout>
    );
  }

  return (
    <ScreenLayout title="Resumen">
      {dashboardPeriod ? (
        <Pressable style={styles.monthPill} onPress={app.openMonthSheet}>
          <Text style={styles.monthPillLabel}>{monthLabel(dashboardPeriod.year, dashboardPeriod.month)}</Text>
          <Text style={styles.monthPillCaret}>▾</Text>
          {isLatest && <Text style={styles.monthPillTag}>MÁS RECIENTE</Text>}
        </Pressable>
      ) : (
        <Text style={styles.periodLabel}>Sin estados de cuenta procesados</Text>
      )}

      {missing.length > 0 && (
        <Card style={styles.missingCard}>
          <View style={styles.missingRow}>
            <View style={styles.warnDot}>
              <Text style={styles.warnDotText}>!</Text>
            </View>
            <Text style={styles.missingText}>
              Falta el estado de cuenta de {dashboardPeriod ? monthLabel(dashboardPeriod.year, dashboardPeriod.month) : 'este periodo'} de {missing.map((b) => b.name).join(', ')}.
            </Text>
          </View>
          <Pressable style={styles.blackBtn} onPress={() => navigation.navigate('Statements')}>
            <Text style={styles.blackBtnText}>Subir estado de cuenta</Text>
          </Pressable>
        </Card>
      )}

      {!state.latestPeriod && (
        <Card style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>Aún no hay movimientos</Text>
          <Text style={styles.emptyBody}>Sube tu primer estado de cuenta para ver tu balance, ingresos y gastos aquí.</Text>
          <Pressable style={styles.blackBtn} onPress={() => navigation.navigate('Statements')}>
            <Text style={styles.blackBtnText}>Ir a Estados de cuenta</Text>
          </Pressable>
        </Card>
      )}

      {dashboardPeriod && (
        <Card style={styles.balanceCard}>
          <Text style={styles.balanceLabel}>BALANCE NETO</Text>
          <View style={styles.balanceRow}>
            <Text style={styles.balanceCurrency}>$</Text>
            <Text style={styles.balanceAmount}>{n(inc - exp)}</Text>
            <Text style={styles.balanceMxn}>MXN</Text>
          </View>
          <View style={styles.balanceCols}>
            <View style={[styles.miniCard, { backgroundColor: colors.greenBg }]}>
              <Text style={[styles.miniLabel, { color: colors.greenLabel }]}>Ingresos</Text>
              <Text style={[styles.miniValue, { color: colors.green }]}>{money(inc)}</Text>
            </View>
            <View style={[styles.miniCard, { backgroundColor: colors.terracottaBg }]}>
              <Text style={[styles.miniLabel, { color: colors.terracottaLabel }]}>Gastos</Text>
              <Text style={[styles.miniValue, { color: colors.terracotta }]}>{money(exp)}</Text>
            </View>
          </View>
          <View style={styles.statRow}>
            <View style={styles.statCol}>
              <Text style={styles.statValue}>{activeBanks.length}</Text>
              <Text style={styles.statLabel}>Bancos</Text>
            </View>
            <View style={[styles.statCol, styles.statColBorder]}>
              <Text style={styles.statValue}>{txCount}</Text>
              <Text style={styles.statLabel}>Movimientos</Text>
            </View>
          </View>
        </Card>
      )}

      {otrosRows.length > 0 && (
        <Pressable style={styles.otrosRow} onPress={() => app.openCategoryDetail({ id: null, name: 'Sin categoría', period: dashboardPeriod })}>
          <View style={styles.otrosDot}>
            <Text style={styles.otrosDotText}>?</Text>
          </View>
          <Text style={styles.otrosText}>{otrosRows.length} movimientos sin categoría</Text>
          <Text style={styles.otrosLink}>Revisar ›</Text>
        </Pressable>
      )}

      {allClear && (
        <View style={styles.clearRow}>
          <View style={styles.clearDot}>
            <Text style={styles.clearDotText}>✓</Text>
          </View>
          <Text style={styles.clearText}>
            Los {activeBanks.length} estados de cuenta de {dashboardPeriod ? monthLabel(dashboardPeriod.year, dashboardPeriod.month) : 'este periodo'} están procesados.
          </Text>
        </View>
      )}

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Resumen por banco</Text>
        <Pressable onPress={() => navigation.navigate('Banks')}>
          <Text style={styles.sectionLink}>Mis bancos ›</Text>
        </Pressable>
      </View>

      {activeBanks.map((b) => {
        const statement = dashboardPeriod
          ? state.bankStatements.find((s) => s.bank_id === b.id && s.statement_year === dashboardPeriod.year && s.statement_month === dashboardPeriod.month)
          : undefined;
        const ok = statement?.processing_status === 'processed';
        const bankTx = periodTx.filter((t) => t.bank_id === b.id);
        const bInc = bankTx.filter((t) => t.is_income).reduce((a, t) => a + t.amount, 0);
        const bExp = bankTx.filter((t) => t.is_expense).reduce((a, t) => a + Math.abs(t.amount), 0);
        const net = bInc - bExp;
        return (
          <Card key={b.id} style={styles.bankCard as any}>
            <Pressable onPress={() => (ok ? navigation.navigate('Transactions') : navigation.navigate('Statements'))}>
              <View style={styles.bankTop}>
                <View style={[styles.bankTile, { backgroundColor: tileColor(b.id) }]}>
                  <Text style={styles.bankTileText}>{initials(b.name)}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.bankName}>{b.alias || b.name}</Text>
                  <Text style={styles.bankSub}>{ok ? `${bankTx.length} movimientos` : 'Sin documento procesado'}</Text>
                </View>
                <View style={[styles.statusChip, { backgroundColor: ok ? colors.greenBg : colors.amberBg }]}>
                  <Text style={[styles.statusChipText, { color: ok ? colors.green : colors.amberChipFg }]}>{ok ? 'Cargado' : 'Pendiente'}</Text>
                </View>
              </View>
              <View style={styles.bankStats}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.bankStatLabel}>Ingresos</Text>
                  <Text style={[styles.bankStatValue, { color: colors.green }]}>{money(bInc)}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.bankStatLabel}>Gastos</Text>
                  <Text style={[styles.bankStatValue, { color: colors.terracotta }]}>{money(bExp)}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.bankStatLabel}>Neto</Text>
                  <Text style={[styles.bankStatValue, { color: net >= 0 ? colors.green : colors.terracotta }]}>{signed(net)}</Text>
                </View>
              </View>
            </Pressable>
          </Card>
        );
      })}

      {topCats.length > 0 && (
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
                key={c.id}
                name={c.name}
                amount={'$' + n(c.amount)}
                pct={Math.round((c.amount / catMax) * 100)}
                color={colors.catColors[i]}
                onPress={() => app.openCategoryDetail({ id: c.id === '__none__' ? null : c.id, name: c.name, period: dashboardPeriod })}
              />
            ))}
          </View>
        </Card>
      )}
    </ScreenLayout>
  );
}

const PALETTE = ['#3C5A73', '#8A4A46', '#6B4E7A', '#4A5B4E', '#7A6A3C', '#3C6E73'];
function tileColor(id: string) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return PALETTE[h % PALETTE.length];
}
function initials(name: string) {
  return name.slice(0, 2).toUpperCase();
}

const styles = StyleSheet.create({
  center: { paddingTop: 60, alignItems: 'center' },
  periodLabel: { fontFamily: fonts.sansSemibold, fontSize: 13, color: colors.ink },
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
  monthPillLabel: { fontSize: 13, fontFamily: fonts.sansSemibold, color: colors.ink },
  monthPillCaret: { fontSize: 10, color: colors.textMuted },
  monthPillTag: { fontFamily: fonts.mono, fontSize: 10, color: colors.textMuted, letterSpacing: 0.7 },

  emptyCard: { padding: 20, gap: 10, alignItems: 'flex-start' },
  emptyTitle: { fontSize: 15, fontFamily: fonts.sansSemibold, color: colors.ink },
  emptyBody: { fontSize: 13, color: colors.textSecondary, lineHeight: 19 },

  missingCard: { backgroundColor: colors.amberBg, borderColor: colors.amberBorder, padding: 15, gap: 11 },
  missingRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  warnDot: { width: 18, height: 18, borderRadius: 99, backgroundColor: colors.amber, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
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

  otrosRow: { flexDirection: 'row', alignItems: 'center', gap: 11, padding: 13, paddingHorizontal: 14, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.amberBorder, borderRadius: 12 },
  otrosDot: { width: 16, height: 16, borderRadius: 99, backgroundColor: colors.amber, alignItems: 'center', justifyContent: 'center' },
  otrosDotText: { color: '#fff', fontSize: 10, fontFamily: fonts.sansBold },
  otrosText: { flex: 1, fontSize: 12.5, color: colors.inkSoft, lineHeight: 18 },
  otrosLink: { fontSize: 12, fontFamily: fonts.sansSemibold, color: colors.textSecondary },

  clearRow: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 11, paddingHorizontal: 14, backgroundColor: colors.greenBg, borderWidth: 1, borderColor: colors.greenBorder, borderRadius: 12 },
  clearDot: { width: 16, height: 16, borderRadius: 99, backgroundColor: colors.green, alignItems: 'center', justifyContent: 'center' },
  clearDotText: { color: '#fff', fontSize: 10 },
  clearText: { flex: 1, fontSize: 12.5, color: colors.greenDeep, lineHeight: 18 },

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
