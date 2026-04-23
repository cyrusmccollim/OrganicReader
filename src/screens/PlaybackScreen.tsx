import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
} from 'react-native';
import { useTheme } from '../ThemeContext';
import { Theme } from '../theme';
import { LibraryFile, Bookmark, ViewerHandle } from '../types';
import { TxtViewer } from '../components/TxtViewer';
import { AppearanceSheet } from './playback/AppearanceSheet';
import { AutoSkipSheet } from './playback/AutoSkipSheet';
import { BookmarksSheet } from './playback/BookmarksSheet';
import { OptionsSheet } from './playback/OptionsSheet';
import { PlayerPanel } from './playback/PlayerPanel';
import { SpeedSheet } from './playback/SpeedSheet';
import { DocumentStatus, SpeechStatusOverlay } from './playback/StatusViews';
import { VoiceSheet } from './playback/VoiceSheet';
import { TextEditModal } from '../components/TextEditModal';
import { useLibrary } from '../context/LibraryContext';
import { writeText } from '../services/LibraryRepository';
import { useReaderSettings } from '../context/ReaderSettingsContext';
import { useTTS } from '../context/TTSContext';
import { useLibraryImport } from '../hooks/useLibraryImport';
import { useDocumentText } from '../hooks/useDocumentText';
import {
  ArrowDown01Icon,
  Bookmark01Icon,
  TextFontIcon,
  More01Icon,
  Search01Icon,
  Cancel01Icon,
  ArrowUp01Icon,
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

  const documentRef = useRef<ViewerHandle>(null);
  const [searchVisible, setSearchVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState({ count: 0, current: 0 });
  const searchInputRef = useRef<TextInput>(null);

  const ttsActive = status.kind !== 'idle' && status.kind !== 'error' && script.sentences.length > 0;
  const progress = position ?? liveFile.progress;
  const controlsHidden = player.autoHidePlayer && status.kind === 'playing' && !showControls;

  const text = document.kind === 'ready' ? document.text : '';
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

  const handleSearchChange = useCallback((q: string) => {
    setSearchQuery(q);
    if (q.trim()) {
      documentRef.current?.search(q);
    } else {
      documentRef.current?.clearSearch();
      setSearchResults({ count: 0, current: 0 });
    }
  }, []);

  const openSearch = () => {
    setShowMore(false);
    setSearchVisible(true);
    setSearchQuery('');
    setSearchResults({ count: 0, current: 0 });
    setTimeout(() => searchInputRef.current?.focus(), 100);
  };

  const closeSearch = useCallback(() => {
    setSearchVisible(false);
    setSearchQuery('');
    setSearchResults({ count: 0, current: 0 });
    documentRef.current?.clearSearch();
  }, []);

  const handleSearchResult = useCallback((count: number, current: number) => {
    setSearchResults({ count, current });
  }, []);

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
      {searchVisible && (
        <View style={[styles.inlineSearch, { backgroundColor: theme.colors.surface, borderBottomColor: theme.colors.border }]}>
          <View style={[styles.inlineSearchInput, { backgroundColor: theme.colors.darkerBg, borderColor: theme.colors.border }]}>
            <Search01Icon size={16} color={theme.colors.textSecondary} />
            <TextInput
              ref={searchInputRef}
              style={[styles.inlineSearchText, { color: theme.colors.textPrimary }]}
              placeholder="Search in document…"
              placeholderTextColor={theme.colors.textSecondary}
              value={searchQuery}
              onChangeText={handleSearchChange}
              returnKeyType="search"
              selectionColor={theme.colors.primary}
              autoCorrect={false}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => handleSearchChange('')}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}>
                <Cancel01Icon size={14} color={theme.colors.textSecondary} />
              </TouchableOpacity>
            )}
          </View>
          {searchQuery.trim().length > 0 && (
            <Text style={[styles.inlineSearchCount, { color: theme.colors.textSecondary }]}>
              {searchResults.count === 0 ? 'No results' : `${searchResults.current} / ${searchResults.count}`}
            </Text>
          )}
          <TouchableOpacity style={styles.inlineNavBtn}
            onPress={() => documentRef.current?.searchPrev()}
            disabled={searchResults.count === 0}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}>
            <ArrowUp01Icon size={18} color={searchResults.count > 0 ? theme.colors.textPrimary : theme.colors.textSecondary} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.inlineNavBtn}
            onPress={() => documentRef.current?.searchNext()}
            disabled={searchResults.count === 0}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}>
            <ArrowDown01Icon size={18} color={searchResults.count > 0 ? theme.colors.textPrimary : theme.colors.textSecondary} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.inlineCloseBtn} onPress={closeSearch}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}>
            <Text style={[styles.inlineCloseTxt, { color: theme.colors.primary }]}>Done</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* ── Document ── */}
      <View style={styles.docContainer}>
        {document.kind === 'ready' ? (
          <TxtViewer
            ref={documentRef}
            text={document.text}
            onSearchResult={handleSearchResult}
            ttsMode={ttsActive && !searchVisible}
            sentences={script.sentences}
            activeSentenceIndex={cursor?.index}
            onSentenceTap={seekToSentence}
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

    inlineSearch: {
      flexDirection: 'row', alignItems: 'center',
      paddingHorizontal: spacing.md, paddingVertical: 8,
      borderBottomWidth: StyleSheet.hairlineWidth, gap: 6,
    },
    inlineSearchInput: {
      flex: 1, flexDirection: 'row', alignItems: 'center',
      borderRadius: 10, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 8, gap: 6,
    },
    inlineSearchText: { flex: 1, fontSize: 15, padding: 0 },
    inlineSearchCount: { fontSize: 12, fontWeight: '600', minWidth: 42, textAlign: 'center' },
    inlineNavBtn: { width: 32, height: 32, justifyContent: 'center', alignItems: 'center' },
    inlineCloseBtn: { paddingHorizontal: 4, height: 32, justifyContent: 'center' },
    inlineCloseTxt: { fontSize: 14, fontWeight: '700' },

    docContainer: { flex: 1 },

    showControls: { padding: spacing.lg, alignItems: 'center' },
    showControlsText: { fontSize: 13, fontWeight: '600', color: theme.colors.textSecondary },
  });
}

export default PlaybackScreen;
