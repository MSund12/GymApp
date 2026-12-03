import { localDateKey } from './weight';

export function startOfMonth(date: string) {
  return new Date(`${date.slice(0, 7)}-01T12:00:00`);
}

export function calendarWeeks(month: Date) {
  const firstWeekday = month.getDay();
  const lastDay = new Date(month);
  lastDay.setMonth(month.getMonth() + 1, 0);
  const weekCount = Math.ceil((firstWeekday + lastDay.getDate()) / 7);

  return Array.from({ length: weekCount }, (_, week) => (
    Array.from({ length: 7 }, (_, column) => {
      const day = new Date(month);
      day.setDate(week * 7 + column - firstWeekday + 1);
      return { key: localDateKey(day), day: day.getDate(), inMonth: day.getMonth() === month.getMonth() };
    })
  ));
}
