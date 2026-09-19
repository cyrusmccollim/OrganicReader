import { dayKey } from './formatDate';

/** The start of the day `offset` days from today. */
function dayFromToday(offset: number): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
}

function previousDay(key: string): string {
  const [year, month, day] = key.split('-').map(Number);
  return dayKey(new Date(year, month - 1, day - 1));
}

export interface ReadingDay {
  date: Date;
  /** How many days in a row had been read by then; 0 if nothing was read. */
  streak: number;
}

export interface ReadingStats {
  /** Consecutive days with reading. Not having read yet today doesn't break it. */
  streak: number;
  longestStreak: number;
  hasReadToday: boolean;
  /** The last seven days, ending today. */
  recentDays: ReadingDay[];
}

export function getReadingStats(readingDays: string[]): ReadingStats {
  const streaks = new Map<string, number>();
  // Day keys sort chronologically as plain strings.
  for (const key of [...new Set(readingDays)].sort()) {
    streaks.set(key, (streaks.get(previousDay(key)) ?? 0) + 1);
  }
  const streakOn = (date: Date) => streaks.get(dayKey(date)) ?? 0;

  const today = streakOn(dayFromToday(0));
  return {
    streak: today || streakOn(dayFromToday(-1)),
    longestStreak: Math.max(0, ...streaks.values()),
    hasReadToday: today > 0,
    recentDays: Array.from({ length: 7 }, (_, i) => {
      const date = dayFromToday(i - 6);
      return { date, streak: streakOn(date) };
    }),
  };
}
