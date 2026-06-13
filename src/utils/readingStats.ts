import { dayKey } from './formatDate';

/** The key of the day `offset` days from today. */
function dayFromToday(offset: number): string {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return dayKey(date);
}

/** For each day of the current week, Monday first, whether anything was read. */
export function getWeekActivity(readingDays: string[]): boolean[] {
  const daysSinceMonday = (new Date().getDay() + 6) % 7;
  return Array.from({ length: 7 }, (_, i) =>
    readingDays.includes(dayFromToday(i - daysSinceMonday)),
  );
}

/** Consecutive days with reading. Not having read yet today doesn't break it. */
export function calculateStreak(readingDays: string[]): number {
  const days = new Set(readingDays);
  const readToday = days.has(dayFromToday(0));
  let streak = readToday ? 1 : 0;
  while (days.has(dayFromToday(-(readToday ? streak : streak + 1)))) streak++;
  return streak;
}
