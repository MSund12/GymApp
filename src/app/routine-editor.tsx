import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { usePreventRemove } from 'expo-router/react-navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Keyboard } from 'react-native';

import { ActionDialog } from '@/components/action-dialog';
import { RoutineEditor, RoutineEditorStatus } from '@/components/routine-editor';
import { RemoveRoutineExercises } from '@/components/routine-exercises';
import { exerciseCatalog, exerciseSelectionKey } from '@/data/exercise-catalog';
import { routineWeekdayOrder, type Routine, type RoutineWeekday } from '@/data/routine';
import { createRoutine, deleteRoutine, getRoutine, listRoutines, saveRoutine } from '@/data/routine-storage';
import { useRoutineExercises } from '@/hooks/use-routine-exercises';

function goBackToWorkouts() {
  if (router.canGoBack()) router.back();
  else router.replace('/workouts');
}

function RoutineDraftEditor({ routine }: { routine?: Routine }) {
  const { pickRequest, exerciseId, variantId } = useLocalSearchParams<{
    pickRequest?: string;
    exerciseId?: string;
    variantId?: string;
  }>();
  const [name, setName] = useState(routine?.name ?? '');
  const { exercises, lastRemoved, addExercise, adjustWorkingSets, removeExercise, undoRemoval } =
    useRoutineExercises(routine?.exercises ?? []);
  const [removing, setRemoving] = useState(false);
  const [weekdays, setWeekdays] = useState<readonly RoutineWeekday[]>(routine?.weekdays ?? []);
  const [routines, setRoutines] = useState<readonly Routine[] | null>();
  const [status, setStatus] = useState<'editing' | 'saving' | 'saved' | 'error'>('editing');
  const [deleteStatus, setDeleteStatus] = useState<'closed' | 'confirm' | 'deleting' | 'error' | 'deleted'>('closed');
  const writeInFlight = useRef(false);
  const pickSequence = useRef(0);
  const pendingPick = useRef<string | undefined>(undefined);
  const complete = status === 'saved' || deleteStatus === 'deleted';
  const deleting = deleteStatus === 'deleting';
  const busy = status === 'saving' || deleting || complete;

  usePreventRemove((busy && !complete) || removing, () => {
    if (removing) setRemoving(false);
  });

  useFocusEffect(useCallback(() => {
    let active = true;
    void listRoutines().then(
      (saved) => { if (active) setRoutines(saved); },
      () => { if (active) setRoutines(null); },
    );
    return () => { active = false; };
  }, []));

  useFocusEffect(useCallback(() => {
    if (!pickRequest || pickRequest !== pendingPick.current) return;
    pendingPick.current = undefined;
    router.setParams<'/routine-editor'>({ pickRequest: undefined, exerciseId: undefined, variantId: undefined });

    const exercise = exerciseCatalog.find((entry) => entry.id === exerciseId);
    if (!exercise) return;
    const variant = exercise.variants?.find((option) => option.id === variantId);
    if ((exercise.variants || variantId) && !variant) return;

    addExercise({ exerciseId: exercise.id, variantId: variant?.id });
  }, [addExercise, exerciseId, pickRequest, variantId]));

  useEffect(() => {
    if (complete) router.dismissTo('/workouts');
  }, [complete]);

  function openExercisePicker() {
    if (writeInFlight.current) return;
    Keyboard.dismiss();
    const request = String(++pickSequence.current);
    pendingPick.current = request;
    router.push({ pathname: '/exercise-picker', params: {
      pickRequest: request,
      added: exercises.map(({ exercise }) => exerciseSelectionKey(exercise)).join(','),
      routineId: routine?.id,
    } });
  }

  function toggleWeekday(day: RoutineWeekday) {
    setWeekdays((current) => routineWeekdayOrder.filter((option) => (
      option === day ? !current.includes(option) : current.includes(option)
    )));
  }

  async function save() {
    const trimmedName = name.trim();
    const [first, ...rest] = exercises.map(({ exercise }) => exercise);
    if (!trimmedName || !first || writeInFlight.current || deleteStatus !== 'closed') return;

    writeInFlight.current = true;
    Keyboard.dismiss();
    setStatus('saving');
    try {
      const draft: Omit<Routine, 'id'> = {
        name: trimmedName, weekdays, exercises: [first, ...rest],
      };
      if (routine) await saveRoutine({ ...draft, id: routine.id });
      else await createRoutine(draft);
      setStatus('saved');
    } catch {
      writeInFlight.current = false;
      setStatus('error');
    }
  }

  async function removeRoutine() {
    if (!routine || writeInFlight.current) return;
    writeInFlight.current = true;
    setDeleteStatus('deleting');
    try {
      await deleteRoutine(routine.id);
      setDeleteStatus('deleted');
    } catch {
      writeInFlight.current = false;
      setDeleteStatus('error');
    }
  }

  if (removing) {
    return (
      <RemoveRoutineExercises
        name={name.trim() || 'Routines'}
        exercises={exercises}
        lastRemoved={lastRemoved}
        onRemove={removeExercise}
        onUndo={undoRemoval}
        onDone={() => setRemoving(false)}
      />
    );
  }

  return (
    <>
      <RoutineEditor
        title={routine ? 'Edit routine' : 'Create routine'}
        name={name}
        exercises={exercises}
        weekdays={weekdays}
        otherRoutines={routines?.filter((other) => other.id !== routine?.id) ?? routines}
        lastRemoved={lastRemoved}
        busy={busy}
        saveFailed={status === 'error'}
        onChangeName={setName}
        onAddExercise={openExercisePicker}
        onAdjustWorkingSets={adjustWorkingSets}
        onRemoveExercises={() => {
          Keyboard.dismiss();
          setRemoving(true);
        }}
        onUndo={undoRemoval}
        onToggleWeekday={toggleWeekday}
        onSave={save}
        onDelete={routine ? () => {
          if (writeInFlight.current) return;
          Keyboard.dismiss();
          setDeleteStatus('confirm');
        } : undefined}
        onBack={() => {
          if (!writeInFlight.current) goBackToWorkouts();
        }}
      />
      {routine && deleteStatus !== 'closed' && deleteStatus !== 'deleted' && (
        <ActionDialog
          title="Delete routine?"
          name={routine.name}
          message="Saved workouts will move to No routine. Your logged sets and workout history will be kept."
          action={deleting ? 'Deleting…' : 'Delete routine'}
          busy={deleting}
          error={deleteStatus === 'error' ? 'Couldn’t delete the routine. Try again.' : undefined}
          onConfirm={() => void removeRoutine()}
          onCancel={() => {
            if (!writeInFlight.current) setDeleteStatus('closed');
          }}
        />
      )}
    </>
  );
}

type LoadState =
  | { status: 'loading' | 'missing' | 'error' }
  | { status: 'ready'; routine: Routine };

function SavedRoutineEditor({ routineId }: { routineId: string }) {
  const [load, setLoad] = useState<LoadState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    void getRoutine(routineId).then(
      (routine) => {
        if (active) setLoad(routine ? { status: 'ready', routine } : { status: 'missing' });
      },
      () => {
        if (active) setLoad({ status: 'error' });
      },
    );
    return () => { active = false; };
  }, [routineId, attempt]);

  if (load.status === 'ready') return <RoutineDraftEditor routine={load.routine} />;

  return (
    <RoutineEditorStatus
      status={load.status}
      onBack={goBackToWorkouts}
      onRetry={() => {
        setLoad({ status: 'loading' });
        setAttempt((current) => current + 1);
      }}
    />
  );
}

export default function RoutineEditorScreen() {
  const { routineId } = useLocalSearchParams<{ routineId?: string }>();
  return routineId === undefined
    ? <RoutineDraftEditor />
    : <SavedRoutineEditor key={routineId} routineId={routineId} />;
}
