import React from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, fonts } from '../theme';
import { useApp, CAT_LIST } from '../context/AppContext';

export function CategorySheet() {
  const app = useApp();
  const { state } = app;
  const catTx = state.catTx;
  if (!catTx) return null;

  const options = [...CAT_LIST, ...state.customCats.filter((c) => !CAT_LIST.includes(c))];
  const canSave = state.newCatText.trim().length > 0;

  return (
    <View>
      <Text style={styles.title}>Cambiar categoría</Text>
      <Text style={styles.subtitle}>
        {catTx.desc} · {catTx.date}
      </Text>
      <View style={styles.chips}>
        {options.map((c) => {
          const active = catTx.cat === c;
          return (
            <Pressable
              key={c}
              style={[styles.chip, { backgroundColor: active ? colors.ink : colors.card, borderColor: active ? colors.ink : colors.borderChip }]}
              onPress={() => app.selectCategory(c)}
            >
              <Text style={[styles.chipText, { color: active ? '#fff' : '#57534C' }]}>{c}</Text>
            </Pressable>
          );
        })}
      </View>

      {state.addingCat && (
        <View style={styles.addRow}>
          <TextInput
            value={state.newCatText}
            onChangeText={app.setNewCatText}
            placeholder="Nombre de la categoría"
            placeholderTextColor={colors.textMuted}
            style={styles.input}
          />
          <Pressable
            style={[styles.saveBtn, { backgroundColor: canSave ? colors.ink : '#C7C2B8' }]}
            onPress={app.saveNewCategory}
          >
            <Text style={styles.saveBtnText}>Agregar</Text>
          </Pressable>
        </View>
      )}

      <Pressable style={styles.newCatBtn} onPress={app.startAddCategory}>
        <Text style={styles.newCatText}>+ Nueva categoría</Text>
      </Pressable>

      <Pressable style={styles.doneBtn} onPress={app.closeAll}>
        <Text style={styles.doneBtnText}>Listo</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 16, fontFamily: fonts.sansSemibold, color: colors.ink },
  subtitle: { fontSize: 12.5, color: colors.textMuted, marginTop: 4, marginBottom: 14 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingVertical: 9, paddingHorizontal: 13, borderRadius: 999, borderWidth: 1 },
  chipText: { fontSize: 13, fontFamily: fonts.sansMedium },
  addRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
  input: { flex: 1, borderWidth: 1, borderColor: colors.borderInput, borderRadius: 11, paddingVertical: 11, paddingHorizontal: 12, fontSize: 13.5, backgroundColor: '#fff', color: colors.ink },
  saveBtn: { paddingVertical: 11, paddingHorizontal: 15, borderRadius: 11, justifyContent: 'center' },
  saveBtnText: { color: '#fff', fontSize: 13, fontFamily: fonts.sansSemibold },
  newCatBtn: { marginTop: 12, padding: 11, paddingHorizontal: 13, borderWidth: 1.5, borderColor: colors.borderDashed, borderStyle: 'dashed', borderRadius: 11, alignItems: 'center' },
  newCatText: { fontSize: 13, fontFamily: fonts.sansSemibold, color: colors.inkSoft },
  doneBtn: { marginTop: 18, padding: 14, borderRadius: 12, backgroundColor: colors.ink, alignItems: 'center' },
  doneBtnText: { color: '#fff', fontSize: 14, fontFamily: fonts.sansSemibold },
});
