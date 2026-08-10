import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { ScreenLayout } from '../components/ScreenLayout';
import { Card } from '../components/Card';
import { colors, fonts } from '../theme';
import { useApp } from '../context/AppContext';

export default function BanksScreen() {
  const app = useApp();
  const { state } = app;

  return (
    <ScreenLayout title="Mis bancos">
      <Text style={styles.intro}>Al desactivar un banco dejas de recibir avisos de estados de cuenta faltantes. Su historial se conserva.</Text>

      {state.loading && (
        <View style={{ paddingTop: 20, alignItems: 'center' }}>
          <ActivityIndicator color={colors.ink} />
        </View>
      )}

      {state.banks.map((b) => {
        const txCount = state.transactions.filter((t) => t.bank_id === b.id).length;
        return (
          <Card key={b.id} style={[styles.row, { opacity: b.is_active ? 1 : 0.55 }]}>
            <View style={[styles.tile, { backgroundColor: '#6E6A63' }]}>
              <Text style={styles.tileText}>{b.name.slice(0, 2).toUpperCase()}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{b.alias || b.name}</Text>
              <Text style={styles.sub}>{b.is_active ? (txCount ? `Activo · ${txCount} movimientos` : 'Activo · sin movimientos aún') : 'Desactivado · historial conservado'}</Text>
            </View>
            <Pressable style={[styles.track, { backgroundColor: b.is_active ? colors.green : '#D6D1C8' }]} onPress={() => app.toggleBankActive(b.id, !b.is_active)}>
              <View style={[styles.knob, { transform: [{ translateX: b.is_active ? 17 : 0 }] }]} />
            </Pressable>
          </Card>
        );
      })}

      {!state.loading && state.banks.length === 0 && (
        <Text style={styles.emptyText}>Todavía no has agregado ningún banco.</Text>
      )}

      <Pressable style={styles.addBtn} onPress={app.openAddBank}>
        <Text style={styles.addBtnText}>+ Agregar banco</Text>
      </Pressable>
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  intro: { fontSize: 13, lineHeight: 20, color: colors.textSecondary },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 15 },
  tile: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  tileText: { fontFamily: fonts.mono, fontSize: 11, color: '#fff' },
  name: { fontSize: 14.5, fontFamily: fonts.sansSemibold, color: colors.ink },
  sub: { fontSize: 11.5, color: colors.textMuted, marginTop: 2 },
  track: { width: 42, height: 25, borderRadius: 999, padding: 3, justifyContent: 'center' },
  knob: { width: 19, height: 19, borderRadius: 999, backgroundColor: '#fff', shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 2, shadowOffset: { width: 0, height: 1 } },
  emptyText: { fontSize: 13, color: colors.textMuted, textAlign: 'center', paddingVertical: 12 },
  addBtn: { marginTop: 2, padding: 15, borderWidth: 1.5, borderColor: colors.borderDashed, borderStyle: 'dashed', borderRadius: 16, alignItems: 'center' },
  addBtnText: { fontSize: 13.5, fontFamily: fonts.sansSemibold, color: colors.inkSoft },
});
