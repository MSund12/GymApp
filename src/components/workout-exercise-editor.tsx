import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { confirmRemoval, MuscleTargets, WorkoutButton, workoutStyles } from '@/components/workout-ui';
import { colors } from '@/constants/theme';
import { exerciseLoadModeLabels } from '@/data/exercise-catalog';
import {
  emptySet, exercisesById, getExerciseSetup, getLoadModes, getSetErrors, hasSetInput,
  setKindLabels, setKinds, type SetDraft, type WorkoutExerciseDraft,
} from '@/utils/workout';
import type { WeightUnit } from '@/utils/weight';

function SetRow({ label, set, modes, unit, disabled, showErrors, onChange }: {
  label: string;
  set: SetDraft;
  modes: ReturnType<typeof getLoadModes>;
  unit: WeightUnit;
  disabled: boolean;
  showErrors: boolean;
  onChange: (change: Partial<SetDraft>) => void;
}) {
  const errors = showErrors && hasSetInput(set) ? getSetErrors(set, unit) : null;
  const loadLabel = set.mode === 'assisted' ? 'Assistance' : set.mode === 'added-weight' ? 'Added weight' : 'Weight';
  return (
    <View style={styles.setRow}>
      <Text style={workoutStyles.label}>{label}</Text>
      {modes.length > 1 && (
        <View style={workoutStyles.chips}>
          {modes.map((mode) => {
            const text = mode === 'weighted' ? 'Weight' : exerciseLoadModeLabels[mode];
            return (
              <Pressable
                key={mode}
                accessibilityRole="button"
                accessibilityLabel={`${label}, ${text}`}
                accessibilityState={{ selected: set.mode === mode, disabled }}
                disabled={disabled}
                onPress={() => { if (set.mode !== mode) onChange({ mode, load: '', originalKilograms: undefined }); }}
                style={[workoutStyles.chip, set.mode === mode && workoutStyles.selectedChip]}
              >
                <Text style={workoutStyles.chipText}>{text}</Text>
              </Pressable>
            );
          })}
        </View>
      )}
      <View style={styles.fields}>
        {set.mode !== 'bodyweight' && (
          <View style={styles.field}>
            <Text style={workoutStyles.muted}>{loadLabel} ({unit})</Text>
            <TextInput
              accessibilityLabel={`${label}, ${loadLabel.toLowerCase()} in ${unit}`}
              keyboardType="decimal-pad"
              keyboardAppearance="dark"
              maxLength={9}
              editable={!disabled}
              value={set.load}
              onChangeText={(load) => onChange({ load })}
              style={[workoutStyles.input, errors?.load && styles.invalid]}
            />
          </View>
        )}
        <View style={styles.field}>
          <Text style={workoutStyles.muted}>Reps</Text>
          <TextInput
            accessibilityLabel={`${label}, reps`}
            keyboardType="number-pad"
            keyboardAppearance="dark"
            maxLength={5}
            editable={!disabled}
            value={set.reps}
            onChangeText={(reps) => onChange({ reps })}
            style={[workoutStyles.input, errors?.reps && styles.invalid]}
          />
        </View>
      </View>
      {errors?.reps && <Text style={workoutStyles.errorText}>Enter a positive whole number of reps.</Text>}
      {errors?.load && <Text style={workoutStyles.errorText}>Enter a valid {loadLabel.toLowerCase()} with up to two decimal places.</Text>}
    </View>
  );
}

function CountButton({ label, symbol, onPress, disabled }: {
  label: string;
  symbol: string;
  onPress: () => void;
  disabled: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      onPress={onPress}
      disabled={disabled}
      style={[styles.countButton, disabled && workoutStyles.dimmed]}
    >
      <Text style={styles.countSymbol}>{symbol}</Text>
    </Pressable>
  );
}

export function WorkoutExerciseEditor({ entry, unit, disabled, showErrors, onEdit, onRemove }: {
  entry: WorkoutExerciseDraft;
  unit: WeightUnit;
  disabled: boolean;
  showErrors: boolean;
  onEdit: (change: (current: WorkoutExerciseDraft) => WorkoutExerciseDraft) => void;
  onRemove: () => void;
}) {
  const [targets, setTargets] = useState(false);
  const [choosingSetup, setChoosingSetup] = useState(false);
  const exercise = exercisesById.get(entry.exerciseId);
  const variant = exercise?.variants?.find(({ id }) => id === entry.variantId);
  const available = exercise && (exercise.variants ? variant : entry.variantId === null);
  const name = exercise?.name ?? entry.exerciseId;

  function removeExercise() {
    if (setKinds.some((kind) => entry[kind].some(hasSetInput))) {
      confirmRemoval('Remove exercise?', `The sets entered for ${name} will be removed.`, onRemove, 'Remove exercise');
    } else {
      onRemove();
    }
  }

  return (
    <View style={workoutStyles.card}>
      <View style={styles.heading}>
        <Text accessibilityRole="header" style={workoutStyles.sectionTitle}>{name}</Text>
        {exercise && <Text style={workoutStyles.muted}>{getExerciseSetup(exercise, variant)}</Text>}
      </View>
      {exercise?.variants && (
        <View style={styles.heading}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: choosingSetup, disabled }}
            disabled={disabled}
            onPress={() => setChoosingSetup((visible) => !visible)}
            style={styles.textButton}
          >
            <Text style={styles.link}>{choosingSetup ? 'Hide setup options' : 'Change setup'}</Text>
          </Pressable>
          {choosingSetup && (
            <View style={workoutStyles.chips}>
              {exercise.variants.map((option) => (
                <Pressable
                  key={option.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: option.id === entry.variantId, disabled }}
                  disabled={disabled}
                  onPress={() => {
                    onEdit((current) => ({ ...current, variantId: option.id }));
                    setChoosingSetup(false);
                  }}
                  style={[workoutStyles.chip, option.id === entry.variantId && workoutStyles.selectedChip]}
                >
                  <Text style={workoutStyles.chipText}>{option.label}</Text>
                </Pressable>
              ))}
            </View>
          )}
        </View>
      )}
      {available && exercise ? (
        <>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: targets }}
            onPress={() => setTargets((visible) => !visible)}
            style={styles.textButton}
          >
            <Text style={styles.link}>{targets ? 'Hide muscle targets' : 'Show muscle targets'}</Text>
          </Pressable>
          {targets && <MuscleTargets exercise={exercise} variant={variant} />}

          {setKinds.map((kind) => {
            const sets = entry[kind];
            const label = setKindLabels[kind];
            const removeLast = () => onEdit((current) => ({ ...current, [kind]: current[kind].slice(0, -1) }));
            return (
              <View key={kind} style={styles.setGroup}>
                <View style={styles.countRow}>
                  <Text accessibilityRole="header" style={workoutStyles.label}>{label} sets</Text>
                  <View style={styles.stepper}>
                    <CountButton
                      label={`Remove last ${label.toLowerCase()} set for ${name}`}
                      symbol="−"
                      disabled={disabled || sets.length === 0}
                      onPress={() => {
                        const last = sets.at(-1);
                        if (last && hasSetInput(last)) {
                          confirmRemoval('Remove set?', `The entries for ${label.toLowerCase()} set ${sets.length} will be removed.`, removeLast, 'Remove set');
                        } else {
                          removeLast();
                        }
                      }}
                    />
                    <Text accessibilityLabel={`${sets.length} ${label.toLowerCase()} sets`} style={styles.count}>{sets.length}</Text>
                    <CountButton
                      label={`Add ${label.toLowerCase()} set for ${name}`}
                      symbol="+"
                      disabled={disabled}
                      onPress={() => onEdit((current) => ({ ...current, [kind]: [...current[kind], emptySet(exercise)] }))}
                    />
                  </View>
                </View>
                {sets.map((set, index) => (
                  <SetRow
                    key={index}
                    label={`${label} set ${index + 1}`}
                    set={set}
                    modes={getLoadModes(exercise)}
                    unit={unit}
                    disabled={disabled}
                    showErrors={showErrors}
                    onChange={(change) => onEdit((current) => ({
                      ...current,
                      [kind]: current[kind].map((item, position) => position === index ? { ...item, ...change } : item),
                    }))}
                  />
                ))}
              </View>
            );
          })}
        </>
      ) : (
        <Text style={workoutStyles.errorText}>This exercise setup is unavailable.</Text>
      )}
      <WorkoutButton label="Remove exercise" onPress={removeExercise} disabled={disabled} variant="danger" />
    </View>
  );
}

const styles = StyleSheet.create({
  heading: { gap: 4 },
  textButton: { alignSelf: 'flex-start', justifyContent: 'center', minHeight: 44 },
  link: { color: colors.accent, fontSize: 14, fontWeight: '600' },
  setGroup: { gap: 8 },
  countRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  countButton: { minWidth: 44, minHeight: 44, backgroundColor: colors.control, borderColor: colors.border, borderWidth: 1, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  countSymbol: { color: colors.accent, fontSize: 21, fontWeight: '600' },
  count: { minWidth: 25, textAlign: 'center', color: colors.text, fontSize: 16, fontVariant: ['tabular-nums'] },
  setRow: { borderTopWidth: 1, borderColor: colors.border, paddingTop: 10, gap: 8 },
  fields: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  field: { flexGrow: 1, flexBasis: 100, gap: 4 },
  invalid: { borderColor: colors.error },
});
