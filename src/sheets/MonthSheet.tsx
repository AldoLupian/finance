import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../theme';
import { useApp } from '../context/AppContext';
import { monthLabel } from '../lib/format';

export function MonthSheet() {
  const app = useApp();
  const { state } = app;

  return (
    <View>
      <Text style={styles.title}>Mes</Text>
      {state.availablePeriods.map((p, idx) => {
        const active = state.dashboardPeriod?.year === p.year && state.dashboardPeriod?.month === p.month;
        const isLatest = state.latestPeriod?.year === p.year && state.latestPeriod?.month === p.month;
        return (
          <Pressable
            key={`${p.year}-${p.month}`}
            style={[styles.row, idx === state.availablePeriods.length - 1 && styles.rowLast]}
            onPress={() => app.setDashboardPeriod(p)}
          >
            <Text style={[styles.label, active && styles.labelActive]}>{monthLabel(p.year, p.month)}</Text>
            {isLatest && <Text style={styles.note}>Más reciente</Text>}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 16, fontFamily: fonts.sansSemibold, color: colors.ink, marginBottom: 12 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.borderSoft },
  rowLast: { borderBottomWidth: 0 },
  label: { fontSize: 14, fontFamily: fonts.sansMedium, color: colors.ink },
  labelActive: { fontFamily: fonts.sansSemibold },
  note: { fontSize: 12, color: colors.textMuted },
});
