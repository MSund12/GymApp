import { useCallback, useState } from 'react';

import { exerciseSelectionKey, type ExerciseSelection } from '@/data/exercise-catalog';
import type { RoutineExercise } from '@/data/routine';

export type RoutineExerciseRow = { index: number; exercise: RoutineExercise };

type ExerciseDraft = {
  entries: readonly RoutineExercise[];
  // Keep removed rows in their original slots until save, using indices for Undo order.
  removed: readonly number[];
};

export function useRoutineExercises(initial: readonly RoutineExercise[]) {
  const [draft, setDraft] = useState<ExerciseDraft>({ entries: initial, removed: [] });
  const exercises = draft.entries.flatMap((exercise, index) => (
    draft.removed.includes(index) ? [] : [{ index, exercise }]
  ));
  const lastRemovedIndex = draft.removed[draft.removed.length - 1];
  const lastRemoved = lastRemovedIndex === undefined ? undefined : draft.entries[lastRemovedIndex];

  const addExercise = useCallback((selection: ExerciseSelection) => {
    setDraft((current) => {
      const key = exerciseSelectionKey(selection);
      const matches = (entry: RoutineExercise) => exerciseSelectionKey(entry) === key;
      if (current.entries.some((entry, index) => matches(entry) && !current.removed.includes(index))) {
        return current;
      }
      const previous = current.removed.find((index) => matches(current.entries[index]));
      if (previous !== undefined) {
        return { ...current, removed: current.removed.filter((index) => index !== previous) };
      }
      return { ...current, entries: [...current.entries, { ...selection, targetWorkingSets: 3 }] };
    });
  }, []);

  function adjustWorkingSets(index: number, change: -1 | 1) {
    setDraft((current) => ({
      ...current,
      entries: current.entries.map((entry, position) => position === index
        ? { ...entry, targetWorkingSets: Math.min(Number.MAX_SAFE_INTEGER, Math.max(1, entry.targetWorkingSets + change)) }
        : entry),
    }));
  }

  function removeExercise(index: number) {
    setDraft((current) => current.removed.includes(index)
      ? current
      : { ...current, removed: [...current.removed, index] });
  }

  function undoRemoval() {
    setDraft((current) => ({ ...current, removed: current.removed.slice(0, -1) }));
  }

  return { exercises, lastRemoved, addExercise, adjustWorkingSets, removeExercise, undoRemoval };
}
