import React, { useEffect, useRef, useState } from 'react';
import { Alert, BackHandler, StatusBar, StyleSheet, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { LinkImportModal } from './src/components/LinkImportModal';
import { NavigationBar, Tab } from './src/components/NavigationBar';
import { TextEditModal } from './src/components/TextEditModal';
import type { ImportSource } from './src/config/importSources';
import { LibraryProvider } from './src/context/LibraryContext';
import { ReaderSettingsProvider } from './src/context/ReaderSettingsContext';
import { TTSProvider } from './src/context/TTSContext';
import { useLibraryImport } from './src/hooks/useLibraryImport';
import { DeletedFilesScreen } from './src/screens/DeletedFilesScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { LibraryScreen } from './src/screens/LibraryScreen';
import { PlaybackScreen } from './src/screens/playback/PlaybackScreen';
import { ScanScreen } from './src/screens/ScanScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { pickPhotoText } from './src/services/ocr';
import { ThemeProvider, useTheme } from './src/ThemeContext';
import type { LibraryFile } from './src/types';

type Route =
  | { name: Tab | 'deletedFiles' | 'scan' }
  | { name: 'playback'; file: LibraryFile };

/** Where "back" leads. Screens not listed are tabs, which show the navigation bar. */
const PARENT_TAB: Partial<Record<Route['name'], Tab>> = {
  playback: 'library',
  deletedFiles: 'settings',
  scan: 'home',
};

/** The import currently covering the screen. */
type Import =
  | { kind: 'link' }
  | { kind: 'text'; heading: string; title: string; content: string };

function AppContent() {
  const { theme } = useTheme();
  const { importDocument, importText } = useLibraryImport();
  const [route, setRoute] = useState<Route>({ name: 'home' });
  const [activeImport, setActiveImport] = useState<Import | null>(null);
  const scanCount = useRef(0);

  const parentTab = PARENT_TAB[route.name];
  const goBack = () => setRoute({ name: parentTab ?? 'home' });

  useEffect(() => {
    if (!parentTab) return;
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        setRoute({ name: parentTab });
        return true;
      },
    );
    return () => subscription.remove();
  }, [parentTab]);

  const openFile = (file: LibraryFile) => setRoute({ name: 'playback', file });

  /** Recognized text is often imperfect, so it is reviewed before being saved. */
  const reviewText = (label: string, content: string) =>
    setActiveImport({
      kind: 'text',
      heading: 'Edit',
      title: `${label} ${++scanCount.current}`,
      content,
    });

  const importFrom = async (source: ImportSource) => {
    switch (source) {
      case 'files': {
        const file = await importDocument();
        if (file) openFile(file);
        break;
      }
      case 'photos': {
        const text = await pickPhotoText();
        if (text) reviewText('Photo Import', text);
        else if (text === '') {
          Alert.alert(
            'No Text Found',
            'Could not detect any text in the selected photo.',
          );
        }
        break;
      }
      case 'text':
        setActiveImport({
          kind: 'text',
          heading: 'New Text',
          title: '',
          content: '',
        });
        break;
      case 'link':
        setActiveImport({ kind: 'link' });
        break;
      case 'scan':
        setRoute({ name: 'scan' });
        break;
    }
  };

  const handleImport = (source: ImportSource) => {
    importFrom(source).catch(e =>
      Alert.alert('Import Error', e instanceof Error ? e.message : String(e)),
    );
  };

  const saveImport = async (title: string, content: string) =>
    openFile(await importText(title, content));

  const renderScreen = () => {
    switch (route.name) {
      case 'home':
        return <HomeScreen onOpenFile={openFile} onImport={handleImport} />;
      case 'library':
        return <LibraryScreen onOpenFile={openFile} />;
      case 'settings':
        return (
          <SettingsScreen
            onShowDeletedFiles={() => setRoute({ name: 'deletedFiles' })}
          />
        );
      case 'deletedFiles':
        return <DeletedFilesScreen onBack={goBack} />;
      case 'scan':
        return (
          <ScanScreen
            onClose={goBack}
            onTextCaptured={text => reviewText('Scan', text)}
          />
        );
      case 'playback':
        return (
          <PlaybackScreen
            key={route.file.id}
            file={route.file}
            onBack={goBack}
            onOpenFile={openFile}
          />
        );
    }
  };

  return (
    <SafeAreaView
      style={[styles.fill, { backgroundColor: theme.colors.background }]}
    >
      <StatusBar
        barStyle={theme.isDark ? 'light-content' : 'dark-content'}
        backgroundColor={theme.colors.background}
      />
      <View style={styles.fill}>{renderScreen()}</View>
      {!parentTab && (
        <NavigationBar
          current={route.name}
          onNavigate={name => setRoute({ name })}
          onImport={handleImport}
        />
      )}

      {activeImport?.kind === 'text' && (
        <TextEditModal
          heading={activeImport.heading}
          initialTitle={activeImport.title}
          initialContent={activeImport.content}
          onSave={saveImport}
          onClose={() => setActiveImport(null)}
        />
      )}
      {activeImport?.kind === 'link' && (
        <LinkImportModal
          onSave={saveImport}
          onClose={() => setActiveImport(null)}
        />
      )}
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <LibraryProvider>
          <ReaderSettingsProvider>
            <TTSProvider>
              <AppContent />
            </TTSProvider>
          </ReaderSettingsProvider>
        </LibraryProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
