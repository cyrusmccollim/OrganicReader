import { READER_PALETTES } from '../src/config/readerSettings';
import { ACCENT_COLORS, Theme, buildTheme } from '../src/theme';
import { dayKey, formatTimeAgo } from '../src/utils/formatDate';
import { calculateStreak, getWeekActivity } from '../src/utils/readingStats';

/** WCAG relative luminance of a #rrggbb colour. */
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map(i => {
    const channel = parseInt(hex.slice(i, i + 2), 16) / 255;
    return channel <= 0.03928
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

const themes: [string, Theme][] = ACCENT_COLORS.flatMap(accent => [
  [`dark, ${accent.id}`, buildTheme(true, accent)] as [string, Theme],
  [`light, ${accent.id}`, buildTheme(false, accent)] as [string, Theme],
  ...Object.values(READER_PALETTES).map(
    ({ label, isDark, colors }): [string, Theme] => [
      `${label} page, ${accent.id}`,
      buildTheme(isDark, accent, colors),
    ],
  ),
]);

it.each(themes)('has legible text everywhere: %s', (_name, { colors }) => {
  for (const surface of [colors.background, colors.surface, colors.recessed]) {
    for (const text of [
      colors.textPrimary,
      colors.textSecondary,
      colors.primary,
      colors.danger,
    ]) {
      expect(contrast(text, surface)).toBeGreaterThanOrEqual(4.5);
    }
  }
  expect(contrast(colors.onPrimary, colors.primary)).toBeGreaterThanOrEqual(
    4.5,
  );
  expect(contrast(colors.onPrimary, colors.danger)).toBeGreaterThanOrEqual(4.5);
});

describe('reading days', () => {
  const wednesday = new Date(2026, 0, 7, 12);
  const january = (...days: number[]) =>
    days.map(day => dayKey(new Date(2026, 0, day)));

  beforeEach(() => jest.useFakeTimers({ now: wednesday }));
  afterEach(() => jest.useRealTimers());

  it.each([
    ['nothing', [], 0],
    ['today only', [7], 1],
    ['up to yesterday', [5, 6], 2],
    ['a gap yesterday', [4, 5, 7], 1],
    ['longer than a week', [1, 2, 3, 4, 5, 6, 7], 7],
    ['ending two days ago', [4, 5], 0],
  ])('counts a streak: %s', (_name, days, expected) => {
    expect(calculateStreak(january(...days))).toBe(expected);
  });

  it('shows this week from Monday', () => {
    expect(getWeekActivity(january(4, 5, 7))).toEqual([
      true,
      false,
      true,
      false,
      false,
      false,
      false,
    ]);
  });

  it('describes times so that they read well mid-sentence', () => {
    const ago = (hours: number) =>
      formatTimeAgo(new Date(+wednesday - hours * 3_600_000).toISOString());
    expect([0, 0.5, 3, 30, 72, 24 * 30].map(ago)).toEqual([
      'just now',
      '30m ago',
      '3h ago',
      'yesterday',
      '3d ago',
      'Dec 8, 2025',
    ]);
  });
});
