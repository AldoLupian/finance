import React, { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts } from '../theme';
import { useAuth } from '../context/AuthContext';

export default function AuthScreen() {
  const insets = useSafeAreaInsets();
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState<'signIn' | 'signUp'>('signIn');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setError(null);
    if (!email.trim() || !password) {
      setError('Ingresa correo y contraseña.');
      return;
    }
    if (mode === 'signUp' && !fullName.trim()) {
      setError('Ingresa tu nombre.');
      return;
    }
    setBusy(true);
    const result = mode === 'signIn' ? await signIn(email.trim(), password) : await signUp(email.trim(), password, fullName.trim());
    setBusy(false);
    if (result.error) setError(result.error);
  };

  return (
    <KeyboardAvoidingView
      style={[styles.wrap, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.header}>
        <Text style={styles.title}>Finanzas</Text>
        <Text style={styles.subtitle}>{mode === 'signIn' ? 'Inicia sesión para continuar' : 'Crea tu cuenta'}</Text>
      </View>

      <View style={styles.form}>
        {mode === 'signUp' && (
          <View style={styles.field}>
            <Text style={styles.label}>Nombre completo</Text>
            <TextInput
              value={fullName}
              onChangeText={setFullName}
              placeholder="Ana Ramírez"
              placeholderTextColor={colors.textMuted}
              style={styles.input}
              autoCapitalize="words"
            />
          </View>
        )}

        <View style={styles.field}>
          <Text style={styles.label}>Correo</Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="ana.ramirez@correo.mx"
            placeholderTextColor={colors.textMuted}
            style={styles.input}
            autoCapitalize="none"
            keyboardType="email-address"
            autoComplete="email"
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Contraseña</Text>
          <TextInput
            value={password}
            onChangeText={setPassword}
            placeholder="••••••••"
            placeholderTextColor={colors.textMuted}
            style={styles.input}
            secureTextEntry
            autoComplete="password"
          />
        </View>

        {!!error && <Text style={styles.error}>{error}</Text>}

        <Pressable style={styles.submitBtn} onPress={submit} disabled={busy}>
          {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitBtnText}>{mode === 'signIn' ? 'Entrar' : 'Crear cuenta'}</Text>}
        </Pressable>

        <Pressable
          style={styles.switchBtn}
          onPress={() => {
            setError(null);
            setMode(mode === 'signIn' ? 'signUp' : 'signIn');
          }}
        >
          <Text style={styles.switchBtnText}>
            {mode === 'signIn' ? '¿No tienes cuenta? Crear una' : '¿Ya tienes cuenta? Inicia sesión'}
          </Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.appBg, paddingHorizontal: 24, justifyContent: 'center' },
  header: { marginBottom: 32 },
  title: { fontSize: 28, fontFamily: fonts.sansSemibold, color: colors.ink, letterSpacing: -0.3 },
  subtitle: { fontSize: 14, color: colors.textSecondary, marginTop: 6 },
  form: { gap: 16 },
  field: { gap: 6 },
  label: { fontSize: 11.5, color: colors.textMuted },
  input: {
    borderWidth: 1,
    borderColor: colors.borderInput,
    borderRadius: 12,
    padding: 13,
    fontSize: 14,
    backgroundColor: colors.card,
    color: colors.ink,
  },
  error: { fontSize: 12.5, color: colors.terracotta, lineHeight: 18 },
  submitBtn: { marginTop: 6, padding: 15, borderRadius: 12, backgroundColor: colors.ink, alignItems: 'center' },
  submitBtnText: { color: '#fff', fontSize: 14.5, fontFamily: fonts.sansSemibold },
  switchBtn: { padding: 10, alignItems: 'center' },
  switchBtnText: { fontSize: 13, color: colors.textSecondary },
});
