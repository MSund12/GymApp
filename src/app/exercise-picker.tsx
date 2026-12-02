import { router, useLocalSearchParams } from 'expo-router';
import { Keyboard } from 'react-native';

import { ExercisePicker } from '@/components/exercise-picker';
import { exerciseCatalog } from '@/data/exercise-catalog';

export default function ExercisePickerScreen() {
  const { exerciseId, pickRequest, added, routineId } = useLocalSearchParams<{
    exerciseId?: string;
    pickRequest?: string;
    added?: string;
    routineId?: string;
  }>();
  const exercise = exerciseCatalog.find((entry) => entry.id === exerciseId && entry.variants);

  return (
    <ExercisePicker
      key={exercise?.id ?? 'catalog'}
      exercise={exercise}
      added={pickRequest ? new Set(added?.split(',')) : undefined}
      onBack={() => {
        if (router.canGoBack()) router.back();
        else if (exercise) router.replace({ pathname: '/exercise-picker', params: { pickRequest, added, routineId } });
        else router.replace('/');
      }}
      onChooseVariation={(id) => {
        Keyboard.dismiss();
        router.push({ pathname: '/exercise-picker', params: { exerciseId: id, pickRequest, added, routineId } });
      }}
      onSelect={(selection) => {
        Keyboard.dismiss();
        if (pickRequest) {
          router.dismissTo({ pathname: '/routine-editor', params: { ...selection, pickRequest, routineId } });
        } else {
          router.dismissTo('/workouts');
        }
      }}
    />
  );
}
