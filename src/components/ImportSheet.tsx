import React from 'react';
import { StyleSheet, Text, TouchableOpacity } from 'react-native';
import { IMPORT_SOURCES, ImportSource } from '../config/importSources';
import { Theme } from '../theme';
import { useThemedStyles } from '../ThemeContext';
import { BottomSheet } from './BottomSheet';

/** Long enough for the sheet to be gone before a native picker opens over it. */
const CLOSE_ANIMATION_MS = 300;

interface Props {
  visible: boolean;
  onClose: () => void;
  onSelect: (source: ImportSource) => void;
}

export function ImportSheet({ visible, onClose, onSelect }: Props) {
  const { theme, styles } = useThemedStyles(makeStyles);

  const select = (source: ImportSource) => {
    onClose();
    setTimeout(() => onSelect(source), CLOSE_ANIMATION_MS);
  };

  return (
    <BottomSheet visible={visible} onClose={onClose} title="Add a document">
      {IMPORT_SOURCES.map(({ id, label, Icon }, i) => (
        <TouchableOpacity
          key={id}
          style={[styles.row, i > 0 && styles.separated]}
          onPress={() => select(id)}
          activeOpacity={0.7}
        >
          <Icon size={22} color={theme.colors.primary} />
          <Text style={styles.label}>{label}</Text>
        </TouchableOpacity>
      ))}
    </BottomSheet>
  );
}

const makeStyles = ({ colors, spacing }: Theme) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      minHeight: 52,
    },
    separated: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border,
    },
    label: { fontSize: 15, fontWeight: '500', color: colors.textPrimary },
  });
