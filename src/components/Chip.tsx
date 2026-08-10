import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { colors, fonts } from '../theme';

export function Chip({
  label,
  active,
  onPress,
  flex,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
  flex?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.chip,
        flex && { flex: 1, alignItems: 'center' },
        { backgroundColor: active ? colors.ink : colors.card, borderColor: active ? colors.ink : colors.borderChip },
      ]}
    >
      <Text style={[styles.label, { color: active ? '#fff' : '#57534C' }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexShrink: 0,
    paddingVertical: 7,
    paddingHorizontal: 13,
    borderRadius: 999,
    borderWidth: 1,
  },
  label: { fontSize: 12.5, fontFamily: fonts.sansMedium },
});
