import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../theme';
import { useApp } from '../context/AppContext';

const STEP_TEXT: Record<string, string> = {
  pick: 'PASO 1 DE 4',
  processing: 'PASO 2 DE 4',
  ocr: 'PASO 3 DE 4',
  review: 'PASO 4 DE 4',
  done: 'COMPLETADO',
};

const PREVIEW = [
  { date: '21 ago', desc: 'Farmacia San Pablo', amt: '−$640.00', positive: false },
  { date: '18 ago', desc: 'Comisión por manejo de cuenta', amt: '−$220.75', positive: false },
  { date: '16 ago', desc: 'Rendimientos Cetes', amt: '+$1,860.00', positive: true },
];

function Spinner() {
  const spin = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(spin, { toValue: 1, duration: 800, easing: Easing.linear, useNativeDriver: true })
    );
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

  const title = up.step === 'done' ? 'Listo' : `Subir estado de cuenta · ${up.bank}`;
  const subtitle =
    up.step === 'pick'
      ? 'Agosto 2026'
      : up.step === 'review'
      ? 'Revisa lo que extrajimos antes de guardar'
      : up.step === 'done'
      ? ''
      : 'Agosto 2026 · no cierres la app';

  const fileName = `estado-${up.bank.toLowerCase()}-ago2026.pdf`;
  const phase = up.step === 'ocr' ? 'Leyendo documento escaneado con OCR' : 'Analizando documento';
  const steps = [
    { label: 'Documento recibido y cifrado', done: true },
    { label: 'Extrayendo texto (OCR)', done: up.pct > 46 },
    { label: 'Clasificando movimientos', done: up.pct >= 100 },
  ];

  return (
    <View>
      <View style={styles.headerRow}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.stepText}>{STEP_TEXT[up.step]}</Text>
      </View>
      {!!subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}

      {up.step === 'pick' && (
        <Pressable style={styles.pickBox} onPress={app.startUpload}>
          <View style={styles.pickIcon} />
          <Text style={styles.pickTitle}>Elegir archivo</Text>
          <Text style={styles.pickHint}>PDF, CSV o Excel · hasta 10 MB{'\n'}Si el PDF está escaneado usamos OCR</Text>
        </Pressable>
      )}

      {(up.step === 'processing' || up.step === 'ocr') && (
        <>
          <View style={styles.workCard}>
            <View style={styles.workTop}>
              <Spinner />
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={styles.fileName} numberOfLines={1}>
                  {fileName}
                </Text>
                <Text style={styles.phase}>{phase}</Text>
              </View>
              <Text style={styles.pct}>{up.pct}%</Text>
            </View>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${up.pct}%` }]} />
            </View>
            <View style={{ gap: 9, marginTop: 15 }}>
              {steps.map((s) => (
                <View key={s.label} style={styles.stepRow}>
                  <View style={[styles.stepDot, { backgroundColor: s.done ? colors.green : 'transparent', borderColor: s.done ? colors.green : colors.chipDot }]}>
                    {s.done && <Text style={styles.stepCheck}>✓</Text>}
                  </View>
                  <Text style={[styles.stepLabel, { color: s.done ? colors.inkSoft : colors.textMuted }]}>{s.label}</Text>
                </View>
              ))}
            </View>
          </View>
          <Text style={styles.note}>Puedes cerrar esta ventana, el procesamiento continúa en segundo plano.</Text>
        </>
      )}

      {up.step === 'review' && (
        <>
          <View style={styles.reviewCard}>
            <View style={styles.reviewRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.reviewLabel}>Mes detectado</Text>
                <Text style={styles.reviewValue}>Agosto 2026</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.reviewLabel}>Movimientos</Text>
                <Text style={styles.reviewValue}>29</Text>
              </View>
            </View>
            <View style={[styles.reviewRow, styles.reviewRowBorder]}>
              <View style={{ flex: 1 }}>
                <Text style={styles.reviewLabel}>Ingresos</Text>
                <Text style={[styles.reviewValue, { color: colors.green }]}>$8,600.00</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.reviewLabel}>Gastos</Text>
                <Text style={[styles.reviewValue, { color: colors.terracotta }]}>$5,120.40</Text>
              </View>
            </View>
          </View>
          <Text style={styles.previewLabel}>Primeros movimientos extraídos</Text>
          <View style={styles.previewList}>
            {PREVIEW.map((p, idx) => (
              <View key={p.desc} style={[styles.previewRow, idx === PREVIEW.length - 1 && styles.rowLast]}>
                <Text style={styles.previewDate}>{p.date}</Text>
                <Text style={styles.previewDesc} numberOfLines={1}>
                  {p.desc}
                </Text>
                <Text style={[styles.previewAmt, { color: p.positive ? colors.green : colors.inkSoft }]}>{p.amt}</Text>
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
            <Text style={styles.doneBody}>29 movimientos agregados y clasificados.{'\n'}El resumen de agosto ya está actualizado.</Text>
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
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  stepDot: { width: 15, height: 15, borderRadius: 99, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  stepCheck: { fontSize: 9, color: '#fff' },
  stepLabel: { fontSize: 12.5 },
  note: { fontSize: 11.5, color: colors.textMuted, marginTop: 12, lineHeight: 17 },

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
