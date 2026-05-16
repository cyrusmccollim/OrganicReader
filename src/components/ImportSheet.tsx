import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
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
    <BottomSheet visible={visible} onClose={onClose} title="Add Document">
      {IMPORT_SOURCES.map(({ id, label, Icon }, i) => (
        <TouchableOpacity
          key={id}
          style={[styles.row, i > 0 && styles.separated]}
          onPress={() => select(id)}
          activeOpacity={0.7}
        >
          <View style={styles.iconBox}>
            <Icon size={20} color={theme.colors.primary} />
          </View>
          <Text style={styles.label}>{label}</Text>
        </TouchableOpacity>
      ))}
    </BottomSheet>
  );
}

const makeStyles = ({ colors, spacing, borderRadius }: Theme) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      paddingVertical: 13,
    },
    separated: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border,
    },
    iconBox: {
      width: 42,
      height: 42,
      borderRadius: borderRadius.sm,
      backgroundColor: colors.darkBg,
      justifyContent: 'center',
      alignItems: 'center',
    },
    label: { fontSize: 15, fontWeight: '500', color: colors.textPrimary },
  });
