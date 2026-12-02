import { router, useLocalSearchParams } from 'expo-router';
import { Keyboard } from 'react-native';

import { ExercisePicker } from '@/components/exercise-picker';
import { exerciseCatalog } from '@/data/exercise-catalog';

export default function ExercisePickerScreen() {
  const { exerciseId } = useLocalSearchParams<{ exerciseId?: string }>();
  const exercise = exerciseCatalog.find((entry) => entry.id === exerciseId && entry.variants);

  return (
    <ExercisePicker
      key={exercise?.id ?? 'catalog'}
      exercise={exercise}
      onBack={() => {
        if (router.canGoBack()) router.back();
        else router.replace(exercise ? '/exercise-picker' : '/');
      }}
      onChooseVariation={(id) => {
        Keyboard.dismiss();
        router.push({ pathname: '/exercise-picker', params: { exerciseId: id } });
      }}
      onSelect={(selection) => {
        Keyboard.dismiss();
        router.dismissTo({ pathname: '/workouts', params: selection });
      }}
    />
  );
}
