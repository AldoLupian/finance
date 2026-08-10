import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../theme';
import { useApp } from '../context/AppContext';
import { MONTH_OPTIONS } from '../data';

export function MonthSheet() {
  const app = useApp();
  return (
    <View>
      <Text style={styles.title}>Mes</Text>
      {MONTH_OPTIONS.map(([label, note], idx) => {
        const active = app.state.month === label;
        return (
          <Pressable
            key={label}
            style={[styles.row, idx === MONTH_OPTIONS.length - 1 && styles.rowLast]}
            onPress={() => app.selectMonth(label)}
          >
            <Text style={[styles.label, active && styles.labelActive]}>{label}</Text>
            <Text style={styles.note}>{note}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 16, fontFamily: fonts.sansSemibold, color: colors.ink, marginBottom: 12 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14, paddingHorizontal: 4, borderBottomWidth: 1, borderBottomColor: colors.borderSoft },
  rowLast: { borderBottomWidth: 0 },
  label: { fontSize: 14, color: colors.ink, fontFamily: fonts.sans },
  labelActive: { fontFamily: fonts.sansSemibold },
  note: { fontSize: 12, color: colors.textMuted },
});
