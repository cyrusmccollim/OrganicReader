import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { DocumentRow } from '../components/DocumentRow';
import { ScreenTitle } from '../components/ScreenTitle';
import { IMPORT_SOURCES, ImportSource } from '../config/importSources';
import { useLibrary } from '../context/LibraryContext';
import { Theme } from '../theme';
import { useThemedStyles } from '../ThemeContext';
import { LibraryFile } from '../types';
import { formatTimeAgo } from '../utils/formatDate';
import { plural } from '../utils/plural';
import { calculateStreak, getWeekActivity } from '../utils/readingStats';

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
  const { colors } = theme;
  const { files, readingDays } = useLibrary();

  // ISO timestamps sort chronologically as plain strings.
  const [latest] = files
    .filter(file => file.lastOpenedAt)
    .sort((a, b) => (a.lastOpenedAt! < b.lastOpenedAt! ? 1 : -1));
  const streak = calculateStreak(readingDays);
  const finished = files.filter(({ progress }) => progress >= 1).length;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <ScreenTitle title={getGreeting()} />

      {latest && (
        <>
          <Text style={styles.sectionTitle}>Continue reading</Text>
          <View style={styles.card}>
            <DocumentRow
              file={latest}
              detail={`Opened ${formatTimeAgo(latest.lastOpenedAt!)}`}
              progress={latest.progress}
              onPress={() => onOpenFile(latest)}
            />
          </View>
        </>
      )}

      <Text style={styles.sectionTitle}>Add a document</Text>
      <View style={styles.importRow}>
        {IMPORT_SOURCES.map(({ id, label, shortLabel, Icon }) => (
          <TouchableOpacity
            key={id}
            accessibilityLabel={label}
            style={styles.importButton}
            activeOpacity={0.7}
            onPress={() => onImport(id)}
          >
            <Icon size={24} color={colors.primary} />
            <Text style={styles.importLabel}>{shortLabel}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.sectionTitle}>This week</Text>
      <View style={[styles.card, styles.week]}>
        <View style={styles.weekSummary}>
          <Text style={styles.streak}>
            {streak > 0 ? `${streak}-day streak` : 'No streak yet'}
          </Text>
          <Text style={styles.totals}>
            {plural(files.length, 'document')}, {finished} finished
          </Text>
        </View>
        <View style={styles.days}>
          {getWeekActivity(readingDays).map((active, i) => (
            <View key={i} style={[styles.day, active && styles.dayActive]}>
              <Text style={[styles.dayLabel, active && styles.dayLabelActive]}>
                {WEEK_LABELS[i]}
              </Text>
            </View>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

const makeStyles = ({ colors, spacing, borderRadius }: Theme) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    content: { paddingHorizontal: spacing.lg },
    sectionTitle: {
      fontSize: 13,
      fontWeight: '600',
      marginBottom: spacing.sm,
      color: colors.textSecondary,
    },
    card: {
      paddingHorizontal: spacing.md,
      marginBottom: spacing.xl,
      borderRadius: borderRadius.md,
      backgroundColor: colors.surface,
    },
    importRow: {
      flexDirection: 'row',
      gap: spacing.sm,
      marginBottom: spacing.xl,
    },
    importButton: {
      flex: 1,
      alignItems: 'center',
      gap: 6,
      paddingVertical: spacing.md,
      borderRadius: borderRadius.md,
      backgroundColor: colors.surface,
    },
    importLabel: { fontSize: 12, fontWeight: '500', color: colors.textPrimary },
    week: { paddingVertical: spacing.md, gap: spacing.md },
    weekSummary: {
      flexDirection: 'row',
      alignItems: 'baseline',
      justifyContent: 'space-between',
    },
    streak: { fontSize: 15, fontWeight: '600', color: colors.textPrimary },
    totals: { fontSize: 13, color: colors.textSecondary },
    days: { flexDirection: 'row', justifyContent: 'space-between' },
    day: {
      width: 32,
      height: 32,
      borderRadius: 16,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: colors.recessed,
    },
    dayActive: { backgroundColor: colors.primary },
    dayLabel: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
    dayLabelActive: { color: colors.onPrimary },
  });
