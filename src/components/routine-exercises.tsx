import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryActionFooter } from '@/components/primary-action';
import { ScreenHeader } from '@/components/screen-header';
import { colors } from '@/constants/theme';
import { equipmentLabels, exerciseCatalog, exerciseLoadModeLabels } from '@/data/exercise-catalog';
import type { RoutineExercise } from '@/data/routine';
import type { RoutineExerciseRow } from '@/hooks/use-routine-exercises';

function describeExercise(entry: RoutineExercise) {
  const exercise = exerciseCatalog.find(({ id }) => id === entry.exerciseId);
  const variant = exercise?.variants?.find(({ id }) => id === entry.variantId)?.label ?? entry.variantId;
  const mode = entry.loadMode && exerciseLoadModeLabels[entry.loadMode];
  const name = exercise?.name ?? entry.exerciseId;
  return {
    name,
    detail: [exercise && equipmentLabels[exercise.equipment], variant, mode].filter(Boolean).join(' · '),
    label: [name, variant, mode].filter(Boolean).join(', '),
  };
}

function SetControl({ label, symbol, disabled, onPress }: {
  label: string;
  symbol: string;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.setTarget, (pressed || disabled) && styles.dimmed]}
    >
      <View style={styles.setButton}><Text style={styles.setSymbol}>{symbol}</Text></View>
    </Pressable>
  );
}

export function RoutineSetRow({ entry, busy, onAdjust }: {
  entry: RoutineExercise;
  busy: boolean;
  onAdjust: (change: -1 | 1) => void;
}) {
  const { name, detail, label } = describeExercise(entry);
  return (
    <View style={styles.exerciseRow}>
      <View style={styles.exerciseInfo}>
        <Text style={styles.exerciseName}>{name}</Text>
        {detail ? <Text style={styles.muted}>{detail}</Text> : null}
      </View>
      <View style={styles.stepper}>
        <SetControl
          label={`Decrease working sets for ${label}`}
          symbol="−"
          disabled={busy || entry.targetWorkingSets === 1}
          onPress={() => onAdjust(-1)}
        />
        <Text accessibilityLabel={`${entry.targetWorkingSets} working sets`} style={styles.setCount}>
          {entry.targetWorkingSets}
        </Text>
        <SetControl
          label={`Increase working sets for ${label}`}
          symbol="+"
          disabled={busy || entry.targetWorkingSets === Number.MAX_SAFE_INTEGER}
          onPress={() => onAdjust(1)}
        />
      </View>
    </View>
  );
}

export function RoutineExerciseSummary({ exercises, compact }: { exercises: readonly RoutineExerciseRow[]; compact?: boolean }) {
  const setCount = exercises.reduce((total, { exercise }) => total + exercise.targetWorkingSets, 0);
  return (
    <View style={[styles.summary, compact && styles.compactSummary]}>
      <View style={styles.summaryLine}>
        <Text style={styles.muted}>Exercises</Text>
        <Text style={[styles.summaryValue, compact && styles.compactValue]}>{exercises.length}</Text>
      </View>
      <View style={[styles.summaryLine, !compact && styles.summaryTotal]}>
        <Text style={styles.muted}>Planned working sets</Text>
        <Text style={[styles.summaryValue, compact && styles.compactValue]}>{setCount}</Text>
      </View>
    </View>
  );
}

export function RoutineExerciseUndo({ exercise, disabled, onUndo }: {
  exercise: RoutineExercise;
  disabled?: boolean;
  onUndo: () => void;
}) {
  return (
    <View style={styles.undo}>
      <Text accessibilityLiveRegion="polite" style={[styles.muted, styles.undoMessage]}>
        Removed {describeExercise(exercise).label}.
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onUndo}
        style={({ pressed }) => [styles.link, (pressed || disabled) && styles.dimmed]}
      >
        <Text style={styles.linkText}>Undo</Text>
      </Pressable>
    </View>
  );
}

export function RemoveRoutineExercises({ name, exercises, lastRemoved, onRemove, onUndo, onDone }: {
  name: string;
  exercises: readonly RoutineExerciseRow[];
  lastRemoved?: RoutineExercise;
  onRemove: (index: number) => void;
  onUndo: () => void;
  onDone: () => void;
}) {
  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <ScreenHeader title={name} onBack={onDone} />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.heading}>
          <Text accessibilityRole="header" style={styles.title}>Remove exercises</Text>
          <Text style={styles.description}>Changes apply when you save the routine.</Text>
        </View>
        {exercises.length > 0 ? (
          <View style={styles.removalList}>
            {exercises.map(({ index, exercise }) => {
              const { name, detail, label } = describeExercise(exercise);
              const count = exercise.targetWorkingSets;
              return (
                <View key={index} style={styles.removalRow}>
                  <View style={styles.exerciseInfo}>
                    <Text style={styles.removalName}>{name}</Text>
                    <Text style={styles.removalDetail}>
                      {detail ? `${detail} · ` : ''}{count} working {count === 1 ? 'set' : 'sets'}
                    </Text>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Remove ${label}`}
                    onPress={() => onRemove(index)}
                    style={({ pressed }) => [styles.link, pressed && styles.dimmed]}
                  >
                    <Text style={styles.linkText}>Remove</Text>
                  </Pressable>
                </View>
              );
            })}
          </View>
        ) : <Text style={styles.muted}>No exercises added yet.</Text>}
        {lastRemoved && <RoutineExerciseUndo exercise={lastRemoved} onUndo={onUndo} />}
        <RoutineExerciseSummary exercises={exercises} compact />
      </ScrollView>
      <PrimaryActionFooter label="Done" onPress={onDone} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: {
    width: '100%', maxWidth: 620, alignSelf: 'center', paddingHorizontal: 22,
    paddingTop: 12, paddingBottom: 20, gap: 16,
  },
  heading: { gap: 4 },
  title: { color: colors.text, fontSize: 35, lineHeight: 44, fontWeight: '700', letterSpacing: -1.3 },
  description: { color: colors.muted, fontSize: 14, lineHeight: 18 },
  exerciseRow: {
    minHeight: 58, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 4,
    paddingLeft: 10, paddingRight: 4, paddingVertical: 6, borderRadius: 12, backgroundColor: colors.surface,
  },
  exerciseInfo: { flexGrow: 1, flexShrink: 1, flexBasis: 124, gap: 2 },
  exerciseName: { color: colors.text, fontSize: 14, lineHeight: 18, fontWeight: '500' },
  muted: { color: colors.muted, fontSize: 12, lineHeight: 16 },
  stepper: { flexDirection: 'row', alignItems: 'center', marginLeft: 'auto' },
  setTarget: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  setButton: { minWidth: 36, minHeight: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: colors.control },
  setSymbol: { color: colors.accent, fontSize: 16, fontWeight: '700' },
  setCount: { minWidth: 15, textAlign: 'center', color: colors.text, fontSize: 14, fontWeight: '700', fontVariant: ['tabular-nums'] },
  summary: { gap: 10, padding: 16, borderWidth: 1, borderColor: colors.border, borderRadius: 20, backgroundColor: colors.surface },
  compactSummary: { borderWidth: 0, gap: 8 },
  summaryLine: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  summaryTotal: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 10 },
  summaryValue: { color: colors.text, fontSize: 14, fontWeight: '500', fontVariant: ['tabular-nums'] },
  compactValue: { fontSize: 16, fontWeight: '700' },
  undo: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8,
    paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface,
  },
  undoMessage: { flex: 1, paddingVertical: 8 },
  link: { minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  linkText: { color: colors.accent, fontSize: 13, fontWeight: '500' },
  removalList: { gap: 8 },
  removalRow: {
    minHeight: 54, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8,
    paddingHorizontal: 12, paddingVertical: 5, borderRadius: 12, backgroundColor: colors.surface,
  },
  removalName: { color: colors.text, fontSize: 15, lineHeight: 19, fontWeight: '500' },
  removalDetail: { color: colors.muted, fontSize: 12, lineHeight: 15 },
  dimmed: { opacity: 0.55 },
});
