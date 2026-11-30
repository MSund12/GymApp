import { Stack, router } from 'expo-router';
import { View } from 'react-native';

import { WorkoutExercisePicker } from '@/components/workout-exercise-picker';
import { WorkoutButton, workoutStyles } from '@/components/workout-ui';
import { useWorkout } from '@/hooks/use-workout';
import { addWorkoutExercise } from '@/utils/workout';

export default function AddWorkoutExerciseScreen() {
  const workout = useWorkout();
  return (
    <View style={workoutStyles.screen}>
      <Stack.Screen options={{ title: 'Add exercise' }} />
      {workout.draft ? (
        <WorkoutExercisePicker
          disabled={workout.busy}
          onAdd={(exercise, variant) => {
            const added = workout.edit((draft) => addWorkoutExercise(draft, exercise, variant));
            if (added) router.dismissTo('/workout');
            return added;
          }}
        />
      ) : (
        <View style={workoutStyles.content}>
          <WorkoutButton label="Back to workout" onPress={() => router.dismissTo('/workout')} />
        </View>
      )}
    </View>
  );
}
