import React, { useEffect, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Theme } from '../theme';
import { useThemedStyles } from '../ThemeContext';
import { ReadingStats, getReadingStats } from '../utils/readingStats';
import { PLANT_WIDTH, Plant, plantHeight } from './Plant';

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAY_MS = 24 * 60 * 60 * 1000;
const GROW_MS = 700;
const STAGGER_MS = 70;
const PREVIEW_OPACITY = 0.35;

/** Counts days, so that a day's plant looks the same for as long as it is shown. */
const seedOf = (date: Date) =>
  Math.floor(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS,
  );

/** What reading today would do; null once that has happened. */
function getPrompt(stats: ReadingStats): string | null {
  if (stats.hasReadToday) return null;
  if (stats.streak > 0) return 'Read today to keep it growing.';
  return stats.longestStreak > 0
    ? 'Read anything today to start growing again.'
    : 'Read anything today to grow your first plant.';
}

/**
 * The last seven days as a garden. Each day read grew a plant, as old as the
 * streak was that day, so a streak climbs from seedling to flower and a missed
 * day leaves bare ground.
 */
export function StreakGarden({ readingDays }: { readingDays: string[] }) {
  const { styles } = useThemedStyles(makeStyles);
  const stats = getReadingStats(readingDays);
  const { streak, longestStreak, hasReadToday, recentDays } = stats;
  const prompt = getPrompt(stats);
  const hasBeenLonger = longestStreak > Math.max(streak, 1);
  const { growth, sway, preview, rustle } = useGardenMotion();

  const plants = recentDays.map(({ date, streak: age }, i) => {
    // Until something is read today, its plot shows what would grow there.
    const isPreview = i === recentDays.length - 1 && !hasReadToday;
    return {
      date,
      seed: seedOf(date),
      age: isPreview ? streak + 1 : age,
      isPreview,
    };
  });
  const height = Math.max(
    ...plants.map(({ age, seed }) => (age > 0 ? plantHeight(age, seed) : 0)),
  );

  return (
    <View
      accessible
      accessibilityLabel={[
        streak > 0 ? `${streak} day streak.` : 'No streak yet.',
        prompt,
        hasBeenLonger && `Your best is ${longestStreak} days.`,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <View style={styles.header}>
        <View style={styles.count}>
          {streak > 0 ? (
            <>
              <Text style={styles.number}>{streak}</Text>
              <Text style={styles.unit}>day streak</Text>
            </>
          ) : (
            <Text style={styles.title}>Start a streak</Text>
          )}
          {hasBeenLonger && (
            <Text style={styles.best}>Best {longestStreak}</Text>
          )}
        </View>
        {prompt && <Text style={styles.prompt}>{prompt}</Text>}
      </View>

      <Pressable onPress={rustle}>
        <View style={[styles.plots, { height }]}>
          {plants.map(({ seed, age, isPreview }, i) => (
            <View key={seed} style={styles.plot}>
              {age > 0 ? (
                <Animated.View
                  style={[
                    styles.plant,
                    isPreview && { opacity: preview },
                    {
                      transform: [
                        { scale: growth[i] },
                        {
                          rotate: sway.interpolate({
                            inputRange: [-1, 1],
                            outputRange: ['-7deg', '7deg'],
                          }),
                        },
                      ],
                    },
                  ]}
                >
                  <Plant age={age} seed={seed} />
                </Animated.View>
              ) : (
                <View style={styles.bare} />
              )}
            </View>
          ))}
        </View>
        <View style={styles.soil}>
          {plants.map(({ date, seed }, i) => {
            const isToday = i === plants.length - 1;
            return (
              <Text
                key={seed}
                style={[styles.day, isToday && styles.today]}
                numberOfLines={1}
                maxFontSizeMultiplier={1.2}
              >
                {isToday ? 'Today' : DAY_LABELS[date.getDay()]}
              </Text>
            );
          })}
        </View>
      </Pressable>
    </View>
  );
}

/** Plants grow in one after another, then a breeze passes. All of it ends. */
function useGardenMotion() {
  const [motion] = useState(() => ({
    growth: Array.from({ length: 7 }, () => new Animated.Value(0)),
    sway: new Animated.Value(0),
    preview: new Animated.Value(PREVIEW_OPACITY),
  }));
  const [isReduced, setIsReduced] = useState(false);

  useEffect(() => {
    const { growth, sway, preview } = motion;
    let animation: Animated.CompositeAnimation | undefined;
    let isMounted = true;

    AccessibilityInfo.isReduceMotionEnabled().then(reduced => {
      if (!isMounted) return;
      if (reduced) {
        setIsReduced(true);
        growth.forEach(value => value.setValue(1));
        return;
      }
      animation = Animated.sequence([
        Animated.stagger(
          STAGGER_MS,
          growth.map(value =>
            Animated.timing(value, {
              toValue: 1,
              duration: GROW_MS,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            }),
          ),
        ),
        Animated.parallel([breeze(sway), pulse(preview)]),
      ]);
      animation.start();
    });

    return () => {
      isMounted = false;
      animation?.stop();
    };
  }, [motion]);

  const rustle = () => {
    if (!isReduced) breeze(motion.sway).start();
  };
  return { ...motion, rustle };
}

const breeze = (sway: Animated.Value) =>
  Animated.sequence([
    Animated.timing(sway, {
      toValue: 1,
      duration: 260,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }),
    Animated.spring(sway, {
      toValue: 0,
      friction: 2,
      tension: 30,
      useNativeDriver: true,
    }),
  ]);

const pulse = (opacity: Animated.Value) =>
  Animated.loop(
    Animated.sequence(
      [0.75, PREVIEW_OPACITY].map(toValue =>
        Animated.timing(opacity, {
          toValue,
          duration: 700,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ),
    ),
    { iterations: 3 },
  );

const makeStyles = ({ colors, spacing }: Theme) =>
  StyleSheet.create({
    header: {
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.md,
      paddingBottom: spacing.xs,
    },
    count: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm },
    number: {
      fontSize: 64,
      lineHeight: 70,
      fontWeight: '800',
      letterSpacing: -2,
      color: colors.textPrimary,
    },
    unit: { fontSize: 22, fontWeight: '700', color: colors.textPrimary },
    best: {
      marginLeft: 'auto',
      fontSize: 14,
      fontWeight: '600',
      color: colors.textSecondary,
    },
    title: {
      fontSize: 29,
      lineHeight: 40,
      fontWeight: '800',
      color: colors.textPrimary,
    },
    prompt: { fontSize: 14, lineHeight: 20, color: colors.textSecondary },
    plots: { flexDirection: 'row', paddingHorizontal: spacing.sm },
    plot: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
    // Wider than its plot on narrow screens, where neighbours may overlap.
    plant: {
      width: PLANT_WIDTH,
      marginHorizontal: -PLANT_WIDTH,
      transformOrigin: 'bottom',
    },
    bare: {
      width: 12,
      height: 4,
      borderTopLeftRadius: 6,
      borderTopRightRadius: 6,
      backgroundColor: colors.border,
    },
    soil: {
      flexDirection: 'row',
      paddingHorizontal: spacing.sm,
      paddingVertical: spacing.sm + 2,
      borderTopWidth: 2,
      borderTopColor: colors.border,
      backgroundColor: colors.surface,
    },
    day: {
      flex: 1,
      textAlign: 'center',
      fontSize: 12,
      fontWeight: '500',
      color: colors.textSecondary,
    },
    today: { fontWeight: '700', color: colors.textPrimary },
  });
