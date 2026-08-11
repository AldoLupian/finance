import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../theme';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { navigate } from '../navigation';

export function UserMenuSheet() {
  const app = useApp();
  const { session, signOut } = useAuth();
  const fullName = session?.user.user_metadata?.full_name as string | undefined;

  return (
    <View>
      <View style={styles.header}>
        <Text style={styles.name}>{fullName?.trim() || session?.user.email || ''}</Text>
        {!!fullName?.trim() && <Text style={styles.email}>{session?.user.email}</Text>}
      </View>
      <Pressable style={styles.row} onPress={app.closeAll}>
        <Text style={styles.rowText}>Perfil</Text>
      </Pressable>
      <Pressable
        style={styles.row}
        onPress={() => {
          app.closeAll();
          navigate('Settings');
        }}
      >
        <Text style={styles.rowText}>Ajustes</Text>
      </Pressable>
      <Pressable
        style={styles.row}
        onPress={() => {
          app.closeAll();
          signOut();
        }}
      >
        <Text style={[styles.rowText, styles.signOutText]}>Cerrar sesión</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingBottom: 14 },
  name: { fontSize: 15, fontFamily: fonts.sansSemibold, color: colors.ink },
  email: { fontSize: 12, color: colors.textMuted, marginTop: 3 },
  row: { paddingVertical: 14, borderTopWidth: 1, borderTopColor: colors.borderSoft },
  rowText: { fontSize: 14, color: colors.ink },
  signOutText: { fontFamily: fonts.sansSemibold, color: colors.terracotta },
});
