import React from 'react';
import {
  Bookmark01Icon,
  Edit02Icon,
  FilterIcon,
  Search01Icon,
} from 'hugeicons-react-native';
import { BottomSheet } from '../../components/BottomSheet';
import {
  SettingsRow,
  SettingsSection,
  SwitchRow,
} from '../../components/SettingsList';
import { useReaderSettings } from '../../context/ReaderSettingsContext';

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
  const { player, updatePlayer } = useReaderSettings();

  return (
    <BottomSheet visible={visible} onClose={onClose} title="Options">
      <SettingsSection inset>
        <SettingsRow icon={Search01Icon} label="Search" onPress={onSearch} />
        <SettingsRow
          icon={Bookmark01Icon}
          label="Bookmarks"
          onPress={onBookmarks}
          chevron
        />
        <SettingsRow
          icon={FilterIcon}
          label="Auto-skip"
          onPress={onAutoSkip}
          chevron
        />
        {onEdit && (
          <SettingsRow icon={Edit02Icon} label="Edit" onPress={onEdit} />
        )}
      </SettingsSection>
      <SettingsSection title="While playing" inset>
        <SwitchRow
          label="Scroll with the voice"
          value={player.autoScroll}
          onChange={autoScroll => updatePlayer({ autoScroll })}
        />
        <SwitchRow
          label="Hide controls"
          value={player.autoHidePlayer}
          onChange={autoHidePlayer => updatePlayer({ autoHidePlayer })}
        />
      </SettingsSection>
    </BottomSheet>
  );
}
