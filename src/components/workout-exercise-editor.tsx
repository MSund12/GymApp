import { useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { WorkoutSaveError, workoutExerciseDetails } from '@/components/active-workout-log';
import { LiftProgressShortcut } from '@/components/lift-progress-shortcut';
import { PrimaryActionFooter } from '@/components/primary-action';
import { ScreenHeader } from '@/components/screen-header';
import { ActionDialog } from '@/components/action-dialog';
import { colors } from '@/constants/theme';
import { exerciseLoadModeLabels, type ExerciseVariant } from '@/data/exercise-catalog';
import { exerciseProgressSetup } from '@/data/lift-progress';
import type { WorkoutExercise, WorkoutSet } from '@/data/workout';
import { reviewWorkoutSet, workoutLoadModes } from '@/data/workout-validation';

type SetKind = WorkoutSet['kind'];
const setKinds = ['warmup', 'working'] as const;

function NumberField({ label, value, decimal, onChange }: {
  label: string; value?: number; decimal?: boolean; onChange: (value?: number) => void;
}) {
  const [editing, setEditing] = useState<string | null>(null);
  return (
    <TextInput
      accessibilityLabel={label}
      placeholder="—"
      placeholderTextColor={colors.muted}
      keyboardAppearance="dark"
      keyboardType={decimal ? 'decimal-pad' : 'number-pad'}
      selectTextOnFocus
      value={editing ?? (value === undefined ? '' : String(value))}
      onBlur={() => setEditing(null)}
      onChangeText={(text) => {
        if (!(decimal ? /^\d*(?:[.,]\d*)?$/ : /^\d*$/).test(text)) return;
        const number = /\d/.test(text) ? Number(text.replace(',', '.')) : undefined;
        if (number !== undefined && !(decimal ? Number.isFinite(number) : Number.isSafeInteger(number))) return;
        setEditing(text);
        onChange(number);
      }}
      style={styles.input}
    />
  );
}

function SetCount({ label, count, onAdjust }: { label: string; count: number; onAdjust: (delta: -1 | 1) => void }) {
  return (
    <View style={styles.stepper}>
      <Text style={styles.countLabel}>{label}</Text>
      {([-1, 1] as const).map((delta) => {
        const disabled = delta === -1 && count === 0;
        return (
          <View key={delta} style={styles.stepperPart}>
            {delta === 1 && <Text accessibilityLabel={`${label}: ${count}`} style={styles.count}>{count}</Text>}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${delta === 1 ? 'Add' : 'Remove'} ${label === 'Warm-up sets' ? 'warm-up set' : 'working set'}`}
              disabled={disabled}
              onPress={() => onAdjust(delta)}
              style={({ pressed }) => [styles.counterButton, (pressed || disabled) && styles.dimmed]}
            >
              <Text style={styles.counterSign}>{delta === 1 ? '+' : '−'}</Text>
            </Pressable>
          </View>
        );
      })}
    </View>
  );
}

function SetOption({ label, setName, selected, onPress }: {
  label: string; setName: string; selected: boolean; onPress: () => void;
}) {
  return (
    <Pressable
      role="radio"
      aria-checked={selected}
      accessibilityLabel={`${label} for ${setName}`}
      onPress={onPress}
      style={({ pressed }) => [styles.option, selected && styles.selectedOption, pressed && styles.dimmed]}
    >
      <Text style={[styles.optionText, selected && styles.selectedOptionText]}>{label}</Text>
    </Pressable>
  );
}

function SetRow({ entry, number, defaultVariant, variants, modes, showLoad, highlighted, onChange }: {
  entry: WorkoutSet; number: number; defaultVariant?: string; variants?: readonly ExerciseVariant[];
  modes: ReturnType<typeof workoutLoadModes>; showLoad: boolean;
  highlighted: boolean;
  onChange: (change: (set: WorkoutSet) => WorkoutSet) => void;
}) {
  const name = `${entry.kind === 'warmup' ? 'warm-up' : 'working'} set ${number}`;
  const { mode, kilograms, needsReps, needsLoad, canLog, status } = reviewWorkoutSet(entry, modes);
  const variantId = entry.variantId ?? defaultVariant ?? variants?.[0]?.id;
  const logged = status === 'logged';
  const disabled = !canLog;
  const loadLabel = mode === 'assisted' ? 'assistance' : mode === 'added-weight' ? 'added weight' : 'load';
  const missing = [needsReps ? 'at least 1 rep' : '', needsLoad ? loadLabel : ''].filter(Boolean).join(' and ');
  const hint = status === 'incomplete' ? `Enter ${missing}.`
    : status === 'unlogged' ? 'Mark this set as done to log it.' : '';

  return (
    <View style={[styles.setGroup, highlighted && styles.highlightedSet]}>
      <View style={styles.setLine}>
        <View style={styles.numberSlot}><Text style={styles.setNumber}>{entry.kind === 'warmup' ? `W${number}` : number}</Text></View>
        {mode !== 'bodyweight' ? (
          <NumberField
            label={`${mode === 'assisted' ? 'Assistance' : mode === 'added-weight' ? 'Added weight' : 'Load'} (kg) for ${name}`}
            value={kilograms}
            decimal
            onChange={(value) => onChange((current) => ({ ...current, load: { mode, kilograms: value }, logged: undefined }))}
          />
        ) : showLoad ? <Text style={styles.bodyweight}>—</Text> : null}
        <NumberField label={`Reps for ${name}`} value={entry.reps} onChange={(reps) => onChange((current) => ({ ...current, reps, logged: undefined }))} />
        <Pressable
          accessibilityRole="checkbox"
          aria-checked={logged}
          accessibilityLabel={logged ? `Unlog ${name}` : `Log ${name}`}
          disabled={disabled}
          onPress={() => {
            Keyboard.dismiss();
            const loggedAt = logged ? undefined : Date.now();
            onChange((current) => ({
              ...current, variantId, logged: !logged, loggedAt,
              load: mode === 'bodyweight' ? { mode } : current.load,
            }));
          }}
          style={({ pressed }) => [styles.check, logged && styles.checked, (pressed || disabled) && styles.dimmed]}
        >
          <Text style={styles.checkText}>{logged ? '✓' : '○'}</Text>
        </Pressable>
      </View>
      {variants && (
        <View role="radiogroup" accessibilityLabel={`Variation for ${name}`} style={styles.options}>
          {variants.map(({ id, label }) => (
            <SetOption key={id} label={label} setName={name} selected={id === variantId} onPress={() => {
              if (id !== variantId) onChange((current) => ({ ...current, variantId: id, logged: undefined }));
            }} />
          ))}
        </View>
      )}
      {modes.length > 1 && (
        <View role="radiogroup" accessibilityLabel={`Resistance for ${name}`} style={styles.options}>
          {modes.map((option) => (
            <SetOption key={option} label={option === 'weight' ? 'Weight' : exerciseLoadModeLabels[option]} setName={name} selected={option === mode} onPress={() => {
              if (option === mode) return;
              Keyboard.dismiss();
              onChange((current) => ({ ...current, load: { mode: option }, logged: undefined }));
            }} />
          ))}
        </View>
      )}
      {hint ? <Text accessibilityLiveRegion="polite" style={styles.detail}>{hint}</Text> : null}
    </View>
  );
}

export function WorkoutSetEditor({ exercise, onChange, onEdit, disabled }: {
  exercise: WorkoutExercise;
  onChange: (change: (exercise: WorkoutExercise) => WorkoutExercise) => void;
  onEdit?: () => void;
  disabled?: boolean;
}) {
  const { catalog, name, detail } = workoutExerciseDetails(exercise);
  const modes = workoutLoadModes(catalog);
  const showLoad = modes.some((mode) => mode !== 'bodyweight');
  const indexed = exercise.sets.map((entry, index) => ({ entry, index }));
  const groups = setKinds.map((kind) => ({ kind, entries: indexed.filter(({ entry }) => entry.kind === kind) }));
  const nextSet = onEdit && groups.flatMap(({ entries }) => entries)
    .find(({ entry }) => reviewWorkoutSet(entry, modes).status !== 'logged');

  function adjustSets(kind: SetKind, delta: -1 | 1) {
    Keyboard.dismiss();
    onChange((current) => {
      if (delta === 1) {
        return { ...current, sets: [...current.sets, { kind, variantId: current.variantId }] };
      }
      const last = current.sets.map((set) => set.kind).lastIndexOf(kind);
      return last < 0 ? current : { ...current, sets: current.sets.filter((_, index) => index !== last) };
    });
  }

  return (
    <View style={styles.card} pointerEvents={disabled ? 'none' : 'auto'}>
      {onEdit && (
        <View style={styles.inlineHeading}>
          <View style={styles.inlineCopy}>
            <Text accessibilityRole="header" style={styles.inlineName}>{name}</Text>
            {detail ? <Text style={styles.detail}>{detail}</Text> : null}
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel={`Edit ${name}`} disabled={disabled} onPress={onEdit} style={styles.edit}>
            <Text style={styles.editText}>Edit</Text>
          </Pressable>
        </View>
      )}
      {groups.map(({ kind, entries }) => (
        <SetCount key={kind} count={entries.length} label={kind === 'warmup' ? 'Warm-up sets' : 'Working sets'} onAdjust={(delta) => adjustSets(kind, delta)} />
      ))}
      {indexed.length > 0 ? (
        <>
          <View style={styles.setLine}>
            <Text style={[styles.columnTitle, styles.indexColumn]}>Set</Text>
            {showLoad && <Text style={[styles.columnTitle, styles.valueColumn]}>kg</Text>}
            <Text style={[styles.columnTitle, styles.valueColumn]}>Reps</Text>
            <Text style={[styles.columnTitle, styles.doneColumn]}>Done</Text>
          </View>
          {groups.flatMap(({ entries }) => entries.map(({ entry, index }, offset) => (
            <SetRow
              key={`${entry.kind}:${index}`}
              entry={entry}
              number={offset + 1}
              defaultVariant={exercise.variantId}
              variants={catalog?.variants}
              modes={modes}
              showLoad={showLoad}
              highlighted={!!nextSet && nextSet.index === index}
              onChange={(change) => onChange((current) => ({
                ...current, sets: current.sets.map((item, slot) => slot === index ? change(item) : item),
              }))}
            />
          )))}
        </>
      ) : <Text style={styles.detail}>Add a warm-up or working set.</Text>}
    </View>
  );
}

export function WorkoutExerciseEditor({ exercise, saveFailed, onRetrySave, onChange, onRemove, onDone }: {
  exercise: WorkoutExercise;
  saveFailed: boolean;
  onRetrySave: () => void;
  onChange: (change: (exercise: WorkoutExercise) => WorkoutExercise) => void;
  onRemove: () => void;
  onDone: () => void;
}) {
  const [confirmRemoval, setConfirmRemoval] = useState(false);
  const { name, detail } = workoutExerciseDetails(exercise);

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <ScreenHeader title="Edit exercise" onBack={onDone} />
      <KeyboardAvoidingView style={styles.body} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
          <View style={styles.heading}>
            <Text accessibilityRole="header" style={styles.title}>{name}</Text>
            {detail && <Text style={styles.detail}>{detail}</Text>}
          </View>
          <LiftProgressShortcut selection={{ exerciseId: exercise.exerciseId, ...exerciseProgressSetup(exercise) }} />
          {saveFailed && <WorkoutSaveError onRetry={onRetrySave} />}
          <WorkoutSetEditor exercise={exercise} onChange={onChange} />
          <Pressable accessibilityRole="button" onPress={() => { Keyboard.dismiss(); setConfirmRemoval(true); }} style={({ pressed }) => [styles.remove, pressed && styles.dimmed]}>
            <Text style={styles.removeText}>Remove exercise</Text>
          </Pressable>
        </ScrollView>
        <PrimaryActionFooter label="Done" onPress={onDone} />
      </KeyboardAvoidingView>
      {confirmRemoval && (
        <ActionDialog
          title="Remove exercise?"
          message="This will remove the exercise and its logged sets from this workout."
          action="Remove exercise"
          onConfirm={onRemove}
          onCancel={() => setConfirmRemoval(false)}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  body: { flex: 1 },
  content: { width: '100%', maxWidth: 620, alignSelf: 'center', paddingHorizontal: 22, paddingVertical: 10, gap: 9 },
  heading: { gap: 4 },
  title: { color: colors.text, fontSize: 30, lineHeight: 36, fontWeight: '700', letterSpacing: -0.5 },
  detail: { color: colors.muted, fontSize: 13, lineHeight: 18 },
  card: { backgroundColor: colors.surface, borderRadius: 20, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 16, paddingVertical: 14, gap: 6 },
  inlineHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, borderBottomWidth: 1, borderBottomColor: colors.border, paddingBottom: 4 },
  inlineCopy: { flex: 1, gap: 2 },
  inlineName: { color: colors.text, fontSize: 17, lineHeight: 22, fontWeight: '700' },
  edit: { minHeight: 44, minWidth: 44, justifyContent: 'center', alignItems: 'flex-end' },
  editText: { color: colors.accent, fontSize: 12, lineHeight: 16, fontWeight: '500' },
  stepper: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 4 },
  stepperPart: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  countLabel: { flex: 1, minWidth: 90, color: colors.text, fontSize: 13, fontWeight: '500' },
  count: { minWidth: 18, textAlign: 'center', color: colors.text, fontSize: 14, fontWeight: '700' },
  counterButton: { minWidth: 44, minHeight: 44, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.control, borderRadius: 10 },
  counterSign: { color: colors.accent, fontSize: 16, fontWeight: '700' },
  setGroup: { gap: 4, borderRadius: 8, borderWidth: 1, borderColor: 'transparent' },
  highlightedSet: { backgroundColor: colors.control, borderColor: colors.control },
  setLine: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  columnTitle: { textAlign: 'center', color: colors.muted, fontSize: 11, fontWeight: '700', letterSpacing: 0.65, textTransform: 'uppercase' },
  indexColumn: { width: 34 },
  valueColumn: { flex: 1 },
  doneColumn: { width: 44 },
  numberSlot: { minWidth: 34, alignItems: 'center' },
  setNumber: { color: colors.accent, fontSize: 13, fontWeight: '700' },
  input: {
    flex: 1, minWidth: 0, minHeight: 36, paddingHorizontal: 3, paddingVertical: 4,
    borderWidth: 1, borderColor: colors.border, borderRadius: 8, backgroundColor: colors.surface, color: colors.text, fontSize: 15, textAlign: 'center',
  },
  bodyweight: { flex: 1, color: colors.muted, textAlign: 'center' },
  check: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 8 },
  checked: { backgroundColor: colors.control },
  checkText: { color: colors.accent, fontSize: 18, fontWeight: '700' },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  option: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 10, backgroundColor: colors.control },
  selectedOption: { backgroundColor: colors.primary },
  optionText: { color: colors.muted, fontSize: 12, fontWeight: '500' },
  selectedOptionText: { color: colors.onAccent },
  remove: { minHeight: 44, justifyContent: 'center', alignItems: 'center', borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, padding: 8 },
  removeText: { color: colors.accent, fontSize: 15, fontWeight: '500' },
  dimmed: { opacity: 0.58 },
});
