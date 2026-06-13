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

/**
 * Takes the player's place while a voice downloads or when speech has failed,
 * so the document can still be read. Null when the player should be shown.
 */
export function useSpeechNotice(): React.ReactElement | null {
  const { styles } = useThemedStyles(makeStyles);
  const { status, cancelDownload, dismissError } = useTTS();

  if (status.kind === 'downloading') {
    const percent = `${Math.round(status.fraction * 100)}%` as const;
    return (
      <View style={styles.notice}>
        <View style={styles.noticeRow}>
          <Text style={styles.message}>
            Downloading the {status.voiceLabel} voice
          </Text>
          <Text style={styles.percent}>{percent}</Text>
        </View>
        <View style={styles.track}>
          <View style={[styles.fill, { width: percent }]} />
        </View>
        <TouchableOpacity onPress={cancelDownload} hitSlop={12}>
          <Text style={styles.action}>Cancel</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (status.kind === 'error') {
    return (
      <View style={styles.notice}>
        <Text style={styles.message}>{status.message}</Text>
        <TouchableOpacity onPress={dismissError} hitSlop={12}>
          <Text style={styles.action}>Dismiss</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return null;
}

const makeStyles = ({ colors, spacing }: Theme) =>
  StyleSheet.create({
    document: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      padding: spacing.xl,
    },
    documentError: {
      fontSize: 15,
      lineHeight: 22,
      textAlign: 'center',
      color: colors.textPrimary,
    },
    notice: {
      gap: spacing.md,
      padding: spacing.lg,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border,
    },
    noticeRow: { flexDirection: 'row', gap: spacing.md },
    message: { flex: 1, fontSize: 15, color: colors.textPrimary },
    percent: {
      fontSize: 15,
      fontVariant: ['tabular-nums'],
      color: colors.textSecondary,
    },
    track: {
      height: 4,
      borderRadius: 2,
      overflow: 'hidden',
      backgroundColor: colors.border,
    },
    fill: { height: 4, backgroundColor: colors.primary },
    action: { fontSize: 15, fontWeight: '600', color: colors.primary },
  });
