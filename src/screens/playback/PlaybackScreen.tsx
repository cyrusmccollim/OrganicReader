import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import {
  ArrowDown01Icon,
  Bookmark01Icon,
  BookmarkCheck01Icon,
  MoreVerticalIcon,
  TextFontIcon,
} from 'hugeicons-react-native';
import { TextEditModal } from '../../components/TextEditModal';
import { TextViewer } from '../../components/TextViewer';
import { useLibrary } from '../../context/LibraryContext';
import { useReaderSettings } from '../../context/ReaderSettingsContext';
import { useTTS } from '../../context/TTSContext';
import { useDocumentText } from '../../hooks/useDocumentText';
import { useLibraryImport } from '../../hooks/useLibraryImport';
import { useTextSearch } from '../../hooks/useTextSearch';
import { writeText } from '../../services/LibraryRepository';
import { Theme } from '../../theme';
import { useThemedStyles } from '../../ThemeContext';
import { LibraryFile } from '../../types';
import { AppearanceSheet } from './AppearanceSheet';
import { AutoSkipSheet } from './AutoSkipSheet';
import { BookmarksSheet } from './BookmarksSheet';
import { OptionsSheet } from './OptionsSheet';
import { PlayerPanel } from './PlayerPanel';
import { SearchBar } from './SearchBar';
import { SpeedSheet } from './SpeedSheet';
import { DocumentStatus, useSpeechNotice } from './StatusViews';
import { VoiceSheet } from './VoiceSheet';

type Sheet =
  | 'options'
  | 'autoSkip'
  | 'bookmarks'
  | 'voices'
  | 'speed'
  | 'appearance';

interface Props {
  /** The document to open. Remount (with a key) to show a different one. */
  file: LibraryFile;
  onBack: () => void;
  onOpenFile: (file: LibraryFile) => void;
}

export function PlaybackScreen({
  file: openedFile,
  onBack,
  onOpenFile,
}: Props) {
  const { theme, styles } = useThemedStyles(makeStyles);
  const { colors } = theme;
  const { player } = useReaderSettings();
  const {
    files,
    addBookmark,
    removeBookmark,
    markOpened,
    updateFile,
    updateProgress,
  } = useLibrary();
  const { importText } = useLibraryImport();
  const {
    status,
    script,
    cursor,
    position,
    openDocument,
    closeDocument,
    seekToFraction,
    seekToSentence,
  } = useTTS();

  const fileId = openedFile.id;
  const file = files.find(({ id }) => id === fileId) ?? openedFile;
  const { document, setText } = useDocumentText(openedFile);
  const text = document.kind === 'ready' ? document.text : '';

  const { query, setQuery, search, step } = useTextSearch(text);
  const [searching, setSearching] = useState(false);
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [editing, setEditing] = useState(false);
  const [showControls, setShowControls] = useState(false);

  useEffect(() => markOpened(fileId), [fileId, markOpened]);

  useEffect(() => {
    if (text) openDocument(text);
  }, [text, openDocument]);
  useEffect(() => closeDocument, [closeDocument]);

  useEffect(() => {
    if (position !== null) updateProgress(fileId, position);
  }, [position, fileId, updateProgress]);

  const progress = position ?? file.progress;
  const place = `${Math.round(progress * 100)}%`;
  const bookmarkHere = file.bookmarks.find(({ label }) => label === place);
  const toggleBookmark = () =>
    bookmarkHere
      ? removeBookmark(fileId, bookmarkHere.id)
      : addBookmark(fileId, { label: place, progress });

  const speechNotice = useSpeechNotice();
  const controlsHidden =
    player.autoHidePlayer && status.kind === 'playing' && !showControls;

  const goTo = (fraction: number) => {
    // Saved as well, because seeking does nothing until a voice has loaded.
    updateProgress(fileId, fraction);
    seekToFraction(fraction);
  };

  const closeSheet = () => setSheet(null);
  const closeSearch = () => {
    setSearching(false);
    setQuery('');
  };

  const saveEdit = async (title: string, content: string) => {
    if (file.type === 'TXT' && file.uri) {
      await writeText(file.uri, content);
      updateFile(fileId, { name: title });
      setText(content);
    } else {
      // Other formats can't be written back; keep the original and open a copy.
      onOpenFile(await importText(title, content));
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.toolbar}>
        <TouchableOpacity
          accessibilityLabel="Close"
          style={styles.toolbarButton}
          onPress={onBack}
          hitSlop={4}
        >
          <ArrowDown01Icon size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.name} numberOfLines={1}>
          {file.name}
        </Text>
        <View style={styles.toolbarRight}>
          <TouchableOpacity
            accessibilityLabel={
              bookmarkHere ? 'Remove bookmark' : 'Add bookmark'
            }
            style={styles.toolbarButton}
            onPress={toggleBookmark}
            hitSlop={4}
          >
            {bookmarkHere ? (
              <BookmarkCheck01Icon size={22} color={colors.primary} />
            ) : (
              <Bookmark01Icon size={22} color={colors.textPrimary} />
            )}
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityLabel="Appearance"
            style={styles.toolbarButton}
            onPress={() => setSheet('appearance')}
            hitSlop={4}
          >
            <TextFontIcon size={22} color={colors.textPrimary} />
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityLabel="Options"
            style={styles.toolbarButton}
            onPress={() => setSheet('options')}
            hitSlop={4}
          >
            <MoreVerticalIcon size={22} color={colors.textPrimary} />
          </TouchableOpacity>
        </View>
      </View>

      {searching && (
        <SearchBar
          query={query}
          search={search}
          onChangeQuery={setQuery}
          onStep={step}
          onClose={closeSearch}
        />
      )}

      <View style={styles.document}>
        {document.kind === 'ready' ? (
          <TextViewer
            text={document.text}
            script={script}
            activeSentence={cursor?.index ?? null}
            onSentenceTap={seekToSentence}
            search={searching ? search : null}
            initialProgress={openedFile.progress}
          />
        ) : (
          <DocumentStatus document={document} />
        )}
      </View>

      {speechNotice ??
        (controlsHidden ? (
          <TouchableOpacity
            style={styles.showControls}
            onPress={() => setShowControls(true)}
          >
            <Text style={styles.showControlsText}>Show controls</Text>
          </TouchableOpacity>
        ) : (
          <PlayerPanel
            savedProgress={file.progress}
            onSeek={goTo}
            onPlay={() => setShowControls(false)}
            onOpenVoices={() => setSheet('voices')}
            onOpenSpeed={() => setSheet('speed')}
          />
        ))}

      <OptionsSheet
        visible={sheet === 'options'}
        onClose={closeSheet}
        onSearch={() => {
          closeSheet();
          setSearching(true);
        }}
        onBookmarks={() => setSheet('bookmarks')}
        onAutoSkip={() => setSheet('autoSkip')}
        onEdit={
          document.kind === 'ready'
            ? () => {
                closeSheet();
                setEditing(true);
              }
            : undefined
        }
      />
      <AutoSkipSheet visible={sheet === 'autoSkip'} onClose={closeSheet} />
      <BookmarksSheet
        visible={sheet === 'bookmarks'}
        onClose={closeSheet}
        file={file}
        text={text}
        onSelect={bookmark => {
          closeSheet();
          goTo(bookmark.progress);
        }}
      />
      <VoiceSheet visible={sheet === 'voices'} onClose={closeSheet} />
      <SpeedSheet visible={sheet === 'speed'} onClose={closeSheet} />
      <AppearanceSheet visible={sheet === 'appearance'} onClose={closeSheet} />

      {editing && (
        <TextEditModal
          heading={file.type === 'TXT' ? 'Edit' : 'Edit a copy'}
          initialTitle={file.name}
          initialContent={text}
          onSave={saveEdit}
          onClose={() => setEditing(false)}
        />
      )}
    </View>
  );
}

const makeStyles = ({ colors, spacing }: Theme) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    toolbar: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
      paddingHorizontal: spacing.sm,
      paddingVertical: spacing.sm,
    },
    toolbarButton: {
      width: 40,
      height: 40,
      justifyContent: 'center',
      alignItems: 'center',
    },
    name: {
      flex: 1,
      fontSize: 15,
      fontWeight: '600',
      color: colors.textPrimary,
    },
    toolbarRight: { flexDirection: 'row', alignItems: 'center', gap: 2 },
    document: { flex: 1 },
    showControls: {
      paddingVertical: spacing.md,
      alignItems: 'center',
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border,
    },
    showControlsText: {
      fontSize: 13,
      fontWeight: '600',
      color: colors.textSecondary,
    },
  });
