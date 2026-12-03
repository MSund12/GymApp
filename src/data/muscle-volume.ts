import { exerciseCatalog, exerciseMuscleTargets, muscles, type MuscleGroup } from './exercise-catalog';
import type { WorkoutRecord } from './workout';

export const muscleVolumePeriods = [
  { key: 'four-weeks', label: '4 weeks', days: 28 },
  { key: 'twelve-weeks', label: '12 weeks', days: 84 },
  { key: 'all-time', label: 'All time', days: undefined },
] as const;

export type MuscleVolumePeriod = (typeof muscleVolumePeriods)[number];
export type MuscleVolume = Record<MuscleGroup, number>;

const catalogById = new Map(exerciseCatalog.map((exercise) => [exercise.id, exercise]));

export function muscleVolumeStart(today: string, period: MuscleVolumePeriod) {
  if (period.days === undefined) return undefined;
  // Use calendar dates so a daylight saving transition cannot shift the cutoff.
  const first = new Date(`${today}T00:00:00Z`);
  first.setUTCDate(first.getUTCDate() - period.days);
  return first.toISOString().slice(0, 10);
}

export function summarizeMuscleVolume(workouts: readonly WorkoutRecord[], through: string, from?: string): MuscleVolume {
  const totals: MuscleVolume = { chest: 0, back: 0, arms: 0, shoulders: 0, legs: 0, core: 0, forearms: 0 };
  for (const { localDate, exercises } of workouts) {
    if (localDate > through || (from && localDate < from)) continue;

    for (const { exerciseId, variantId, sets } of exercises) {
      const exercise = catalogById.get(exerciseId);
      if (!exercise) continue;

      for (const set of sets) {
        if (set.kind !== 'working' || !set.logged) continue;
        const variant = exercise.variants?.find(({ id }) => id === (set.variantId ?? variantId));
        const { primary, secondPrimary, secondary } = exerciseMuscleTargets(exercise, variant);
        for (const muscle of primary) totals[muscles[muscle].group] += 1;
        if (secondPrimary) totals[muscles[secondPrimary].group] += 0.5;
        for (const muscle of secondary) totals[muscles[muscle].group] += 0.25;
      }
    }
  }
  return totals;
}
