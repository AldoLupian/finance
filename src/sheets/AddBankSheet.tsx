import React from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, fonts } from '../theme';
import { useApp } from '../context/AppContext';
import type { BankAccountType } from '../lib/database.types';

const TYPES: { value: BankAccountType; label: string }[] = [
  { value: 'debit', label: 'Débito' },
  { value: 'credit', label: 'Crédito' },
  { value: 'investment', label: 'Inversión' },
  { value: 'savings', label: 'Ahorro' },
];

export function AddBankSheet() {
  const app = useApp();
  const { state } = app;
  const canSave = state.addName.trim().length > 0;

  return (
    <View>
      <Text style={styles.title}>Agregar banco</Text>
      <Text style={styles.fieldLabel}>Nombre</Text>
      <TextInput
        value={state.addName}
        onChangeText={app.setAddName}
        placeholder="Ej. Banorte"
        placeholderTextColor={colors.textMuted}
        style={styles.input}
      />
      <Text style={[styles.fieldLabel, { marginTop: 14 }]}>Tipo de cuenta</Text>
      <View style={styles.typeRow}>
        {TYPES.map((t) => {
          const active = state.addType === t.value;
          return (
            <Pressable
              key={t.value}
              style={[styles.typeChip, { backgroundColor: active ? colors.ink : colors.card, borderColor: active ? colors.ink : colors.borderChip }]}
              onPress={() => app.setAddType(t.value)}
            >
              <Text style={[styles.typeChipText, { color: active ? '#fff' : '#57534C' }]}>{t.label}</Text>
            </Pressable>
          );
        })}
      </View>
      <Pressable style={[styles.saveBtn, { backgroundColor: canSave ? colors.ink : '#C7C2B8' }]} onPress={app.saveBank} disabled={!canSave}>
        <Text style={styles.saveBtnText}>Guardar banco</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 16, fontFamily: fonts.sansSemibold, color: colors.ink, marginBottom: 14 },
  fieldLabel: { fontSize: 11.5, color: colors.textMuted, marginBottom: 6 },
  input: { width: '100%', borderWidth: 1, borderColor: colors.borderInput, borderRadius: 12, padding: 13, fontSize: 14, backgroundColor: '#fff', color: colors.ink },
  typeRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  typeChip: { flexGrow: 1, alignItems: 'center', paddingVertical: 11, paddingHorizontal: 6, borderRadius: 11, borderWidth: 1, minWidth: '22%' },
  typeChipText: { fontSize: 13, fontFamily: fonts.sansMedium },
  saveBtn: { marginTop: 18, padding: 14, borderRadius: 12, alignItems: 'center' },
  saveBtnText: { color: '#fff', fontSize: 14, fontFamily: fonts.sansSemibold },
});
