import React, { useState } from 'react';
import {
  Animated,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Branches } from '../components/Branches';
import { DocumentCover } from '../components/DocumentCover';
import { StreakGarden } from '../components/StreakGarden';
import { useLibrary } from '../context/LibraryContext';
import { Theme } from '../theme';
import { useThemedStyles } from '../ThemeContext';
import { LibraryFile } from '../types';
import { formatTimeAgo } from '../utils/formatDate';

const SHELF_LENGTH = 10;
const SHELF_COVER_HEIGHT = 120;

/** When a file was last opened or, failing that, added. */
const lastTouched = (file: LibraryFile) =>
  file.lastOpenedAt ?? file.dateAdded ?? '';

interface Props {
  onOpenFile: (file: LibraryFile) => void;
}

/** Reaches the top of the screen, so it handles the inset there itself. */
export function HomeScreen({ onOpenFile }: Props) {
  const { styles } = useThemedStyles(makeStyles);
  const { files, readingDays } = useLibrary();
  const { top } = useSafeAreaInsets();
  const [scrollY] = useState(() => new Animated.Value(0));

  // ISO timestamps sort chronologically as plain strings.
  const recent = [...files].sort((a, b) =>
    lastTouched(a) < lastTouched(b) ? 1 : -1,
  );
  const current = recent.find(
    ({ lastOpenedAt, progress }) => lastOpenedAt && progress < 1,
  );
  const shelf = recent.filter(file => file !== current).slice(0, SHELF_LENGTH);

  return (
    <View style={[styles.container, { paddingTop: top }]}>
      <Animated.View
        style={[
          styles.branches,
          { transform: [{ translateY: Animated.multiply(scrollY, -1) }] },
        ]}
      >
        <Branches />
      </Animated.View>
      <Animated.ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: true },
        )}
      >
        <StreakGarden readingDays={readingDays} />

        {current && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Continue reading</Text>
            <CurrentDocument
              file={current}
              onPress={() => onOpenFile(current)}
            />
          </View>
        )}

        {shelf.length > 0 && (
          <View>
            <Text style={[styles.sectionTitle, styles.inset]}>Recent</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.shelf}
            >
              {shelf.map(file => (
                <TouchableOpacity
                  key={file.id}
                  style={styles.shelfItem}
                  activeOpacity={0.7}
                  onPress={() => onOpenFile(file)}
                >
                  <DocumentCover
                    file={file}
                    height={SHELF_COVER_HEIGHT}
                    onShelf
                  />
                  <Text style={styles.shelfName} numberOfLines={2}>
                    {file.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {files.length === 0 && (
          <Text style={styles.empty}>Tap + to add your first document.</Text>
        )}
      </Animated.ScrollView>
    </View>
  );
}

function CurrentDocument({
  file,
  onPress,
}: {
  file: LibraryFile;
  onPress: () => void;
}) {
  const { styles } = useThemedStyles(makeStyles);
  const percent = `${Math.round(file.progress * 100)}%` as const;
  return (
    <TouchableOpacity
      style={styles.current}
      activeOpacity={0.7}
      onPress={onPress}
    >
      <DocumentCover file={file} height={134} onShelf />
      <View style={styles.currentInfo}>
        <Text style={styles.currentName} numberOfLines={3}>
          {file.name}
        </Text>
        <Text style={styles.currentDetail}>
          {file.type} · Opened {formatTimeAgo(file.lastOpenedAt!)}
        </Text>
        <View style={styles.progress}>
          <View style={styles.track}>
            <View style={[styles.fill, { width: percent }]} />
          </View>
          <Text style={styles.currentDetail}>{percent}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const makeStyles = ({ colors, spacing }: Theme) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    branches: { position: 'absolute', top: 0, right: 0 },
    content: { gap: spacing.xl, paddingBottom: spacing.xl },
    section: { paddingHorizontal: spacing.lg },
    inset: { paddingHorizontal: spacing.lg },
    sectionTitle: {
      fontSize: 16,
      fontWeight: '700',
      marginBottom: spacing.md,
      color: colors.textPrimary,
    },
    current: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
    currentInfo: { flex: 1, gap: spacing.xs },
    currentName: {
      fontSize: 17,
      lineHeight: 23,
      fontWeight: '700',
      color: colors.textPrimary,
    },
    currentDetail: {
      fontSize: 13,
      fontVariant: ['tabular-nums'],
      color: colors.textSecondary,
    },
    progress: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      marginTop: spacing.sm,
    },
    track: {
      flex: 1,
      height: 5,
      borderRadius: 3,
      overflow: 'hidden',
      backgroundColor: colors.border,
    },
    fill: { height: 5, backgroundColor: colors.primary },
    shelf: { gap: spacing.lg, paddingHorizontal: spacing.lg },
    shelfItem: { width: 92, gap: spacing.sm },
    shelfName: {
      fontSize: 13,
      lineHeight: 18,
      fontWeight: '500',
      color: colors.textPrimary,
    },
    empty: {
      paddingHorizontal: spacing.lg,
      fontSize: 15,
      color: colors.textSecondary,
    },
  });
