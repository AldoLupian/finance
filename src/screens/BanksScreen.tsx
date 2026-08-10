import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ScreenLayout } from '../components/ScreenLayout';
import { Card } from '../components/Card';
import { colors, fonts } from '../theme';
import { BANKS } from '../data';
import { useApp } from '../context/AppContext';

export default function BanksScreen() {
  const app = useApp();
  const { state } = app;
  const allBanks = [...BANKS, ...state.extraBanks];

  return (
    <ScreenLayout title="Mis bancos">
      <Text style={styles.intro}>
        Al desactivar un banco dejas de recibir avisos de estados de cuenta faltantes. Su historial se conserva.
      </Text>

      {allBanks.map((b) => {
        const on = !state.off[b.name];
        return (
          <Card key={b.name} style={[styles.row, { opacity: on ? 1 : 0.55 }]}>
            <View style={[styles.tile, { backgroundColor: b.tile }]}>
              <Text style={styles.tileText}>{b.mono}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{b.name}</Text>
              <Text style={styles.sub}>
                {on ? (b.tx ? `Activo · ${b.tx} movimientos en agosto` : 'Activo · sin estados de cuenta') : 'Desactivado · historial conservado'}
              </Text>
            </View>
            <Pressable
              style={[styles.track, { backgroundColor: on ? colors.green : '#D6D1C8' }]}
              onPress={() => app.toggleBankActive(b.name)}
            >
              <View style={[styles.knob, { transform: [{ translateX: on ? 17 : 0 }] }]} />
            </Pressable>
          </Card>
        );
      })}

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
  addBtn: { marginTop: 2, padding: 15, borderWidth: 1.5, borderColor: colors.borderDashed, borderStyle: 'dashed', borderRadius: 16, alignItems: 'center' },
  addBtnText: { fontSize: 13.5, fontFamily: fonts.sansSemibold, color: colors.inkSoft },
});
