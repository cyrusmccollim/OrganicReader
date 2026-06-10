import React from 'react';
import { StyleSheet, Text, TouchableOpacity } from 'react-native';
import {
  Bookmark01Icon,
  Edit02Icon,
  Search01Icon,
  Settings01Icon,
} from 'hugeicons-react-native';
import { BottomSheet } from '../../components/BottomSheet';
import { Icon } from '../../components/icon';
import { SettingsSection, SwitchRow } from '../../components/SettingsList';
import { useReaderSettings } from '../../context/ReaderSettingsContext';
import { Theme } from '../../theme';
import { useThemedStyles } from '../../ThemeContext';

interface Props {
  visible: boolean;
  onClose: () => void;
  onSearch: () => void;
  onBookmarks: () => void;
  onAutoSkip: () => void;
  /** Omitted while there is no text to edit. */
  onEdit?: () => void;
}

export function OptionsSheet({
  visible,
  onClose,
  onSearch,
  onBookmarks,
  onAutoSkip,
  onEdit,
}: Props) {
  const { theme, styles } = useThemedStyles(makeStyles);
  const { player, updatePlayer } = useReaderSettings();

  const renderAction = (
    label: string,
    ActionIcon: Icon,
    onPress: () => void,
  ) => (
    <TouchableOpacity style={styles.action} onPress={onPress}>
      <ActionIcon size={20} color={theme.colors.textPrimary} />
      <Text style={styles.label}>{label}</Text>
    </TouchableOpacity>
  );

  return (
    <BottomSheet visible={visible} onClose={onClose} title="Options">
      {renderAction('Search in Document', Search01Icon, onSearch)}
      {renderAction('Bookmarks', Bookmark01Icon, onBookmarks)}
      {renderAction('Auto-Skip Settings', Settings01Icon, onAutoSkip)}
      {onEdit && renderAction('Edit', Edit02Icon, onEdit)}
      <SettingsSection title="Player" inset>
        <SwitchRow
          label="Auto-hide controls during playback"
          value={player.autoHidePlayer}
          onChange={autoHidePlayer => updatePlayer({ autoHidePlayer })}
        />
      </SettingsSection>
    </BottomSheet>
  );
}

const makeStyles = ({ colors }: Theme) =>
  StyleSheet.create({
    action: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      padding: 16,
      marginBottom: 10,
      borderRadius: 14,
      backgroundColor: colors.recessed,
    },
    label: { fontSize: 15, fontWeight: '600', color: colors.textPrimary },
  });
