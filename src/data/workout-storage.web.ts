export { WorkoutAlreadyOpenError } from './workout';

async function mobileOnly(): Promise<never> {
  throw new Error('Workout storage is available in the mobile app.');
}

export const startEmptyWorkout: typeof import('./workout-storage').startEmptyWorkout = mobileOnly;
export const startQuickWorkout: typeof import('./workout-storage').startQuickWorkout = mobileOnly;
export const startRoutineWorkout: typeof import('./workout-storage').startRoutineWorkout = mobileOnly;
export const getActiveWorkoutDraft: typeof import('./workout-storage').getActiveWorkoutDraft = mobileOnly;
export const getWorkoutDraft: typeof import('./workout-storage').getWorkoutDraft = mobileOnly;
export const updateWorkoutDraft: typeof import('./workout-storage').updateWorkoutDraft = mobileOnly;
export const discardWorkoutDraft: typeof import('./workout-storage').discardWorkoutDraft = mobileOnly;
export const renameWorkout: typeof import('./workout-storage').renameWorkout = mobileOnly;
export const finishWorkoutDraft: typeof import('./workout-storage').finishWorkoutDraft = mobileOnly;
export const getWorkout: typeof import('./workout-storage').getWorkout = mobileOnly;
export const deleteWorkout: typeof import('./workout-storage').deleteWorkout = mobileOnly;
export const listWorkoutsOn: typeof import('./workout-storage').listWorkoutsOn = mobileOnly;
export const listWorkouts: typeof import('./workout-storage').listWorkouts = mobileOnly;
export const getLatestWorkout: typeof import('./workout-storage').getLatestWorkout = mobileOnly;
