import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { colors } from '@/constants/theme';
import type { Exercise } from '@/data/exercise-catalog';
import { initialWorkoutSet, type WorkoutExercise, type WorkoutSet } from '@/data/workout';
import type { WorkoutLoadUnit } from '@/data/workout-settings';
import { reviewWorkoutSet, workoutLoadModes } from '@/data/workout-validation';
import { workoutKilograms, workoutLoadInput } from '@/utils/workout-load';

type ExerciseEdit = (exercise: WorkoutExercise) => WorkoutExercise;

function SetInput({ label, value, decimal, disabled, onChange }: {
  label: string;
  value?: number;
  decimal?: boolean;
  disabled: boolean;
  onChange: (value: number | undefined) => void;
}) {
  const [editing, setEditing] = useState<string>();
  const text = editing ?? (value === undefined ? '' : String(value));
  return (
    <TextInput
      accessibilityLabel={label}
      editable={!disabled}
      inputMode={decimal ? 'decimal' : 'numeric'}
      placeholder="—"
      placeholderTextColor={colors.muted}
      selectTextOnFocus
      value={text}
      onFocus={() => setEditing(text)}
      onBlur={() => setEditing(undefined)}
      onChangeText={(next) => {
        const normalized = decimal ? next.replace(',', '.') : next;
        if (!(decimal ? /^\d*(?:\.\d*)?$/ : /^\d*$/).test(normalized)) return;
        const number = normalized === '' || normalized === '.' ? undefined : Number(normalized);
        if (number !== undefined && !(decimal ? Number.isFinite(number) : Number.isSafeInteger(number))) return;
        setEditing(next);
        onChange(number);
      }}
      style={styles.input}
    />
  );
}

function SetCount({ title, label, singular, count, disabled, onAdjust }: {
  title: string;
  label: string;
  singular: string;
  count: number;
  disabled: boolean;
  onAdjust: (change: -1 | 1) => void;
}) {
  return (
    <View style={styles.countRow}>
      <Text style={styles.controlLabel}>{label}</Text>
      <View style={styles.stepper}>
        {([-1, 1] as const).map((change) => {
          const unavailable = disabled || (change === -1 && count === 0);
          return (
            <View key={change} style={styles.step}>
              {change === 1 && <Text accessibilityLabel={`${count} ${label.toLowerCase()}`} style={styles.count}>{count}</Text>}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${change === -1 ? 'Remove' : 'Add'} ${singular} for ${title}`}
                accessibilityState={{ disabled: unavailable }}
                disabled={unavailable}
                onPress={() => onAdjust(change)}
                style={({ pressed }) => [styles.stepButton, (pressed || unavailable) && styles.dimmed]}
              >
                <Text style={styles.stepText}>{change === -1 ? '−' : '+'}</Text>
              </Pressable>
            </View>
          );
        })}
      </View>
    </View>
  );
}

export function WorkoutExerciseCard({ exercise, catalog, title, unit, warmUpAvailable, disabled, onChange, onDelete }: {
  exercise: WorkoutExercise;
  catalog?: Exercise;
  title: string;
  unit: WorkoutLoadUnit;
  warmUpAvailable: boolean;
  disabled: boolean;
  onChange: (change: ExerciseEdit) => void;
  onDelete: () => void;
}) {
  const modes = workoutLoadModes(catalog);
  const mode = exercise.loadMode ?? modes[0];
  const rows = exercise.sets.map((set, index) => ({ set, index, review: reviewWorkoutSet(set, modes, mode) }));
  const warmup = rows.filter(({ set, review }) => set.kind === 'warmup' && (warmUpAvailable || review.status !== 'blank'));
  const working = rows.filter(({ set }) => set.kind === 'working');
  const visibleRows = [...warmup, ...working];
  const showLoad = mode !== 'bodyweight' || visibleRows.some(({ review }) => review.mode !== 'bodyweight');
  const loadLabel = mode === 'assisted' ? `Assistance ${unit}` : mode === 'added-weight' ? `Added ${unit}` : unit;
  const firstIncomplete = visibleRows.find(({ review }) => review.status !== 'complete')?.index;

  function adjust(kind: WorkoutSet['kind'], change: -1 | 1) {
    onChange((current) => {
      if (change === 1) {
        const set = initialWorkoutSet({ ...current, loadMode: current.loadMode ?? catalog?.loadModes?.[0] }, kind);
        const firstWorking = kind === 'warmup' ? current.sets.findIndex((item) => item.kind === 'working') : -1;
        const position = firstWorking === -1 ? current.sets.length : firstWorking;
        return { ...current, sets: [...current.sets.slice(0, position), set, ...current.sets.slice(position)] };
      }
      const last = current.sets.findLastIndex((set) => set.kind === kind);
      if (last < 0) return current;
      return { ...current, sets: current.sets.filter((_, index) => index !== last) };
    });
  }

  function updateSet(index: number, change: (set: WorkoutSet) => WorkoutSet) {
    onChange((current) => ({ ...current, sets: current.sets.map((set, position) => position === index ? change(set) : set) }));
  }

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text accessibilityRole="header" style={styles.title}>{title}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={`Delete ${title}`} disabled={disabled} onPress={onDelete} style={styles.deleteTarget}>
          <Text style={styles.deleteLabel}>Delete</Text>
        </Pressable>
      </View>
      <View style={styles.body}>
        {warmUpAvailable && (
          <SetCount title={title} label="Warm-up sets" singular="warm-up set" count={warmup.length} disabled={disabled} onAdjust={(change) => adjust('warmup', change)} />
        )}
        <SetCount title={title} label="Working sets" singular="working set" count={working.length} disabled={disabled} onAdjust={(change) => adjust('working', change)} />
        {visibleRows.length > 0 && (
          <>
            <View style={styles.tableRow}>
              <Text style={[styles.columnTitle, styles.setColumn]}>Set</Text>
              {showLoad && <Text style={styles.columnTitle}>{loadLabel}</Text>}
              <Text style={styles.columnTitle}>Reps</Text>
            </View>
            {[warmup, working].map((group) => group.map(({ set, index, review }, row) => {
              const number = row + 1;
              const warm = set.kind === 'warmup';
              const label = `${title}, ${warm ? 'warm-up' : 'working'} set ${number}`;
              return (
                <View key={`${set.kind}-${number}`} style={[styles.tableRow, styles.entryRow, firstIncomplete === index && styles.currentRow]}>
                  <Text style={[styles.setNumber, styles.setColumn]}>{warm ? `W${number}` : number}</Text>
                  {showLoad && (review.mode === 'bodyweight' ? <Text style={styles.noLoad}>—</Text> : (
                    <SetInput key={unit} label={`${label}, ${loadLabel}`}
                      value={review.kilograms === undefined ? undefined : workoutLoadInput(review.kilograms, unit)}
                      decimal disabled={disabled} onChange={(value) => {
                        const loadMode = review.mode;
                        const kilograms = value === undefined ? undefined : workoutKilograms(value, unit);
                        if (loadMode !== 'bodyweight') updateSet(index, (current) => ({ ...current, load: { mode: loadMode, kilograms } }));
                      }} />
                  ))}
                  <SetInput label={`${label}, reps`} value={set.reps} disabled={disabled} onChange={(reps) => {
                    updateSet(index, (current) => ({ ...current, reps }));
                  }} />
                </View>
              );
            }))}
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 20, paddingHorizontal: 16, paddingBottom: 12 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, borderBottomWidth: 1, borderBottomColor: colors.border },
  title: { flex: 1, paddingVertical: 11, color: colors.text, fontSize: 17, lineHeight: 22, fontWeight: '700' },
  deleteTarget: { minWidth: 52, minHeight: 44, alignItems: 'flex-end', justifyContent: 'center' },
  deleteLabel: { color: colors.error, fontSize: 13, lineHeight: 17, fontWeight: '500' },
  body: { paddingTop: 4, gap: 4 },
  countRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  controlLabel: { flex: 1, color: colors.text, fontSize: 13, lineHeight: 17, fontWeight: '500' },
  stepper: { flexDirection: 'row', alignItems: 'center' },
  step: { flexDirection: 'row', alignItems: 'center' },
  stepButton: { minHeight: 44, minWidth: 38, borderRadius: 10, backgroundColor: colors.control, alignItems: 'center', justifyContent: 'center' },
  stepText: { color: colors.accent, fontSize: 18, fontWeight: '700' },
  count: { minWidth: 27, textAlign: 'center', color: colors.text, fontSize: 14, fontWeight: '500', fontVariant: ['tabular-nums'] },
  dimmed: { opacity: 0.65 },
  tableRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  entryRow: { minHeight: 40, borderRadius: 8 },
  currentRow: { backgroundColor: colors.control },
  columnTitle: { flex: 1, textAlign: 'center', color: colors.muted, fontSize: 11, lineHeight: 14, fontWeight: '700', letterSpacing: 0.6, textTransform: 'uppercase' },
  setColumn: { flex: 0, width: 35 },
  setNumber: { color: colors.accent, fontSize: 12, fontWeight: '600', textAlign: 'center', fontVariant: ['tabular-nums'] },
  input: { flex: 1, minWidth: 0, minHeight: 34, paddingHorizontal: 4, paddingVertical: 4, borderRadius: 8, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, color: colors.text, textAlign: 'center', fontSize: 14, fontVariant: ['tabular-nums'] },
  noLoad: { flex: 1, color: colors.muted, textAlign: 'center' },
});
