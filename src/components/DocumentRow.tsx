import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Theme } from '../theme';
import { useThemedStyles } from '../ThemeContext';
import { LibraryFile } from '../types';

interface Props {
  file: Pick<LibraryFile, 'name' | 'type'>;
  /** Follows the file type, e.g. "Opened 5m ago". */
  detail?: string;
  /** Shows a progress bar for this fraction (0–1). */
  progress?: number;
  onPress?: () => void;
  /** Goes on the right. */
  children?: React.ReactNode;
}

export function DocumentRow({
  file,
  detail,
  progress,
  onPress,
  children,
}: Props) {
  const { styles } = useThemedStyles(makeStyles);
  const percent = `${Math.round((progress ?? 0) * 100)}%` as const;

  return (
    <TouchableOpacity
      style={styles.row}
      activeOpacity={0.7}
      onPress={onPress}
      disabled={!onPress}
    >
      <View style={styles.cover}>
        <Text style={styles.initial}>
          {file.name.trim().charAt(0).toUpperCase()}
        </Text>
      </View>
      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={1}>
          {file.name}
        </Text>
        <Text style={styles.detail} numberOfLines={1}>
          {detail ? `${file.type} · ${detail}` : file.type}
        </Text>
        {progress !== undefined && (
          <View style={styles.progress}>
            <View style={styles.track}>
              <View style={[styles.fill, { width: percent }]} />
            </View>
            <Text style={styles.percent}>{percent}</Text>
          </View>
        )}
      </View>
      {children}
    </TouchableOpacity>
  );
}

const makeStyles = ({ colors, spacing }: Theme) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      paddingVertical: spacing.md,
    },
    // A closed book, seen from the front: square at the spine, round at the edge.
    cover: {
      width: 42,
      height: 56,
      borderRadius: 3,
      borderTopRightRadius: 6,
      borderBottomRightRadius: 6,
      borderLeftWidth: 4,
      borderLeftColor: `${colors.primary}55`,
      backgroundColor: `${colors.primary}26`,
      justifyContent: 'center',
      alignItems: 'center',
    },
    initial: { fontSize: 20, fontWeight: '700', color: colors.primary },
    info: { flex: 1, gap: 2 },
    name: { fontSize: 15, fontWeight: '600', color: colors.textPrimary },
    detail: { fontSize: 13, color: colors.textSecondary },
    progress: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      marginTop: 2,
    },
    track: {
      flex: 1,
      height: 3,
      borderRadius: 2,
      overflow: 'hidden',
      backgroundColor: colors.border,
    },
    fill: { height: 3, backgroundColor: colors.primary },
    percent: {
      minWidth: 32,
      textAlign: 'right',
      fontSize: 12,
      fontVariant: ['tabular-nums'],
      color: colors.textSecondary,
    },
  });
