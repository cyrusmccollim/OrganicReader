import React, { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  Bookmark01Icon,
  Delete01Icon,
  MoreVerticalIcon,
} from 'hugeicons-react-native';
import { BottomSheet } from '../components/BottomSheet';
import { SearchField } from '../components/SearchField';
import { useToast } from '../components/Toast';
import { useLibrary } from '../context/LibraryContext';
import { Theme } from '../theme';
import { useThemedStyles } from '../ThemeContext';
import { DocumentType, LibraryFile } from '../types';
import { formatLastOpened } from '../utils/formatDate';

type Filter = 'All' | DocumentType;
const FILTERS: Filter[] = ['All', 'PDF', 'DOCX', 'TXT', 'EPUB'];

function FileItem({
  file,
  onOpen,
  onOptions,
}: {
  file: LibraryFile;
  onOpen: () => void;
  onOptions: () => void;
}) {
  const { theme, styles } = useThemedStyles(makeStyles);
  const { colors } = theme;
  const percent = Math.round(file.progress * 100);
  const isComplete = file.progress >= 1;

  let progressLabel = 'Not started';
  if (isComplete) progressLabel = 'Complete';
  else if (percent > 0) progressLabel = `${percent}%`;

  return (
    <TouchableOpacity
      style={styles.fileItem}
      activeOpacity={0.8}
      onPress={onOpen}
    >
      <View style={styles.fileThumbnail}>
        <Text style={styles.thumbnailEmoji}>{file.thumbnail}</Text>
      </View>
      <View style={styles.fileInfo}>
        <View style={styles.fileNameRow}>
          <Text style={styles.fileName} numberOfLines={1}>
            {file.name}
          </Text>
          {file.bookmarks.length > 0 && (
            <Bookmark01Icon size={14} color={colors.primary} />
          )}
        </View>
        <View style={styles.fileMeta}>
          <View style={styles.typeBadge}>
            <Text style={styles.typeText}>{file.type}</Text>
          </View>
          <Text style={styles.fileDate}>
            {file.lastOpenedAt
              ? `Opened ${formatLastOpened(file.lastOpenedAt)}`
              : `Added ${file.dateAdded}`}
          </Text>
        </View>
        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              isComplete && styles.progressComplete,
              { width: `${percent}%` },
            ]}
          />
        </View>
        <Text style={styles.progressLabel}>{progressLabel}</Text>
      </View>
      <TouchableOpacity
        accessibilityLabel={`Options for ${file.name}`}
        style={styles.optionsBtn}
        onPress={onOptions}
        hitSlop={8}
      >
        <MoreVerticalIcon size={20} color={colors.textSecondary} />
      </TouchableOpacity>
    </TouchableOpacity>
  );
}

interface Props {
  onOpenFile: (file: LibraryFile) => void;
}

export function LibraryScreen({ onOpenFile }: Props) {
  const { theme, styles } = useThemedStyles(makeStyles);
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
    showToast(`"${file.name}" moved to Deleted Files`);
  };

  return (
    <>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerRow}>
          <Text style={styles.headerTitle}>Library</Text>
          <Text style={styles.headerCount}>
            {visibleFiles.length} documents
          </Text>
        </View>

        <SearchField
          style={styles.search}
          placeholder="Search documents..."
          value={search}
          onChange={setSearch}
        />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {FILTERS.map(option => (
            <TouchableOpacity
              key={option}
              style={[
                styles.filterPill,
                filter === option && styles.filterPillSelected,
              ]}
              onPress={() => setFilter(option)}
            >
              <Text
                style={[
                  styles.filterPillText,
                  filter === option && styles.filterPillTextSelected,
                ]}
              >
                {option}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {visibleFiles.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>
              {isFiltered ? 'No matching documents' : 'No documents yet'}
            </Text>
            {!isFiltered && (
              <Text style={styles.emptySubtext}>
                Import a file from the Home screen.
              </Text>
            )}
          </View>
        ) : (
          <View style={styles.filesList}>
            {visibleFiles.map((file, i) => (
              <React.Fragment key={file.id}>
                {i > 0 && <View style={styles.divider} />}
                <FileItem
                  file={file}
                  onOpen={() => onOpenFile(file)}
                  onOptions={() => setSelectedFile(file)}
                />
              </React.Fragment>
            ))}
          </View>
        )}
      </ScrollView>

      <BottomSheet visible={selectedFile !== null} onClose={closeOptions}>
        {selectedFile && (
          <>
            <View style={styles.optionsFileHeader}>
              <Text style={styles.optionsFileEmoji}>
                {selectedFile.thumbnail}
              </Text>
              <View style={styles.optionsFileInfo}>
                <Text style={styles.optionsFileName} numberOfLines={1}>
                  {selectedFile.name}
                </Text>
                <Text style={styles.optionsFileMeta}>
                  {selectedFile.type} · Added {selectedFile.dateAdded}
                </Text>
              </View>
            </View>
            <View style={styles.optionsSep} />
            <TouchableOpacity
              style={styles.optionRow}
              onPress={() => moveToTrash(selectedFile)}
            >
              <Delete01Icon size={20} color={theme.colors.danger} />
              <Text style={styles.optionLabel}>Move to Deleted Files</Text>
            </TouchableOpacity>
          </>
        )}
      </BottomSheet>

      {toast}
    </>
  );
}

function makeStyles(theme: Theme) {
  const { colors, spacing, borderRadius } = theme;
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    content: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'baseline',
      justifyContent: 'space-between',
      marginTop: spacing.xl,
      marginBottom: spacing.lg,
    },
    headerTitle: { fontSize: 24, fontWeight: '700', color: colors.primary },
    headerCount: { fontSize: 13, color: colors.textSecondary },
    search: { marginBottom: spacing.md },
    filterRow: { gap: spacing.sm, paddingBottom: spacing.md },
    filterPill: {
      paddingVertical: 6,
      paddingHorizontal: 14,
      borderRadius: 999,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    filterPillSelected: { backgroundColor: colors.primary },
    filterPillTextSelected: { color: colors.onPrimary },
    filterPillText: {
      fontSize: 13,
      fontWeight: '600',
      color: colors.textSecondary,
    },
    filesList: {
      backgroundColor: colors.surface,
      borderRadius: borderRadius.lg,
      overflow: 'hidden',
      borderWidth: 1,
      borderColor: colors.border,
    },
    fileItem: {
      flexDirection: 'row',
      paddingVertical: spacing.md,
      paddingHorizontal: spacing.lg,
      alignItems: 'center',
    },
    fileThumbnail: {
      width: 50,
      height: 50,
      borderRadius: borderRadius.sm,
      backgroundColor: colors.recessed,
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: spacing.md,
    },
    thumbnailEmoji: { fontSize: 26 },
    fileInfo: { flex: 1, gap: 3 },
    fileNameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    fileName: {
      fontSize: 15,
      fontWeight: '600',
      color: colors.textPrimary,
      flex: 1,
    },
    fileMeta: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    typeBadge: {
      paddingHorizontal: 6,
      paddingVertical: 2,
      borderRadius: 4,
      backgroundColor: colors.recessed,
    },
    typeText: { fontSize: 12, fontWeight: '700', color: colors.textSecondary },
    fileDate: { fontSize: 12, color: colors.textSecondary },
    progressTrack: {
      height: 3,
      backgroundColor: colors.border,
      borderRadius: 2,
      overflow: 'hidden',
      marginTop: 4,
    },
    progressFill: {
      height: 3,
      borderRadius: 2,
      backgroundColor: colors.primary,
    },
    progressComplete: { opacity: 0.67 },
    progressLabel: { fontSize: 12, color: colors.textSecondary },
    optionsBtn: { paddingLeft: spacing.sm },
    divider: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: colors.border,
      marginLeft: 50 + spacing.lg + spacing.md,
    },
    emptyState: { paddingVertical: 48, alignItems: 'center', gap: 8 },
    emptyText: { color: colors.textSecondary, fontSize: 15, fontWeight: '600' },
    emptySubtext: { color: colors.textSecondary, fontSize: 13 },
    optionsFileHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      paddingVertical: spacing.md,
    },
    optionsFileEmoji: { fontSize: 32 },
    optionsFileInfo: { flex: 1 },
    optionsFileName: {
      fontSize: 15,
      fontWeight: '700',
      color: colors.textPrimary,
    },
    optionsFileMeta: {
      fontSize: 12,
      marginTop: 2,
      color: colors.textSecondary,
    },
    optionsSep: {
      height: StyleSheet.hairlineWidth,
      marginBottom: spacing.sm,
      backgroundColor: colors.border,
    },
    optionRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      paddingVertical: 14,
    },
    optionLabel: { fontSize: 15, fontWeight: '500', color: colors.danger },
  });
}
