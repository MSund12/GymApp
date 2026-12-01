import { useState } from 'react';

import { type useWeightHistory } from '@/hooks/use-weight-history';
import { displayWeight, isValidDate, parseWeight, today, type WeightUnit } from '@/utils/weight';

type History = Pick<ReturnType<typeof useWeightHistory>, 'entries' | 'ready' | 'saveEntry' | 'unit'>;

export function useWeighInForm(history: History, defaultDate: string, keepDraftOnDateChange = false) {
  const [selectedDate, setSelectedDate] = useState<string>();
  const [draft, setDraft] = useState<{ value: string; unit: WeightUnit; date: string }>();
  const [error, setError] = useState('');
  const currentDraft = draft?.unit === history.unit ? draft : undefined;
  const date = selectedDate ?? currentDraft?.date ?? defaultDate;
  const entry = history.entries.find((item) => item.date === date);
  const savedValue = entry ? displayWeight(entry.kilograms, history.unit).toFixed(2) : '';
  const weight = currentDraft?.value ?? savedValue;
  const kilograms = parseWeight(weight, history.unit);
  const unchanged = entry && (weight === savedValue || (
    kilograms !== null && displayWeight(kilograms, history.unit).toFixed(2) === savedValue
  ));
  const disabled = !history.ready || weight.trim() === '' || Boolean(unchanged);

  function clearDraft() {
    setDraft(undefined);
    setError('');
  }

  function changeDate(value: string) {
    if (value === date) return;
    setSelectedDate(value);
    if (!keepDraftOnDateChange || !currentDraft?.value.trim()) setDraft(undefined);
    setError('');
  }

  function changeWeight(value: string) {
    setDraft({ value, unit: history.unit, date });
    setError('');
  }

  function save() {
    if (disabled) return false;
    if (kilograms === null) {
      const maximum = history.unit === 'kg' ? '1,000 kg' : '2,204.62 lb';
      setError(`Enter a weight greater than 0 and no more than ${maximum}, using up to 2 decimal places.`);
      return false;
    }
    if (!isValidDate(date) || date > today()) {
      setError('Choose today or an earlier date.');
      return false;
    }
    if (!history.saveEntry({ date, kilograms })) return false;
    clearDraft();
    return true;
  }

  return { date, entry, weight, disabled, error, changeDate, changeWeight, clearDraft, save };
}
