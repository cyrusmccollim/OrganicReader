import React from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
} from 'react-native';
import { IMPORT_SOURCES, ImportSource } from '../config/importSources';
import { useThemedStyles } from '../ThemeContext';
import { Theme } from '../theme';
import { LibraryFile } from '../types';
import { useLibrary } from '../context/LibraryContext';
import { formatTimeAgo } from '../utils/formatDate';
import {
  calculateReadingTime,
  calculateStreak,
  getWeekActivity,
} from '../utils/readingStats';
import { FireIcon, Clock01Icon, BookOpen01Icon } from 'hugeicons-react-native';

const WEEK_LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

interface Props {
  onOpenFile: (file: LibraryFile) => void;
  onImport: (source: ImportSource) => void;
}

export function HomeScreen({ onOpenFile, onImport }: Props) {
  const { theme, styles } = useThemedStyles(makeStyles);
  const { files } = useLibrary();

  const weekActivity = getWeekActivity(files);
  const lastOpened = (file: LibraryFile) => file.lastOpenedAt ?? '';
  // ISO timestamps sort chronologically as plain strings.
  const continueReading = files.reduce<LibraryFile | null>(
    (latest, file) =>
      !latest || lastOpened(file) > lastOpened(latest) ? file : latest,
    null,
  );

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.greeting}>{getGreeting()}</Text>
          <Text style={styles.appName}>OrganicReader</Text>
        </View>
      </View>

      {/* Streak + Stats row */}
      <View style={styles.statsRow}>
        <View
          style={[styles.streakCard, { borderLeftColor: theme.colors.primary }]}
        >
          <View style={styles.streakTop}>
            <FireIcon size={20} color={theme.colors.primary} />
            <Text style={styles.streakCount}>{calculateStreak(files)}</Text>
          </View>
          <Text style={styles.streakLabel}>Day Streak</Text>
          <View style={styles.streakDays}>
            {WEEK_LABELS.map((label, i) => {
              const active = weekActivity[i];
              return (
                <View
                  key={i}
                  style={[
                    styles.streakDot,
                    {
                      backgroundColor: active
                        ? theme.colors.primary
                        : theme.colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.streakDayLabel,
                      {
                        color: active
                          ? theme.colors.background
                          : theme.colors.textSecondary,
                      },
                    ]}
                  >
                    {label}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>

        <View style={styles.statsCol}>
          <View
            style={[styles.statMini, { borderLeftColor: theme.colors.primary }]}
          >
            <Clock01Icon size={16} color={theme.colors.primary} />
            <Text style={styles.statMiniValue}>
              {calculateReadingTime(files)}
            </Text>
            <Text style={styles.statMiniLabel}>This week</Text>
          </View>
          <View
            style={[
              styles.statMini,
              { borderLeftColor: theme.colors.primary },
            ]}
          >
            <BookOpen01Icon size={16} color={theme.colors.primary} />
            <Text style={styles.statMiniValue}>{files.length}</Text>
            <Text style={styles.statMiniLabel}>Documents</Text>
          </View>
        </View>
      </View>

      {/* Continue Reading */}
      {continueReading && (
        <>
          <Text style={styles.sectionTitle}>Continue Reading</Text>
          <TouchableOpacity
            style={styles.continueCard}
            activeOpacity={0.85}
            onPress={() => onOpenFile(continueReading)}
          >
            <View style={styles.continueThumbnail}>
              <Text style={styles.continueEmoji}>
                {continueReading.type}
              </Text>
            </View>
            <View style={styles.continueInfo}>
              <Text style={styles.continueTitle} numberOfLines={1}>
                {continueReading.name}
              </Text>
              <Text style={styles.continueAuthor}>
                {continueReading.type}
                {continueReading.bookmarks.length > 0 &&
                  ` · ${continueReading.bookmarks.slice(-1)[0].label}`}
              </Text>
              <View style={styles.progressBarTrack}>
                <View
                  style={[
                    styles.progressBarFill,
                    {
                      width: `${Math.round(continueReading.progress * 100)}%`,
                      backgroundColor: theme.colors.primary,
                    },
                  ]}
                />
              </View>
              <View style={styles.progressRow}>
                <Text style={styles.continueProgress}>
                  {Math.round(continueReading.progress * 100)}% complete
                </Text>
                <Text style={styles.lastReadTime}>
                  {continueReading.lastOpenedAt &&
                    formatTimeAgo(continueReading.lastOpenedAt)}
                </Text>
              </View>
            </View>
            <View
              style={[
                styles.continueBtn,
                { backgroundColor: theme.colors.primary },
              ]}
            >
              <Text
                style={[styles.continueBtnText, { color: theme.colors.onPrimary }]}
              >
                Read
              </Text>
            </View>
          </TouchableOpacity>
        </>
      )}

      {/* Import */}
      <Text style={styles.sectionTitle}>Import</Text>
      <View style={styles.importGrid}>
        {IMPORT_SOURCES.map(({ id, shortLabel, Icon }) => (
          <TouchableOpacity
            key={id}
            style={styles.importBtn}
            activeOpacity={0.75}
            onPress={() => onImport(id)}
          >
            <View
              style={[
                styles.importIconBg,
                { backgroundColor: theme.colors.recessed },
              ]}
            >
              <Icon size={24} color={theme.colors.primary} />
            </View>
            <Text style={styles.importLabel}>{shortLabel}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );
}

function makeStyles(theme: Theme) {
  const { colors, spacing, borderRadius } = theme;
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    content: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: spacing.xl,
      marginBottom: spacing.lg,
    },
    greeting: { fontSize: 13, color: colors.textSecondary, marginBottom: 2 },
    appName: { fontSize: 24, fontWeight: '800', color: colors.primary },
    statsRow: {
      flexDirection: 'row',
      gap: spacing.md,
      marginBottom: spacing.xxl,
    },
    streakCard: {
      flex: 1,
      backgroundColor: colors.surface,
      borderRadius: borderRadius.md,
      padding: spacing.md,
      borderLeftWidth: 3,
      gap: 4,
    },
    streakTop: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    streakCount: { fontSize: 24, fontWeight: '700', color: colors.primary },
    streakLabel: {
      fontSize: 12,
      color: colors.textSecondary,
      fontWeight: '600',
    },
    streakDays: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: 8,
    },
    streakDot: {
      width: 18,
      height: 18,
      borderRadius: 9,
      justifyContent: 'center',
      alignItems: 'center',
    },
    streakDayLabel: { fontSize: 12, fontWeight: '700' },
    statsCol: { gap: spacing.md, justifyContent: 'space-between' },
    statMini: {
      flex: 1,
      backgroundColor: colors.surface,
      borderRadius: borderRadius.md,
      paddingVertical: spacing.sm,
      paddingHorizontal: spacing.md,
      borderLeftWidth: 3,
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
    },
    statMiniValue: {
      fontSize: 15,
      fontWeight: '700',
      color: colors.textPrimary,
    },
    statMiniLabel: { fontSize: 12, color: colors.textSecondary },
    sectionTitle: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.textSecondary,
      letterSpacing: 0.5,
      marginBottom: spacing.sm,
      textTransform: 'uppercase',
    },
    continueCard: {
      backgroundColor: colors.surface,
      borderRadius: borderRadius.lg,
      padding: spacing.md,
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      marginBottom: spacing.xxl,
      borderWidth: 1,
      borderColor: colors.border,
    },
    continueThumbnail: {
      width: 56,
      height: 56,
      borderRadius: borderRadius.sm,
      backgroundColor: colors.recessed,
      justifyContent: 'center',
      alignItems: 'center',
    },
    continueEmoji: { fontSize: 13, color: colors.textSecondary },
    continueInfo: { flex: 1, gap: 3 },
    continueTitle: {
      fontSize: 15,
      fontWeight: '700',
      color: colors.textPrimary,
    },
    continueAuthor: { fontSize: 12, color: colors.textSecondary },
    progressBarTrack: {
      height: 4,
      backgroundColor: colors.border,
      borderRadius: 2,
      marginTop: 4,
      overflow: 'hidden',
    },
    progressBarFill: { height: 4, borderRadius: 2 },
    progressRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    continueProgress: { fontSize: 12, color: colors.textSecondary },
    lastReadTime: {
      fontSize: 12,
      color: colors.textSecondary,
      fontWeight: '600',
    },
    continueBtn: {
      borderRadius: borderRadius.sm,
      paddingVertical: 8,
      paddingHorizontal: 14,
    },
    continueBtnText: { fontSize: 13, fontWeight: '700' },
    importGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
    importBtn: {
      flexBasis: '30%',
      flexGrow: 1,
      backgroundColor: colors.surface,
      borderRadius: borderRadius.md,
      paddingVertical: spacing.lg,
      alignItems: 'center',
      gap: spacing.sm,
      borderWidth: 1,
      borderColor: colors.border,
    },
    importIconBg: {
      width: 44,
      height: 44,
      borderRadius: 12,
      justifyContent: 'center',
      alignItems: 'center',
    },
    importLabel: {
      fontSize: 12,
      color: colors.textPrimary,
      fontWeight: '600',
      textAlign: 'center',
    },
  });
}
