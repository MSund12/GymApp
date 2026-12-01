import 'expo-sqlite/localStorage/install';

import { useSyncExternalStore } from 'react';

import { readWeightData, upsertEntry, type WeightData, type WeightEntry, type WeightUnit } from '@/utils/weight';
import { mergeWeightEntries } from '@/utils/weight-csv';

const STORAGE_KEY = 'gymapp.weight-history.v1';
const initialSnapshot = { data: { unit: 'kg', entries: [] } as WeightData, ready: false, error: '' };
let snapshot = initialSnapshot;
const listeners = new Set<() => void>();

function notify() {
  for (const listener of listeners) listener();
}

function load() {
  try {
    snapshot = { data: readWeightData(localStorage.getItem(STORAGE_KEY)), ready: true, error: '' };
  } catch {
    snapshot = { ...snapshot, error: 'Could not load your saved history. Please try again.' };
  }
  notify();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!snapshot.ready) load();
  return () => { listeners.delete(listener); };
}

function save(data: WeightData) {
  if (!snapshot.ready) return false;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    snapshot = { data, ready: true, error: '' };
    notify();
    return true;
  } catch {
    snapshot = { ...snapshot, error: 'Could not save your changes. Your existing history is unchanged. Please try again.' };
    notify();
    return false;
  }
}

export function useWeightHistory() {
  const state = useSyncExternalStore(subscribe, () => snapshot, () => initialSnapshot);
  return { ...state.data, ready: state.ready, error: state.error, reload: load, saveEntry, removeEntry, setUnit, importEntries };
}

function saveEntry(entry: WeightEntry) {
  return save({ ...snapshot.data, entries: upsertEntry(snapshot.data.entries, entry) });
}

function removeEntry(date: string) {
  return save({ ...snapshot.data, entries: snapshot.data.entries.filter((entry) => entry.date !== date) });
}

function setUnit(unit: WeightUnit) {
  return save({ ...snapshot.data, unit });
}

function importEntries(entries: WeightEntry[]) {
  // Read the current snapshot after file selection so concurrent edits are preserved.
  return save({ ...snapshot.data, entries: mergeWeightEntries(snapshot.data.entries, entries) });
}
