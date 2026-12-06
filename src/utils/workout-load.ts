import type { WorkoutLoadUnit } from '../data/workout-settings';
import { displayWeight, POUNDS_PER_KILOGRAM } from './weight';

const fractionDigits = { kg: 3, lb: 2 };
const loadNumber = {
  kg: new Intl.NumberFormat(undefined, { maximumFractionDigits: fractionDigits.kg }),
  lb: new Intl.NumberFormat(undefined, { maximumFractionDigits: fractionDigits.lb }),
};

export function workoutKilograms(value: number, unit: WorkoutLoadUnit) {
  return unit === 'lb' ? value / POUNDS_PER_KILOGRAM : value;
}

export function workoutLoadInput(kilograms: number, unit: WorkoutLoadUnit) {
  return Number(displayWeight(kilograms, unit).toFixed(fractionDigits[unit]));
}

export function formatWorkoutLoad(kilograms: number, unit: WorkoutLoadUnit) {
  return `${loadNumber[unit].format(displayWeight(kilograms, unit))} ${unit}`;
}
