import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { ScreenLayout } from '../components/ScreenLayout';
import { Card } from '../components/Card';
import { colors, fonts } from '../theme';
import { useApp } from '../context/AppContext';
import { monthName } from '../lib/format';

function lastThreeMonths(): { year: number; month: number }[] {
  const now = new Date();
  const out: { year: number; month: number }[] = [];
  for (let i = 2; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    out.push({ year: d.getFullYear(), month: d.getMonth() + 1 });
  }
  return out;
}

export default function StatementsScreen() {
  const app = useApp();
  const { state } = app;
  const months = lastThreeMonths();

  return (
    <ScreenLayout title="Estados de cuenta">
      <Text style={styles.intro}>Cada banco por mes. Toca un mes para subir o reemplazar el documento.</Text>

      {state.loading && (
        <View style={{ paddingTop: 20, alignItems: 'center' }}>
          <ActivityIndicator color={colors.ink} />
        </View>
      )}

      {!state.loading && state.banks.length === 0 && <Text style={styles.emptyText}>Agrega un banco primero en Mis bancos.</Text>}

      {state.banks.map((b) => {
        const bankStatements = state.bankStatements.filter((s) => s.bank_id === b.id);
        const errored = bankStatements.find((s) => s.processing_status === 'error' || s.processing_status === 'needs_review');
        return (
          <Card key={b.id} style={styles.card}>
            <View style={styles.top}>
              <View style={styles.tile}>
                <Text style={styles.tileText}>{b.name.slice(0, 2).toUpperCase()}</Text>
              </View>
              <Text style={styles.name}>{b.alias || b.name}</Text>
              <Text style={styles.count}>{bankStatements.length} documentos</Text>
            </View>
            <View style={styles.monthsRow}>
              {months.map((m) => {
                const s = bankStatements.find((x) => x.statement_year === m.year && x.statement_month === m.month);
                const status = s?.processing_status;
                const done = status === 'processed';
                const pending = !s || status === 'uploaded';
                const bad = status === 'error' || status === 'needs_review';
                return (
                  <Pressable
                    key={`${m.year}-${m.month}`}
                    style={[styles.monthTile, done && styles.monthTileDone, bad && styles.monthTileError, pending && styles.monthTilePending]}
                    onPress={() => app.openUpload(b.id, b.alias || b.name, m.year, m.month)}
                  >
                    <Text style={styles.monthLabel}>{monthName(m.month).slice(0, 3)}</Text>
                    <Text
                      style={[
                        styles.monthValue,
                        done && { color: colors.green },
                        bad && { color: colors.terracotta },
                        pending && { color: colors.amberChipFg },
                      ]}
                    >
                      {done ? 'Cargado' : bad ? 'Revisar' : s ? 'Procesando' : 'Subir'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            {errored && (
              <View style={styles.errorCard}>
                <Text style={styles.errorTitle}>Requiere revisión</Text>
                <Text style={styles.errorBody}>{errored.processing_error || 'No pudimos procesar este documento automáticamente.'}</Text>
                <Pressable
                  style={styles.retryBtn}
                  onPress={() => app.openUpload(b.id, b.alias || b.name, errored.statement_year, errored.statement_month)}
                >
                  <Text style={styles.retryBtnText}>Volver a subir</Text>
                </Pressable>
              </View>
            )}
          </Card>
        );
      })}
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  intro: { fontSize: 13, lineHeight: 20, color: colors.textSecondary },
  emptyText: { fontSize: 13, color: colors.textMuted, textAlign: 'center', paddingVertical: 20 },
  card: { padding: 15 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  tile: { width: 30, height: 30, borderRadius: 9, backgroundColor: '#6E6A63', alignItems: 'center', justifyContent: 'center' },
  tileText: { fontFamily: fonts.mono, fontSize: 10, color: '#fff' },
  name: { flex: 1, fontSize: 14, fontFamily: fonts.sansSemibold, color: colors.ink },
  count: { fontSize: 11.5, color: colors.textMuted },
  monthsRow: { flexDirection: 'row', gap: 8, marginTop: 13 },
  monthTile: { flex: 1, borderWidth: 1, borderColor: colors.borderChip, backgroundColor: colors.card, borderRadius: 11, paddingVertical: 10, paddingHorizontal: 8, alignItems: 'center' },
  monthTileError: { borderColor: colors.terracottaBorder, backgroundColor: colors.terracottaBg },
  monthTileDone: { borderColor: colors.greenBorder, backgroundColor: colors.greenBg },
  monthTilePending: { borderColor: colors.amberBorder, backgroundColor: colors.amberBg },
  monthLabel: { fontFamily: fonts.mono, fontSize: 10, letterSpacing: 1, color: colors.textMuted, textTransform: 'uppercase' },
  monthValue: { fontSize: 11.5, fontFamily: fonts.sansSemibold, marginTop: 5, color: colors.inkSoft },
  errorCard: { marginTop: 12, padding: 11, paddingHorizontal: 12, backgroundColor: colors.terracottaBg, borderWidth: 1, borderColor: colors.terracottaBorder, borderRadius: 11 },
  errorTitle: { fontSize: 12.5, fontFamily: fonts.sansSemibold, color: colors.terracottaDark },
  errorBody: { fontSize: 12, color: colors.terracottaBody, lineHeight: 18, marginTop: 3 },
  retryBtn: { alignSelf: 'flex-start', marginTop: 9, paddingVertical: 7, paddingHorizontal: 13, borderRadius: 9, backgroundColor: colors.terracotta },
  retryBtnText: { color: '#fff', fontSize: 12, fontFamily: fonts.sansSemibold },
});
