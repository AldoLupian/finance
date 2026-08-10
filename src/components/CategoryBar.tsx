import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../theme';

export function CategoryBar({
  name,
  amount,
  pct,
  color,
  onPress,
}: {
  name: string;
  amount: string;
  pct: number;
  color: string;
  onPress?: () => void;
}) {
  const Wrapper = onPress ? Pressable : View;
  return (
    <Wrapper onPress={onPress} style={styles.row}>
      <View style={styles.top}>
        <Text style={styles.name}>{name}</Text>
        <Text style={styles.amt}>{amount}</Text>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${pct}%`, backgroundColor: color }]} />
      </View>
    </Wrapper>
  );
}

const styles = StyleSheet.create({
  row: { gap: 6 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  name: { fontSize: 13, color: colors.inkSoft, fontFamily: fonts.sans },
  amt: { fontFamily: fonts.mono, fontSize: 12, color: '#57534C' },
  track: { height: 7, borderRadius: 999, backgroundColor: colors.track, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 999 },
});
