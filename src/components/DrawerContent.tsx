import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { DrawerContentComponentProps } from '@react-navigation/drawer';
import { colors, fonts } from '../theme';
import { DRAWER_ITEMS } from '../navigation';

export function DrawerContent({ state, navigation }: DrawerContentComponentProps) {
  const activeRoute = state.routeNames[state.index];

  return (
    <View style={styles.wrap}>
      <View style={styles.profile}>
        <Text style={styles.name}>Ana Ramírez</Text>
        <Text style={styles.email}>ana.ramirez@correo.mx</Text>
      </View>

      {DRAWER_ITEMS.map((item) => {
        const active = item.route === activeRoute;
        return (
          <Pressable
            key={item.route}
            onPress={() => navigation.navigate(item.route)}
            style={[styles.item, active && styles.itemActive]}
          >
            <View style={[styles.dot, { backgroundColor: active ? colors.green : colors.chipDot }]} />
            <Text
              style={[
                styles.label,
                { color: active ? colors.ink : '#57534C', fontFamily: active ? fonts.sansSemibold : fonts.sansMedium },
              ]}
            >
              {item.label}
            </Text>
          </Pressable>
        );
      })}

      <View style={{ flex: 1 }} />
      <Text style={styles.footer}>Sesión cifrada · v1.0</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.appBg, paddingHorizontal: 14, paddingTop: 20, paddingBottom: 20 },
  profile: { paddingHorizontal: 12, paddingBottom: 18 },
  name: { fontSize: 17, fontFamily: fonts.sansSemibold, color: colors.ink, letterSpacing: -0.34 },
  email: { fontSize: 12, color: colors.textMuted, marginTop: 3, fontFamily: fonts.sans },
  item: { flexDirection: 'row', alignItems: 'center', gap: 11, padding: 12, borderRadius: 11 },
  itemActive: { backgroundColor: colors.drawerActiveBg },
  dot: { width: 6, height: 6, borderRadius: 99 },
  label: { fontSize: 14 },
  footer: { padding: 12, fontSize: 12, color: colors.textMuted, fontFamily: fonts.mono },
});
