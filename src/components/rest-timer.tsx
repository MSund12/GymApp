import { useState } from 'react';
import { ActivityIndicator, Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';

import { PrimaryAction, PrimaryActionFooter } from '@/components/primary-action';
import { ScreenHeader } from '@/components/screen-header';
import { colors } from '@/constants/theme';
import { exerciseCatalog } from '@/data/exercise-catalog';
import { clockLabel, parseRestDuration, restPresets, restRemaining, type RestTimer, type RestTimerAction } from '@/data/rest-timer';
import { useFocusedClock } from '@/hooks/use-focused-clock';

const ringSize = 222;
const ringRadius = 100;
const circumference = 2 * Math.PI * ringRadius;

function TimerFace({ seconds, fraction, caption }: { seconds: number; fraction: number; caption: string }) {
  return (
    <View style={styles.face}>
      <View style={styles.dial}>
        <Svg width="100%" height="100%" viewBox={`0 0 ${ringSize} ${ringSize}`} aria-hidden>
          <Circle cx={111} cy={111} r={ringRadius} fill="none" stroke={colors.border} strokeWidth={10} />
          {fraction > 0 && (
            <Circle cx={111} cy={111} r={ringRadius} fill="none" stroke={colors.accent} strokeWidth={10} strokeLinecap="round"
              strokeDasharray={circumference} strokeDashoffset={circumference * (1 - fraction)} rotation={-90} originX={111} originY={111} />
          )}
        </Svg>
        <View style={styles.readout}>
          <Text style={styles.time}>{clockLabel(seconds, 2)}</Text>
          <Text style={styles.caption} accessibilityLiveRegion="polite">{caption}</Text>
        </View>
      </View>
    </View>
  );
}

function TimerSettings({ input, setInput, seconds, busy }: {
  input: string; setInput: (value: string) => void; seconds: number | null; busy: boolean;
}) {
  return (
    <>
      <Text accessibilityRole="header" style={styles.sectionTitle}>Rest duration</Text>
      <View role="radiogroup" accessibilityLabel="Rest duration presets" style={styles.presets}>
        {restPresets.map((preset) => (
          <Pressable key={preset} role="radio" aria-checked={seconds === preset} disabled={busy}
            onPress={() => { Keyboard.dismiss(); setInput(clockLabel(preset, 2)); }}
            style={({ pressed }) => [styles.preset, seconds === preset && styles.selected, pressed && styles.dimmed]}>
            <Text style={[styles.presetText, seconds === preset && styles.selectedText]}>{clockLabel(preset)}</Text>
          </Pressable>
        ))}
      </View>
      <View style={styles.field}>
        <Text style={styles.fieldLabel}>Custom duration</Text>
        <View style={styles.inputRow}>
          <TextInput
            accessibilityLabel="Custom duration"
            accessibilityHint="Enter minutes and seconds separated by a colon, or enter the total number of seconds."
            value={input}
            onChangeText={setInput}
            editable={!busy}
            selectTextOnFocus
            maxLength={5}
            autoCorrect={false}
            autoCapitalize="none"
            returnKeyType="done"
            placeholder="01:30"
            placeholderTextColor={colors.muted}
            style={styles.input}
          />
          <Text style={styles.inputUnit}>min : sec</Text>
        </View>
        {seconds === null && input.trim() !== '' && (
          <Text accessibilityLiveRegion="polite" style={styles.error}>Enter 0:01 to 99:59, or the total seconds.</Text>
        )}
      </View>
    </>
  );
}

function TimerControl({ label, action, busy, outlined, onAction }: {
  label: string; action: RestTimerAction; busy: boolean; outlined?: boolean; onAction: (action: RestTimerAction) => void;
}) {
  return (
    <Pressable accessibilityRole="button" onPress={() => onAction(action)} disabled={busy}
      style={({ pressed }) => [styles.control, outlined && styles.outlined, (pressed || busy) && styles.dimmed]}>
      <Text style={styles.controlText}>{label}</Text>
    </Pressable>
  );
}

export function RestTimerView({ timer, busy, saveError, onBack, onAction }: {
  timer: RestTimer; busy: boolean; saveError: boolean; onBack: () => void; onAction: (action: RestTimerAction) => void;
}) {
  const [input, setInput] = useState(() => clockLabel(timer.durationSeconds, 2));
  const running = timer.status === 'running';
  const now = useFocusedClock(running ? 250 : undefined, running ? timer.endsAt : undefined);
  const settingUp = timer.status === 'idle';
  const seconds = parseRestDuration(input);
  const remaining = restRemaining(timer, now);
  const complete = !settingUp && remaining === 0;
  const caption = settingUp ? 'Min : sec' : complete ? 'Rest complete' : running ? 'Resting' : 'Paused';
  const fraction = settingUp ? Number(seconds !== null) : Math.min(1, remaining / timer.totalMilliseconds);
  const exerciseName = timer.status !== 'idle' && timer.after &&
    (exerciseCatalog.find(({ id }) => id === timer.after?.exerciseId)?.name ?? timer.after.exerciseId);
  const detail = timer.status !== 'idle' && timer.after && exerciseName
    ? `${exerciseName} · After working set ${timer.after.setNumber}` : 'Set the time between your working sets.';

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <ScreenHeader title="Workout log" onBack={onBack} disabled={busy} />
      <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.heading}>
          <Text accessibilityRole="header" style={styles.title}>Rest timer</Text>
          <Text style={styles.detail}>{detail}</Text>
        </View>
        <TimerFace seconds={settingUp ? seconds ?? 0 : Math.ceil(remaining / 1000)} fraction={fraction} caption={caption} />
        {settingUp && <TimerSettings input={input} setInput={setInput} seconds={seconds} busy={busy} />}
        {!settingUp && !complete && (
          <>
            <View style={styles.adjustments}>
              <TimerControl label="−15 sec" action={{ type: 'adjust', seconds: -15 }} busy={busy} onAction={onAction} />
              <TimerControl label="+15 sec" action={{ type: 'adjust', seconds: 15 }} busy={busy} onAction={onAction} />
            </View>
            <TimerControl label={running ? 'Pause' : 'Resume'} action={{ type: running ? 'pause' : 'resume' }} busy={busy} outlined onAction={onAction} />
          </>
        )}
        {saveError && <Text accessibilityRole="alert" style={styles.error}>Couldn’t update the rest timer. Try again.</Text>}
      </ScrollView>
      <PrimaryActionFooter label={settingUp ? 'Start rest' : complete ? 'Back to workout' : 'Skip rest'}
        disabled={busy || (settingUp && seconds === null)} onPress={() => {
          Keyboard.dismiss();
          if (!settingUp) onAction({ type: 'skip' });
          else if (seconds !== null) onAction({ type: 'start', seconds });
        }} />
    </SafeAreaView>
  );
}

export function RestTimerStatus({ status, onBack, onRetry }: {
  status: 'loading' | 'missing' | 'error'; onBack: () => void; onRetry: () => void;
}) {
  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader title="Workout log" onBack={onBack} />
      <View style={styles.content}>
        <Text accessibilityRole="header" style={styles.title}>Rest timer</Text>
        {status === 'loading' && <ActivityIndicator accessibilityLabel="Loading rest timer" color={colors.accent} />}
        {status === 'missing' && <Text accessibilityRole="alert" style={styles.detail}>This workout draft is no longer available.</Text>}
        {status === 'error' && <>
          <Text accessibilityRole="alert" style={styles.error}>Couldn’t load the rest timer.</Text>
          <PrimaryAction label="Try again" onPress={onRetry} />
        </>}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { width: '100%', maxWidth: 620, alignSelf: 'center', gap: 15, paddingHorizontal: 22, paddingTop: 10, paddingBottom: 12 },
  heading: { gap: 4 },
  title: { color: colors.text, fontSize: 35, lineHeight: 44, fontWeight: '700', letterSpacing: -1.5 },
  detail: { color: colors.muted, fontSize: 14, lineHeight: 18 },
  face: {
    alignItems: 'center', paddingHorizontal: 16, paddingVertical: 17, borderWidth: 1, borderColor: colors.border,
    borderRadius: 20, backgroundColor: colors.surface,
  },
  dial: { width: ringSize, maxWidth: '100%', height: ringSize },
  readout: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, justifyContent: 'center', alignItems: 'center', padding: 22 },
  time: { color: colors.text, fontSize: 46, lineHeight: 53, fontWeight: '700', fontVariant: ['tabular-nums'] },
  caption: { color: colors.muted, fontSize: 11, lineHeight: 14, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.8 },
  sectionTitle: { color: colors.text, fontSize: 18, lineHeight: 23, fontWeight: '700' },
  presets: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  preset: { minWidth: 48, minHeight: 36, paddingHorizontal: 9, paddingVertical: 6, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: colors.control },
  selected: { backgroundColor: colors.primary },
  presetText: { color: colors.muted, fontSize: 13, lineHeight: 17, fontWeight: '500' },
  selectedText: { color: colors.onAccent },
  field: { gap: 5 },
  fieldLabel: { color: colors.text, fontSize: 13, lineHeight: 17, fontWeight: '500' },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 13, minHeight: 48, borderWidth: 1, borderColor: colors.border, borderRadius: 12, backgroundColor: colors.surface },
  input: { flex: 1, color: colors.text, fontSize: 15, lineHeight: 20, fontWeight: '500', minHeight: 46, paddingVertical: 8 },
  inputUnit: { color: colors.muted, fontSize: 13, lineHeight: 17 },
  adjustments: { flexDirection: 'row', gap: 8 },
  control: { flexGrow: 1, flexBasis: 0, minHeight: 48, justifyContent: 'center', alignItems: 'center', padding: 8, borderRadius: 12, backgroundColor: colors.control },
  outlined: { flexBasis: 'auto', borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  controlText: { color: colors.accent, fontSize: 14, lineHeight: 18, fontWeight: '500' },
  dimmed: { opacity: 0.65 },
  error: { color: colors.error, fontSize: 13, lineHeight: 18 },
});
