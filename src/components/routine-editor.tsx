import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryActionFooter } from '@/components/primary-action';
import { RoutineExerciseSummary, RoutineExerciseUndo, RoutineSetRow } from '@/components/routine-exercises';
import { RoutineSchedule } from '@/components/routine-schedule';
import { ScreenHeader } from '@/components/screen-header';
import { colors } from '@/constants/theme';
import type { Routine, RoutineExercise, RoutineWeekday } from '@/data/routine';
import type { RoutineExerciseRow } from '@/hooks/use-routine-exercises';

type Props = {
  title: 'Create routine' | 'Edit routine';
  name: string;
  exercises: readonly RoutineExerciseRow[];
  weekdays: readonly RoutineWeekday[];
  otherRoutines?: readonly Routine[] | null;
  lastRemoved?: RoutineExercise;
  busy: boolean;
  saveFailed: boolean;
  onChangeName: (value: string) => void;
  onAddExercise: () => void;
  onAdjustWorkingSets: (index: number, change: -1 | 1) => void;
  onRemoveExercises: () => void;
  onUndo: () => void;
  onToggleWeekday: (day: RoutineWeekday) => void;
  onSave: () => void;
  onDelete?: () => void;
  onBack: () => void;
};

export function RoutineEditor({
  title, name, exercises, weekdays, otherRoutines, lastRemoved, busy, saveFailed,
  onChangeName, onAddExercise, onAdjustWorkingSets, onRemoveExercises, onUndo, onToggleWeekday, onSave, onDelete, onBack,
}: Props) {
  const hasExercises = exercises.length > 0;
  const description = title === 'Edit routine' ? 'Choose the weekdays this routine repeats.'
    : hasExercises ? 'Save a list of exercises and a working-set target for each.' : undefined;

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <ScreenHeader
        title="Routines"
        onBack={onBack}
        disabled={busy}
        trailingAction={onDelete ? { label: 'Delete', accessibilityLabel: 'Delete routine', onPress: onDelete, disabled: busy } : undefined}
      />
      <KeyboardAvoidingView style={styles.body} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={[styles.content, !description && styles.emptyContent]} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
          <View style={styles.heading}>
            <Text accessibilityRole="header" style={styles.title}>{title}</Text>
            {description && <Text style={styles.description}>{description}</Text>}
          </View>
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
          <RoutineSchedule weekdays={weekdays} otherRoutines={otherRoutines} busy={busy} onToggle={onToggleWeekday} />
          <View style={styles.exerciseSection}>
            <View style={styles.exerciseHeading}>
              <Text accessibilityRole="header" style={styles.sectionTitle}>Exercises</Text>
              {hasExercises && <Text style={styles.setHeading}>Working sets</Text>}
            </View>
            {hasExercises ? (
              <View style={styles.exerciseList}>
                {exercises.map(({ index, exercise }) => (
                  <RoutineSetRow
                    key={index}
                    entry={exercise}
                    busy={busy}
                    onAdjust={(change) => onAdjustWorkingSets(index, change)}
                  />
                ))}
              </View>
            ) : <Text style={styles.muted}>No exercises added yet.</Text>}
            {lastRemoved && <RoutineExerciseUndo exercise={lastRemoved} onUndo={onUndo} disabled={busy} />}
            <View style={styles.exerciseActions}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Add exercise"
                accessibilityState={{ disabled: busy }}
                disabled={busy}
                onPress={onAddExercise}
                style={({ pressed }) => [styles.exerciseAction, styles.add, (pressed || busy) && styles.dimmed]}
              >
                <Text style={styles.addText}>+ Add exercise</Text>
              </Pressable>
              {hasExercises && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ disabled: busy }}
                  disabled={busy}
                  onPress={onRemoveExercises}
                  style={({ pressed }) => [styles.exerciseAction, styles.remove, (pressed || busy) && styles.dimmed]}
                >
                  <Text style={styles.addText}>Remove exercises</Text>
                </Pressable>
              )}
            </View>
            {hasExercises && <RoutineExerciseSummary exercises={exercises} />}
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
    paddingTop: 10, paddingBottom: 20, gap: 12,
  },
  emptyContent: { paddingTop: 18, gap: 20 },
  heading: { gap: 4 },
  description: { color: colors.muted, fontSize: 14, lineHeight: 18 },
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
  sectionTitle: { color: colors.text, fontSize: 18, lineHeight: 23, fontWeight: '700' },
  setHeading: { color: colors.muted, fontSize: 11, lineHeight: 14, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase' },
  exerciseList: { gap: 6 },
  muted: { color: colors.muted, fontSize: 13, lineHeight: 18 },
  exerciseActions: { flexDirection: 'row', gap: 8 },
  exerciseAction: {
    flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8,
    paddingVertical: 8, borderRadius: 12,
  },
  add: { backgroundColor: colors.control },
  remove: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  addText: { color: colors.accent, textAlign: 'center', fontSize: 15, fontWeight: '500' },
  error: { paddingHorizontal: 22, paddingVertical: 10, color: colors.error, fontSize: 14, textAlign: 'center' },
  dimmed: { opacity: 0.55 },
  loading: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  retry: { minHeight: 44, alignSelf: 'flex-start', justifyContent: 'center' },
});
