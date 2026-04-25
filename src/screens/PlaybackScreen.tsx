import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { useTheme } from '../ThemeContext';
import { Theme } from '../theme';
import { LibraryFile, Bookmark } from '../types';
import { TextViewer } from '../components/TextViewer';
import { AppearanceSheet } from './playback/AppearanceSheet';
import { AutoSkipSheet } from './playback/AutoSkipSheet';
import { BookmarksSheet } from './playback/BookmarksSheet';
import { OptionsSheet } from './playback/OptionsSheet';
import { PlayerPanel } from './playback/PlayerPanel';
import { SearchBar } from './playback/SearchBar';
import { SpeedSheet } from './playback/SpeedSheet';
import { DocumentStatus, SpeechStatusOverlay } from './playback/StatusViews';
import { VoiceSheet } from './playback/VoiceSheet';
import { TextEditModal } from '../components/TextEditModal';
import { useLibrary } from '../context/LibraryContext';
import { writeText } from '../services/LibraryRepository';
import { useReaderSettings } from '../context/ReaderSettingsContext';
import { useTTS } from '../context/TTSContext';
import { useLibraryImport } from '../hooks/useLibraryImport';
import { useTextSearch } from '../hooks/useTextSearch';
import { useDocumentText } from '../hooks/useDocumentText';
import {
  ArrowDown01Icon,
  Bookmark01Icon,
  TextFontIcon,
  More01Icon,
} from 'hugeicons-react-native';

interface Props {
  file: LibraryFile;
  onBack: () => void;
}

export function PlaybackScreen({ file, onBack }: Props) {
  const { theme } = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const { files, addBookmark, updateProgress, markOpened, updateFile } = useLibrary();
  const { player } = useReaderSettings();
  const {
    status, script, cursor, position,
    openDocument, closeDocument, seekToFraction, seekToSentence,
  } = useTTS();
  const { importText } = useLibraryImport();

  const { document, setText } = useDocumentText(file);
  const [showEdit, setShowEdit] = useState(false);
  const [showControls, setShowControls] = useState(false);

  const liveFile = useMemo(
    () => files.find(f => f.id === file.id) ?? file,
    [files, file]
  );
  const bookmarks: Bookmark[] = liveFile.bookmarks ?? [];

  const progress = position ?? liveFile.progress;
  const controlsHidden = player.autoHidePlayer && status.kind === 'playing' && !showControls;

  const text = document.kind === 'ready' ? document.text : '';
  const { query, setQuery, search, step } = useTextSearch(text);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (text) openDocument(text);
  }, [text, openDocument]);
  // Stop playback when navigating away
  useEffect(() => closeDocument, [closeDocument]);

  useEffect(() => {
    if (position !== null) updateProgress(file.id, position);
  }, [position, file.id, updateProgress]);

  const goTo = (fraction: number) => {
    // Saved too, seeking does nothing until a voice has loaded
    updateProgress(file.id, fraction);
    seekToFraction(fraction);
  };

  useEffect(() => { markOpened(file.id); }, [file.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const [showVoicePicker, setShowVoicePicker] = useState(false);
  const [showSpeed, setShowSpeed] = useState(false);
  const [showAppearance, setShowAppearance] = useState(false);
  const [showMore, setShowMore] = useState(false);
  const [showAutoSkip, setShowAutoSkip] = useState(false);
  const [showBookmarks, setShowBookmarks] = useState(false);
  const [bookmarkFlash, setBookmarkFlash] = useState(false);
  const bookmarkFlashTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (bookmarkFlashTimer.current) clearTimeout(bookmarkFlashTimer.current); }, []);

  const handleBookmarkPress = () => {
    addBookmark(file.id, { label: `${Math.round(progress * 100)}%`, progress });
    setBookmarkFlash(true);
    if (bookmarkFlashTimer.current) clearTimeout(bookmarkFlashTimer.current);
    bookmarkFlashTimer.current = setTimeout(() => setBookmarkFlash(false), 1200);
  };

  const jumpToBookmark = (b: Bookmark) => {
    goTo(b.progress);
    setShowBookmarks(false);
  };

  const openSearch = () => {
    setShowMore(false);
    setSearching(true);
  };

  const closeSearch = () => {
    setSearching(false);
    setQuery('');
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.darkBg }]}>

      {/* ── Top Toolbar ── */}
      <View style={styles.toolbar}>
        <TouchableOpacity style={styles.toolbarBtn} onPress={onBack}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <ArrowDown01Icon size={24} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <View style={styles.toolbarRight}>
          <TouchableOpacity style={styles.toolbarBtn} onPress={handleBookmarkPress}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Bookmark01Icon size={22} color={bookmarkFlash ? theme.colors.primary : (bookmarks.length > 0 ? theme.colors.primary : theme.colors.textPrimary)} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.toolbarBtn} onPress={() => setShowAppearance(true)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <TextFontIcon size={22} color={theme.colors.textPrimary} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.toolbarBtn} onPress={() => setShowMore(true)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <More01Icon size={22} color={theme.colors.textPrimary} />
          </TouchableOpacity>
        </View>
      </View>

      {/* ── Inline Search Bar ── */}
      {searching && (
        <SearchBar
          query={query}
          search={search}
          onChangeQuery={setQuery}
          onStep={step}
          onClose={closeSearch}
        />
      )}

      {/* ── Document ── */}
      <View style={styles.docContainer}>
        {document.kind === 'ready' ? (
          <TextViewer
            text={document.text}
            script={script}
            activeSentence={cursor?.index ?? null}
            onSentenceTap={seekToSentence}
            search={searching ? search : null}
            initialProgress={file.progress}
          />
        ) : (
          <DocumentStatus document={document} />
        )}
      </View>

      <SpeechStatusOverlay />

      {controlsHidden ? (
        <TouchableOpacity style={styles.showControls} onPress={() => setShowControls(true)}>
          <Text style={styles.showControlsText}>Show controls</Text>
        </TouchableOpacity>
      ) : (
        <PlayerPanel
          savedProgress={liveFile.progress}
          onSeek={goTo}
          onPlay={() => setShowControls(false)}
          onOpenVoices={() => setShowVoicePicker(true)}
          onOpenSpeed={() => setShowSpeed(true)}
        />
      )}

      <OptionsSheet
        visible={showMore}
        onClose={() => setShowMore(false)}
        onSearch={openSearch}
        onBookmarks={() => { setShowMore(false); setShowBookmarks(true); }}
        onAutoSkip={() => { setShowMore(false); setShowAutoSkip(true); }}
        onEdit={document.kind === 'ready' ? () => { setShowMore(false); setShowEdit(true); } : undefined}
      />
      <AutoSkipSheet visible={showAutoSkip} onClose={() => setShowAutoSkip(false)} />
      <BookmarksSheet
        visible={showBookmarks}
        onClose={() => setShowBookmarks(false)}
        file={liveFile}
        onSelect={jumpToBookmark}
      />

      <VoiceSheet visible={showVoicePicker} onClose={() => setShowVoicePicker(false)} />
      <SpeedSheet visible={showSpeed} onClose={() => setShowSpeed(false)} />
      <AppearanceSheet visible={showAppearance} onClose={() => setShowAppearance(false)} />

      {/* ── Edit Modal ── */}
      {showEdit && (
        <TextEditModal
          heading="Edit"
          initialTitle={file.name}
          initialContent={text}
          onSave={async (title, content) => {
            if (file.uri) {
              await writeText(file.uri, content);
              updateFile(file.id, { name: title });
            } else {
              await importText(title, content);
            }
            setText(content);
          }}
          onClose={() => setShowEdit(false)}
        />
      )}
    </View>
  );
}

function makeStyles(theme: Theme) {
  const { spacing } = theme;
  return StyleSheet.create({
    container: { flex: 1 },
    toolbar: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      paddingHorizontal: spacing.md, paddingVertical: spacing.sm,
    },
    toolbarBtn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
    toolbarRight: { flexDirection: 'row', alignItems: 'center', gap: 2 },

    docContainer: { flex: 1 },

    showControls: { padding: spacing.lg, alignItems: 'center' },
    showControlsText: { fontSize: 13, fontWeight: '600', color: theme.colors.textSecondary },
  });
}

export default PlaybackScreen;
