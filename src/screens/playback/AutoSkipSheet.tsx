import React from 'react';
import { ScrollView } from 'react-native';
import { BottomSheet } from '../../components/BottomSheet';
import { SettingsSection, SwitchRow } from '../../components/SettingsList';
import { useReaderSettings } from '../../context/ReaderSettingsContext';

interface Props {
  visible: boolean;
  onClose: () => void;
}

export function AutoSkipSheet({ visible, onClose }: Props) {
  const { autoSkip, updateAutoSkip, player, updatePlayer } =
    useReaderSettings();

  return (
    <BottomSheet visible={visible} onClose={onClose} title="Auto-Skip Settings">
      <ScrollView showsVerticalScrollIndicator={false}>
        <SettingsSection title="Skip Artifacts" inset>
          <SwitchRow
            label="Headers & Footers"
            value={autoSkip.headers}
            onChange={on => updateAutoSkip({ headers: on, footers: on })}
          />
          <SwitchRow
            label="Inline Citations [1], (Author...)"
            value={autoSkip.citations}
            onChange={citations => updateAutoSkip({ citations })}
          />
          <SwitchRow
            label="Parentheses (...)"
            value={autoSkip.parentheses}
            onChange={parentheses => updateAutoSkip({ parentheses })}
          />
          <SwitchRow
            label="Brackets [...]"
            value={autoSkip.brackets}
            onChange={brackets => updateAutoSkip({ brackets })}
          />
          <SwitchRow
            label="Curly Braces {...}"
            value={autoSkip.braces}
            onChange={braces => updateAutoSkip({ braces })}
          />
          <SwitchRow
            label="Web Links & URLs"
            value={autoSkip.urls}
            onChange={urls => updateAutoSkip({ urls })}
          />
        </SettingsSection>
        <SettingsSection title="Player Behavior" inset>
          <SwitchRow
            label="Auto-scroll to active text"
            value={player.autoScroll}
            onChange={autoScroll => updatePlayer({ autoScroll })}
          />
        </SettingsSection>
      </ScrollView>
    </BottomSheet>
  );
}
