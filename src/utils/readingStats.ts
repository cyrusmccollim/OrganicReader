import { LibraryFile } from '../types';

/** Placeholder estimate of an hour per fully-read file; reading time isn't tracked yet. */
export function calculateReadingTime(files: LibraryFile[]): string {
  if (files.length === 0) return '0h';
  const hours = files.reduce((sum, file) => sum + file.progress, 0);
  return `${hours.toFixed(1)}h`;
}

function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(date.getDate() + days);
  return result;
}

function openedOn(files: LibraryFile[], date: Date): boolean {
  const day = date.toDateString();
  return files.some(
    ({ lastOpenedAt }) =>
      lastOpenedAt && new Date(lastOpenedAt).toDateString() === day,
  );
}

/** For each day of the current week, Monday first, whether anything was read. */
export function getWeekActivity(files: LibraryFile[]): boolean[] {
  const today = new Date();
  const daysSinceMonday = (today.getDay() + 6) % 7;
  return Array.from({ length: 7 }, (_, i) =>
    openedOn(files, addDays(today, i - daysSinceMonday)),
  );
}

/**
 * Consecutive days with reading activity, up to a week. Not having read yet
 * today doesn't break the streak.
 */
export function calculateStreak(files: LibraryFile[]): number {
  const today = new Date();
  let streak = 0;
  for (let daysAgo = 0; daysAgo < 7; daysAgo++) {
    if (openedOn(files, addDays(today, -daysAgo))) streak++;
    else if (daysAgo > 0) break;
  }
  return streak;
}
