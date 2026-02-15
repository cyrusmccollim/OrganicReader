import React, { useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { Theme } from '../theme';
import { useThemedStyles } from '../ThemeContext';
import { FullScreenModal } from './FullScreenModal';

interface Props {
  heading: string;
  initialTitle: string;
  initialContent: string;
  onSave: (title: string, content: string) => Promise<void>;
  onClose: () => void;
}

export function TextEditModal({
  heading,
  initialTitle,
  initialContent,
  onSave,
  onClose,
}: Props) {
  const { theme, styles } = useThemedStyles(makeStyles);
  const [title, setTitle] = useState(initialTitle);
  const [content, setContent] = useState(initialContent);

  return (
    <FullScreenModal
      title={heading}
      canConfirm={content.trim() !== ''}
      onConfirm={() => onSave(title.trim() || 'Untitled', content)}
      onClose={onClose}
    >
      <View style={styles.titleRow}>
        <TextInput
          style={styles.titleInput}
          value={title}
          onChangeText={setTitle}
          placeholder="Title (optional)"
          placeholderTextColor={theme.colors.textSecondary}
        />
      </View>
      <ScrollView style={styles.editor} contentContainerStyle={styles.content}>
        <TextInput
          style={styles.contentInput}
          value={content}
          onChangeText={setContent}
          multiline
          autoFocus
          textAlignVertical="top"
          placeholder="Start typing or paste your text here..."
          placeholderTextColor={theme.colors.textSecondary}
        />
      </ScrollView>
    </FullScreenModal>
  );
}

const makeStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    titleRow: {
      paddingHorizontal: 16,
      paddingVertical: 8,
      backgroundColor: colors.surface,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.border,
    },
    titleInput: {
      fontSize: 18,
      fontWeight: '600',
      padding: 0,
      color: colors.textPrimary,
    },
    editor: { flex: 1 },
    content: { padding: 16 },
    contentInput: {
      fontSize: 16,
      lineHeight: 24,
      minHeight: 400,
      color: colors.textPrimary,
    },
  });
