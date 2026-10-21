export type WeightUnit = 'kg' | 'lb';
export type WeightEntry = { date: string; kilograms: number };
export type WeightData = { unit: WeightUnit; entries: WeightEntry[] };

export const POUNDS_PER_KILOGRAM = 2.2046226218;

export function today() {
  return localDateKey(new Date());
}

export function localDateKey(date: Date) {
  return `${String(date.getFullYear()).padStart(4, '0')}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function isValidDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function displayWeight(kilograms: number, unit: WeightUnit) {
  return unit === 'lb' ? kilograms * POUNDS_PER_KILOGRAM : kilograms;
}

export function parseWeight(value: string, unit: WeightUnit) {
  const normalized = value.trim().replace(',', '.');
  if (!/^\d*(?:\.\d{1,2})?$/.test(normalized)) return null;
  const number = Number(normalized);
  const kilograms = unit === 'lb' ? number / POUNDS_PER_KILOGRAM : number;
  return Number.isFinite(kilograms) && kilograms > 0 && kilograms <= 1000
    ? kilograms
    : null;
}

export function upsertEntry(entries: WeightEntry[], entry: WeightEntry) {
  return [...entries.filter((item) => item.date !== entry.date), entry]
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function readWeightData(raw: string | null): WeightData {
  if (raw === null) return { unit: 'kg', entries: [] };
  const data: unknown = JSON.parse(raw);
  if (!data || typeof data !== 'object' || !('unit' in data) ||
      (data.unit !== 'kg' && data.unit !== 'lb') || !('entries' in data) ||
      !Array.isArray(data.entries)) throw new Error('Invalid weight history');
  const byDate = new Map<string, WeightEntry>();
  for (const item of data.entries) {
    if (!item || typeof item !== 'object' || !isValidDate(item.date) ||
        typeof item.kilograms !== 'number' || !Number.isFinite(item.kilograms) ||
        item.kilograms <= 0 || item.kilograms > 1000) {
      throw new Error('Invalid weight entry');
    }
    byDate.set(item.date, { date: item.date, kilograms: item.kilograms });
  }
  return { unit: data.unit, entries: [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date)) };
}

export function chartSeries(entries: WeightEntry[], unit: WeightUnit) {
  if (!entries.length) return null;
  const sorted = [...entries].sort((a, b) => a.date.localeCompare(b.date));
  const values = sorted.map((entry) => displayWeight(entry.kilograms, unit));
  const lowest = Math.min(...values);
  const highest = Math.max(...values);
  const padding = Math.max((highest - lowest) * 0.15, 1);
  const min = Math.max(0, Math.floor((lowest - padding) * 10) / 10);
  const max = Math.ceil((highest + padding) * 10) / 10;
  const start = Date.parse(sorted[0].date);
  const duration = Date.parse(sorted[sorted.length - 1].date) - start;
  return {
    min,
    max,
    points: sorted.map((entry, index) => ({
      date: entry.date,
      x: duration ? (Date.parse(entry.date) - start) / duration : 0.5,
      y: 1 - (values[index] - min) / (max - min),
    })),
  };
}

export function formatDate(date: string) {
  return new Date(`${date}T12:00:00`).toLocaleDateString(undefined, {
    month: 'short', day: 'numeric', year: 'numeric',
  });
}
