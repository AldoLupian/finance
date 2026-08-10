import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ScreenLayout } from '../components/ScreenLayout';
import { Card } from '../components/Card';
import { colors, fonts } from '../theme';
import { useAuth } from '../context/AuthContext';

export default function SettingsScreen() {
  const { session, signOut } = useAuth();

  const rows = [
    { label: 'Cuenta', sub: session?.user.email ?? '', value: '', color: colors.textMuted },
    { label: 'Cifrado de documentos', sub: 'Los archivos se guardan en buckets privados de Supabase Storage', value: 'Activo', color: colors.green },
    { label: 'Descargar mis datos', sub: 'Exporta tus movimientos', value: '›', color: colors.textMuted },
  ];

  return (
    <ScreenLayout title="Ajustes">
      <Card style={styles.card}>
        {rows.map((r, idx) => (
          <View key={r.label} style={[styles.row, idx === rows.length - 1 && styles.rowLast]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>{r.label}</Text>
              {!!r.sub && <Text style={styles.sub}>{r.sub}</Text>}
            </View>
            {!!r.value && <Text style={[styles.value, { color: r.color }]}>{r.value}</Text>}
          </View>
        ))}
      </Card>

      <Pressable style={styles.signOutBtn} onPress={signOut}>
        <Text style={styles.signOutText}>Cerrar sesión</Text>
      </Pressable>

      <Text style={styles.footer}>
        Tus documentos se cifran al subirlos y solo tu cuenta puede abrirlos (Row Level Security + buckets privados). Al eliminar un estado de cuenta se borra el archivo original de forma permanente.
      </Text>
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  card: { overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderBottomWidth: 1, borderBottomColor: colors.borderSoft },
  rowLast: { borderBottomWidth: 0 },
  label: { fontSize: 13.5, fontFamily: fonts.sansMedium, color: colors.ink },
  sub: { fontSize: 11.5, color: colors.textMuted, marginTop: 2 },
  value: { fontSize: 12, fontFamily: fonts.sansSemibold },
  signOutBtn: { marginTop: 4, padding: 14, borderRadius: 12, borderWidth: 1, borderColor: colors.terracottaBorder, backgroundColor: colors.terracottaBg, alignItems: 'center' },
  signOutText: { fontSize: 13.5, fontFamily: fonts.sansSemibold, color: colors.terracottaDark },
  footer: { marginTop: 6, marginHorizontal: 2, fontSize: 11.5, lineHeight: 19, color: colors.textMuted },
});
