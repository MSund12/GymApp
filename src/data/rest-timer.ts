export const restPresets = [30, 60, 90, 120, 180] as const;
export const maxRestSeconds = 99 * 60 + 59;
export const defaultRestTimer = { status: 'idle', durationSeconds: 90 } as const;

type RestDuration = { durationSeconds: number };
export type RestContext = { exerciseId: string; setNumber: number };
type ActiveRest = RestDuration & { totalMilliseconds: number; after?: RestContext };
export type RestTimer = RestDuration & { status: 'idle' } | ActiveRest & (
  | { status: 'running'; endsAt: number }
  | { status: 'paused'; remainingMilliseconds: number }
);

export type RestTimerAction =
  | { type: 'start'; seconds: number; after?: RestContext }
  | { type: 'pause' | 'resume' | 'skip' }
  | { type: 'adjust'; seconds: -15 | 15 };

function validDuration(seconds: number) {
  return Number.isSafeInteger(seconds) && seconds >= 1 && seconds <= maxRestSeconds;
}

export function parseRestDuration(input: string) {
  const match = /^(\d{1,4})(?::([0-5]?\d))?$/.exec(input.trim());
  if (!match) return null;
  const seconds = match[2] === undefined ? Number(match[1]) : 60 * Number(match[1]) + Number(match[2]);
  return validDuration(seconds) ? seconds : null;
}

export function clockLabel(seconds: number, minDigits = 1) {
  return `${String(Math.floor(seconds / 60)).padStart(minDigits, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

export function restRemaining(timer: RestTimer, now: number) {
  if (timer.status === 'running') return Math.max(0, Math.min(timer.totalMilliseconds, timer.endsAt - now));
  if (timer.status === 'paused') return timer.remainingMilliseconds;
  return timer.durationSeconds * 1000;
}

export function isRestTimer(value: unknown): value is RestTimer {
  if (!value || typeof value !== 'object' || !('durationSeconds' in value) ||
      typeof value.durationSeconds !== 'number' || !validDuration(value.durationSeconds) || !('status' in value)) return false;
  if (value.status === 'idle') return true;
  if (!('totalMilliseconds' in value) || typeof value.totalMilliseconds !== 'number' ||
      !Number.isSafeInteger(value.totalMilliseconds) || value.totalMilliseconds < 1 ||
      value.totalMilliseconds > maxRestSeconds * 1000) return false;
  if ('after' in value && value.after !== undefined && !isRestContext(value.after)) return false;
  if (value.status === 'running') {
    return 'endsAt' in value && typeof value.endsAt === 'number' && Number.isSafeInteger(value.endsAt) && value.endsAt > 0;
  }
  return value.status === 'paused' && 'remainingMilliseconds' in value && typeof value.remainingMilliseconds === 'number' &&
    Number.isSafeInteger(value.remainingMilliseconds) && value.remainingMilliseconds >= 0 &&
    value.remainingMilliseconds <= value.totalMilliseconds;
}

function isRestContext(value: unknown): value is RestContext {
  return !!value && typeof value === 'object' && 'exerciseId' in value && typeof value.exerciseId === 'string' &&
    'setNumber' in value && typeof value.setNumber === 'number' && Number.isSafeInteger(value.setNumber) && value.setNumber > 0;
}

export function changeRestTimer(timer: RestTimer, action: RestTimerAction, now: number): RestTimer {
  const { durationSeconds, status } = timer;
  if (action.type === 'skip') return { status: 'idle', durationSeconds };
  if (action.type === 'start') {
    if (!validDuration(action.seconds) || (status !== 'idle' && restRemaining(timer, now) > 0)) return timer;
    const totalMilliseconds = action.seconds * 1000;
    return { status: 'running', durationSeconds: action.seconds, endsAt: now + totalMilliseconds, totalMilliseconds, after: action.after };
  }
  if (status === 'idle') return timer;
  const remaining = restRemaining(timer, now);
  if (remaining === 0) return timer;
  const { totalMilliseconds, after } = timer;
  if (action.type === 'pause' && status === 'running') {
    return { status: 'paused', durationSeconds, remainingMilliseconds: remaining, totalMilliseconds, after };
  }
  if (action.type === 'resume' && status === 'paused') {
    return { status: 'running', durationSeconds, endsAt: now + remaining, totalMilliseconds, after };
  }
  if (action.type === 'adjust') {
    const adjusted = Math.max(0, Math.min(maxRestSeconds * 1000, remaining + action.seconds * 1000));
    const total = Math.max(totalMilliseconds, adjusted);
    return status === 'running' ? { ...timer, endsAt: now + adjusted, totalMilliseconds: total }
      : { ...timer, remainingMilliseconds: adjusted, totalMilliseconds: total };
  }
  return timer;
}
