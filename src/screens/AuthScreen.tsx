import React, { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts } from '../theme';
import { useAuth } from '../context/AuthContext';

type Mode = 'login' | 'signup' | 'signupSent' | 'forgot' | 'forgotSent';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
function isEmail(v: string) {
  return EMAIL_RE.test(v.trim());
}
function isStrongPw(v: string) {
  return v.length >= 8 && /[A-Za-z]/.test(v) && /\d/.test(v);
}

export default function AuthScreen() {
  const insets = useSafeAreaInsets();
  const { signIn, signUp, resetPassword } = useAuth();
  const [mode, setMode] = useState<Mode>('login');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPw, setShowLoginPw] = useState(false);

  const [signName, setSignName] = useState('');
  const [signEmail, setSignEmail] = useState('');
  const [signPw, setSignPw] = useState('');
  const [signPw2, setSignPw2] = useState('');
  const [showSignPw, setShowSignPw] = useState(false);
  const [showSignPw2, setShowSignPw2] = useState(false);

  const [forgotEmail, setForgotEmail] = useState('');

  const goTo = (next: Mode) => {
    setError(null);
    setMode(next);
  };

  const submitLogin = async () => {
    if (busy) return;
    if (!loginEmail.trim() || !loginPassword) {
      setError('Ingresa tu correo y contraseña.');
      return;
    }
    if (!isEmail(loginEmail)) {
      setError('Ingresa un correo válido.');
      return;
    }
    setError(null);
    setBusy(true);
    const result = await signIn(loginEmail.trim(), loginPassword);
    setBusy(false);
    if (result.error) setError('El correo o la contraseña son incorrectos.');
    else setLoginPassword('');
  };

  const submitSignup = async () => {
    if (busy) return;
    if (!signName.trim() || !signEmail.trim() || !signPw) {
      setError('Completa todos los campos.');
      return;
    }
    if (!isEmail(signEmail)) {
      setError('Ingresa un correo válido.');
      return;
    }
    if (signPw !== signPw2) {
      setError('Las contraseñas no coinciden.');
      return;
    }
    if (!isStrongPw(signPw)) {
      setError('La contraseña debe tener al menos 8 caracteres, con letras y números.');
      return;
    }
    setError(null);
    setBusy(true);
    const result = await signUp(signEmail.trim(), signPw, signName.trim());
    setBusy(false);
    if (result.error) setError(result.error);
    else setMode('signupSent');
  };

  const submitForgot = async () => {
    if (busy) return;
    if (!forgotEmail.trim() || !isEmail(forgotEmail)) {
      setError('Ingresa un correo válido.');
      return;
    }
    setError(null);
    setBusy(true);
    await resetPassword(forgotEmail.trim());
    setBusy(false);
    setMode('forgotSent');
  };

  return (
    <KeyboardAvoidingView
      style={[styles.wrap, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        {mode === 'login' && (
          <View>
            <View style={styles.header}>
              <Text style={styles.title}>Finanzas</Text>
              <Text style={styles.subtitle}>Gestiona tus finanzas con claridad y seguridad.</Text>
            </View>
            <View style={styles.form}>
              <View style={styles.field}>
                <Text style={styles.label}>Correo</Text>
                <TextInput
                  value={loginEmail}
                  onChangeText={setLoginEmail}
                  placeholder="ana.ramirez@correo.mx"
                  placeholderTextColor={colors.textMuted}
                  style={styles.input}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  autoComplete="email"
                />
              </View>
              <View style={styles.field}>
                <View style={styles.labelRow}>
                  <Text style={styles.label}>Contraseña</Text>
                  <Pressable onPress={() => goTo('forgot')}>
                    <Text style={styles.linkSmall}>¿Olvidaste tu contraseña?</Text>
                  </Pressable>
                </View>
                <View style={styles.pwWrap}>
                  <TextInput
                    value={loginPassword}
                    onChangeText={setLoginPassword}
                    placeholder="••••••••"
                    placeholderTextColor={colors.textMuted}
                    style={styles.pwInput}
                    secureTextEntry={!showLoginPw}
                    autoComplete="password"
                  />
                  <Pressable style={styles.pwToggle} onPress={() => setShowLoginPw((v) => !v)}>
                    <Text style={styles.pwToggleText}>{showLoginPw ? 'Ocultar' : 'Mostrar'}</Text>
                  </Pressable>
                </View>
              </View>

              {!!error && <Text style={styles.error}>{error}</Text>}

              <Pressable style={[styles.submitBtn, busy && styles.submitBtnBusy]} onPress={submitLogin} disabled={busy}>
                {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitBtnText}>Entrar</Text>}
              </Pressable>

              <Pressable style={styles.switchBtn} onPress={() => goTo('signup')}>
                <Text style={styles.switchBtnText}>
                  ¿No tienes cuenta? <Text style={styles.switchBtnTextStrong}>Crear una</Text>
                </Text>
              </Pressable>
            </View>
          </View>
        )}

        {mode === 'signup' && (
          <View>
            <View style={styles.header}>
              <Text style={styles.title}>Finanzas</Text>
              <Text style={styles.subtitle}>Crea tu cuenta para empezar.</Text>
            </View>
            <View style={styles.form}>
              <View style={styles.field}>
                <Text style={styles.label}>Nombre completo</Text>
                <TextInput
                  value={signName}
                  onChangeText={setSignName}
                  placeholder="Ana Ramírez"
                  placeholderTextColor={colors.textMuted}
                  style={styles.input}
                  autoCapitalize="words"
                />
              </View>
              <View style={styles.field}>
                <Text style={styles.label}>Correo</Text>
                <TextInput
                  value={signEmail}
                  onChangeText={setSignEmail}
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
                <View style={styles.pwWrap}>
                  <TextInput
                    value={signPw}
                    onChangeText={setSignPw}
                    placeholder="Mínimo 8 caracteres"
                    placeholderTextColor={colors.textMuted}
                    style={styles.pwInput}
                    secureTextEntry={!showSignPw}
                  />
                  <Pressable style={styles.pwToggle} onPress={() => setShowSignPw((v) => !v)}>
                    <Text style={styles.pwToggleText}>{showSignPw ? 'Ocultar' : 'Mostrar'}</Text>
                  </Pressable>
                </View>
              </View>
              <View style={styles.field}>
                <Text style={styles.label}>Confirmar contraseña</Text>
                <View style={styles.pwWrap}>
                  <TextInput
                    value={signPw2}
                    onChangeText={setSignPw2}
                    placeholder="Repite tu contraseña"
                    placeholderTextColor={colors.textMuted}
                    style={styles.pwInput}
                    secureTextEntry={!showSignPw2}
                  />
                  <Pressable style={styles.pwToggle} onPress={() => setShowSignPw2((v) => !v)}>
                    <Text style={styles.pwToggleText}>{showSignPw2 ? 'Ocultar' : 'Mostrar'}</Text>
                  </Pressable>
                </View>
              </View>

              {!!error && <Text style={styles.error}>{error}</Text>}

              <Pressable style={[styles.submitBtn, busy && styles.submitBtnBusy]} onPress={submitSignup} disabled={busy}>
                {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitBtnText}>Crear cuenta</Text>}
              </Pressable>

              <Pressable style={styles.switchBtn} onPress={() => goTo('login')}>
                <Text style={styles.switchBtnText}>
                  ¿Ya tienes cuenta? <Text style={styles.switchBtnTextStrong}>Inicia sesión</Text>
                </Text>
              </Pressable>
            </View>
          </View>
        )}

        {mode === 'signupSent' && (
          <View style={styles.confirmWrap}>
            <View style={styles.confirmCircle}>
              <Text style={styles.confirmCheck}>✓</Text>
            </View>
            <Text style={styles.confirmTitle}>Cuenta creada</Text>
            <Text style={styles.confirmBody}>
              Revisa <Text style={styles.confirmBold}>{signEmail}</Text> para confirmar tu cuenta antes de iniciar sesión.
            </Text>
            <Pressable style={styles.submitBtn} onPress={() => goTo('login')}>
              <Text style={styles.submitBtnText}>Ir a iniciar sesión</Text>
            </Pressable>
          </View>
        )}

        {mode === 'forgot' && (
          <View>
            <View style={styles.header}>
              <Text style={styles.title}>Recuperar contraseña</Text>
              <Text style={styles.subtitle}>Te enviaremos un enlace para restablecerla.</Text>
            </View>
            <View style={styles.form}>
              <View style={styles.field}>
                <Text style={styles.label}>Correo</Text>
                <TextInput
                  value={forgotEmail}
                  onChangeText={setForgotEmail}
                  placeholder="ana.ramirez@correo.mx"
                  placeholderTextColor={colors.textMuted}
                  style={styles.input}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  autoComplete="email"
                />
              </View>

              {!!error && <Text style={styles.error}>{error}</Text>}

              <Pressable style={[styles.submitBtn, busy && styles.submitBtnBusy]} onPress={submitForgot} disabled={busy}>
                {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitBtnText}>Enviar enlace</Text>}
              </Pressable>

              <Pressable style={styles.switchBtn} onPress={() => goTo('login')}>
                <Text style={styles.switchBtnText}>Volver a iniciar sesión</Text>
              </Pressable>
            </View>
          </View>
        )}

        {mode === 'forgotSent' && (
          <View style={styles.confirmWrap}>
            <View style={styles.confirmCircle}>
              <Text style={styles.confirmCheck}>✓</Text>
            </View>
            <Text style={styles.confirmTitle}>Revisa tu correo</Text>
            <Text style={styles.confirmBody}>Si existe una cuenta con ese correo, enviamos un enlace para restablecer tu contraseña.</Text>
            <Pressable style={styles.submitBtn} onPress={() => goTo('login')}>
              <Text style={styles.submitBtnText}>Volver a iniciar sesión</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.appBg, paddingHorizontal: 24 },
  scroll: { flexGrow: 1, justifyContent: 'center' },
  header: { marginBottom: 32, alignItems: 'center' },
  title: { fontSize: 22, fontFamily: fonts.sansSemibold, color: colors.ink, letterSpacing: -0.3, textAlign: 'center' },
  subtitle: { fontSize: 13.5, color: colors.textSecondary, marginTop: 10, textAlign: 'center', lineHeight: 19 },
  form: { gap: 14 },
  field: { gap: 6 },
  labelRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  label: { fontSize: 11.5, color: colors.textMuted },
  linkSmall: { fontSize: 12, color: colors.textSecondary },
  input: {
    borderWidth: 1,
    borderColor: colors.borderInput,
    borderRadius: 12,
    padding: 13,
    fontSize: 14,
    backgroundColor: colors.card,
    color: colors.ink,
  },
  pwWrap: { position: 'relative', justifyContent: 'center' },
  pwInput: {
    borderWidth: 1,
    borderColor: colors.borderInput,
    borderRadius: 12,
    padding: 13,
    paddingRight: 64,
    fontSize: 14,
    backgroundColor: colors.card,
    color: colors.ink,
  },
  pwToggle: { position: 'absolute', right: 13 },
  pwToggleText: { fontSize: 11.5, fontFamily: fonts.sansSemibold, color: colors.textSecondary },
  error: { fontSize: 12.5, color: colors.terracotta, lineHeight: 18 },
  submitBtn: { marginTop: 4, padding: 15, borderRadius: 12, backgroundColor: colors.ink, alignItems: 'center' },
  submitBtnBusy: { opacity: 0.55 },
  submitBtnText: { color: '#fff', fontSize: 14.5, fontFamily: fonts.sansSemibold },
  switchBtn: { padding: 10, alignItems: 'center' },
  switchBtnText: { fontSize: 13, color: colors.textSecondary },
  switchBtnTextStrong: { color: colors.ink, fontFamily: fonts.sansSemibold },

  confirmWrap: { alignItems: 'center', paddingHorizontal: 8 },
  confirmCircle: {
    width: 50,
    height: 50,
    borderRadius: 99,
    backgroundColor: colors.greenBg,
    borderWidth: 1.5,
    borderColor: colors.greenBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  confirmCheck: { color: colors.green, fontSize: 22 },
  confirmTitle: { fontSize: 16, fontFamily: fonts.sansSemibold, color: colors.ink },
  confirmBody: { fontSize: 13, color: colors.textSecondary, marginTop: 8, lineHeight: 20, textAlign: 'center' },
  confirmBold: { color: colors.ink, fontFamily: fonts.sansSemibold },
});
