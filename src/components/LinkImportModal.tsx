import React, { useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Link02Icon } from 'hugeicons-react-native';
import { WebArticle, extractWebContent } from '../services/WebExtractor';
import { Theme } from '../theme';
import { useThemedStyles } from '../ThemeContext';
import { FullScreenModal } from './FullScreenModal';

const PREVIEW_LENGTH = 2000;

type Fetch =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'done'; article: WebArticle };

interface Props {
  onSave: (title: string, content: string) => Promise<void>;
  onClose: () => void;
}

export function LinkImportModal({ onSave, onClose }: Props) {
  const { theme, styles } = useThemedStyles(makeStyles);
  const { colors } = theme;
  const [url, setUrl] = useState('');
  const [state, setState] = useState<Fetch>({ kind: 'idle' });
  const article = state.kind === 'done' ? state.article : null;
  const canFetch = url.trim() !== '' && state.kind !== 'loading';

  const fetchArticle = async () => {
    if (!canFetch) return;
    setState({ kind: 'loading' });
    try {
      setState({ kind: 'done', article: await extractWebContent(url.trim()) });
    } catch (e) {
      const message =
        e instanceof Error ? e.message : 'That page couldn’t be loaded.';
      setState({ kind: 'error', message });
    }
  };

  return (
    <FullScreenModal
      title="Add from a link"
      canConfirm={article !== null}
      onConfirm={async () => {
        if (article) await onSave(article.title, article.content);
      }}
      onClose={onClose}
    >
      <View style={styles.inputRow}>
        <Link02Icon size={20} color={colors.textSecondary} />
        <TextInput
          style={styles.urlInput}
          value={url}
          onChangeText={setUrl}
          placeholder="Paste a link"
          placeholderTextColor={colors.textSecondary}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          returnKeyType="go"
          onSubmitEditing={fetchArticle}
        />
        <TouchableOpacity
          style={[styles.fetchButton, !canFetch && styles.fetchDisabled]}
          onPress={fetchArticle}
          disabled={!canFetch}
        >
          {state.kind === 'loading' ? (
            <ActivityIndicator size="small" color={colors.onPrimary} />
          ) : (
            <Text style={styles.fetchLabel}>Fetch</Text>
          )}
        </TouchableOpacity>
      </View>

      {state.kind === 'error' && (
        <Text style={styles.error}>{state.message}</Text>
      )}

      <ScrollView style={styles.preview} contentContainerStyle={styles.content}>
        {article ? (
          <>
            <Text style={styles.title}>{article.title}</Text>
            <Text style={styles.text}>
              {article.content.slice(0, PREVIEW_LENGTH)}
              {article.content.length > PREVIEW_LENGTH && '…'}
            </Text>
          </>
        ) : (
          <Text style={styles.text}>
            The article’s text will appear here to check before you save it.
          </Text>
        )}
      </ScrollView>
    </FullScreenModal>
  );
}

const makeStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    inputRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 16,
      paddingVertical: 12,
      gap: 12,
      backgroundColor: colors.surface,
    },
    urlInput: { flex: 1, fontSize: 15, padding: 0, color: colors.textPrimary },
    fetchButton: {
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderRadius: 8,
      backgroundColor: colors.primary,
    },
    fetchDisabled: { opacity: 0.5 },
    fetchLabel: { fontSize: 15, fontWeight: '700', color: colors.onPrimary },
    error: {
      paddingHorizontal: 16,
      paddingVertical: 8,
      fontSize: 13,
      color: colors.danger,
      backgroundColor: colors.surface,
    },
    preview: { flex: 1 },
    content: { padding: 16 },
    title: {
      fontSize: 20,
      fontWeight: '700',
      marginBottom: 16,
      color: colors.textPrimary,
    },
    text: { fontSize: 15, lineHeight: 24, color: colors.textSecondary },
  });
