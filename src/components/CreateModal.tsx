import React, { useMemo } from 'react';
import { View, StyleSheet, Text, TouchableOpacity, FlatList } from 'react-native';
import { useTheme } from '../ThemeContext';
import { Theme } from '../theme';
import { BottomSheet } from './BottomSheet';
import {
  Folder01Icon,
  Edit02Icon,
  Link02Icon,
  Camera01Icon,
  Image01Icon,
} from 'hugeicons-react-native';

interface ImportOption {
  id: string;
  label: string;
  IconComponent: React.ComponentType<any>;
}

const importOptions: ImportOption[] = [
  { id: 'files',    label: 'Files',              IconComponent: Folder01Icon },
  { id: 'text',     label: 'Type or paste text', IconComponent: Edit02Icon },
  { id: 'link',     label: 'Paste a link',       IconComponent: Link02Icon },
  { id: 'photos',   label: 'Photos',             IconComponent: Image01Icon },
  { id: 'scan',     label: 'Scan',               IconComponent: Camera01Icon },
];

export default function CreateModal({
  visible,
  onClose,
  onPickFiles,
  onSelectOption,
}: {
  visible: boolean;
  onClose: () => void;
  onPickFiles?: () => void;
  onSelectOption?: (id: string) => void;
}) {
  const { theme } = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);

  const handlePress = (id: string) => {
    onClose();
    if (id === 'files') {
      // Small delay so the modal dismiss animation finishes before the native picker opens
      setTimeout(() => onPickFiles?.(), 300);
    } else {
      // Other options are handled by parent via onSelectOption
      setTimeout(() => onSelectOption?.(id), 300);
    }
  };

  return (
    <BottomSheet visible={visible} onClose={onClose} title="Add Document">
      <FlatList
        data={importOptions}
        keyExtractor={i => i.id}
        scrollEnabled={false}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.row}
            onPress={() => handlePress(item.id)}
            activeOpacity={0.7}
          >
            <View style={[styles.iconBox, { backgroundColor: theme.colors.darkBg }]}>
              <item.IconComponent size={20} color={theme.colors.primary} />
            </View>
            <Text style={[styles.rowLabel, { color: theme.colors.textPrimary }]}>{item.label}</Text>
          </TouchableOpacity>
        )}
        ItemSeparatorComponent={() => <View style={[styles.sep, { backgroundColor: theme.colors.border }]} />}
      />
    </BottomSheet>
  );
}

function makeStyles(theme: Theme) {
  const { spacing, borderRadius } = theme;
  return StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 13 },
    iconBox: {
      width: 42,
      height: 42,
      borderRadius: borderRadius.sm,
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: spacing.md,
    },
    rowLabel: { fontSize: 15, fontWeight: '500' },
    sep: { height: StyleSheet.hairlineWidth },
  });
}
