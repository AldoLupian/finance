import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { DrawerNavigationProp } from '@react-navigation/drawer';
import { useNavigation } from '@react-navigation/native';
import { colors, fonts } from '../theme';
import { RootDrawerParamList } from '../navigation';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';

export function Header({ title }: { title: string }) {
  const navigation = useNavigation<DrawerNavigationProp<RootDrawerParamList>>();
  const app = useApp();
  const { session } = useAuth();
  return (
    <View style={styles.wrap}>
      <Pressable onPress={() => navigation.openDrawer()} style={styles.menuBtn} hitSlop={8}>
        <View style={styles.bar} />
        <View style={styles.bar} />
        <View style={[styles.bar, styles.barShort]} />
      </Pressable>
      <Text style={styles.title}>{title}</Text>
      <View style={styles.bell}>
        <View style={styles.bellIcon} />
        <View style={styles.bellDot} />
      </View>
      <Pressable style={styles.avatar} onPress={() => app.openUserMenu()}>
        <Text style={styles.avatarText}>{initials(session?.user.user_metadata?.full_name, session?.user.email)}</Text>
      </Pressable>
    </View>
  );
}

function initials(fullName: string | undefined, email: string | undefined) {
  const source = fullName?.trim() || email?.trim() || '';
  if (!source) return '';
  if (fullName?.trim()) {
    const parts = fullName.trim().split(/\s+/);
    return (parts[0][0] + (parts[1]?.[0] ?? '')).toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 12,
    backgroundColor: colors.appBg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  menuBtn: {
    width: 34,
    height: 34,
    marginLeft: -6,
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 7,
    borderRadius: 9,
  },
  bar: { height: 1.6, backgroundColor: colors.ink, borderRadius: 2, width: '100%' },
  barShort: { width: 11 },
  title: { flex: 1, fontSize: 16, fontFamily: fonts.sansSemibold, color: colors.ink, letterSpacing: -0.16 },
  bell: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellIcon: {
    width: 13,
    height: 12,
    borderWidth: 1.6,
    borderColor: '#4A4640',
    borderRadius: 6,
    borderBottomLeftRadius: 3,
    borderBottomRightRadius: 3,
  },
  bellDot: {
    position: 'absolute',
    top: 5,
    right: 5,
    width: 7,
    height: 7,
    borderRadius: 99,
    backgroundColor: colors.terracotta,
    borderWidth: 1.5,
    borderColor: colors.appBg,
  },
  avatar: {
    width: 30,
    height: 30,
    borderRadius: 99,
    backgroundColor: '#E6E1D8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontFamily: fonts.mono, fontSize: 11, color: '#57534C' },
});
