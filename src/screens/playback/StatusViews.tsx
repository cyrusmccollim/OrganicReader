import React from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useTTS } from '../../context/TTSContext';
import { DocumentText } from '../../hooks/useDocumentText';
import { Theme } from '../../theme';
import { useThemedStyles } from '../../ThemeContext';

/** Stands in for the document while it loads or when it can't be read. */
export function DocumentStatus({
  document,
}: {
  document: Exclude<DocumentText, { kind: 'ready' }>;
}) {
  const { theme, styles } = useThemedStyles(makeStyles);
  return (
    <View style={styles.document}>
      {document.kind === 'loading' ? (
        <ActivityIndicator color={theme.colors.primary} size="large" />
      ) : (
        <Text style={styles.documentError}>{document.message}</Text>
      )}
    </View>
  );
}

/** Covers the screen while a voice downloads, or when speech has failed. */
export function SpeechStatusOverlay() {
  const { theme, styles } = useThemedStyles(makeStyles);
  const { status, cancelDownload, dismissError } = useTTS();

  if (status.kind === 'downloading') {
    const percent = Math.round(status.fraction * 100);
    return (
      <View style={styles.overlay}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={styles.message}>
          Downloading {status.voiceLabel} voice model…
        </Text>
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${percent}%` }]} />
        </View>
        <Text style={styles.percent}>{percent}%</Text>
        <TouchableOpacity style={styles.button} onPress={cancelDownload}>
          <Text style={styles.buttonText}>Cancel</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (status.kind === 'error') {
    return (
      <View style={styles.overlay}>
        <Text style={styles.errorMark}>!</Text>
        <Text style={styles.message}>{status.message}</Text>
        <TouchableOpacity style={styles.button} onPress={dismissError}>
          <Text style={styles.buttonText}>Dismiss</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return null;
}

const makeStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    document: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      padding: 20,
      backgroundColor: colors.surface,
    },
    documentError: {
      fontSize: 14,
      textAlign: 'center',
      color: colors.danger,
    },
    overlay: {
      ...StyleSheet.absoluteFillObject,
      justifyContent: 'center',
      alignItems: 'center',
      gap: 16,
      padding: 24,
      zIndex: 100,
      backgroundColor: 'rgba(0,0,0,0.75)',
    },
    message: {
      fontSize: 15,
      fontWeight: '600',
      textAlign: 'center',
      color: '#fff',
    },
    errorMark: { fontSize: 28, color: '#ff6b6b' },
    track: {
      width: 240,
      height: 6,
      borderRadius: 3,
      overflow: 'hidden',
      backgroundColor: colors.border,
    },
    fill: { height: 6, borderRadius: 3, backgroundColor: colors.primary },
    percent: { fontSize: 13, fontWeight: '700', color: colors.textSecondary },
    button: {
      marginTop: 16,
      paddingHorizontal: 24,
      paddingVertical: 10,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: colors.border,
    },
    buttonText: { fontSize: 14, fontWeight: '600', color: '#fff' },
  });
