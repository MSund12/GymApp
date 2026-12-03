export type WeightUnit = 'kg' | 'lb';
export type WeightEntry = { date: string; kilograms: number };
export type WeightData = { unit: WeightUnit; entries: WeightEntry[] };

export const POUNDS_PER_KILOGRAM = 2.2046226218;
const FOUR_WEEKS_MS = 28 * 24 * 60 * 60 * 1000;

export function today() {
  return localDateKey(new Date());
}

export function lastFourWeeks(entries: WeightEntry[], through: string) {
  const firstDate = dateKeyFromTimestamp(Date.parse(through) - FOUR_WEEKS_MS);
  return entries.filter(({ date }) => date >= firstDate && date <= through);
}

function dateKeyFromTimestamp(timestamp: number) {
  return new Date(timestamp).toISOString().slice(0, 10);
}

export function fourWeekChange(entries: WeightEntry[], unit: WeightUnit) {
  if (entries.length < 2) return null;
  const change = displayWeight(entries[entries.length - 1].kilograms - entries[0].kilograms, unit);
  const rounded = Number(change.toFixed(1));
  const sign = rounded < 0 ? '−' : rounded > 0 ? '+' : '';
  return `${sign}${Math.abs(rounded).toFixed(1)} ${unit} in 4 weeks`;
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

export function formatWeight(kilograms: number, unit: WeightUnit) {
  return displayWeight(kilograms, unit).toFixed(2).replace(/0$/, '');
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

export function chartSeries(entries: WeightEntry[], unit: WeightUnit, through: string) {
  if (entries.length < 2) return null;
  const sorted = [...entries].sort((a, b) => a.date.localeCompare(b.date));
  const values = sorted.map((entry) => displayWeight(entry.kilograms, unit));
  let lowest = values[0];
  let highest = values[0];
  for (const value of values) {
    lowest = Math.min(lowest, value);
    highest = Math.max(highest, value);
  }
  const magnitude = 10 ** Math.floor(Math.log10(Math.max(0.1, (highest - lowest) / 2)));
  const step = [1, 2, 2.5, 5, 10, 20].map((multiple) => multiple * magnitude).find((interval) => (
    Math.floor(lowest / interval) * interval + interval * 2 >= highest
  )) ?? 20 * magnitude;
  const min = Math.floor(lowest / step) * step;
  const max = min + step * 2;
  // Use whole calendar days so daylight saving time does not shift the points.
  const today = Date.parse(through);
  const start = Math.min(Date.parse(sorted[0].date), today - FOUR_WEEKS_MS);
  const end = Math.max(Date.parse(sorted[sorted.length - 1].date), today);
  const duration = end - start;
  return {
    min,
    max,
    startDate: dateKeyFromTimestamp(start),
    middleDate: dateKeyFromTimestamp(start + duration / 2),
    endDate: dateKeyFromTimestamp(end),
    points: sorted.map((entry, index) => ({
      date: entry.date,
      x: (Date.parse(entry.date) - start) / duration,
      y: 1 - (values[index] - min) / (max - min),
    })),
  };
}

export function formatDate(date: string, options: Intl.DateTimeFormatOptions = {
  month: 'short', day: 'numeric', year: 'numeric',
}) {
  return new Date(`${date}T12:00:00`).toLocaleDateString(undefined, options);
}

export function formatWeightDate(date: string) {
  return formatDate(date, { weekday: 'short', month: 'short', day: 'numeric' });
}
