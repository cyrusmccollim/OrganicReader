import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Delete01Icon } from 'hugeicons-react-native';
import { BottomSheet } from '../../components/BottomSheet';
import { useLibrary } from '../../context/LibraryContext';
import { Theme } from '../../theme';
import { useThemedStyles } from '../../ThemeContext';
import { Bookmark, LibraryFile } from '../../types';
import { formatDay } from '../../utils/formatDate';

interface Props {
  visible: boolean;
  onClose: () => void;
  file: LibraryFile;
  /** The document's text, to show what each bookmark points at. */
  text: string;
  onSelect: (bookmark: Bookmark) => void;
}

export function BookmarksSheet({
  visible,
  onClose,
  file,
  text,
  onSelect,
}: Props) {
  const { theme, styles } = useThemedStyles(makeStyles);
  const { removeBookmark } = useLibrary();

  const excerpt = ({ progress }: Bookmark) => {
    const start = Math.round(progress * text.length);
    return text
      .slice(start, start + 120)
      .replace(/\s+/g, ' ')
      .trim();
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Bookmarks"
      maxHeight="75%"
      swipeArea="handle"
    >
      {file.bookmarks.length === 0 ? (
        <Text style={styles.empty}>
          No bookmarks yet. Tap the bookmark icon above the page to save your
          place.
        </Text>
      ) : (
        <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
          {file.bookmarks.map(bookmark => (
            <View key={bookmark.id} style={styles.row}>
              <TouchableOpacity
                style={styles.bookmark}
                onPress={() => onSelect(bookmark)}
              >
                <Text style={styles.excerpt} numberOfLines={1}>
                  {excerpt(bookmark) || 'End of document'}
                </Text>
                <Text style={styles.detail}>
                  {bookmark.label} · {formatDay(bookmark.createdAt)}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityLabel="Remove bookmark"
                onPress={() => removeBookmark(file.id, bookmark.id)}
                hitSlop={12}
              >
                <Delete01Icon size={20} color={theme.colors.textSecondary} />
              </TouchableOpacity>
            </View>
          ))}
        </ScrollView>
      )}
    </BottomSheet>
  );
}

const makeStyles = ({ colors, spacing }: Theme) =>
  StyleSheet.create({
    empty: { fontSize: 15, lineHeight: 22, color: colors.textSecondary },
    list: { flexGrow: 0 },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.lg,
      minHeight: 60,
    },
    bookmark: { flex: 1, gap: 2 },
    excerpt: { fontSize: 15, color: colors.textPrimary },
    detail: { fontSize: 13, color: colors.textSecondary },
  });
