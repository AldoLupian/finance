import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ScreenLayout } from '../components/ScreenLayout';
import { Card } from '../components/Card';
import { colors, fonts } from '../theme';
import { useApp } from '../context/AppContext';

export default function StatementsScreen() {
  const app = useApp();
  const banks = app.activeBanks();

  return (
    <ScreenLayout title="Estados de cuenta">
      <Text style={styles.intro}>Cada banco por mes. Toca un mes pendiente para subir el documento.</Text>

      {banks.map((b) => {
        const ok = app.hasStatement(b.name);
        const hasError = b.name === 'Nu';
        const months = [
          { month: 'Jun', ...(hasError ? { label: 'Error', error: true } : { label: 'Cargado', error: false }) },
          { month: 'Jul', label: 'Cargado', error: false },
          ok
            ? { month: 'Ago', label: 'Cargado', error: false, done: true }
            : { month: 'Ago', label: 'Subir', error: false, pending: true },
        ];
        return (
          <Card key={b.name} style={styles.card}>
            <View style={styles.top}>
              <View style={[styles.tile, { backgroundColor: b.tile }]}>
                <Text style={styles.tileText}>{b.mono}</Text>
              </View>
              <Text style={styles.name}>{b.name}</Text>
              <Text style={styles.count}>{ok ? '3 documentos' : '2 documentos'}</Text>
            </View>
            <View style={styles.monthsRow}>
              {months.map((m: any) => (
                <Pressable
                  key={m.month}
                  style={[
                    styles.monthTile,
                    m.error && styles.monthTileError,
                    m.done && styles.monthTileDone,
                    m.pending && styles.monthTilePending,
                  ]}
                  onPress={() => app.openUpload(b.name)}
                >
                  <Text style={styles.monthLabel}>{m.month}</Text>
                  <Text
                    style={[
                      styles.monthValue,
                      m.error && { color: colors.terracotta },
                      m.done && { color: colors.green },
                      m.pending && { color: colors.amberChipFg },
                      !m.error && !m.done && !m.pending && { color: colors.inkSoft },
                    ]}
                  >
                    {m.label}
                  </Text>
                </Pressable>
              ))}
            </View>
            {hasError && (
              <View style={styles.errorCard}>
                <Text style={styles.errorTitle}>No pudimos leer el PDF de junio</Text>
                <Text style={styles.errorBody}>El archivo está protegido con contraseña. Quita la contraseña y súbelo otra vez.</Text>
                <Pressable style={styles.retryBtn} onPress={() => app.openUpload(b.name)}>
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
  card: { padding: 15 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  tile: { width: 30, height: 30, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  tileText: { fontFamily: fonts.mono, fontSize: 10, color: '#fff' },
  name: { flex: 1, fontSize: 14, fontFamily: fonts.sansSemibold, color: colors.ink },
  count: { fontSize: 11.5, color: colors.textMuted },
  monthsRow: { flexDirection: 'row', gap: 8, marginTop: 13 },
  monthTile: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.borderChip,
    backgroundColor: colors.card,
    borderRadius: 11,
    paddingVertical: 10,
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  monthTileError: { borderColor: colors.terracottaBorder, backgroundColor: colors.terracottaBg },
  monthTileDone: { borderColor: colors.greenBorder, backgroundColor: colors.greenBg },
  monthTilePending: { borderColor: colors.amberBorder, backgroundColor: colors.amberBg },
  monthLabel: { fontFamily: fonts.mono, fontSize: 10, letterSpacing: 1, color: colors.textMuted, textTransform: 'uppercase' },
  monthValue: { fontSize: 11.5, fontFamily: fonts.sansSemibold, marginTop: 5 },
  errorCard: { marginTop: 12, padding: 11, paddingHorizontal: 12, backgroundColor: colors.terracottaBg, borderWidth: 1, borderColor: colors.terracottaBorder, borderRadius: 11 },
  errorTitle: { fontSize: 12.5, fontFamily: fonts.sansSemibold, color: colors.terracottaDark },
  errorBody: { fontSize: 12, color: colors.terracottaBody, lineHeight: 18, marginTop: 3 },
  retryBtn: { alignSelf: 'flex-start', marginTop: 9, paddingVertical: 7, paddingHorizontal: 13, borderRadius: 9, backgroundColor: colors.terracotta },
  retryBtnText: { color: '#fff', fontSize: 12, fontFamily: fonts.sansSemibold },
});
