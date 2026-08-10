import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../theme';
import { useApp } from '../context/AppContext';
import { money, monthLabel } from '../lib/format';

const STEP_TEXT: Record<string, string> = {
  pick: 'PASO 1 DE 3',
  uploading: 'PASO 2 DE 3',
  parsing: 'PASO 2 DE 3',
  saving: 'PASO 3 DE 3',
  review: 'PASO 3 DE 3',
  needs_review: 'REVISAR',
  done: 'COMPLETADO',
  error: 'ERROR',
};

function Spinner() {
  const spin = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 800, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [spin]);
  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  return <Animated.View style={[styles.spinner, { transform: [{ rotate }] }]} />;
}

export function UploadSheet() {
  const app = useApp();
  const up = app.state.up;
  if (!up) return null;

  const title = up.step === 'done' ? 'Listo' : `Subir estado de cuenta · ${up.bankName}`;
  const subtitle = monthLabel(up.year, up.month);
  const working = up.step === 'uploading' || up.step === 'parsing' || up.step === 'saving';
  const phase = up.step === 'uploading' ? 'Subiendo archivo a Storage' : up.step === 'parsing' ? 'Leyendo movimientos del archivo' : 'Guardando movimientos';

  const parsed = up.parsedRows ?? [];
  const parsedIncome = parsed.filter((r) => r.is_income).reduce((a, r) => a + r.amount, 0);
  const parsedExpense = parsed.filter((r) => r.is_expense).reduce((a, r) => a + Math.abs(r.amount), 0);

  return (
    <View>
      <View style={styles.headerRow}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.stepText}>{STEP_TEXT[up.step]}</Text>
      </View>
      {up.step !== 'done' && <Text style={styles.subtitle}>{subtitle}</Text>}

      {up.step === 'pick' && (
        <Pressable style={styles.pickBox} onPress={app.pickFile}>
          <View style={styles.pickIcon} />
          <Text style={styles.pickTitle}>Elegir archivo</Text>
          <Text style={styles.pickHint}>PDF, CSV o Excel · hasta 10 MB{'\n'}Por ahora solo CSV se procesa automáticamente</Text>
        </Pressable>
      )}

      {working && (
        <View style={styles.workCard}>
          <View style={styles.workTop}>
            <Spinner />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.fileName} numberOfLines={1}>
                {up.fileName}
              </Text>
              <Text style={styles.phase}>{phase}</Text>
            </View>
            <Text style={styles.pct}>{up.pct}%</Text>
          </View>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${up.pct}%` }]} />
          </View>
        </View>
      )}

      {up.step === 'needs_review' && (
        <View style={styles.reviewNeededBox}>
          <Text style={styles.reviewNeededTitle}>El documento se guardó, pero requiere revisión</Text>
          <Text style={styles.reviewNeededBody}>{up.errorMessage}</Text>
        </View>
      )}

      {up.step === 'error' && (
        <View style={styles.reviewNeededBox}>
          <Text style={styles.reviewNeededTitle}>No se pudo procesar</Text>
          <Text style={styles.reviewNeededBody}>{up.errorMessage}</Text>
        </View>
      )}

      {(up.step === 'needs_review' || up.step === 'error') && (
        <Pressable style={styles.secondaryBtn} onPress={app.closeAll}>
          <Text style={styles.secondaryBtnText}>Cerrar</Text>
        </Pressable>
      )}

      {up.step === 'review' && (
        <>
          <View style={styles.reviewCard}>
            <View style={styles.reviewRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.reviewLabel}>Movimientos encontrados</Text>
                <Text style={styles.reviewValue}>{parsed.length}</Text>
              </View>
            </View>
            <View style={[styles.reviewRow, styles.reviewRowBorder]}>
              <View style={{ flex: 1 }}>
                <Text style={styles.reviewLabel}>Ingresos</Text>
                <Text style={[styles.reviewValue, { color: colors.green }]}>{money(parsedIncome)}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.reviewLabel}>Gastos</Text>
                <Text style={[styles.reviewValue, { color: colors.terracotta }]}>{money(parsedExpense)}</Text>
              </View>
            </View>
          </View>
          <Text style={styles.previewLabel}>Primeros movimientos</Text>
          <View style={styles.previewList}>
            {parsed.slice(0, 5).map((p, idx) => (
              <View key={idx} style={[styles.previewRow, idx === Math.min(parsed.length, 5) - 1 && styles.rowLast]}>
                <Text style={styles.previewDate}>{p.transaction_date.slice(5)}</Text>
                <Text style={styles.previewDesc} numberOfLines={1}>
                  {p.description}
                </Text>
                <Text style={[styles.previewAmt, { color: p.is_income ? colors.green : colors.inkSoft }]}>{(p.amount >= 0 ? '+' : '−') + money(p.amount)}</Text>
              </View>
            ))}
          </View>
          <Pressable style={styles.primaryBtn} onPress={app.confirmUpload}>
            <Text style={styles.primaryBtnText}>Confirmar y guardar</Text>
          </Pressable>
          <Pressable style={styles.secondaryBtn} onPress={app.closeAll}>
            <Text style={styles.secondaryBtnText}>Revisar después</Text>
          </Pressable>
        </>
      )}

      {up.step === 'done' && (
        <>
          <View style={styles.doneWrap}>
            <View style={styles.doneCircle}>
              <Text style={styles.doneCheck}>✓</Text>
            </View>
            <Text style={styles.doneTitle}>Estado de cuenta procesado</Text>
            <Text style={styles.doneBody}>{parsed.length} movimientos agregados y clasificados.{'\n'}El resumen ya está actualizado.</Text>
          </View>
          <Pressable style={styles.primaryBtn} onPress={app.goToTx}>
            <Text style={styles.primaryBtnText}>Ver movimientos</Text>
          </Pressable>
          <Pressable style={styles.secondaryBtn} onPress={app.closeAll}>
            <Text style={styles.secondaryBtnText}>Cerrar</Text>
          </Pressable>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 4 },
  title: { fontSize: 16, fontFamily: fonts.sansSemibold, color: colors.ink },
  stepText: { fontFamily: fonts.mono, fontSize: 10.5, color: colors.textMuted, letterSpacing: 0.6 },
  subtitle: { fontSize: 12.5, color: colors.textMuted, marginBottom: 16 },

  pickBox: { borderWidth: 1.5, borderColor: colors.borderDashed, borderStyle: 'dashed', borderRadius: 16, paddingVertical: 30, paddingHorizontal: 20, alignItems: 'center', backgroundColor: colors.card },
  pickIcon: { width: 38, height: 46, borderWidth: 1.6, borderColor: '#C0BAB0', borderRadius: 5, marginBottom: 14, backgroundColor: colors.appBg },
  pickTitle: { fontSize: 14, fontFamily: fonts.sansSemibold, color: colors.ink },
  pickHint: { fontSize: 12, color: colors.textMuted, marginTop: 5, textAlign: 'center', lineHeight: 18 },

  workCard: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 16, padding: 16 },
  workTop: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  spinner: { width: 26, height: 26, borderRadius: 99, borderWidth: 2, borderColor: '#E4E0D8', borderTopColor: colors.ink },
  fileName: { fontSize: 13, fontFamily: fonts.sansSemibold, color: colors.ink },
  phase: { fontSize: 11.5, color: colors.textMuted, marginTop: 2 },
  pct: { fontFamily: fonts.mono, fontSize: 12, color: '#57534C' },
  progressTrack: { height: 6, borderRadius: 99, backgroundColor: colors.track, overflow: 'hidden', marginTop: 14 },
  progressFill: { height: '100%', borderRadius: 99, backgroundColor: colors.ink },

  reviewNeededBox: { backgroundColor: colors.amberBg, borderWidth: 1, borderColor: colors.amberBorder, borderRadius: 14, padding: 14 },
  reviewNeededTitle: { fontSize: 13, fontFamily: fonts.sansSemibold, color: colors.amberText },
  reviewNeededBody: { fontSize: 12.5, color: colors.amberText, marginTop: 4, lineHeight: 18 },

  reviewCard: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 16, padding: 16 },
  reviewRow: { flexDirection: 'row', gap: 14 },
  reviewRowBorder: { marginTop: 13, paddingTop: 13, borderTopWidth: 1, borderTopColor: colors.borderSoft },
  reviewLabel: { fontSize: 10.5, color: colors.textMuted },
  reviewValue: { fontSize: 13.5, fontFamily: fonts.sansSemibold, marginTop: 3, color: colors.ink },
  previewLabel: { fontSize: 11.5, color: colors.textMuted, marginTop: 14, marginBottom: 8 },
  previewList: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 14, overflow: 'hidden' },
  previewRow: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 11, paddingHorizontal: 13, borderBottomWidth: 1, borderBottomColor: colors.borderSoft },
  rowLast: { borderBottomWidth: 0 },
  previewDate: { fontFamily: fonts.mono, fontSize: 11, color: colors.textMuted, width: 36 },
  previewDesc: { flex: 1, fontSize: 12.5, color: colors.ink },
  previewAmt: { fontFamily: fonts.mono, fontSize: 12 },

  primaryBtn: { marginTop: 16, padding: 14, borderRadius: 12, backgroundColor: colors.ink, alignItems: 'center' },
  primaryBtnText: { color: '#fff', fontSize: 14, fontFamily: fonts.sansSemibold },
  secondaryBtn: { marginTop: 9, padding: 13, borderRadius: 12, alignItems: 'center' },
  secondaryBtnText: { fontSize: 13.5, fontFamily: fonts.sansSemibold, color: colors.textSecondary },

  doneWrap: { alignItems: 'center', paddingVertical: 14, paddingTop: 14 },
  doneCircle: { width: 50, height: 50, borderRadius: 99, backgroundColor: colors.greenBg, borderWidth: 1.5, borderColor: colors.greenBorder, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  doneCheck: { color: colors.green, fontSize: 22 },
  doneTitle: { fontSize: 15.5, fontFamily: fonts.sansSemibold, color: colors.ink },
  doneBody: { fontSize: 12.5, color: colors.textMuted, marginTop: 5, textAlign: 'center', lineHeight: 18 },
});
