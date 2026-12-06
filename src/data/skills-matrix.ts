import { type MuscleGroup } from './exercise-catalog';
import { isBetterLiftSet, type LiftTopSet, type LoggedLift } from './lift-progress';

const benchmarks = [
  { group: 'legs', exerciseId: 'barbell-back-squat' },
  { group: 'arms', exerciseId: 'hammer-curl' },
  { group: 'chest', exerciseId: 'barbell-bench-press' },
  { group: 'back', exerciseId: 'lat-pulldown' },
  { group: 'shoulders', exerciseId: 'dumbbell-lateral-raise' },
] as const satisfies readonly { group: MuscleGroup; exerciseId: string }[];

export function skillsMatrixStart(today: string) {
  const start = new Date(`${today}T00:00:00Z`);
  start.setUTCDate(start.getUTCDate() - 28);
  return start.toISOString().slice(0, 10);
}

export function summarizeSkillsMatrix(lifts: readonly LoggedLift[], from: string, through: string) {
  const byExercise = new Map(lifts.map((lift) => [lift.exerciseId, lift]));
  return benchmarks.map((benchmark) => {
    // Use the same default setup as Lifts. Its points are ordered newest first.
    const setup = byExercise.get(benchmark.exerciseId)?.setups[0];
    if (!setup) return { ...benchmark, setup, best: undefined, change: undefined };

    let best: LiftTopSet | undefined;
    let earliest: LiftTopSet | undefined;
    let latest: LiftTopSet | undefined;
    for (const point of setup.topSets) {
      if (!best || isBetterLiftSet(point, best, setup.loadMode)) best = point;
      if (point.date < from || point.date > through) continue;
      latest ??= point;
      earliest = point;
    }

    const change = latest && earliest && latest.workoutId !== earliest.workoutId
      ? latest.value - earliest.value
      : undefined;
    return { ...benchmark, setup, best, change };
  });
}
