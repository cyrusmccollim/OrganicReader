import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { Delete01Icon, MoreVerticalIcon } from 'hugeicons-react-native';
import { BottomSheet } from '../components/BottomSheet';
import { ChipRow } from '../components/ChipRow';
import { DocumentRow } from '../components/DocumentRow';
import { ScreenTitle } from '../components/ScreenTitle';
import { SearchField } from '../components/SearchField';
import { useToast } from '../components/Toast';
import { useLibrary } from '../context/LibraryContext';
import { Theme } from '../theme';
import { useThemedStyles } from '../ThemeContext';
import { DocumentType, LibraryFile } from '../types';
import { formatDay, formatTimeAgo } from '../utils/formatDate';
import { plural } from '../utils/plural';

type Filter = 'All' | DocumentType;
const FILTERS: Filter[] = ['All', 'PDF', 'DOCX', 'TXT', 'EPUB'];
const SCREEN_PADDING = 16;

function describe({ progress, lastOpenedAt, bookmarks }: LibraryFile): string {
  let state = 'Not opened';
  if (progress >= 1) state = 'Finished';
  else if (lastOpenedAt) state = `Opened ${formatTimeAgo(lastOpenedAt)}`;
  return bookmarks.length > 0
    ? `${state} · ${plural(bookmarks.length, 'bookmark')}`
    : state;
}

interface Props {
  onOpenFile: (file: LibraryFile) => void;
}

export function LibraryScreen({ onOpenFile }: Props) {
  const { theme, styles } = useThemedStyles(makeStyles);
  const { colors } = theme;
  const { files, softDeleteFile } = useLibrary();
  const { toast, showToast } = useToast();
  const [filter, setFilter] = useState<Filter>('All');
  const [search, setSearch] = useState('');
  const [selectedFile, setSelectedFile] = useState<LibraryFile | null>(null);
  const closeOptions = () => setSelectedFile(null);

  const isFiltered = search !== '' || filter !== 'All';
  const visibleFiles = files.filter(
    file =>
      (filter === 'All' || file.type === filter) &&
      file.name.toLowerCase().includes(search.toLowerCase()),
  );

  const moveToTrash = (file: LibraryFile) => {
    closeOptions();
    softDeleteFile(file);
    showToast(`“${file.name}” moved to Deleted files`);
  };

  return (
    <>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <ScreenTitle title="Library">
          <Text style={styles.count}>
            {plural(visibleFiles.length, 'document')}
          </Text>
        </ScreenTitle>

        <SearchField
          placeholder="Search your library"
          value={search}
          onChange={setSearch}
        />
        <ChipRow
          options={FILTERS}
          selected={filter}
          onSelect={setFilter}
          inset={SCREEN_PADDING}
        />

        {visibleFiles.map(file => (
          <DocumentRow
            key={file.id}
            file={file}
            detail={describe(file)}
            progress={
              file.progress > 0 && file.progress < 1 ? file.progress : undefined
            }
            onPress={() => onOpenFile(file)}
          >
            <TouchableOpacity
              accessibilityLabel={`Options for ${file.name}`}
              onPress={() => setSelectedFile(file)}
              hitSlop={12}
            >
              <MoreVerticalIcon size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </DocumentRow>
        ))}

        {visibleFiles.length === 0 && (
          <Text style={styles.empty}>
            {isFiltered
              ? 'No matching documents.'
              : 'Nothing here yet. Tap + to add your first document.'}
          </Text>
        )}
      </ScrollView>

      <BottomSheet visible={selectedFile !== null} onClose={closeOptions}>
        {selectedFile && (
          <>
            <DocumentRow
              file={selectedFile}
              detail={
                selectedFile.dateAdded &&
                `Added ${formatDay(selectedFile.dateAdded)}`
              }
            />
            <TouchableOpacity
              style={styles.option}
              onPress={() => moveToTrash(selectedFile)}
            >
              <Delete01Icon size={20} color={colors.danger} />
              <Text style={styles.optionLabel}>Move to Deleted files</Text>
            </TouchableOpacity>
          </>
        )}
      </BottomSheet>

      {toast}
    </>
  );
}

const makeStyles = ({ colors, spacing }: Theme) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    content: { paddingHorizontal: SCREEN_PADDING, paddingBottom: spacing.xl },
    count: { fontSize: 13, color: colors.textSecondary },
    empty: {
      paddingVertical: spacing.xl,
      fontSize: 15,
      color: colors.textSecondary,
    },
    option: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      minHeight: 52,
    },
    optionLabel: { fontSize: 15, fontWeight: '500', color: colors.danger },
  });
