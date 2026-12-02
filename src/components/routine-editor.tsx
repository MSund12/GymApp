import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryActionFooter } from '@/components/primary-action';
import { ScreenHeader } from '@/components/screen-header';
import { colors } from '@/constants/theme';
import { equipmentLabels, exerciseCatalog, exerciseSelectionKey } from '@/data/exercise-catalog';
import { routineWeekdayLabels, type RoutineExercise, type RoutineWeekday } from '@/data/routine';

type Props = {
  title: 'Create routine' | 'Edit routine';
  name: string;
  exercises: readonly RoutineExercise[];
  weekdays?: readonly RoutineWeekday[];
  busy: boolean;
  saveFailed: boolean;
  onChangeName: (value: string) => void;
  onAddExercise: () => void;
  onAdjustWorkingSets: (index: number, change: -1 | 1) => void;
  onSave: () => void;
  onBack: () => void;
};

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

function ExerciseRow({ entry, busy, onAdjust }: {
  entry: RoutineExercise;
  busy: boolean;
  onAdjust: (change: -1 | 1) => void;
}) {
  const exercise = exerciseCatalog.find(({ id }) => id === entry.exerciseId);
  const variantLabel = exercise?.variants?.find(({ id }) => id === entry.variantId)?.label ?? entry.variantId;
  const name = exercise?.name ?? entry.exerciseId;
  const description = [exercise && equipmentLabels[exercise.equipment], variantLabel].filter(Boolean).join(' · ');
  const controlName = variantLabel ? `${name}, ${variantLabel}` : name;

  return (
    <View style={styles.exerciseRow}>
      <View style={styles.exerciseInfo}>
        <Text style={styles.exerciseName}>{name}</Text>
        {description ? <Text style={styles.muted}>{description}</Text> : null}
      </View>
      <View style={styles.stepper}>
        <SetControl
          label={`Decrease working sets for ${controlName}`}
          symbol="−"
          disabled={busy || entry.targetWorkingSets === 1}
          onPress={() => onAdjust(-1)}
        />
        <Text accessibilityLabel={`${entry.targetWorkingSets} working sets`} style={styles.setCount}>
          {entry.targetWorkingSets}
        </Text>
        <SetControl
          label={`Increase working sets for ${controlName}`}
          symbol="+"
          disabled={busy || entry.targetWorkingSets === Number.MAX_SAFE_INTEGER}
          onPress={() => onAdjust(1)}
        />
      </View>
    </View>
  );
}

export function RoutineEditor({
  title, name, exercises, weekdays, busy, saveFailed, onChangeName, onAddExercise, onAdjustWorkingSets, onSave, onBack,
}: Props) {
  const hasExercises = exercises.length > 0;
  const setCount = exercises.reduce((total, entry) => total + entry.targetWorkingSets, 0);

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <ScreenHeader title="Routines" onBack={onBack} disabled={busy} />
      <KeyboardAvoidingView style={styles.body} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
          <Text accessibilityRole="header" style={styles.title}>{title}</Text>
          <View style={styles.field}>
            <Text style={styles.nameLabel}>Routine name</Text>
            <TextInput
              accessibilityLabel="Routine name"
              autoCapitalize="sentences"
              editable={!busy}
              keyboardAppearance="dark"
              onChangeText={onChangeName}
              placeholder="Enter a name"
              placeholderTextColor={colors.muted}
              returnKeyType="done"
              selectionColor={colors.accent}
              style={[styles.input, !!name && styles.filledInput]}
              value={name}
            />
          </View>
          {!!weekdays?.length && (
            <View style={styles.field}>
              <Text style={styles.nameLabel}>Repeat weekly</Text>
              <Text style={styles.exerciseName}>{weekdays.map((day) => routineWeekdayLabels[day]).join(', ')}</Text>
            </View>
          )}
          <View style={styles.exerciseSection}>
            <View style={styles.exerciseHeading}>
              <Text accessibilityRole="header" style={styles.sectionTitle}>Exercises</Text>
              {hasExercises && <Text style={styles.setHeading}>Working sets</Text>}
            </View>
            {hasExercises ? (
              <View style={styles.exerciseList}>
                {exercises.map((entry, index) => (
                  <ExerciseRow
                    key={`${exerciseSelectionKey(entry)}:${index}`}
                    entry={entry}
                    busy={busy}
                    onAdjust={(change) => onAdjustWorkingSets(index, change)}
                  />
                ))}
              </View>
            ) : <Text style={styles.muted}>No exercises added yet.</Text>}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Add exercise"
              accessibilityState={{ disabled: busy }}
              disabled={busy}
              onPress={onAddExercise}
              style={({ pressed }) => [styles.add, (pressed || busy) && styles.dimmed]}
            >
              <Text style={styles.addText}>+ Add exercise</Text>
            </Pressable>
            {hasExercises && (
              <View style={styles.summary}>
                <View style={styles.summaryLine}>
                  <Text style={styles.muted}>Exercises</Text>
                  <Text style={styles.summaryValue}>{exercises.length}</Text>
                </View>
                <View style={[styles.summaryLine, styles.summaryTotal]}>
                  <Text style={styles.muted}>Planned working sets</Text>
                  <Text style={styles.summaryValue}>{setCount}</Text>
                </View>
              </View>
            )}
          </View>
        </ScrollView>
        {saveFailed && (
          <Text accessibilityRole="alert" style={styles.error}>Couldn’t save the routine. Try again.</Text>
        )}
        <PrimaryActionFooter
          label={busy ? 'Saving…' : 'Save routine'}
          disabled={busy || !name.trim() || !hasExercises}
          onPress={onSave}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function RoutineEditorStatus({ status, onBack, onRetry }: {
  status: 'loading' | 'missing' | 'error';
  onBack: () => void;
  onRetry: () => void;
}) {
  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader title="Routines" onBack={onBack} />
      <View style={styles.content}>
        <Text accessibilityRole="header" style={styles.title}>Edit routine</Text>
        {status === 'loading' ? (
          <View style={styles.loading}>
            <ActivityIndicator color={colors.accent} />
            <Text accessibilityLiveRegion="polite" style={styles.muted}>Loading routine…</Text>
          </View>
        ) : (
          <View style={styles.field}>
            <Text accessibilityRole="alert" style={styles.muted}>
              {status === 'missing' ? 'This routine could not be found.' : 'Couldn’t load the routine.'}
            </Text>
            {status === 'error' && (
              <Pressable accessibilityRole="button" onPress={onRetry} style={styles.retry}>
                <Text style={styles.addText}>Try again</Text>
              </Pressable>
            )}
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  body: { flex: 1 },
  content: {
    width: '100%', maxWidth: 620, alignSelf: 'center', paddingHorizontal: 22,
    paddingTop: 16, paddingBottom: 20, gap: 20,
  },
  title: { color: colors.text, fontSize: 35, lineHeight: 44, fontWeight: '700', letterSpacing: -1.5 },
  field: { gap: 5 },
  nameLabel: { color: colors.muted, fontSize: 13, lineHeight: 17, fontWeight: '500' },
  input: {
    color: colors.text, minHeight: 48, paddingHorizontal: 12, paddingVertical: 8,
    borderRadius: 12, borderWidth: 1, borderColor: colors.border, fontSize: 16,
  },
  filledInput: { backgroundColor: colors.surface },
  exerciseSection: { gap: 12 },
  exerciseHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 },
  sectionTitle: { color: colors.text, fontSize: 18, lineHeight: 24, fontWeight: '700' },
  setHeading: { color: colors.muted, fontSize: 11, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase' },
  exerciseList: { gap: 6 },
  exerciseRow: {
    minHeight: 58, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 4,
    paddingLeft: 10, paddingRight: 4, paddingVertical: 6, borderRadius: 12, backgroundColor: colors.surface,
  },
  exerciseInfo: { flexGrow: 1, flexShrink: 1, flexBasis: 124, gap: 2 },
  exerciseName: { color: colors.text, fontSize: 14, lineHeight: 18, fontWeight: '500' },
  muted: { color: colors.muted, fontSize: 13, lineHeight: 18 },
  stepper: { flexDirection: 'row', alignItems: 'center', marginLeft: 'auto' },
  setTarget: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  setButton: { minWidth: 36, minHeight: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: colors.control },
  setSymbol: { color: colors.accent, fontSize: 16, fontWeight: '700' },
  setCount: { minWidth: 15, textAlign: 'center', color: colors.text, fontSize: 14, fontWeight: '700', fontVariant: ['tabular-nums'] },
  add: {
    minHeight: 48, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12,
    paddingVertical: 8, borderRadius: 12, backgroundColor: colors.control,
  },
  addText: { color: colors.accent, textAlign: 'center', fontSize: 15, fontWeight: '500' },
  summary: { gap: 10, padding: 16, borderWidth: 1, borderColor: colors.border, borderRadius: 20, backgroundColor: colors.surface },
  summaryLine: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  summaryTotal: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 10 },
  summaryValue: { color: colors.text, fontSize: 14, fontWeight: '500', fontVariant: ['tabular-nums'] },
  error: { paddingHorizontal: 22, paddingVertical: 10, color: colors.error, fontSize: 14, textAlign: 'center' },
  dimmed: { opacity: 0.55 },
  loading: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  retry: { minHeight: 44, alignSelf: 'flex-start', justifyContent: 'center' },
});
