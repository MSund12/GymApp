import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { usePreventRemove } from 'expo-router/react-navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Keyboard } from 'react-native';

import { RoutineEditor } from '@/components/routine-editor';
import { exerciseCatalog, exerciseSelectionKey } from '@/data/exercise-catalog';
import type { RoutineExercise } from '@/data/routine';
import { createRoutine } from '@/data/routine-storage';

export default function RoutineEditorScreen() {
  const { pickRequest, exerciseId, variantId } = useLocalSearchParams<{
    pickRequest?: string;
    exerciseId?: string;
    variantId?: string;
  }>();
  const [name, setName] = useState('');
  const [exercises, setExercises] = useState<RoutineExercise[]>([]);
  const [status, setStatus] = useState<'editing' | 'saving' | 'saved' | 'error'>('editing');
  const saveInFlight = useRef(false);
  const pickSequence = useRef(0);
  const pendingPick = useRef<string | undefined>(undefined);
  const busy = status === 'saving' || status === 'saved';

  usePreventRemove(status === 'saving', () => {});

  useFocusEffect(useCallback(() => {
    if (!pickRequest || pickRequest !== pendingPick.current) return;
    pendingPick.current = undefined;
    router.setParams<'/routine-editor'>({ pickRequest: undefined, exerciseId: undefined, variantId: undefined });

    const exercise = exerciseCatalog.find((entry) => entry.id === exerciseId);
    if (!exercise) return;
    const variant = exercise.variants?.find((option) => option.id === variantId);
    if ((exercise.variants || variantId) && !variant) return;

    const selection = { exerciseId: exercise.id, variantId: variant?.id };
    const key = exerciseSelectionKey(selection);
    setExercises((current) => current.some((entry) => exerciseSelectionKey(entry) === key)
      ? current
      : [...current, { ...selection, targetWorkingSets: 3 }]);
  }, [exerciseId, pickRequest, variantId]));

  useEffect(() => {
    if (status === 'saved') router.dismissTo('/workouts');
  }, [status]);

  function addExercise() {
    if (saveInFlight.current) return;
    Keyboard.dismiss();
    const request = String(++pickSequence.current);
    pendingPick.current = request;
    router.push({ pathname: '/exercise-picker', params: {
      pickRequest: request,
      added: exercises.map(exerciseSelectionKey).join(','),
    } });
  }

  function adjustWorkingSets(index: number, change: -1 | 1) {
    setExercises((current) => current.map((entry, position) => position === index
      ? { ...entry, targetWorkingSets: Math.min(Number.MAX_SAFE_INTEGER, Math.max(1, entry.targetWorkingSets + change)) }
      : entry));
  }

  async function save() {
    const trimmedName = name.trim();
    const [first, ...rest] = exercises;
    if (!trimmedName || !first || saveInFlight.current) return;

    saveInFlight.current = true;
    Keyboard.dismiss();
    setStatus('saving');
    try {
      await createRoutine({ name: trimmedName, weekdays: [], exercises: [first, ...rest] });
      setStatus('saved');
    } catch {
      saveInFlight.current = false;
      setStatus('error');
    }
  }

  return (
    <RoutineEditor
      name={name}
      exercises={exercises}
      busy={busy}
      saveFailed={status === 'error'}
      onChangeName={setName}
      onAddExercise={addExercise}
      onAdjustWorkingSets={adjustWorkingSets}
      onSave={save}
      onBack={() => {
        if (saveInFlight.current) return;
        if (router.canGoBack()) router.back();
        else router.replace('/workouts');
      }}
    />
  );
}
