import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ScreenLayout } from '../components/ScreenLayout';
import { Card } from '../components/Card';
import { colors, fonts } from '../theme';

const ROWS = [
  { label: 'Autenticación en dos pasos', sub: 'Código por app autenticadora', value: 'Activa', color: colors.green },
  { label: 'Cifrado de documentos', sub: 'AES-256 en reposo y en tránsito', value: 'Activo', color: colors.green },
  { label: 'Sesiones activas', sub: 'iPhone 15 · Chrome macOS', value: '2', color: colors.textSecondary },
  { label: 'Descargar mis datos', sub: 'Exporta movimientos en CSV', value: '›', color: colors.textMuted },
  { label: 'Eliminar documentos', sub: 'Borrado permanente de archivos', value: '›', color: colors.terracotta },
];

export default function SettingsScreen() {
  return (
    <ScreenLayout title="Ajustes">
      <Card style={styles.card}>
        {ROWS.map((r, idx) => (
          <Pressable key={r.label} style={[styles.row, idx === ROWS.length - 1 && styles.rowLast]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>{r.label}</Text>
              <Text style={styles.sub}>{r.sub}</Text>
            </View>
            <Text style={[styles.value, { color: r.color }]}>{r.value}</Text>
          </Pressable>
        ))}
      </Card>
      <Text style={styles.footer}>
        Tus documentos se cifran al subirlos y solo tu cuenta puede abrirlos. Al eliminar un estado de cuenta se borra el archivo original de forma permanente.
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
  footer: { marginTop: 6, marginHorizontal: 2, fontSize: 11.5, lineHeight: 19, color: colors.textMuted },
});
