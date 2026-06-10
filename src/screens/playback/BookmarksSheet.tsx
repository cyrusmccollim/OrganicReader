import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Bookmark01Icon, Delete01Icon } from 'hugeicons-react-native';
import { BottomSheet } from '../../components/BottomSheet';
import { useLibrary } from '../../context/LibraryContext';
import { Theme } from '../../theme';
import { useThemedStyles } from '../../ThemeContext';
import { Bookmark, LibraryFile } from '../../types';

interface Props {
  visible: boolean;
  onClose: () => void;
  file: LibraryFile;
  onSelect: (bookmark: Bookmark) => void;
}

export function BookmarksSheet({ visible, onClose, file, onSelect }: Props) {
  const { theme, styles } = useThemedStyles(makeStyles);
  const { removeBookmark } = useLibrary();

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Bookmarks"
      maxHeight="75%"
    >
      <Text style={styles.hint}>
        Tap the bookmark icon in the toolbar to save your current position.
      </Text>
      {file.bookmarks.length === 0 ? (
        <View style={styles.empty}>
          <Bookmark01Icon size={40} color={theme.colors.textSecondary} />
          <Text style={styles.emptyText}>No bookmarks yet</Text>
        </View>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false}>
          {file.bookmarks.map(bookmark => (
            <View key={bookmark.id} style={styles.row}>
              <TouchableOpacity
                style={styles.bookmark}
                onPress={() => onSelect(bookmark)}
              >
                <Text style={styles.label}>{bookmark.label}</Text>
                <Text style={styles.date}>
                  {new Date(bookmark.createdAt).toLocaleDateString()}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityLabel="Remove bookmark"
                onPress={() => removeBookmark(file.id, bookmark.id)}
                hitSlop={8}
              >
                <Delete01Icon size={18} color={theme.colors.danger} />
              </TouchableOpacity>
            </View>
          ))}
        </ScrollView>
      )}
    </BottomSheet>
  );
}

const makeStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    hint: {
      fontSize: 12,
      lineHeight: 18,
      fontWeight: '500',
      textAlign: 'center',
      marginBottom: 16,
      color: colors.textSecondary,
    },
    empty: { alignItems: 'center', paddingVertical: 40, gap: 10 },
    emptyText: { fontSize: 15, fontWeight: '600', color: colors.textSecondary },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 14,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.border,
    },
    bookmark: { flex: 1 },
    label: {
      fontSize: 15,
      fontWeight: '600',
      marginBottom: 2,
      color: colors.textPrimary,
    },
    date: { fontSize: 12, color: colors.textSecondary },
  });
